import cron from 'node-cron';
import { db } from '../db';
import { users } from '../db/schema';
import { isNull, eq } from 'drizzle-orm';
import { generateInsightForUser } from '../features/insights/insights.service';

// ---------------------------------------------------------------------------
// Batch settings
// Running all users in parallel would hammer the Claude API and your DB.
// Process in small batches with a delay between each batch.
// ---------------------------------------------------------------------------
const BATCH_SIZE         = 10;   // users processed concurrently
const BATCH_DELAY_MS     = 2000; // pause between batches (rate limit buffer)
const WINDOW_DAYS        = 7;

// ---------------------------------------------------------------------------
// processBatch
// Runs a slice of users concurrently. Errors are caught per-user so one failure
// doesn't abort the whole batch.
// ---------------------------------------------------------------------------
async function processBatch(userIds: string[]): Promise<void> {
  await Promise.allSettled(
    userIds.map(async (userId) => {
      try {
        const result = await generateInsightForUser(userId, WINDOW_DAYS, 'weekly_cron');
        if (result) {
          console.log(`[cron:insights] ✓ ${userId} → insight ${result.id}`);
        }
      } catch (err) {
        // Log and continue — never let one user failure block the rest
        console.error(`[cron:insights] ✗ ${userId} failed:`, (err as Error).message);
      }
    })
  );
}

// ---------------------------------------------------------------------------
// runWeeklyInsightJob
// The main pipeline — fetches all active users and processes them in batches.
// Can also be called manually (e.g. from an admin endpoint) with a userId filter.
// ---------------------------------------------------------------------------
export async function runWeeklyInsightJob(options?: {
  onlyUserId?: string;  // target a single user (for testing or on-demand runs)
  force?:      boolean; // bypass the 20h cooldown check
}): Promise<{ processed: number; skipped: number; errors: number }> {

  const stats = { processed: 0, skipped: 0, errors: 0 };

  console.log(`[cron:insights] Starting weekly insight job${options?.onlyUserId ? ` for user ${options.onlyUserId}` : ' for all users'}...`);
  const jobStart = Date.now();

  // Fetch only active, non-deleted users with premium or free tier
  // (you could filter to premium-only here if insight generation is a paid feature)
  let query = db
    .select({ id: users.id })
    .from(users)
    .where(isNull(users.deletedAt))
    .$dynamic();

  if (options?.onlyUserId) {
    query = query.where(eq(users.id, options.onlyUserId));
  }

  const allUsers = await query;
  const userIds  = allUsers.map(u => u.id);

  console.log(`[cron:insights] Found ${userIds.length} users to process`);

  // Process in batches
  for (let i = 0; i < userIds.length; i += BATCH_SIZE) {
    const batch      = userIds.slice(i, i + BATCH_SIZE);
    const batchNum   = Math.floor(i / BATCH_SIZE) + 1;
    const totalBatch = Math.ceil(userIds.length / BATCH_SIZE);

    console.log(`[cron:insights] Batch ${batchNum}/${totalBatch} (${batch.length} users)`);

    const batchResults = await Promise.allSettled(
      batch.map(async (userId) => {
        const result = await generateInsightForUser(
          userId,
          WINDOW_DAYS,
          'weekly_cron',
          options?.force ?? false,
        );
        return result;
      })
    );

    for (const r of batchResults) {
      if (r.status === 'fulfilled') {
        if (r.value) stats.processed++;
        else         stats.skipped++;   // null = no data or cooldown hit
      } else {
        stats.errors++;
        console.error(`[cron:insights] Batch error:`, r.reason);
      }
    }

    // Pause between batches to stay within Claude API rate limits
    if (i + BATCH_SIZE < userIds.length) {
      await new Promise(r => setTimeout(r, BATCH_DELAY_MS));
    }
  }

  const elapsed = ((Date.now() - jobStart) / 1000).toFixed(1);
  console.log(
    `[cron:insights] Job complete in ${elapsed}s — ` +
    `processed: ${stats.processed}, skipped: ${stats.skipped}, errors: ${stats.errors}`
  );

  return stats;
}

// ---------------------------------------------------------------------------
// startInsightScheduler
// Register the cron trigger. Call this once from src/index.ts on startup.
//
// Schedule: Every Sunday at 06:00 UTC
// (early enough to be ready when users wake up; Sunday for the weekly review)
// ---------------------------------------------------------------------------
export function startInsightScheduler(): void {
  // '0 6 * * 0' = minute 0, hour 6, any day-of-month, any month, Sunday (0)
  cron.schedule('0 6 * * 0', async () => {
    console.log(`[cron:insights] Weekly trigger fired at ${new Date().toISOString()}`);
    try {
      await runWeeklyInsightJob();
    } catch (err) {
      console.error('[cron:insights] Top-level job failure:', err);
    }
  }, {
    timezone: 'UTC',
  });

  console.log('[cron:insights] Weekly insight cron registered (Sundays 06:00 UTC)');
}