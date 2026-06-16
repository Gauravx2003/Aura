// ─────────────────────────────────────────────────────────────────────────────
// Insight Engine — Shared Types
// Everything that crosses a boundary (DB → service → Claude → DB) is typed here.
// ─────────────────────────────────────────────────────────────────────────────

// ---------------------------------------------------------------------------
// 1.  What we pull from the DB and pass to the prompt builder
//     NOTE: zero raw journal text ever appears here — privacy guarantee
// ---------------------------------------------------------------------------

export interface HabitStatRow {
  habitId:          string;
  habitName:        string;
  habitIcon:        string;
  totalOccurrences: number;
  pctGoodOrRad:     number;   // 0–100, % of co-occurring logs with mood >= 4
  avgMoodScore:     number;   // 1.00–5.00
  stddevMood:       number;   // mood volatility when this habit is present
}

export interface GoalStatRow {
  goalId:        string;
  goalTitle:     string;
  progressPct:   number;   // completions / days in window * 100
}

export interface MoodDistribution {
  rad:      number;   // % of days with score 5
  good:     number;   // % of days with score 4
  meh:      number;   // % of days with score 3
  bad:      number;   // % of days with score 2
  awful:    number;   // % of days with score 1
}

/** The full privacy-safe payload we build from DB data before calling Claude */
export interface InsightPayload {
  userId:            string;  // stripped before sending to Claude
  windowDays:        number;  // 7 (weekly) or 30 (monthly)
  totalLoggedDays:   number;
  avgMoodScore:      number;
  stddevMood:        number;  // overall mood volatility for the window
  moodDistribution:  MoodDistribution;
  currentStreak:     number;
  habitStats:        HabitStatRow[];
  goalStats:         GoalStatRow[];
  // Derived signals computed before the prompt — lets the prompt stay simpler
  signals: {
    topHabit:        HabitStatRow | null;   // highest pct_good_or_rad
    worstHabit:      HabitStatRow | null;   // lowest pct_good_or_rad (if tracked)
    mostVolatile:    HabitStatRow | null;   // highest stddev_mood
    missedTopHabit:  boolean;               // top habit missed in last 2 days
    streakAtRisk:    boolean;               // streak > 0 but no log yet today
  };
}

// ---------------------------------------------------------------------------
// 2.  The structured JSON response we expect back from Claude
//     Validated with Zod before touching the DB — never trust raw LLM output
// ---------------------------------------------------------------------------

export interface InsightHighlight {
  type:    'positive' | 'warning' | 'neutral';
  emoji:   string;          // single emoji for the Flutter chip UI
  title:   string;          // ≤ 6 words
  body:    string;          // 1–2 sentences, plain English, no markdown
  habitId: string | null;   // links the insight to a specific habit (or null)
  goalId:  string | null;   // links the insight to a specific goal (or null)
}

export interface InsightSuggestion {
  title:     string;   // ≤ 8 words, action-oriented
  rationale: string;   // 1 sentence explaining the data behind it
  habitId:   string | null;
  goalId:    string | null;
}

/** Full structured response Claude must return */
export interface ClaudeInsightResponse {
  summary:       string;               // 2–3 sentence weekly brief
  highlights:    InsightHighlight[];   // 2–4 key observations
  suggestions:   InsightSuggestion[];  // 1–3 actionable suggestions
  moodTrend:     'improving' | 'declining' | 'stable' | 'volatile';
  confidenceNote: string | null;       // e.g. "Based on only 3 logged days" if sparse
}

// ---------------------------------------------------------------------------
// 3.  What gets written to ai_mood_insights.correlation_metrics (JSONB)
// ---------------------------------------------------------------------------

/** Stored alongside the insight text so the Flutter UI can render rich cards */
export interface StoredCorrelationMetrics {
  windowDays:       number;
  avgMoodScore:     number;
  stddevMood:       number;
  moodDistribution: MoodDistribution;
  topHabitId:       string | null;
  topHabitPct:      number | null;
  moodTrend:        string;
  highlights:       InsightHighlight[];
  suggestions:      InsightSuggestion[];
  generatedBy:      string;   // model string e.g. 'claude-sonnet-4-6'
  dataSentFields:   string[]; // audit log of what payload fields were used
}