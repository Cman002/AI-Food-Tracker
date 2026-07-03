import { z } from 'zod';

export const foodItemSchema = z.object({
  name: z.string(),
  portionEstimate: z.string(),
  calories: z.number(),
});

export const foodAnalysisSchema = z.object({
  mealName: z.string(),
  items: z.array(foodItemSchema),
  totalCalories: z.number(),
  protein: z.number(),
  carbs: z.number(),
  fat: z.number(),
  confidence: z.number().min(0).max(1),
  notes: z.string().nullable(),
});

/** Strip accidental ```json fences / preamble and parse to a plain object. */
export function extractJson(raw: string): unknown {
  let text = raw.trim();
  // Remove markdown fences if present.
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) text = fenceMatch[1].trim();
  // Fall back to first {...} block.
  if (!text.startsWith('{')) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1) text = text.slice(start, end + 1);
  }
  return JSON.parse(text);
}
