import { Router } from 'express';
import { authenticateToken } from '../../middleware/auth.js';
import { getHabits } from './habitController.js';

const router = Router();

router.use(authenticateToken);

// Fetch available habits for the user
router.get('/', getHabits);

export default router;
