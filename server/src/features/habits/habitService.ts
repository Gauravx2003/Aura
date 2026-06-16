import { db } from '../../db/index.js';
import { habits } from '../../db/schema/index.js';
import { eq, or, and } from 'drizzle-orm';

export class HabitService {
  static async getHabitsForUser(userId: string) {
    return await db
      .select()
      .from(habits)
      .where(
        and(
          eq(habits.isActive, true),
          or(
            eq(habits.isSystemDefault, true),
            eq(habits.userId, userId)
          )
        )
      );
  }
}
