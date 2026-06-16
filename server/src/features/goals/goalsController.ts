import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { GoalService, createGoalSchema, logProgressSchema } from './goalsService.js';
import { z } from 'zod';

export const handleCreateGoal = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized.' }); return; }
    
    const validatedBody = createGoalSchema.parse(req.body);
    const goal = await GoalService.createGoal(req.user.userId, validatedBody);
    
    res.status(201).json({ message: 'Goal initialized successfully!', goal });
  } catch (error) {
    if (error instanceof z.ZodError) { res.status(400).json({ error: error.issues[0].message }); return; }
    next(error);
  }
};

export const handleLogProgress = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized.' }); return; }
    
    const { goalId } = req.params as { goalId: string };
    const validatedBody = logProgressSchema.parse(req.body);
    
    const updatedGoal = await GoalService.progressGoal(req.user.userId, goalId, validatedBody);
    
    res.status(200).json({ message: 'Progress recorded successfully!', goal: updatedGoal });
  } catch (error) {
    if (error instanceof z.ZodError) { res.status(400).json({ error: error.issues[0].message }); return; }
    if (error instanceof Error && error.message.startsWith('NOT_FOUND')) {
      res.status(404).json({ error: error.message.split(': ')[1] });
      return;
    }
    next(error);
  }
};

export const handleFetchGoals = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) { res.status(401).json({ error: 'Unauthorized.' }); return; }
    
    const goals = await GoalService.getUserGoals(req.user.userId);
    res.status(200).json({ goals });
  } catch (error) {
    next(error);
  }
};