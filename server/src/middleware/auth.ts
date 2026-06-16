import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend Express Request interface to natively support user session tracking strings
export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    subscriptionTier: string;
  };
}

interface JwtPayload {
  userId: string;
  subscriptionTier: string;
}

/**
 * Express middleware to guard routes using standard JWT verification rules
 */
export const authenticateToken = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  // 1. Extract authorization header payload format
  const authHeader = req.headers['authorization'];
  
  // Tokens typically arrive formatted as: "Bearer <token_string>"
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ error: 'Access denied. No authentication token provided.' });
    return;
  }

  try {
    // 2. Cryptographically verify signature validity against our secret key [cite: 3, 6]
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;

    // 3. Attach session metadata cleanly into the execution context
    req.user = {
      userId: decoded.userId,
      subscriptionTier: decoded.subscriptionTier,
    };

    // 4. Verification complete, hand off operation to the next downstream handler/controller
    next();
  } catch (error) {
    res.status(403).json({ error: 'Access token is invalid, altered, or expired.' });
    return;
  }
};