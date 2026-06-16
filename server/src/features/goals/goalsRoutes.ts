import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { handleCreateGoal, handleLogProgress, handleFetchGoals } from './goalsController.js';

const router = Router();

// Secure the entire routing channel
router.use(authenticateToken);

router.get('/', handleFetchGoals);
router.post('/', handleCreateGoal);
router.post('/:goalId/progress', handleLogProgress);

export default router;