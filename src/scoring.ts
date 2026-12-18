// Amount → level → score.
//
// For every compound a food might contain:
//   1. Estimate the amount in one serving (src/estimate.ts): USDA lab value, or the
//      ingredient-by-ingredient estimate from published concentrations.
//   2. Level = that amount compared with the amount that counts as "High" per serving:
//      at least the High amount → High · at least a third of it → Moderate · more than 2% → Low · otherwise None.
//      Only when no amount can be estimated (no published data for the ingredients)
//      does the food keep its ingredient-based level.
//   3. Pillar points = Σ weight × fraction of the High amount (capped at 1) × evidence factor,
//      capped at 40 per food. A day's score is the sum of its foods, capped at 100.
import { Food, Level, Pillar, PILLARS, registerFood } from './data/foods';
import { getCompound } from './data/compounds';
import { estimateAmount, dayEstimate, Estimate } from './estimate';

// Amount per serving that counts as "High"
export const HIGH: Record<string, { amount: number; unit: string; label: string }> = {
  Polyphenols: { amount: 500, unit: 'mg', label: '500 mg' },
  Anthocyanins: { amount: 100, unit: 'mg', label: '100 mg' },
  Flavanols: { amount: 200, unit: 'mg', label: '200 mg' }, // EFSA: 200 mg cocoa flavanols a day support blood-vessel function
  Isoflavones: { amount: 25, unit: 'mg', label: '25 mg' },
  'Prebiotic fiber': { amount: 3, unit: 'g', label: '3 g' },
  'Live cultures': { amount: 1e9, unit: 'CFU', label: '1 billion CFU' },
  Sulforaphane: { amount: 30, unit: 'mg', label: '30 mg of glucoraphanin' },
  Spermidine: { amount: 3, unit: 'mg', label: '3 mg' },
  Astaxanthin: { amount: 2, unit: 'mg', label: '2 mg' },
  'Lutein & zeaxanthin': { amount: 2000, unit: 'µg', label: '2,000 µg' },
  'Beta-carotene': { amount: 3000, unit: 'µg', label: '3,000 µg' },
  Lycopene: { amount: 5000, unit: 'µg', label: '5,000 µg' },
  Choline: { amount: 110, unit: 'mg', label: '110 mg' },
  'Dietary fiber': { amount: 6, unit: 'g', label: '6 g' },
  'Soluble fiber & plant sterols': { amount: 200, unit: 'mg', label: '200 mg of plant sterols' },
  'Caffeine & L-theanine': { amount: 80, unit: 'mg', label: '80 mg of caffeine' },
  'Omega-3 fats': { amount: 250, unit: 'mg', label: '250 mg EPA + DHA, or 1,600 mg ALA' },
};
const EVIDENCE: Record<string, number> = { Strong: 1, Moderate: 0.8, Early: 0.5, Mixed: 0.4 };
const LEVEL_FRAC: Record<Level, number> = { High: 1, Moderate: 0.6, Low: 0.25, None: 0 };

// Points a food earns per pillar at a "High" amount of each compound
export const RULES: Record<Pillar, [string, number][]> = {
  Gut: [['Live cultures', 30], ['Prebiotic fiber', 15], ['Dietary fiber', 15], ['Polyphenols', 8], ['Postbiotics', 6], ['Fermentation compounds', 6]],
  Heart: [['Omega-3 fats', 20], ['Soluble fiber & plant sterols', 15], ['Flavanols', 12], ['Dietary fiber', 10], ['Polyphenols', 10], ['Anthocyanins', 8], ['Isoflavones', 5], ['Fermentation peptides', 4]],
  Inflammation: [['Omega-3 fats', 25], ['Polyphenols', 15], ['Anthocyanins', 15], ['Sulforaphane', 12], ['Astaxanthin', 10], ['Beta-carotene', 6]],
  Brain: [['Omega-3 fats', 25], ['Choline', 15], ['Anthocyanins', 10], ['Flavanols', 8], ['Caffeine & L-theanine', 8], ['Polyphenols', 8]],
  Repair: [['Sulforaphane', 15], ['Spermidine', 12], ['Glutathione precursors', 10], ['Polyphenols', 10], ['Lycopene', 10], ['Beta-carotene', 6]],
  Eyes: [['Lutein & zeaxanthin', 25], ['Beta-carotene', 15], ['Astaxanthin', 12], ['Omega-3 fats', 10], ['Lycopene', 6]],
};
const ALL = [...new Set(PILLARS.flatMap((p) => RULES[p].map(([n]) => n)))];

export const levelOf = (frac: number): Level => (frac >= 0.999 ? 'High' : frac >= 1 / 3 ? 'Moderate' : frac > 0.02 ? 'Low' : 'None');

