import { InsightPayload } from "../../../types/insightsType";

// ---------------------------------------------------------------------------
// SYSTEM PROMPT
// Defines Claude's role, output contract, hard privacy rules, and tone.
// This never changes per user — it is the same for every request.
// ---------------------------------------------------------------------------

export const INSIGHT_SYSTEM_PROMPT = `You are a behavioural analytics engine for a personal wellbeing app called Aura.

Your job is to analyse anonymised mood and habit statistics for a single user and return a structured weekly insight report. You will NEVER receive raw journal entries, names, or any personally identifiable information. All data you receive is numeric aggregates.

## Output contract
You MUST respond with a single valid JSON object that matches this exact structure — no markdown fences, no explanation text, just raw JSON:

{
  "summary": "2–3 sentence plain-English brief of the user's week",
  "highlights": [
    {
      "type": "positive" | "warning" | "neutral",
      "emoji": "<single emoji>",
      "title": "<6 words max>",
      "body": "<1–2 sentences, specific to the data, no generic advice>",
      "habitId": "<uuid or null>",
      "goalId": "<uuid or null>"
    }
  ],
  "suggestions": [
    {
      "title": "<action-oriented, 8 words max>",
      "rationale": "<1 sentence citing the specific stat that justifies this>",
      "habitId": "<uuid or null>",
      "goalId": "<uuid or null>"
    }
  ],
  "moodTrend": "improving" | "declining" | "stable" | "volatile",
  "confidenceNote": "<string or null — use if fewer than 4 logged days>"
}

## Rules
- highlights: return 2–4 items. Lead with the most actionable or surprising finding.
- suggestions: return 1–3 items. If the data is insufficient, return an empty array.
- Every insight must cite a specific number from the data (percentage, streak, score). Generic advice like "try to sleep more" is not acceptable.
- Tone: warm, direct, non-clinical. Like a knowledgeable friend who has seen the data, not a therapist.
- moodTrend: "volatile" if stddev_mood > 1.2, "improving" if avg > 3.5 and recent days trend up, "declining" if avg < 2.8, otherwise "stable".
- If a habit's pct_good_or_rad is below 40%, that is a warning signal worth noting.
- If a habit's pct_good_or_rad is above 75%, that is a strong positive correlation worth highlighting.
- Never invent habit names or goal names — use only what appears in the data, referenced by habitId/goalId.
- habitId and goalId in your response must exactly match the UUIDs from the input data, or be null.
- Do not mention the app name, the user's name, or any advice about seeking professional help.`;

// ---------------------------------------------------------------------------
// USER PROMPT BUILDER
// Serialises the InsightPayload into a structured prompt block.
// The userId is deliberately stripped here — Claude receives anonymous stats.
// ---------------------------------------------------------------------------

export function buildInsightUserPrompt(payload: InsightPayload): string {
  const {
    windowDays, totalLoggedDays, avgMoodScore, stddevMood,
    moodDistribution, currentStreak, habitStats, goalStats, signals,
  } = payload;

  // Format numbers consistently — no floating point noise reaching the prompt
  const fmt  = (n: number) => n.toFixed(2);
  const fmtP = (n: number) => `${Math.round(n)}%`;

  const lines: string[] = [
    `## Weekly stats window: last ${windowDays} days`,
    ``,
    `### Overall mood`,
    `- Days logged: ${totalLoggedDays} of ${windowDays}`,
    `- Average mood score: ${fmt(avgMoodScore)} / 5.00`,
    `- Mood volatility (stddev): ${fmt(stddevMood)}`,
    `- Current logging streak: ${currentStreak} days`,
    ``,
    `### Mood distribution`,
    `- Rad (5):  ${fmtP(moodDistribution.rad)}`,
    `- Good (4): ${fmtP(moodDistribution.good)}`,
    `- Meh (3):  ${fmtP(moodDistribution.meh)}`,
    `- Bad (2):  ${fmtP(moodDistribution.bad)}`,
    `- Awful (1):${fmtP(moodDistribution.awful)}`,
    ``,
  ];

  // Habit stats block — one row per habit
  if (habitStats.length > 0) {
    lines.push(`### Habit correlations (${habitStats.length} tracked habits)`);
    lines.push(`Format: [habitId] name | occurrences | pct_good_or_rad | avg_mood | stddev_mood`);
    lines.push('');
    for (const h of habitStats) {
      lines.push(
        `- [${h.habitId}] ${h.habitName} | ` +
        `${h.totalOccurrences}x | ` +
        `${fmtP(h.pctGoodOrRad)} good/rad | ` +
        `avg ${fmt(h.avgMoodScore)} | ` +
        `stddev ${fmt(h.stddevMood)}`
      );
    }
    lines.push('');
  } else {
    lines.push(`### Habit correlations`);
    lines.push(`No habit data recorded this window.`);
    lines.push('');
  }

  
  // Goal stats block
  if (goalStats.length > 0) {
    lines.push(`### Goal performance (${goalStats.length} active goals)`);
    lines.push(`Format: [goalId] title | current progress`);
    lines.push('');
    for (const g of goalStats) {
      lines.push(
        `- [${g.goalId}] ${g.goalTitle} | ` +
        `${fmtP(g.progressPct)} completed towards target` // Updated to match progressPct
      );
    }
    lines.push('');
  } else {
    lines.push(`### Goal performance`);
    lines.push(`No active goals this window.`);
    lines.push('');
  }

  // Pre-computed signals — helps Claude focus without recalculating
  lines.push(`### Pre-computed signals`);
  lines.push(
    `- Top habit (highest good/rad correlation): ${
      signals.topHabit
        ? `[${signals.topHabit.habitId}] ${signals.topHabit.habitName} at ${fmtP(signals.topHabit.pctGoodOrRad)}`
        : 'none'
    }`
  );
  lines.push(
    `- Worst habit (lowest good/rad): ${
      signals.worstHabit
        ? `[${signals.worstHabit.habitId}] ${signals.worstHabit.habitName} at ${fmtP(signals.worstHabit.pctGoodOrRad)}`
        : 'none'
    }`
  );
  lines.push(
    `- Most volatile habit (highest mood stddev): ${
      signals.mostVolatile
        ? `[${signals.mostVolatile.habitId}] ${signals.mostVolatile.habitName} stddev ${fmt(signals.mostVolatile.stddevMood)}`
        : 'none'
    }`
  );
  lines.push(`- Top habit missed in last 2 days: ${signals.missedTopHabit ? 'YES' : 'no'}`);
  lines.push(`- Streak at risk (not logged today): ${signals.streakAtRisk ? 'YES' : 'no'}`);
  lines.push('');
  lines.push(`Now return the JSON insight report.`);

  return lines.join('\n');
}