import cron from 'node-cron';
import {
  fetchDueReminders,
  markReminderSent,
  rollForwardRecurringReminders,
} from "../features/importantDays/importantDays.service";

/**
 * Placeholder — swap with your actual push provider:
 * Firebase Cloud Messaging, Expo Push, APNs, etc.
 */
async function sendPushNotification(userId: string, payload: {
  title: string;
  body:  string;
  data?: Record<string, string>;
}) {
  // TODO: integrate your push notification provider here
  console.log(`[PUSH] → user:${userId}`, payload);
}

/**
 * Build a human-readable message for the reminder offset.
 */
function reminderMessage(offsetType: string, eventTitle: string, eventDate: string): string {
  const formatted = new Date(eventDate).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric',
  });

  const prefixes: Record<string, string> = {
    on_day:     `Today is the day — `,
    one_day:    `Tomorrow is — `,
    three_days: `In 3 days — `,
    one_week:   `In 1 week — `,
    two_weeks:  `In 2 weeks — `,
    one_month:  `In 1 month — `,
  };

  return `${prefixes[offsetType] ?? ''}${eventTitle} (${formatted})`;
}

/**
 * Runs once daily at 08:00 in the server's local timezone.
 * Queries unsent reminders due today or earlier, sends notifications,
 * then marks them sent and rolls forward recurring ones.
 */
export function startReminderScheduler() {
  cron.schedule('0 8 * * *', async () => {
    console.log('[scheduler] Running daily reminder job...');

    let due;
    try {
      due = await fetchDueReminders();
    } catch (err) {
      console.error('[scheduler] Failed to fetch due reminders:', err);
      return;
    }

    console.log(`[scheduler] Found ${due.length} due reminder(s)`);

    for (const reminder of due) {
      try {
        await sendPushNotification(reminder.userId, {
          title: `Upcoming: ${reminder.title}`,
          body:  reminderMessage(reminder.offsetType, reminder.title, reminder.eventDate),
          data: {
            type:           'important_day_reminder',
            importantDayId: reminder.importantDayId,
          },
        });

        await markReminderSent(reminder.reminderId);

        // For recurring events: reset reminder dates to next year
        await rollForwardRecurringReminders(reminder.importantDayId);
      } catch (err) {
        console.error(`[scheduler] Failed for reminder ${reminder.reminderId}:`, err);
        // Continue processing remaining reminders — don't abort the batch
      }
    }

    console.log('[scheduler] Reminder job complete');
  });

  console.log('[scheduler] Daily reminder cron registered (08:00 daily)');
}