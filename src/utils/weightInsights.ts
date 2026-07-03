import { WeightLog, TrainingInsights } from '../types';
import { weightInUnit } from './format';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface WeightProgress {
  latest: WeightLog | null;
  previous: WeightLog | null;
  changeKg: number | null;
  changeDays: number | null;
  logs: WeightLog[];
  chartValues: number[]; // kg, oldest → newest (max 90 days)
  chartLabels: string[];
}

export function computeWeightProgress(
  logs: WeightLog[],
  now = Date.now(),
): WeightProgress {
  const sorted = [...logs].sort((a, b) => b.timestamp - a.timestamp);
  const latest = sorted[0] ?? null;
  const previous = sorted[1] ?? null;

  let changeKg: number | null = null;
  let changeDays: number | null = null;
  if (latest && previous) {
    changeKg = latest.weightKg - previous.weightKg;
    changeDays = Math.round((latest.timestamp - previous.timestamp) / DAY_MS);
  }

  const from = now - 90 * DAY_MS;
  const window = logs
    .filter((l) => l.timestamp >= from)
    .sort((a, b) => a.timestamp - b.timestamp);

  // One point per day (latest reading that day).
  const byDay = new Map<number, WeightLog>();
  for (const l of window) {
    const day = new Date(l.timestamp);
    day.setHours(0, 0, 0, 0);
    byDay.set(day.getTime(), l);
  }
  const days = [...byDay.keys()].sort((a, b) => a - b);
  const chartValues = days.map((d) => byDay.get(d)!.weightKg);
  const chartLabels = days.map((d) => {
    const dt = new Date(d);
    return `${dt.getMonth() + 1}/${dt.getDate()}`;
  });

  return {
    latest,
    previous,
    changeKg,
    changeDays,
    logs: sorted,
    chartValues,
    chartLabels,
  };
}

export function formatWeightChange(
  changeKg: number | null,
  unit: 'kg' | 'lbs',
): string | null {
  if (changeKg === null) return null;
  const v = unit === 'lbs' ? changeKg * 2.2046226218 : changeKg;
  const sign = v >= 0 ? '+' : '';
  const u = unit === 'lbs' ? 'lb' : 'kg';
  return `${sign}${v.toFixed(1)} ${u}`;
}

export function buildTrainingMessage(insights: TrainingInsights): string {
  return insights.message;
}

export function mergeWeightLogs(
  local: WeightLog[],
  healthSamples: { timestamp: number; weightKg: number }[],
): WeightLog[] {
  const healthLogs: WeightLog[] = healthSamples.map((s) => ({
    id: `health-${s.timestamp}`,
    timestamp: s.timestamp,
    weightKg: s.weightKg,
    source: 'health' as const,
    photoUri: null,
    confidence: null,
    notes: null,
  }));

  const all = [...local, ...healthLogs];
  const seen = new Set<string>();
  const out: WeightLog[] = [];
  for (const l of all.sort((a, b) => b.timestamp - a.timestamp)) {
    const dayKey = new Date(l.timestamp).toDateString();
    const key = `${dayKey}-${l.source}`;
    if (l.source === 'health' && seen.has(dayKey)) continue;
    seen.add(key);
    if (l.source === 'health') seen.add(dayKey);
    out.push(l);
  }
  return out.sort((a, b) => b.timestamp - a.timestamp);
}

export function displayWeight(kg: number, unit: 'kg' | 'lbs'): string {
  return `${weightInUnit(kg, unit)} ${unit === 'lbs' ? 'lb' : 'kg'}`;
}
