import { randomUUID } from 'crypto';
import { db } from '../../db/index.js';
import { userGoals } from '../../db/schema/index.js';
import { eq, and } from 'drizzle-orm';
import { buildGoalSuggestionPayload, MIN_LOGGED_DAYS } from './gemini/dataCollector.js';
import { callGeminiForGoalSuggestions } from './gemini/geminiCaller.js';
import type { GoalSuggestionAPIResponse, SuggestionWithMeta, RawGoalSuggestion, GoalInsertFromSuggestion } from '../../types/goalSuggestionsTypes.js';

interface CacheEntry {
  suggestions: SuggestionWithMeta[];
  analysisNote: string;
  dataQuality:  string;
  generatedAt:  string;
  windowDays:   number;
  expiresAt:    number; 
}

const suggestionCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS    = 30 * 60 * 1000; 

function getCached(userId: string): CacheEntry | null {
  const entry = suggestionCache.get(userId);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { suggestionCache.delete(userId); return null; }
  return entry;
}

function setCache(userId: string, entry: Omit<CacheEntry, 'expiresAt'>): CacheEntry {
  const full = { ...entry, expiresAt: Date.now() + CACHE_TTL_MS };
  suggestionCache.set(userId, full);
  return full;
}

function enrichSuggestions(raw: RawGoalSuggestion[], habitStats: Array<{ habitId: string; habitName: string; habitIcon: string }>): SuggestionWithMeta[] {
  const habitMap = new Map(habitStats.map(h => [h.habitId, h]));
  return raw.map(s => ({
    ...s, suggestionId: randomUUID(),
    linkedHabit: s.linkedHabitId ? (habitMap.get(s.linkedHabitId) ?? null) && { habitId: s.linkedHabitId, name: habitMap.get(s.linkedHabitId)!.habitName, icon: habitMap.get(s.linkedHabitId)!.habitIcon } : null,
  }));
}

export async function generateGoalSuggestions(userId: string, refresh: boolean = false): Promise<GoalSuggestionAPIResponse | { insufficient: true; reason: string }> {
  if (!refresh) {
    const cached = getCached(userId);
    if (cached) {
      console.log(`[goal-suggest] Serving cached suggestions for ${userId}`);
      return { suggestions: cached.suggestions, analysisNote: cached.analysisNote, dataQuality: cached.dataQuality as any, generatedAt: cached.generatedAt, windowDays: cached.windowDays };
    }
  }

  const payload = await buildGoalSuggestionPayload(userId);
  if (!payload) return { insufficient: true, reason: `Log at least ${MIN_LOGGED_DAYS} days before AI suggestions become available.` };

  const response = await callGeminiForGoalSuggestions(payload);
  const enriched = enrichSuggestions(response.suggestions, payload.habitStats);

  const entry = setCache(userId, {
    suggestions: enriched, analysisNote: response.analysisNote, dataQuality: response.dataQuality,
    generatedAt: new Date().toISOString(), windowDays: payload.windowDays,
  });

  return { suggestions: entry.suggestions, analysisNote: entry.analysisNote, dataQuality: entry.dataQuality as any, generatedAt: entry.generatedAt, windowDays: entry.windowDays };
}

export async function acceptGoalSuggestion(userId: string, suggestionId: string, overrides?: { title?: string; targetValue?: number }): Promise<typeof userGoals.$inferSelect | null> {
  const cached = getCached(userId);
  if (!cached) throw new Error('Suggestions have expired — please refresh to generate new ones.');

  const suggestion = cached.suggestions.find(s => s.suggestionId === suggestionId);
  if (!suggestion) throw new Error('Suggestion not found. It may have been from a previous session.');

  const finalTitle  = overrides?.title ?? suggestion.title;
  const finalTarget = overrides?.targetValue ?? suggestion.targetValue;

  const insertRow: GoalInsertFromSuggestion = {
    userId,
    title: finalTitle,
    description: suggestion.description,
    targetValue: finalTarget,
    unit: suggestion.unit,
    currentValue: 0,
    status: 'active',
    // targetDate is intentionally left NULL here as these are newly adopted general goals
  };

  const [saved] = await db.insert(userGoals).values(insertRow).returning();
  
  // Remove this suggestion from cache so it can't be added twice
  const updatedSuggestions = cached.suggestions.filter(s => s.suggestionId !== suggestionId);
  suggestionCache.set(userId, { ...cached, suggestions: updatedSuggestions });

  return saved;
}

export async function dismissGoalSuggestion(userId: string, suggestionId: string): Promise<boolean> {
  const cached = getCached(userId);
  if (!cached) return false;
  const exists = cached.suggestions.some(s => s.suggestionId === suggestionId);
  if (!exists) return false;

  const filtered = cached.suggestions.filter(s => s.suggestionId !== suggestionId);
  suggestionCache.set(userId, { ...cached, suggestions: filtered });
  return true;
}