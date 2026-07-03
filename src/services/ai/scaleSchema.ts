import { z } from 'zod';
import { ScaleReadingResult } from '../../types';

const scaleReadingSchema = z.object({
  weight_kg: z.number().positive(),
  confidence: z.number().min(0).max(1),
  display_unit: z.enum(['kg', 'lbs', 'unknown']),
  raw_display: z.string().nullable(),
  notes: z.string().nullable(),
});

export function parseScaleReading(raw: unknown): ScaleReadingResult {
  const data = scaleReadingSchema.parse(raw);
  return {
    weightKg: data.weight_kg,
    confidence: data.confidence,
    displayUnit: data.display_unit,
    rawDisplay: data.raw_display,
    notes: data.notes,
  };
}

export function extractJson(text: string): unknown {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fence ? fence[1].trim() : text.trim();
  return JSON.parse(body);
}
