import { z } from 'zod';

const LABEL_CATEGORIES = [
  'birthday', 'anniversary', 'family', 'relationship',
  'friendship', 'work', 'health', 'travel', 'achievement',
  'memorial', 'custom','education'
] as const;

const REMINDER_OFFSETS = [
  'on_day', 'one_day', 'three_days', 'one_week', 'two_weeks', 'one_month',
] as const;

const baseImportantDaySchema = z.object({
  title: z
    .string()
    .min(1, 'Title cannot be empty')
    .max(150, 'Title too long'),

  labelCategory: z.enum(LABEL_CATEGORIES),

  customLabel: z
    .string()
    .max(100, 'Custom label too long')
    .optional(),

  notes: z
    .string()
    .max(5000, 'Notes too long')
    .optional(),

  eventDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),

  isRecurring: z.boolean().default(false),

  reminderOffsets: z
    .array(z.enum(REMINDER_OFFSETS))
    .max(4, 'Maximum 4 reminders per event')
    .default([]),
});

export const createImportantDaySchema = baseImportantDaySchema.refine(
  (data) => data.labelCategory !== 'custom' || !!data.customLabel?.trim(),
  { message: 'customLabel is required when labelCategory is "custom"', path: ['customLabel'] },
);

export const updateImportantDaySchema = baseImportantDaySchema.partial();

export const addAttachmentSchema = z.object({
  caption: z.string().max(255).optional(),
});

export const listImportantDaysSchema = z.object({
  upcoming: z.coerce.boolean().optional().default(false),
  limit:    z.coerce.number().int().min(1).max(100).optional().default(20),
  offset:   z.coerce.number().int().min(0).optional().default(0),
});

export type CreateImportantDayDTO = z.infer<typeof createImportantDaySchema>;
export type UpdateImportantDayDTO = z.infer<typeof updateImportantDaySchema>;