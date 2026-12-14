// Weights are stored in kg (exact for both units after rounding); people see and type their own unit.
export type Unit = 'lb' | 'kg';

const KG_PER_LB = 0.45359237;

export const toKg = (value: number, unit: Unit) => (unit === 'kg' ? value : value * KG_PER_LB);
export const fromKg = (kg: number, unit: Unit) => (unit === 'kg' ? kg : kg / KG_PER_LB);

/** 45.36 kg → "100" (lb) or "45.4" (kg): at most one decimal, none if it's whole. */
export function formatWeight(kg: number | null | undefined, unit: Unit): string {
  if (kg == null) return '';
  const v = Math.round(fromKg(kg, unit) * 10) / 10;
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

/** What someone typed → kg, or null if it's empty or not a number. */
export function parseWeight(text: string, unit: Unit): number | null {
  const v = parseFloat(text.replace(',', '.'));
  if (!Number.isFinite(v) || v < 0) return null;
  return Math.round(toKg(v, unit) * 100) / 100;
}

export function parseReps(text: string): number | null {
  const v = parseInt(text, 10);
  return Number.isFinite(v) && v >= 0 ? v : null;
}
