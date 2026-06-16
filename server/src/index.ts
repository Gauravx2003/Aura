import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import * as dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import authRoutes from './features/auth/authRoutes.js';
import { authenticateToken, AuthenticatedRequest } from './middleware/auth.js';
import entryRoutes from './features/entries/entryRoutes.js';
import goalsRoutes from './features/goals/goalsRoutes.js';
import habitRoutes from './features/habits/habitRoutes.js';
import importantDayRoutes from './features/importantDays/importantDays.routes.js';
import insightsRoutes from './features/insights/insights.routes.js';
import { startInsightScheduler } from './jobs/insightCron.js';
import goalsSuggestionsRoutes from './features/goalSuggestions/goalsSuggestions.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Prevent brute-force traffic attacks using rate limiters [cite: 2, 3]
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15-minute observation block
  max: 100, // Cap client access thresholds to 100 requests per window
  message: { error: 'Too many requests from this address. Please retry in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date() });
});

app.use('/api/auth', authRoutes);
app.use('/api/entries',entryRoutes);
app.use('/api/entries',entryRoutes);
app.use('/api/goals',goalsRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/impdate',importantDayRoutes);
app.use('/api/insights',insightsRoutes);
app.use('/api/goals', goalsSuggestionsRoutes);

// Example of a Protected Routing Channel (Will be used for logs, goals, habits)
app.get('/api/protected-test', authenticateToken, (req: AuthenticatedRequest, res) => {
  res.json({
    message: '🔒 Secure vault verified. You are authorized to access this engine!',
    userData: req.user,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Aura Backend engine listening on port ${PORT}`);

  //  startInsightScheduler();

});