/** 1240 -> "1,240" */
export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

/** Signed: 320 -> "+320", -50 -> "-50" */
export function formatSigned(n: number): string {
  const r = Math.round(n);
  return r >= 0 ? `+${formatNumber(r)}` : `-${formatNumber(Math.abs(r))}`;
}

/** 12.4 -> "12g" */
export function formatGrams(n: number): string {
  return `${Math.round(n)}g`;
}

// ---------- Weight units (bodyweight stored canonically in kg) ----------

const LB_PER_KG = 2.2046226218;

export function kgToLbs(kg: number): number {
  return kg * LB_PER_KG;
}

export function lbsToKg(lbs: number): number {
  return lbs / LB_PER_KG;
}

/** Round a kg value to a whole number in the given display unit. */
export function weightInUnit(kg: number, unit: 'kg' | 'lbs'): number {
  return Math.round(unit === 'lbs' ? kgToLbs(kg) : kg);
}

/** e.g. 70 kg -> "154 lb" when unit is lbs, "70 kg" when kg. */
export function formatWeight(kg: number, unit: 'kg' | 'lbs'): string {
  return `${weightInUnit(kg, unit)} ${unit === 'lbs' ? 'lb' : 'kg'}`;
}

/** Convert a whole-number value entered in `unit` back to canonical kg. */
export function unitToKg(value: number, unit: 'kg' | 'lbs'): number {
  return unit === 'lbs' ? lbsToKg(value) : value;
}
