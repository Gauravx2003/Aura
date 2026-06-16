import { db } from '../../db';
import { aiMoodInsights } from '../../db/schema';
import { eq, and, gte, desc } from 'drizzle-orm';
import { buildInsightPayload }  from './gemini/dataCollector';
import { callGeminiForInsight} from './gemini/geminiCaller';
import type { StoredCorrelationMetrics } from '../../types/insightsType';

const MODEL = 'gemini-3.5-flash';

// How long before we're willing to regenerate an insight for the same user.
// Prevents hammering the API if the cron fires twice or the user requests manually.
const REGEN_COOLDOWN_HOURS = 20;

// ---------------------------------------------------------------------------
// Check if a fresh enough insight already exists — avoid redundant API calls
// ---------------------------------------------------------------------------
async function hasRecentInsight(userId: string): Promise<boolean> {
  const cutoff = new Date();
  cutoff.setHours(cutoff.getHours() - REGEN_COOLDOWN_HOURS);

  const [existing] = await db
    .select({ id: aiMoodInsights.id })
    .from(aiMoodInsights)
    .where(
      and(
        eq(aiMoodInsights.userId, userId),
        gte(aiMoodInsights.generatedAt, cutoff),
      )
    )
    .limit(1);

  return !!existing;
}

// ---------------------------------------------------------------------------
// generateInsightForUser
// The single entry point used by both the cron job and the on-demand API.
// Returns the saved insight row or null if there was insufficient data.
// ---------------------------------------------------------------------------
export async function generateInsightForUser(
  userId:      string,
  windowDays:  number = 7,
  triggerType: 'weekly_cron' | 'on_demand' | 'threshold_alert' = 'weekly_cron',
  force:       boolean = false,
): Promise<{ id: string; insightText: string } | null> {

  // Skip if a recent insight exists (unless forced)
  if (!force && await hasRecentInsight(userId)) {
    console.log(`[insight] Skipping ${userId} — fresh insight already exists`);
    return null;
  }

  // Step 1: collect privacy-safe payload from DB
  console.log(`[insight] Building payload for ${userId} (${windowDays}d window)...`);
  const payload = await buildInsightPayload(userId, windowDays);

  if (!payload) {
    console.log(`[insight] Insufficient data for ${userId} — skipping`);
    return null;
  }

  // Step 2: call Claude and validate response
  console.log(`[insight] Calling Claude for ${userId}...`);
  const insight = await callGeminiForInsight(payload);

  // Step 3: build the JSONB metrics blob to store alongside the text
  const metrics: StoredCorrelationMetrics = {
    windowDays:       payload.windowDays,
    avgMoodScore:     payload.avgMoodScore,
    stddevMood:       payload.stddevMood,
    moodDistribution: payload.moodDistribution,
    topHabitId:       payload.signals.topHabit?.habitId ?? null,
    topHabitPct:      payload.signals.topHabit?.pctGoodOrRad ?? null,
    moodTrend:        insight.moodTrend,
    highlights:       insight.highlights,
    suggestions:      insight.suggestions,
    generatedBy:      MODEL,
    // Audit: list which payload fields were included — useful for debugging
    dataSentFields: [
      'windowDays', 'totalLoggedDays', 'avgMoodScore', 'stddevMood',
      'moodDistribution', 'currentStreak', 'habitStats', 'goalStats', 'signals',
    ],
  };

  // Step 4: persist to ai_mood_insights
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 14); // insight stays valid for 2 weeks

  const [saved] = await db
    .insert(aiMoodInsights)
    .values({
      userId,
      insightText:        insight.summary,
      correlationMetrics: metrics,
      triggerType,
      expiresAt,
    })
    .returning({ id: aiMoodInsights.id, insightText: aiMoodInsights.insightText });

  console.log(`[insight] Saved insight ${saved.id} for ${userId}`);
  return saved;
}

// ---------------------------------------------------------------------------
// getLatestInsight — used by the Flutter app to display the most recent report
// Returns the full JSONB metrics so the app can render highlight chips + cards
// ---------------------------------------------------------------------------
export async function getLatestInsight(userId: string) {
  
  console.log("User id is: ", userId);

  const [row] = await db
    .select()
    .from(aiMoodInsights)
    .where(eq(aiMoodInsights.userId, userId))
    .orderBy(desc(aiMoodInsights.generatedAt))
    .limit(1);

    console.log('Insight',row);

  return row ?? null;
}