// Fraction of the High amount (0–1), from an amount estimate; null if the estimate has no number
export function fractionOf(compound: string, e: Estimate): number | null {
  const h = HIGH[compound];
  if (!h || e.lo == null || e.hi == null) return null;
  if (e.unit === 'CFU') { // live bacteria span orders of magnitude: compare on a log scale (10⁶ → 0, 10⁹ → 1)
    const g = Math.sqrt(Math.max(1, e.lo) * Math.max(1, e.hi));
    return Math.max(0, Math.min(1, (Math.log10(g) - 6) / 3));
  }
  let mid = e.mean ?? (e.lo + e.hi) / 2;
  if (compound === 'Omega-3 fats' && e.note === 'ALA') mid = mid * (250 / 1600); // ALA counts against its own, higher bar
  const unitScale = e.unit === h.unit ? 1 : e.unit === 'g' && h.unit === 'mg' ? 1000 : e.unit === 'mg' && h.unit === 'g' ? 0.001 : e.unit === 'mg' && h.unit === 'µg' ? 1000 : e.unit === 'µg' && h.unit === 'mg' ? 0.001 : 1;
  return Math.min(1, (mid * unitScale) / h.amount);
}

export type CompoundScore = { name: string; level: Level; frac: number; estimate: Estimate; fromAmount: boolean };

// Hint levels: what the food data or ingredient analysis said, used only when there's no amount
function hints(f: Food): Record<string, Level> {
  if (f.levelHints) return f.levelHints;
  const h: Record<string, Level> = {};
  for (const p of PILLARS) for (const [n, l] of f.compounds?.[p] || []) if (!h[n] || l !== 'None') h[n] = l;
  for (const [n, i] of Object.entries(f.compoundInfo || {})) h[n] = i.level;
  return h;
}

const cache = new WeakMap<Food, Record<string, CompoundScore>>();
export function scoreCompounds(f: Food): Record<string, CompoundScore> {
  const hit = cache.get(f); if (hit) return hit;
  const hint = hints(f); const out: Record<string, CompoundScore> = {};
  for (const name of ALL) {
    const e = estimateAmount(f, name, hint[name] ?? 'None');
    const frac = e.basis === 'measured' || e.basis === 'ingredients' ? fractionOf(name, e) : null;
    if (frac != null) out[name] = { name, level: levelOf(frac), frac, estimate: e, fromAmount: true };
    else if (e.basis === 'measured' && f.compoundInfo?.[name]) out[name] = { name, level: f.compoundInfo[name].level, frac: LEVEL_FRAC[f.compoundInfo[name].level], estimate: e, fromAmount: true };
    else if (e.basis === 'none') out[name] = { name, level: 'None', frac: 0, estimate: e, fromAmount: true };
    else { const l = hint[name] ?? 'None'; out[name] = { name, level: l, frac: LEVEL_FRAC[l], estimate: e, fromAmount: false }; }
  }
  cache.set(f, out);
  return out;
}

// Recompute a food's compound levels and pillar points from amounts
export function deriveFood(f: Food): Food {
  if ((f.origin === 'usda' || f.origin === 'off') && !f.analyzedAt) return f; // live foods wait for analysis
  const base = f.levelHints ? f : { ...f, levelHints: hints(f) }; // keep the original levels as fallbacks
  const sc = scoreCompounds(base);
  const order: Record<Level, number> = { High: 3, Moderate: 2, Low: 1, None: 0 };
  const pts = {} as Record<Pillar, number>; const compounds = {} as Record<Pillar, [string, Level][]>;
  for (const p of PILLARS) {
    let total = 0; const rows: [string, Level, number][] = [];
    for (const [name, w] of RULES[p]) {
      const c = sc[name]; const ev = EVIDENCE[getCompound(name)?.strength ?? 'Early'] ?? 0.5;
      total += w * c.frac * ev; rows.push([name, c.level, c.frac]);
    }
    pts[p] = Math.min(40, Math.round(total));
    compounds[p] = rows.sort((a, b) => order[b[1]] - order[a[1]] || b[2] - a[2]).slice(0, 4).map(([n, l]) => [n, l]);
  }
  return { ...base, pts, compounds };
}

// A day's level for a compound: from the summed amount when there is one, otherwise the best food level
export function dayLevel(items: { food: Food; servings: number }[], name: string): { level: Level; frac: number } {
  const e = dayEstimate(items.map((d) => ({ ...d, level: scoreCompounds(d.food)[name]?.level ?? 'None' })), name);
  const fr = e.basis === 'measured' || e.basis === 'ingredients' ? fractionOf(name, e) : null;
  if (fr != null) return { level: levelOf(fr), frac: fr };
  const order: Level[] = ['High', 'Moderate', 'Low', 'None'];
  const best = order.find((l) => items.some((d) => scoreCompounds(d.food)[name]?.level === l)) ?? 'None';
  return { level: best, frac: LEVEL_FRAC[best] };
}

export function deriveAndRegister(f: Food): Food { const d = deriveFood(f); registerFood(d); return d; }
