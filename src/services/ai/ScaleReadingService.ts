import { ScaleReadingResult } from '../../types';
import { extractJson, parseScaleReading } from './scaleSchema';

const SYSTEM = `You read digital and analog bathroom/kitchen scale displays from photos.
Return ONLY valid JSON — no markdown outside a json code block.

{
  "weight_kg": number,        // weight in kilograms (convert if display is lbs)
  "confidence": number,       // 0–1 how sure you are of the reading
  "display_unit": "kg"|"lbs"|"unknown",
  "raw_display": string|null, // exactly what the scale shows, e.g. "154.2" or "70.0 kg"
  "notes": string|null        // brief note if display is partial/obscured
}

Rules:
- If the display shows pounds/lb, convert to kg (divide by 2.2046226218).
- If multiple numbers visible, pick the main body-weight reading.
- If unreadable, best guess with confidence < 0.3 and explain in notes.`;

export class ScaleReadingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ScaleReadingError';
  }
}

export async function readScaleFromPhoto(base64: string): Promise<ScaleReadingResult> {
  const key = process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY;
  if (!key) throw new ScaleReadingError('AI key not configured.');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: 'image/jpeg', data: base64 },
            },
            {
              type: 'text',
              text: 'Read the weight shown on this scale. Return JSON only.',
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new ScaleReadingError(err || `API ${res.status}`);
  }

  const json = await res.json();
  const text = json.content?.find((c: { type: string }) => c.type === 'text')?.text;
  if (!text) throw new ScaleReadingError('Empty AI response');

  try {
    return parseScaleReading(extractJson(text));
  } catch {
    throw new ScaleReadingError('Could not parse scale reading.');
  }
}

export async function readScaleWithRetry(base64: string): Promise<ScaleReadingResult> {
  try {
    return await readScaleFromPhoto(base64);
  } catch (e) {
    if (e instanceof ScaleReadingError && e.message.includes('parse')) {
      return readScaleFromPhoto(base64);
    }
    throw e;
  }
}
