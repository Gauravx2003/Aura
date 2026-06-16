import { db } from '../../db/index.js';
import {
  importantDays,
  importantDayAttachments,
  importantDayReminders,
} from '../../db/schema/index.js';
import { eq, and, isNull, gte, lte, asc, desc } from 'drizzle-orm';
import cloudinary from '../../config/cloudinary.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CreateImportantDayInput = {
  userId:        string;
  title:         string;
  labelCategory: string;
  customLabel?:  string;
  notes?:        string;
  eventDate:     string;           // ISO date string YYYY-MM-DD
  isRecurring:   boolean;
  reminderOffsets: string[];       // e.g. ['one_week', 'on_day']
};

export type UpdateImportantDayInput = Partial<Omit<CreateImportantDayInput, 'userId'>>;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Given an event date and an offset enum value,
 * compute the actual calendar date on which the reminder should fire.
 */
function computeReminderDate(eventDate: Date, offsetType: string): Date {
  const OFFSET_DAYS: Record<string, number> = {
    on_day:     0,
    one_day:    1,
    three_days: 3,
    one_week:   7,
    two_weeks:  14,
    one_month:  30,
  };
  const days = OFFSET_DAYS[offsetType] ?? 0;
  const d = new Date(eventDate);
  d.setDate(d.getDate() - days);
  return d;
}

/**
 * For recurring events, roll the eventDate forward to the next upcoming
 * occurrence (same MM-DD, nearest future year).
 */
function nextOccurrence(eventDate: Date): Date {
  const today = new Date();
  const next = new Date(today.getFullYear(), eventDate.getMonth(), eventDate.getDate());
  if (next < today) next.setFullYear(today.getFullYear() + 1);
  return next;
}

// ---------------------------------------------------------------------------
// CRUD
// ---------------------------------------------------------------------------

export async function createImportantDay(input: CreateImportantDayInput) {
  const {
    userId, title, labelCategory, customLabel,
    notes, eventDate, isRecurring, reminderOffsets,
  } = input;

  // Insert the important day record
  const [day] = await db
    .insert(importantDays)
    .values({
      userId,
      title,
      labelCategory: labelCategory as any,
      customLabel:   labelCategory === 'custom' ? customLabel : null,
      notes,
      eventDate,
      isRecurring,
    })
    .returning();

  // Compute and insert reminder rows
  if (reminderOffsets.length > 0) {
    const baseDate = isRecurring
      ? nextOccurrence(new Date(eventDate))
      : new Date(eventDate);

    const reminderRows = reminderOffsets.map((offsetType) => ({
      importantDayId: day.id,
      userId,
      offsetType:     offsetType as any,
      reminderDate:   computeReminderDate(baseDate, offsetType)
                        .toISOString().split('T')[0],
    }));

    await db.insert(importantDayReminders).values(reminderRows);
  }

  return getImportantDayById(day.id, userId);
}

export async function getImportantDayById(id: string, userId: string) {
  const result = await db.query.importantDays.findFirst({
    where: and(eq(importantDays.id, id), eq(importantDays.userId, userId), isNull(importantDays.deletedAt)),
    with: {
      attachments: { orderBy: [asc(importantDayAttachments.sortOrder)] },
      reminders:   { orderBy: [asc(importantDayReminders.reminderDate)] },
    },
  });

  return result ?? null;
}

export async function listImportantDays(
  userId: string,
  opts: { upcoming?: boolean; limit?: number; offset?: number } = {},
) {
  const { upcoming = false, limit = 20, offset = 0 } = opts;

  const conditions = [
    eq(importantDays.userId, userId),
    isNull(importantDays.deletedAt),
  ];

  if (upcoming) {
    const today = new Date().toISOString().split('T')[0];
    conditions.push(gte(importantDays.eventDate, today));
  }

  const rows = await db
    .select()
    .from(importantDays)
    .where(and(...conditions))
    .orderBy(asc(importantDays.eventDate))
    .limit(limit)
    .offset(offset);

  return rows;
}

export async function updateImportantDay(
  id: string,
  userId: string,
  input: UpdateImportantDayInput,
) {
  const { reminderOffsets, eventDate, isRecurring, ...fields } = input;

  const [updated] = await db
    .update(importantDays)
    .set({
      ...fields,
      ...(eventDate    ? { eventDate }    : {}),
      ...(isRecurring !== undefined ? { isRecurring } : {}),
      labelCategory: fields.labelCategory as any,
      customLabel:   fields.labelCategory === 'custom' ? fields.customLabel : null,
      updatedAt:     new Date(),
    })
    .where(
      and(eq(importantDays.id, id), eq(importantDays.userId, userId), isNull(importantDays.deletedAt)),
    )
    .returning();

  if (!updated) return null;

  // If reminders were updated, replace them entirely
  if (reminderOffsets !== undefined) {
    await db
      .delete(importantDayReminders)
      .where(eq(importantDayReminders.importantDayId, id));

    if (reminderOffsets.length > 0) {
      const baseDate = (isRecurring ?? updated.isRecurring)
        ? nextOccurrence(new Date(eventDate ?? updated.eventDate))
        : new Date(eventDate ?? updated.eventDate);

      await db.insert(importantDayReminders).values(
        reminderOffsets.map((offsetType) => ({
          importantDayId: id,
          userId,
          offsetType:     offsetType as any,
          reminderDate:   computeReminderDate(baseDate, offsetType)
                            .toISOString().split('T')[0],
        })),
      );
    }
  }

  return getImportantDayById(id, userId);
}

