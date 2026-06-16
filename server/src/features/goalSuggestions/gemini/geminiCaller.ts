import { GOAL_SUGGESTION_SYSTEM_PROMPT, buildGoalSuggestionPrompt } from '../prompts/prompts';
import { GoalSuggestionResponseSchema, type ValidatedGoalSuggestionResponse } from '../../../db/schema';
import type { GoalSuggestionPayload } from '../../../types/goalSuggestionsTypes.js'

const MODEL = 'gemini-3.5-flash';
const MAX_RETRIES = 2;

function sanitisePayload(payload: GoalSuggestionPayload): Omit<GoalSuggestionPayload, 'userId'> {
  const { userId: _stripped, ...safe } = payload;
  return safe;
}

function sleep(ms: number) {
  return new Promise<void>(r => setTimeout(r, ms));
}

export async function callGeminiForGoalSuggestions(
  payload: GoalSuggestionPayload,
): Promise<ValidatedGoalSuggestionResponse> {
  const safePayload = sanitisePayload(payload);
  const userPrompt  = buildGoalSuggestionPrompt(safePayload);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) throw new Error('GEMINI_API_KEY is missing in .env');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`;
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: GOAL_SUGGESTION_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2
          }
        }),
      });

      if (!res.ok) throw new Error(`Gemini API ${res.status}: ${await res.text()}`);

      const data = await res.json();
      const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!responseText) throw new Error('Gemini returned no text content');

      const parsed = JSON.parse(responseText);
      const validated = GoalSuggestionResponseSchema.safeParse(parsed);

      if (!validated.success) {
        lastError = new Error(JSON.stringify(validated.error.flatten().fieldErrors));
        console.warn(`[goal-suggest] Zod validation failed:`, lastError.message);
        if (attempt < MAX_RETRIES) await sleep(1000);
        continue;
      }

      // Pre-flight check: wipe hallucinated habit UUIDs
      const validHabitIds = new Set(payload.habitStats.map(h => h.habitId));
      for (const s of validated.data.suggestions) {
        if (s.linkedHabitId && !validHabitIds.has(s.linkedHabitId)) s.linkedHabitId = null;
      }

      return validated.data;

    } catch (err) {
      lastError = err as Error;
      console.warn(`[goal-suggest] API call failed (attempt ${attempt + 1}):`, lastError.message);
      if (attempt < MAX_RETRIES) await sleep(1000 * (attempt + 1));
    }
  }

  throw new Error(`[goal-suggest] Failed after retries. Last: ${lastError?.message}`);
}