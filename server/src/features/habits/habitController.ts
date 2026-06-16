import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { HabitService } from './habitService.js';

export const getHabits = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized user session.' });
      return;
    }

    const habits = await HabitService.getHabitsForUser(req.user.userId);

    res.status(200).json(habits);
  } catch (error) {
    next(error);
  }
};
