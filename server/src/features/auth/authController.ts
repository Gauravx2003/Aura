import { Request, Response, NextFunction } from 'express';
import { AuthService, registerSchema, loginSchema } from './authService.js';
import { z } from 'zod';

export const register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // 1. Validate incoming JSON payload parameters via Zod schema
    const validatedBody = registerSchema.parse(req.body);

    // 2. Hand off clean data parameters directly to the service worker layer
    const result = await AuthService.registerUser(validatedBody);

    // 3. Respond with clean JSON output metadata
    res.status(201).json({
      message: 'Account created successfully!',
      ...result
    });
  } catch (error) {
    if (error instanceof z.ZodError) { 
      res.status(400).json({ error: error.issues[0].message });
      return;
    }
    
    if (error instanceof Error && error.message.startsWith('COLLISION')) {
      res.status(400).json({ error: error.message.split(': ')[1] });
      return;
    }

    next(error);
  }
};

export const login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    // 1. Ensure incoming structure conforms to contract requirements
    const validatedBody = loginSchema.parse(req.body);

    // 2. Forward execution parameters to validation context
    const result = await AuthService.authenticateUser(validatedBody);

    res.status(200).json({
      message: 'Login successful',
      ...result
    });
  } catch (error) {
    if (error instanceof z.ZodError) { 
      res.status(400).json({ error: error.issues[0].message });
      return;
    }

    if (error instanceof Error && error.message.startsWith('UNAUTHORIZED')) {
      res.status(401).json({ error: error.message.split(': ')[1] });
      return;
    }

    next(error);
  }
};