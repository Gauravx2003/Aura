import type { GoalSuggestionPayload } from '../../../types/goalSuggestionsTypes'

export const GOAL_SUGGESTION_SYSTEM_PROMPT = `You are a precision behavioural analytics engine for a personal wellbeing app called Aura.

Your job is to analyse anonymised mood and habit statistics and return 2–4 personalised goal suggestions.

## Output contract
Respond with ONLY a valid JSON object. Exactly this structure:

{
  "suggestions": [
    {
      "title":             "<action-oriented phrase, ≤ 60 chars>",
      "description":       "<1–2 sentences explaining what the goal is and why>",
      "targetValue":       <integer — the numeric milestone, e.g. 5>,
      "unit":              "<one of: days | minutes | hours | times | sessions>",
      "rationale":         "<exactly 1 sentence citing the specific stat that justifies this>",
      "confidenceScore":   <float 0.0–1.0>,
      "linkedHabitId":     "<UUID from the input data, or null>",
      "category":          "<one of: consistency | improvement | recovery | new_habit>"
    }
  ],
  "analysisNote": "<1–2 sentence summary of the key pattern you found in the data>",
  "dataQuality":  "<one of: strong | moderate | weak>"
}

## Suggestion rules
- Every rationale MUST cite a specific number from the input data. "Exercise was present on 80% of your good-mood days" is acceptable.
- title must be action-oriented: "Meditate 5 times a week".
- targetValue and unit must make sense together: (5, days), (30, minutes), (8, hours), (3, times), (4, sessions).
- linkedHabitId must be an exact UUID from the input data, or null. Do not invent UUIDs.
- Do not suggest a goal that duplicates an existing goal title (provided in the input).
- confidenceScore: 0.8–1.0 if the habit appeared 5+ times with pct_good_or_rad > 70%. Below 0.5 only for new_habit suggestions.

## dataQuality rules
- strong:   ≥ 10 logged days AND ≥ 2 habits tracked
- moderate: 5–9 logged days OR only 1 habit tracked
- weak:     < 5 logged days

## Hard limits
- Never mention app names, user names, or professional advice.
- Never fabricate data or suggest things not supported by the provided stats.`;

export function buildGoalSuggestionPrompt(payload: Omit<GoalSuggestionPayload, 'userId'>): string {
  const { windowDays, moodContext, habitStats, existingGoals, existingGoalTitles } = payload;
  const fmt  = (n: number) => n.toFixed(2);
  const fmtP = (n: number) => `${Math.round(n)}%`;

  const lines: string[] = [
    `## User data window: last ${windowDays} days`,
    ``,
    `### Mood overview`,
    `- Days logged: ${moodContext.totalLoggedDays} / ${windowDays}`,
    `- Average mood: ${fmt(moodContext.avgMoodScore)} / 5.00`,
    `- % days with good/rad mood (score ≥ 4): ${fmtP(moodContext.pctGoodOrRad)}`,
    ``,
  ];

  if (moodContext.habitsAbsentOnBadDays.length > 0) {
    const names = moodContext.habitsAbsentOnBadDays.map(id => habitStats.find(h => h.habitId === id)?.habitName ?? id).join(', ');
    lines.push(`- Habits notably ABSENT on bad mood days: ${names}`);
  }

  if (moodContext.habitsPresentOnGoodDays.length > 0) {
    const names = moodContext.habitsPresentOnGoodDays.map(id => habitStats.find(h => h.habitId === id)?.habitName ?? id).join(', ');
    lines.push(`- Habits notably PRESENT on good mood days: ${names}`);
  }

  lines.push('');

  if (habitStats.length > 0) {
    lines.push(`### Habit statistics`);
    lines.push(`Format: [habitId] name | occurrences | consistency | pct_good_or_rad | avg_mood`);
    const sorted = [...habitStats].sort((a, b) => b.pctGoodOrRad - a.pctGoodOrRad);
    for (const h of sorted) {
      lines.push(`- [${h.habitId}] ${h.habitName} | ${h.totalOccurrences}x | ${fmtP(h.consistencyPct)} | ${fmtP(h.pctGoodOrRad)} | avg: ${fmt(h.avgMoodScore)}`);
    }
  } else {
    lines.push(`### Habit statistics\nNo habit data recorded this window. Suggest new_habit category goals only.`);
  }

  lines.push('');

  if (existingGoals.length > 0) {
    lines.push(`### Existing active goals (DO NOT duplicate these)`);
    lines.push(`Format: [goalId] title | target | progress %`);
    for (const g of existingGoals) {
      lines.push(`- [${g.goalId}] "${g.title}" | target: ${g.targetValue} ${g.unit} | progress: ${fmtP(g.progressPct)}`);
    }
    lines.push(`\nExisting goal titles to avoid duplicating:`);
    existingGoalTitles.forEach(t => lines.push(`  - "${t}"`));
  } else {
    lines.push(`### Existing goals\nNo existing goals.`);
  }

  lines.push(`\nNow return the JSON goal suggestions.`);
  return lines.join('\n');
}