import { FoodAnalysisResult } from '../../types';
import {
  FoodAnalysisService,
  FoodAnalysisError,
  AnalyzeInput,
} from './FoodAnalysisService';
import { ClaudeFoodAnalysisService } from './ClaudeFoodAnalysisService';

export { FoodAnalysisError };
export type { FoodAnalysisService, AnalyzeInput };

// EXPO_PUBLIC_* vars are inlined at build time and readable on-device.
// Before public launch, swap this for a proxy that holds the key server-side.
const API_KEY = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY ?? '';

let cached: FoodAnalysisService | null = null;

export function getFoodAnalysisService(): FoodAnalysisService {
  if (!cached) cached = new ClaudeFoodAnalysisService(API_KEY);
  return cached;
}

export function hasApiKey(): boolean {
  return API_KEY.length > 0;
}

/** Runs analyze with a single retry on parse failure (per the plan). */
export async function analyzeWithRetry(
  input: AnalyzeInput,
): Promise<FoodAnalysisResult> {
  const service = getFoodAnalysisService();
  try {
    return await service.analyze(input);
  } catch (e) {
    if (e instanceof FoodAnalysisError && e.kind === 'parse') {
      return await service.analyze(input);
    }
    throw e;
  }
}
