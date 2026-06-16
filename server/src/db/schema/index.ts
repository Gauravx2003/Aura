import { 
  pgTable, 
  uuid, 
  varchar, 
  text, 
  integer, 
  boolean, 
  date, 
  time, 
  timestamp, 
  jsonb, 
  numeric, 
  unique, 
  index, 
  pgEnum
} from 'drizzle-orm/pg-core';
import { sql, relations } from 'drizzle-orm';
import {z} from 'zod';

// Predefined label categories — user can also type a custom one (stored as-is)
export const importantDayLabelEnum = pgEnum('important_day_label', [
  'birthday',
  'anniversary',
  'family',
  'relationship',
  'friendship',
  'work',
  'health',
  'travel',
  'achievement',
  'memorial',
  'custom',
  'education',
]);
 
// How far before the day the reminder fires
export const reminderOffsetEnum = pgEnum('reminder_offset', [
  'on_day',         // 0 days before
  'one_day',        // 1 day before
  'three_days',     // 3 days before
  'one_week',       // 7 days before
  'two_weeks',      // 14 days before
  'one_month',      // 30 days before
]);

// ============================================================================
// DOMAIN 1: Identity & Authentication
// ============================================================================

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  authProvider: varchar('auth_provider', { length: 30 }).notNull().default('email'), 
  subscriptionTier: varchar('subscription_tier', { length: 20 }).notNull().default('free'), 
  pinHash: text('pin_hash'),
  biometricEnabled: boolean('biometric_enabled').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }), 
});

export const userPreferences = pgTable('user_preferences', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  iconTheme: varchar('icon_theme', { length: 50 }).default('default'), 
  reminderTime: time('reminder_time'), // User's local notification window [cite: 17, 18]
  timezone: varchar('timezone', { length: 60 }).notNull().default('UTC'), 
  notificationsOn: boolean('notifications_on').notNull().default(true), 
}, (table) => ({
  uqUserPrefs: unique('uq_user_prefs').on(table.userId),
}));


// ============================================================================
// DOMAIN 2: Core Logging & Mood Tracking
// ============================================================================

export const dailyLogs = pgTable('daily_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), 
  logDate: date('log_date').notNull(),
  moodScore: integer('mood_score').notNull(),
  notesEncrypted: text('notes_encrypted'), 
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }), // Safety soft delete [cite: 20]
}, (table) => ({
  uqUserDailyLog: unique('uq_user_daily_log').on(table.userId, table.logDate),
  idxLogsUserDate: index('idx_logs_user_date').on(table.userId, table.logDate),
  idxLogsActive: index('idx_logs_active').on(table.userId, table.logDate).where(sql`deleted_at IS NULL`), 
}));

export const moodLogStreaks = pgTable('mood_log_streaks', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  currentStreak: integer('current_streak').notNull().default(0),
  longestStreak: integer('longest_streak').notNull().default(0),
  lastLoggedDate: date('last_logged_date'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  uqStreakPerUser: unique('uq_streak_per_user').on(table.userId),
}));

export const importantDays = pgTable('important_days', {
  id:            uuid('id').primaryKey().defaultRandom(),
  userId:        uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
 
  // Label: one of the enum values OR free-text custom label
  labelCategory: importantDayLabelEnum('label_category').notNull().default('custom'),
  customLabel:   varchar('custom_label', { length: 100 }), // used when labelCategory = 'custom'
 
  title:         varchar('title', { length: 150 }).notNull(), // e.g. "Mom's 60th Birthday"
  notes:         text('notes'),                               // rich text / journal entry
  eventDate:     date('event_date').notNull(),                // the actual date of the event
  isRecurring:   boolean('is_recurring').notNull().default(false), // repeat yearly?
 
  createdAt:     timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt:     timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  deletedAt:     timestamp('deleted_at', { withTimezone: true }),
}, (table) => ({
  idxImportantDaysUser:     index('idx_important_days_user').on(table.userId),
  idxImportantDaysDate:     index('idx_important_days_date').on(table.userId, table.eventDate),
  idxImportantDaysActive:   index('idx_important_days_active').on(table.userId).where(
    // only index non-deleted rows for the feed query
    sql`${table.deletedAt} IS NULL`
  ),
}));
 
