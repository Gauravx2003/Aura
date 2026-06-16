import { db } from '../../db/index.js';
import { userGoals, logGoals } from '../../db/schema/index.js';
import { eq, and, sql } from 'drizzle-orm';
import { z } from 'zod';

// Zod contracts for validation
// 1. Update the schema validation block
export const createGoalSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters long'),
  description: z.string().optional().default(''), // Defaults to empty string if missing
  targetValue: z.number().positive('Target value must be greater than 0'),
  unit: z.string().default('days'),
  targetDate: z.string().optional().default(''), // Forces undefined properties to resolve to an empty string ''
});

export const logProgressSchema = z.object({
  value: z.number().positive('Progress value must be greater than 0'),
  notes: z.string().optional(),
});

type CreateGoalInput = z.infer<typeof createGoalSchema>;
type LogProgressInput = z.infer<typeof logProgressSchema>;

export class GoalService {
  /**
   * Instantiates a fresh tracking goal for a user
   */
  static async createGoal(userId: string, input: any) {
    
    // 2. Build a clean, typed evaluation parameter
    const targetDateValue = 
      input.targetDate && input.targetDate.trim() !== ''
        ? new Date(input.targetDate)
        : null;

    const [newGoal] = await db.insert(userGoals).values({
      userId,
      title: input.title,
      description: input.description || null,
      targetValue: input.targetValue,
      currentValue: 0,
      unit: input.unit,
      // 3. FIX: If targetDateValue is null, use Drizzle's sql`null` token to force a real database NULL value primitive
      targetDate: targetDateValue ? targetDateValue : sql`NULL`, 
    }).returning();

    return newGoal;
  }

  /**
   * Logs an incremental update and recalculates current progression atomically
   */
  static async progressGoal(userId: string, goalId: string, input: LogProgressInput) {
    return await db.transaction(async (tx) => {
      // 1. Verify goal ownership and existence
      const [goal] = await tx.select().from(userGoals).where(and(eq(userGoals.id, goalId), eq(userGoals.userId, userId)));
      if (!goal) {
        throw new Error('NOT_FOUND: Tracking goal not found or access denied.');
      }

      // 2. Log the progress milestone entry
      await tx.insert(logGoals).values({
        goalId,
        value: input.value,
        notes: input.notes,
      });

      // 3. Atomically update the aggregated baseline inside the main record
      const updatedCurrentValue = Number(goal.currentValue) + input.value;
      const isCompleted = updatedCurrentValue >= Number(goal.targetValue);

      const [updatedGoal] = await tx.update(userGoals)
        .set({
          currentValue: Number(updatedCurrentValue),
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date(),
        })
        .where(eq(userGoals.id, goalId))
        .returning();

      return updatedGoal;
    });
  }

  /**
   * Fetches all active goals for a specific user profile
   */
  static async getUserGoals(userId: string) {
    return await db.select().from(userGoals).where(eq(userGoals.userId, userId));
  }
}