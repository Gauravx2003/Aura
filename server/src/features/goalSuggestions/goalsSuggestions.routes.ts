import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth';
import { getSuggestions, acceptSuggestion, dismissSuggestion } from './goalSuggestions.controller.js';

const router = Router();

// Mount auth middleware
router.use(authenticateToken);

// ─────────────────────────────────────────────────────────────────────────────
// Suggestion sub-routes (Mount under /api/goals in index.ts)
//
// GET    /api/goals/suggestions               → Get AI suggestions
// POST   /api/goals/suggestions/accept        → Accept + save a suggestion
// DELETE /api/goals/suggestions/:id           → Dismiss a suggestion
// ─────────────────────────────────────────────────────────────────────────────

router.get('/suggestions', getSuggestions);
router.post('/suggestions/accept', acceptSuggestion);
router.delete('/suggestions/:suggestionId', dismissSuggestion);

export default router;