// ---------------------------------------------------------------------------
// important_day_attachments — images linked to an important day
// Separate from user_attachments (which is tied to daily_logs)
// ---------------------------------------------------------------------------
export const importantDayAttachments = pgTable('important_day_attachments', {
  id:              uuid('id').primaryKey().defaultRandom(),
  importantDayId:  uuid('important_day_id').notNull().references(() => importantDays.id, { onDelete: 'cascade' }),
 
  cloudinaryPublicId: varchar('cloudinary_public_id', { length: 255 }).notNull(), // for deletion/transforms
  fileUrl:            text('file_url').notNull(),         // full Cloudinary secure_url
  thumbnailUrl:       text('thumbnail_url'),              // Cloudinary w_200,c_fill transform URL
  caption:            varchar('caption', { length: 255 }),
  sortOrder:          integer('sort_order').notNull().default(0), // display ordering
 
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  idxAttachmentsDay: index('idx_imp_day_attachments').on(table.importantDayId),
}));
 
// ---------------------------------------------------------------------------
// important_day_reminders — one row per reminder per important day
// A user can set multiple reminders for the same day (e.g. 1 week + 1 day before)
// ---------------------------------------------------------------------------
export const importantDayReminders = pgTable('important_day_reminders', {
  id:             uuid('id').primaryKey().defaultRandom(),
  importantDayId: uuid('important_day_id').notNull().references(() => importantDays.id, { onDelete: 'cascade' }),
  userId:         uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
 
  offsetType:     reminderOffsetEnum('offset_type').notNull(),  // when to fire
  reminderDate:   date('reminder_date').notNull(),              // computed: eventDate - offset (or next recurrence - offset)
  isSent:         boolean('is_sent').notNull().default(false),  // toggled by cron after push sent
  sentAt:         timestamp('sent_at', { withTimezone: true }), // actual send timestamp
 
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  // Prevent duplicate offset for the same day
  uqReminderOffset: unique('uq_reminder_offset').on(table.importantDayId, table.offsetType),
  // Cron job query: fetch all unsent reminders due today or earlier
  idxRemindersDue:  index('idx_reminders_due').on(table.reminderDate, table.isSent),
  idxRemindersUser: index('idx_reminders_user').on(table.userId),
}));
 
export const importantDaysRelations = relations(importantDays, ({ many }) => ({
  attachments: many(importantDayAttachments),
  reminders: many(importantDayReminders),
}));

export const importantDayAttachmentsRelations = relations(importantDayAttachments, ({ one }) => ({
  importantDay: one(importantDays, {
    fields: [importantDayAttachments.importantDayId],
    references: [importantDays.id],
  }),
}));

export const importantDayRemindersRelations = relations(importantDayReminders, ({ one }) => ({
  importantDay: one(importantDays, {
    fields: [importantDayReminders.importantDayId],
    references: [importantDays.id],
  }),
}));


// ============================================================================
// DOMAIN 3: Goals, Habits & Pre-computed Cache
// ============================================================================

export const habits = pgTable('habits', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 50 }).notNull(),
  icon: varchar('icon', { length: 30 }).notNull(),
  isSystemDefault: boolean('is_system_default').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const logHabits = pgTable('log_habits', {
  logId: uuid('log_id').notNull().references(() => dailyLogs.id, { onDelete: 'cascade' }),
  habitId: uuid('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }),
}, (table) => ({
  pk: unique('log_habits_pkey').on(table.logId, table.habitId),
  idxLogHabitsHabit: index('idx_log_habits_habit').on(table.habitId),
}));

export const userGoals = pgTable('user_goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 100 }).notNull(),
  description: text('description'), // <--- CRUCIAL: Make sure this exact line is present!
  targetValue: integer('target_value').notNull(),
  currentValue: integer('current_value').default(0).notNull(),
  unit: varchar('unit', { length: 30 }).default('days').notNull(),
  status: varchar('status', { length: 20 }).default('active').notNull(),
  targetDate: timestamp('target_date', { withTimezone: true }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const logGoals = pgTable('log_goals', {
  id: uuid('id').primaryKey().defaultRandom(),
  goalId: uuid('goal_id').notNull().references(() => userGoals.id, { onDelete: 'cascade' }),
  value: integer('value').notNull(), // Stores the numeric milestone progress value
  notes: text('notes'),              // Optional notes for this specific progress entry
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// "Often Together" Widget cache engine [cite: 38, 39]
export const habitMoodStats = pgTable('habit_mood_stats', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), 
  habitId: uuid('habit_id').notNull().references(() => habits.id, { onDelete: 'cascade' }), 
  windowStart: date('window_start').notNull(), 
  windowEnd: date('window_end').notNull(), 
  totalOccurrences: integer('total_occurrences').notNull().default(0), 
  pctGoodOrRad: numeric('pct_good_or_rad', { precision: 5, scale: 2 }), 
  avgMoodScore: numeric('avg_mood_score', { precision: 4, scale: 2 }), 
  stddevMood: numeric('stddev_mood', { precision: 4, scale: 2 }), 
  computedAt: timestamp('computed_at', { withTimezone: true }).defaultNow().notNull(), 
}, (table) => ({
  uqHabitStatWindow: unique('uq_habit_stat_window').on(table.userId, table.habitId, table.windowStart, table.windowEnd),
  idxHabitStatsUser: index('idx_habit_stats_user').on(table.userId, table.computedAt),
}));


// ============================================================================
// DOMAIN 4: Media, Attachments & AI Insights
// ============================================================================

export const userAttachments = pgTable('user_attachments', {
  id: uuid('id').primaryKey().defaultRandom(),
  logId: uuid('log_id').notNull().references(() => dailyLogs.id, { onDelete: 'cascade' }), 
  filePath: text('file_path').notNull(), // Cloudinary media storage link 
  caption: varchar('caption', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  idxAttachmentsLog: index('idx_attachments_log').on(table.logId), 
}));

export const aiMoodInsights = pgTable('ai_mood_insights', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }), // 
  insightText: text('insight_text').notNull(), // 
  correlationMetrics: jsonb('correlation_metrics').notNull(), // 
  triggerType: varchar('trigger_type', { length: 30 }).notNull().default('weekly_cron'), // 
  generatedAt: timestamp('generated_at', { withTimezone: true }).defaultNow().notNull(), // 
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(), // 
}, (table) => ({
  idxAiInsightsUser: index('idx_ai_insights_user').on(table.userId, table.generatedAt), // Handles fast sort queries [cite: 53]
}));

