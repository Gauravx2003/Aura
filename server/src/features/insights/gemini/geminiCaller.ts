import { INSIGHT_SYSTEM_PROMPT } from "../promts/insightPrompt.js";
import { buildInsightUserPrompt } from "../promts/insightPrompt";
import { InsightResponseSchema, type ValidatedInsightResponse } from '../../../db/schema/index.js'
import type { InsightPayload } from '../../../types/insightsType.js';

const MODEL = 'gemini-3.5-flash';
const MAX_RETRIES = 2;

// Strips userId from the payload before it reaches the API call
function sanitisePayload(payload: InsightPayload): Omit<InsightPayload, 'userId'> {
  const { userId: _stripped, ...safe } = payload;
  return safe;
}

export async function callGeminiForInsight(
  payload: InsightPayload,
): Promise<ValidatedInsightResponse> {
  const safePayload = sanitisePayload(payload);
  const userPrompt = buildInsightUserPrompt(safePayload as InsightPayload);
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
          systemInstruction: { parts: [{ text: INSIGHT_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            responseMimeType: "application/json", // Forces Gemini to return pure JSON
            temperature: 0.2 // Low temperature for analytical consistency
          }
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Gemini API error ${res.status}: ${body}`);
      }

      const data = await res.json();
      const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!responseText) throw new Error('Gemini returned no text content');

      // Parse and validate using your existing Zod schema
      const parsed = JSON.parse(responseText);
      const validated = InsightResponseSchema.safeParse(parsed);

      if (!validated.success) {
        const issues = validated.error.flatten();
        console.warn(`[insight] Zod validation failed on attempt ${attempt + 1}:`, issues);
        lastError = new Error(`Validation failed: ${JSON.stringify(issues.fieldErrors)}`);
        continue; // Retry on validation failure
      }

      return validated.data;

    } catch (err) {
      lastError = err as Error;
      console.warn(`[insight] API call attempt ${attempt + 1} failed:`, lastError.message);
      if (attempt < MAX_RETRIES) await sleep(1000 * (attempt + 1));
      continue;
    }
  }

  throw new Error(`[insight] Failed after ${MAX_RETRIES + 1} attempts. Last error: ${lastError?.message}`);
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}