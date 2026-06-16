import { db } from '../../db/index.js';
import { dailyLogs, logHabits, userAttachments, habits, moodLogStreaks } from '../../db/schema/index.js';
import { CryptoUtils } from '../../utils/crypto.js';
import { z } from 'zod';
import { eq, and, desc, gte, lte } from 'drizzle-orm';

// Validation contract for logging a day
export const createEntrySchema = z.object({
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be formatted as YYYY-MM-DD'),
  moodScore: z.string().transform((val) => parseInt(val, 10)).pipe(z.number().min(1).max(5)),
  notes: z.string().optional(),
  habitIds: z.string().optional().transform((val) => val ? val.split(',') : []), // Comes as a comma-separated string from multipart/form-data
});

type EntryInput = z.infer<typeof createEntrySchema>;

export class EntryService {
  static async logDailyMetrics(userId: string, input: EntryInput, uploadedFilePath?: string) {
    // Run the entire multi-table sequence inside a secure ACID transaction block
    return await db.transaction(async (tx) => {
      
      // 1. Encrypt personal notes field if it exists
      const notesEncrypted = input.notes ? CryptoUtils.encrypt(input.notes) : null;

      // 2. Persist primary daily log metrics
      const [newLog] = await tx.insert(dailyLogs).values({
        userId,
        logDate: input.logDate,
        moodScore: input.moodScore,
        notesEncrypted,
      }).returning();

      // 3. Link checked lifestyle habits through the bridge mapping table
      if (input.habitIds && input.habitIds.length > 0) {
        const habitInsertValues = input.habitIds.map((habitId) => ({
          logId: newLog.id,
          habitId: habitId.trim(),
        }));
        await tx.insert(logHabits).values(habitInsertValues);
      }

      // 4. Attach media cloud URLs if an image file was uploaded
      if (uploadedFilePath) {
        await tx.insert(userAttachments).values({
          logId: newLog.id,
          filePath: uploadedFilePath,
        });
      }

      return newLog;
    });
  }

  static async getEntries(userId: string, year: number, month: number) {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextMonthYear = month === 12 ? year + 1 : year;
    const endDate = `${nextMonthYear}-${String(nextMonth).padStart(2, '0')}-01`;

    const logs = await db
      .select()
      .from(dailyLogs)
      .where(
        and(
          eq(dailyLogs.userId, userId),
          gte(dailyLogs.logDate, startDate),
          lte(dailyLogs.logDate, endDate) // Will actually fetch up to the end of the month if we use < endDate
        )
      )
      .orderBy(desc(dailyLogs.logDate));

    // Fetch habits for each log
    // A bit inefficient to do it in a loop, but fine for a single month's logs.
    const logsWithDetails = await Promise.all(
      logs.map(async (log) => {
        const logHabitsData = await db
          .select({ habitName: habits.name, habitIcon: habits.icon })
          .from(logHabits)
          .innerJoin(habits, eq(logHabits.habitId, habits.id))
          .where(eq(logHabits.logId, log.id));

        const attachments = await db
          .select({ filePath: userAttachments.filePath })
          .from(userAttachments)
          .where(eq(userAttachments.logId, log.id));

        const notes = log.notesEncrypted ? CryptoUtils.decrypt(log.notesEncrypted) : null;

        return {
          ...log,
          notes,
          habits: logHabitsData,
          attachments,
        };
      })
    );
    
    // Also fetch the current streak
    const [streak] = await db
      .select()
      .from(moodLogStreaks)
      .where(eq(moodLogStreaks.userId, userId));

    return {
      logs: logsWithDetails,
      streak: streak || null,
    };
  }
}