import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../middleware/auth.js';
import { EntryService, createEntrySchema } from './entryService.js';
import { z } from 'zod';

export const createDailyLog = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized user session.' });
      return;
    }

    // 1. Pass request body fields through our Zod parser contract
    const validatedBody = createEntrySchema.parse(req.body);

    // 2. Extract Cloudinary path string if Multer intercepted a file upload
    const uploadedFilePath = req.file ? req.file.path : undefined;

    // 3. Hand everything off to the transactional database service worker
    const logResult = await EntryService.logDailyMetrics(req.user.userId, validatedBody, uploadedFilePath);

    res.status(201).json({
      message: 'Daily check-in saved successfully!',
      logId: logResult.id,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.issues[0].message });
      return;
    }
    
    // Handle database uniqueness collision errors (e.g., trying to track the same date twice)
    if (error instanceof Error && error.message.includes('unique_user_daily_log')) {
      res.status(400).json({ error: 'An entry has already been recorded for this calendar date.' });
      return;
    }

    next(error);
  }
};

export const getEntries = async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized user session.' });
      return;
    }

    const { year, month } = req.query;
    
    // Default to current year/month if not provided
    const targetYear = year ? parseInt(year as string, 10) : new Date().getFullYear();
    const targetMonth = month ? parseInt(month as string, 10) : new Date().getMonth() + 1;

    const data = await EntryService.getEntries(req.user.userId, targetYear, targetMonth);

    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
};