// ---------------------------------------------------------------------------
// Mirrors the AI Insight Response — every field the LLM returns is validated 
// here before it touches the DB. If the model hallucinates an extra field 
// or omits one, we catch it here, not at render time in Flutter.
// ---------------------------------------------------------------------------

const InsightHighlightSchema = z.object({
  type:    z.enum(['positive', 'warning', 'neutral']),
  emoji:   z.string().max(4),       // allow multi-byte emoji like 🧠
  title:   z.string().min(1).max(60),
  body:    z.string().min(10).max(300),
  habitId: z.string().uuid().nullable(),
  goalId:  z.string().uuid().nullable(),
});

const InsightSuggestionSchema = z.object({
  title:     z.string().min(1).max(80),
  rationale: z.string().min(10).max(250),
  habitId:   z.string().uuid().nullable(),
  goalId:    z.string().uuid().nullable(),
});

// Renamed from ClaudeInsightResponseSchema to be model-agnostic
export const InsightResponseSchema = z.object({
  summary:        z.string().min(20).max(500),
  highlights:     z.array(InsightHighlightSchema).min(1).max(4),
  suggestions:    z.array(InsightSuggestionSchema).min(0).max(3),
  moodTrend:      z.enum(['improving', 'declining', 'stable', 'volatile']),
  confidenceNote: z.string().max(150).nullable(),
});

export type ValidatedInsightResponse = z.infer<typeof InsightResponseSchema>;

const GOAL_UNITS = ['days', 'minutes', 'hours', 'times', 'sessions'] as const;
const CATEGORIES = ['consistency', 'improvement', 'recovery', 'new_habit'] as const;
const DATA_QUALITY = ['strong', 'moderate', 'weak'] as const;

const RawGoalSuggestionSchema = z.object({
  title: z.string().min(3).max(60),
  description: z.string().min(10).max(300),
  targetValue: z.number().int().min(1).max(999),
  unit: z.enum(GOAL_UNITS),
  rationale: z.string().min(10).max(250),
  confidenceScore: z.number().min(0).max(1),
  linkedHabitId: z.string().uuid().nullable(),
  category: z.enum(CATEGORIES),
});

export const GoalSuggestionResponseSchema = z.object({
  suggestions: z.array(RawGoalSuggestionSchema).min(1).max(4),
  analysisNote: z.string().min(10).max(400),
  dataQuality: z.enum(DATA_QUALITY),
});

export const AcceptSuggestionSchema = z.object({
  suggestionId: z.string().uuid('Invalid suggestionId'),
  overrides: z.object({
    title:            z.string().min(1).max(60).optional(),
    targetValue:      z.number().int().min(1).optional(),
  }).optional(),
});

export type ValidatedGoalSuggestionResponse = z.infer<typeof GoalSuggestionResponseSchema>;
export type AcceptSuggestionInput = z.infer<typeof AcceptSuggestionSchema>;
 