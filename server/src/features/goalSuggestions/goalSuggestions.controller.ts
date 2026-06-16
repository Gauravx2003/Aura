import { Request, Response } from 'express';
import { generateGoalSuggestions, acceptGoalSuggestion, dismissGoalSuggestion } from './goalSuggestions.service.js';
import { AcceptSuggestionSchema } from '../../db/schema';
import { AuthenticatedRequest } from '../../middleware/auth.js';

export async function getSuggestions(req: AuthenticatedRequest, res: Response) {
  try {
    const userId  = req.user!.userId;
    const refresh = req.query.refresh === 'true';
    const result = await generateGoalSuggestions(userId, refresh);

    if ('insufficient' in result) return res.status(200).json({ available: false, message: result.reason });
    return res.json({ available: true, data: result });
  } catch (err) {
    console.error('[goals/suggestions GET]', err);
    return res.status(500).json({ error: 'Failed to generate suggestions' });
  }
}

export async function acceptSuggestion(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;
    const parsed = AcceptSuggestionSchema.safeParse(req.body);

    if (!parsed.success) return res.status(422).json({ errors: parsed.error.flatten() });

    const { suggestionId, overrides } = parsed.data;
    const goal = await acceptGoalSuggestion(userId, suggestionId, overrides);

    if (!goal) return res.status(404).json({ error: 'Suggestion not found or already accepted' });
    return res.status(201).json({ message: 'Goal created successfully', data: goal });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg.includes('expired') || msg.includes('not found')) return res.status(409).json({ error: msg });
    console.error('[goals/suggestions accept]', err);
    return res.status(500).json({ error: 'Failed to accept suggestion' });
  }
}

export async function dismissSuggestion(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = req.user!.userId;
    const suggestionId = req.params.suggestionId;
    if (!suggestionId) return res.status(400).json({ error: 'suggestionId param is required' });

    const dismissed = await dismissGoalSuggestion(userId, suggestionId as string);
    if (!dismissed) return res.status(404).json({ error: 'Suggestion not found in active session' });
    return res.status(204).send();
  } catch (err) {
    console.error('[goals/suggestions dismiss]', err);
    return res.status(500).json({ error: 'Failed to dismiss suggestion' });
  }
}