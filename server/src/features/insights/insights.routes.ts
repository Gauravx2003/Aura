import { Router, Request, Response } from 'express';
import { authenticateToken } from '../../middleware/auth';
import { generateInsightForUser, getLatestInsight } from './insights.service';
import { runWeeklyInsightJob } from '../../jobs/insightCron';

import { AuthenticatedRequest } from '../../middleware/auth.js';

const router = Router();
router.use(authenticateToken);

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/insights/latest
// Returns the most recent insight for the authenticated user.
// Called by Flutter on the Analytics screen to render the weekly brief card.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/latest', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const insight = await getLatestInsight(userId);

    if (!insight) {
      return res.status(404).json({
        error:   'no_insight',
        message: 'No insights generated yet. Keep logging for a few days!',
      });
    }

    // Return both the text and the full metrics blob so Flutter can render
    // highlight chips, suggestion cards, and mood trend badge without extra calls
    return res.json({
      data: {
        id:                 insight.id,
        summary:            insight.insightText,
        moodTrend:          (insight.correlationMetrics as any).moodTrend,
        highlights:         (insight.correlationMetrics as any).highlights,
        suggestions:        (insight.correlationMetrics as any).suggestions,
        avgMoodScore:       (insight.correlationMetrics as any).avgMoodScore,
        moodDistribution:   (insight.correlationMetrics as any).moodDistribution,
        windowDays:         (insight.correlationMetrics as any).windowDays,
        generatedAt:        insight.generatedAt,
        expiresAt:          insight.expiresAt,
      },
    });
  } catch (err) {
    console.error('[insights/latest]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/insights/generate
// On-demand generation — user taps "Refresh insights" in the app.
// Respects the 20h cooldown unless ?force=true (admin use only).
// ─────────────────────────────────────────────────────────────────────────────
router.post('/generate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.userId;
    const force  = req.query.force === 'true'; // TODO: gate behind admin role check

    const result = await generateInsightForUser(userId, 7, 'on_demand', force);

    if (!result) {
      return res.status(200).json({
        generated: false,
        message:   'Not enough data yet, or a fresh insight already exists. Keep logging!',
      });
    }

    return res.status(201).json({
      generated: true,
      data: {
        id:          result.id,
        insightText: result.insightText,
      },
    });
  } catch (err) {
    console.error('[insights/generate]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/insights/admin/run-job  (internal/admin use)
// Manually trigger the weekly job for all users or a specific user.
// Protect this behind an admin middleware in production.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/admin/run-job', async (req: AuthenticatedRequest, res: Response) => {
  try {
    // TODO: add isAdmin middleware before this route
    const { onlyUserId, force } = req.body as { onlyUserId?: string; force?: boolean };

    const stats = await runWeeklyInsightJob({ onlyUserId, force });
    return res.json({ stats });
  } catch (err) {
    console.error('[insights/admin/run-job]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;