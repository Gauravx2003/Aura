import { db } from '../../../db/index.js';
import { habitMoodStats, habits, userGoals, dailyLogs, logHabits } from '../../../db/schema';
import { eq, and, gte, lte, isNull, count } from 'drizzle-orm';
import type { GoalSuggestionPayload, UserHabitContext, ExistingGoalContext, MoodWindowContext } from '../../../types/goalSuggestionsTypes.js';

export const MIN_LOGGED_DAYS = 3;

export async function buildGoalSuggestionPayload(
  userId: string,
  windowDays: number = 14,
): Promise<GoalSuggestionPayload | null> {
  const today = new Date();
  const windowStart = new Date(today);
  windowStart.setDate(today.getDate() - windowDays);

  const windowStartStr = windowStart.toISOString().split('T')[0];
  const todayStr = today.toISOString().split('T')[0];

  // 1. Fetch Mood Context
  const logs = await db
    .select({ logDate: dailyLogs.logDate, moodScore: dailyLogs.moodScore, id: dailyLogs.id })
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, userId), gte(dailyLogs.logDate, windowStartStr), lte(dailyLogs.logDate, todayStr), isNull(dailyLogs.deletedAt)));

  if (logs.length < MIN_LOGGED_DAYS) return null;

  const scores = logs.map(l => Number(l.moodScore));
  const avgMood = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance = scores.reduce((s, x) => s + Math.pow(x - avgMood, 2), 0) / scores.length;
  const stddev = Math.sqrt(variance);
  const pctGoodOrRad = (scores.filter(s => s >= 4).length / scores.length) * 100;

  const badDayLogIds = logs.filter(l => Number(l.moodScore) <= 2).map(l => l.id);
  const goodDayLogIds = logs.filter(l => Number(l.moodScore) >= 4).map(l => l.id);

  const [badDayHabitCounts, goodDayHabitCounts] = await Promise.all([
    badDayLogIds.length > 0 ? db.select({ habitId: logHabits.habitId, cnt: count() }).from(logHabits).where(and(...badDayLogIds.map(id => eq(logHabits.logId, id)))).groupBy(logHabits.habitId) : Promise.resolve([]),
    goodDayLogIds.length > 0 ? db.select({ habitId: logHabits.habitId, cnt: count() }).from(logHabits).where(and(...goodDayLogIds.map(id => eq(logHabits.logId, id)))).groupBy(logHabits.habitId) : Promise.resolve([]),
  ]);

  const habitsAbsentOnBadDays = badDayHabitCounts.filter(h => badDayLogIds.length > 0 && (Number(h.cnt) / badDayLogIds.length) < 0.2).map(h => h.habitId);
  const habitsPresentOnGoodDays = goodDayHabitCounts.filter(h => goodDayLogIds.length > 0 && (Number(h.cnt) / goodDayLogIds.length) > 0.6).map(h => h.habitId);

  const moodContext: MoodWindowContext = {
    windowDays, avgMoodScore: avgMood, stddevMood: stddev, totalLoggedDays: logs.length, pctGoodOrRad, habitsAbsentOnBadDays, habitsPresentOnGoodDays,
  };

  // 2. Fetch Habit Stats
  const rawHabitStats = await db
    .select({
      habitId: habitMoodStats.habitId, habitName: habits.name, habitIcon: habits.icon,
      totalOccurrences: habitMoodStats.totalOccurrences, pctGoodOrRad: habitMoodStats.pctGoodOrRad,
      avgMoodScore: habitMoodStats.avgMoodScore, stddevMood: habitMoodStats.stddevMood,
    })
    .from(habitMoodStats).innerJoin(habits, eq(habitMoodStats.habitId, habits.id))
    .where(and(eq(habitMoodStats.userId, userId), gte(habitMoodStats.windowStart, windowStartStr), lte(habitMoodStats.windowEnd, todayStr)))
    .orderBy(habitMoodStats.computedAt);

  const habitMap = new Map<string, typeof rawHabitStats[0]>();
  for (const row of rawHabitStats) habitMap.set(row.habitId, row);

  const habitStats: UserHabitContext[] = [...habitMap.values()].filter(h => h.totalOccurrences > 0).map(h => ({
    habitId: h.habitId, habitName: h.habitName, habitIcon: h.habitIcon, totalOccurrences: h.totalOccurrences,
    pctGoodOrRad: Number(h.pctGoodOrRad ?? 0), avgMoodScore: Number(h.avgMoodScore ?? 0), stddevMood: Number(h.stddevMood ?? 0),
    consistencyPct: (h.totalOccurrences / windowDays) * 100,
  }));

  // 3. Goals Logic (Matched to your index.ts quantitative schema)
  const goals = await db.select().from(userGoals).where(and(eq(userGoals.userId, userId), eq(userGoals.status, 'active')));
  
  const existingGoals: ExistingGoalContext[] = goals.map(g => {
    const pct = g.targetValue > 0 ? (g.currentValue / g.targetValue) * 100 : 0;
    return {
      goalId: g.id, title: g.title, unit: g.unit, targetValue: g.targetValue,
      progressPct: Math.min(pct, 100), status: g.status,
    };
  });

  return { userId, windowDays, moodContext, habitStats, existingGoals, existingGoalTitles: existingGoals.map(g => g.title) };
}