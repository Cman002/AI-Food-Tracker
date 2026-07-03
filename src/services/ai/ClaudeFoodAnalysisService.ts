import { Dish, CookingMethod, MealContext, SauceLevel } from '../../types';
import { FoodAnalysisResult } from '../../types';
import {
  FoodAnalysisService,
  FoodAnalysisError,
  AnalyzeInput,
} from './FoodAnalysisService';
import { foodAnalysisSchema, extractJson } from './schema';

const API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-haiku-4-5';
const MAX_TOKENS = 1024;

const SYSTEM_PROMPT =
  'You are a nutrition estimation engine. Analyze the food photo and respond with ONLY a raw JSON object, no markdown fences, no preamble, matching exactly this schema: {"mealName": string, "items": [{"name": string, "portionEstimate": string, "calories": int}], "totalCalories": int, "protein": number, "carbs": number, "fat": number, "confidence": number between 0 and 1, "notes": string or null}. Estimate portion sizes from visual cues (plate size, utensils, hand if visible). Be realistic, not conservative. If the image contains no food, return {"mealName": "No food detected", "items": [], "totalCalories": 0, "protein": 0, "carbs": 0, "fat": 0, "confidence": 0, "notes": "No food visible in image"}.';

function dishReferenceLine(dish: Dish): string | null {
  if (dish.type === 'plate' && dish.diameterCm) {
    return `Reference scale: the food is on a round plate measuring ${dish.diameterCm} cm in diameter. Use this as your primary reference for portion sizes.`;
  }
  if (dish.capacityMl) {
    return `Reference scale: the food is in a ${dish.type} with a capacity of ${dish.capacityMl} ml. Use this as your primary reference for portion volume.`;
  }
  return null;
}

function cookingMethodLine(method: CookingMethod): string {
  if (method === 'grilled' || method === 'baked') {
    return `Cooking method: ${method.toUpperCase()}. Assume minimal added fat from cooking.`;
  }
  return `Cooking method: ${method.toUpperCase()}. Account for cooking oil/fat absorption in your calorie estimate — do not assume dry-heat preparation.`;
}

function mealContextLine(ctx: MealContext): string | null {
  if (ctx === 'restaurant') {
    return 'Setting: RESTAURANT. Adjust estimates upward to reflect typical restaurant portion sizes, cooking oils, and butter finishing that are not visible in photos.';
  }
  if (ctx === 'takeout') {
    return 'Setting: TAKEOUT. Adjust estimates upward for generous portions and added oils/fats typical of takeout food.';
  }
  return null; // HOME needs no adjustment
}

function sauceLine(level: SauceLevel): string {
  return `The user indicates a ${level} amount of sauce or dressing not fully visible in the photo. Add an appropriate calorie adjustment for hidden fats/sugars.`;
}

/**
 * Anthropic Claude implementation. Everything AI-specific lives here so
 * switching to a proxy or a different model is a one-file change.
 */
export class ClaudeFoodAnalysisService implements FoodAnalysisService {
  constructor(private readonly apiKey: string) {}

  async analyze(input: AnalyzeInput): Promise<FoodAnalysisResult> {
    if (!this.apiKey) {
      throw new FoodAnalysisError(
        'No API key configured. Add EXPO_PUBLIC_ANTHROPIC_API_KEY to your .env.',
        'noKey',
      );
    }

    const image = (data: string) => ({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data },
    });

    const userContent: unknown[] = [image(input.topBase64)];
    const hasSide = !!input.sideBase64;
    if (hasSide) userContent.push(image(input.sideBase64 as string));

    // Assemble a single guidance text block from all available context.
    const lines: string[] = [];
    if (hasSide) {
      lines.push(
        'The first image is a top-down view. The second image is a side-angle view of the same meal. Use both to estimate portion depth and volume accurately.',
      );
    }
    if (input.dish) {
      const l = dishReferenceLine(input.dish);
      if (l) lines.push(l);
    }
    if (input.cookingMethod) lines.push(cookingMethodLine(input.cookingMethod));
    const ctxLine = input.mealContext ? mealContextLine(input.mealContext) : null;
    if (ctxLine) lines.push(ctxLine);
    if (input.sauceLevel) lines.push(sauceLine(input.sauceLevel));
    if (input.userContext && input.userContext.trim()) {
      lines.push(
        `Additional context from user: "${input.userContext.trim()}". Weight this heavily — it is ground-truth information the camera cannot capture.`,
      );
    }
    if (input.followUpAnswer && input.followUpAnswer.trim()) {
      lines.push(input.followUpAnswer.trim());
    }

    if (lines.length) {
      userContent.push({ type: 'text', text: lines.join('\n') });
    }

    const body = {
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userContent }],
    };

    let responseText: string;
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        throw new FoodAnalysisError(
          `AI request failed (${res.status}). ${errText.slice(0, 200)}`,
          'network',
        );
      }

      const json = (await res.json()) as {
        content?: { type: string; text?: string }[];
      };
      responseText = json.content?.map((c) => c.text ?? '').join('') ?? '';
    } catch (e) {
      if (e instanceof FoodAnalysisError) throw e;
      throw new FoodAnalysisError(
        'Network error contacting the AI service.',
        'network',
      );
    }

    let parsed: unknown;
    try {
      parsed = extractJson(responseText);
    } catch {
      throw new FoodAnalysisError('Could not parse AI response as JSON.', 'parse');
    }

    const result = foodAnalysisSchema.safeParse(parsed);
    if (!result.success) {
      throw new FoodAnalysisError(
        'AI response did not match the expected schema.',
        'parse',
      );
    }
    return result.data;
  }
}
