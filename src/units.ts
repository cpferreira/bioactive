// Units a food can be logged in, Cronometer-style: its standard serving, any household
// measure in its serving description ("1 cup (240 ml)"), grams and ounces, plus ml and
// fl oz for drinks. Every unit converts to grams; servings = grams ÷ serving grams.
import { Food } from './data/foods';

export type Unit = { key: string; label: string; grams: number; step: number };
const OZ = 28.3495, FLOZ = 29.5735;

export function servingGrams(f: Food): number {
  if (f.servingGrams) return f.servingGrams;
  const m = f.serving.match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);
  return m ? Number(m[1]) : 100;
}
export const isLiquid = (f: Food) => /\bml\b|fl ?oz/i.test(f.serving) || /\b(milk|kefir|water|juice|drink|beverage|smoothie|tea|coffee|soda|broth)\b/i.test(`${f.title} ${f.category ?? ''}`);

const frac = (s: string) => s.includes('/') ? s.split('/').map(Number).reduce((a, b) => a / b) : Number(s);

export function unitsFor(f: Food): Unit[] {
  const g = servingGrams(f);
  const units: Unit[] = [{ key: 'serving', label: 'serving', grams: g, step: 0.25 }];
  // Household measure, e.g. "1 cup (240 ml)", "2 tbsp (32 g)", "1 bar (40 g)"
  const m = f.serving.match(/^\s*([\d.\/]+)\s+([a-zA-Z][a-zA-Z ]*?)\s*\((\d+(?:\.\d+)?)\s*(g|ml)\)/);
  if (m) {
    const name = m[2].trim().toLowerCase().replace(/s$/, '');
    if (!['serving', 'g', 'gram', 'oz'].includes(name)) units.push({ key: name, label: name, grams: Number(m[3]) / frac(m[1]), step: 0.25 });
  }
  for (const p of f.portions ?? []) {
    const pm = p.label.match(/^([\d.\/]+)\s+(.+)$/); if (!pm) continue;
    const name = pm[2].trim(); const n = frac(pm[1]) || 1;
    if (/^(g|grams?|oz|ounces?|serving|servings)$/i.test(name)) continue; // already offered
    if (!units.some((u) => u.key === name.toLowerCase().replace(/s$/, '') || u.key === name)) units.push({ key: name, label: name, grams: p.grams / n, step: n < 1 ? 0.25 : 1 });
  }
  units.push({ key: 'g', label: 'g', grams: 1, step: 10 }, { key: 'oz', label: 'oz', grams: OZ, step: 0.5 });
  if (isLiquid(f)) units.push({ key: 'ml', label: 'ml', grams: 1, step: 10 }, { key: 'floz', label: 'fl oz', grams: FLOZ, step: 1 }); // ml ≈ g for most drinks
  return units;
}

export const round = (v: number, unit: Unit) => (unit.grams === 1 ? Math.round(v) : Math.round(v * 100) / 100);
export const fmtAmount = (v: number) => (Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100));
export function qtyLabel(amount: number, unit: Unit, f: Food) {
  if (unit.key === 'serving') return `${fmtAmount(amount)} serving${amount === 1 ? '' : 's'} · ${f.serving}`;
  return `${fmtAmount(amount)} ${unit.label}`;
}