export async function softDeleteImportantDay(id: string, userId: string) {
  const [deleted] = await db
    .update(importantDays)
    .set({ deletedAt: new Date() })
    .where(
      and(eq(importantDays.id, id), eq(importantDays.userId, userId), isNull(importantDays.deletedAt)),
    )
    .returning({ id: importantDays.id });

  return !!deleted;
}

// ---------------------------------------------------------------------------
// Attachments
// ---------------------------------------------------------------------------

export async function addAttachment(
  importantDayId: string,
  userId:         string,
  fileUrl:        string,
  publicId:       string,
  caption?:       string,
) {
  // Verify ownership before uploading
  const day = await getImportantDayById(importantDayId, userId);
  if (!day) throw new Error('Important day not found');

  // Get current max sort_order
  const existing = await db
    .select({ sortOrder: importantDayAttachments.sortOrder })
    .from(importantDayAttachments)
    .where(eq(importantDayAttachments.importantDayId, importantDayId))
    .orderBy(desc(importantDayAttachments.sortOrder))
    .limit(1);

  const nextOrder = existing.length > 0 ? existing[0].sortOrder + 1 : 0;

  const [attachment] = await db
    .insert(importantDayAttachments)
    .values({
      importantDayId,
      cloudinaryPublicId: publicId,
      fileUrl:            fileUrl,
      thumbnailUrl:       fileUrl,
      caption,
      sortOrder:          nextOrder,
    })
    .returning();

  return attachment;
}

export async function removeAttachment(
  attachmentId:   string,
  importantDayId: string,
  userId:         string,
) {
  // Ownership check via join
  const day = await getImportantDayById(importantDayId, userId);
  if (!day) throw new Error('Important day not found');

  const [attachment] = await db
    .select()
    .from(importantDayAttachments)
    .where(
      and(
        eq(importantDayAttachments.id, attachmentId),
        eq(importantDayAttachments.importantDayId, importantDayId),
      ),
    );

  if (!attachment) throw new Error('Attachment not found');

  // Delete from Cloudinary first, then DB
  await cloudinary.uploader.destroy(attachment.cloudinaryPublicId);
  await db
    .delete(importantDayAttachments)
    .where(eq(importantDayAttachments.id, attachmentId));

  return true;
}

// ---------------------------------------------------------------------------
// Reminder cron logic (called by node-cron scheduler)
// ---------------------------------------------------------------------------

/**
 * Fetch all unsent reminders whose reminder_date is today or earlier.
 * Called by the daily cron job in scheduler.ts.
 */
export async function fetchDueReminders() {
  const today = new Date().toISOString().split('T')[0];

  return db
    .select({
      reminderId:     importantDayReminders.id,
      userId:         importantDayReminders.userId,
      importantDayId: importantDayReminders.importantDayId,
      offsetType:     importantDayReminders.offsetType,
      reminderDate:   importantDayReminders.reminderDate,
      title:          importantDays.title,
      eventDate:      importantDays.eventDate,
      labelCategory:  importantDays.labelCategory,
    })
    .from(importantDayReminders)
    .innerJoin(importantDays, eq(importantDayReminders.importantDayId, importantDays.id))
    .where(
      and(
        eq(importantDayReminders.isSent, false),
        lte(importantDayReminders.reminderDate, today),
        isNull(importantDays.deletedAt),
      ),
    );
}

/**
 * Mark a reminder as sent after push notification is dispatched.
 */
export async function markReminderSent(reminderId: string) {
  await db
    .update(importantDayReminders)
    .set({ isSent: true, sentAt: new Date() })
    .where(eq(importantDayReminders.id, reminderId));
}

/**
 * For recurring important days: after marking a reminder sent,
 * roll forward all reminders to next year's occurrence.
 */
export async function rollForwardRecurringReminders(importantDayId: string) {
  const [day] = await db
    .select()
    .from(importantDays)
    .where(eq(importantDays.id, importantDayId));

  if (!day || !day.isRecurring) return;

  const next = nextOccurrence(new Date(day.eventDate));

  const reminders = await db
    .select()
    .from(importantDayReminders)
    .where(eq(importantDayReminders.importantDayId, importantDayId));

  for (const r of reminders) {
    const newDate = computeReminderDate(next, r.offsetType);
    await db
      .update(importantDayReminders)
      .set({ reminderDate: newDate.toISOString().split('T')[0], isSent: false, sentAt: null })
      .where(eq(importantDayReminders.id, r.id));
  }
}