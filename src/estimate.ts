// How much of a compound is in one serving.
//
// 1. Measured: the analysis server summed USDA FoodData Central values for this food's
//    ingredients (carotenoids, omega-3s, choline, sterols, caffeine, fiber).
// 2. Estimated from ingredients: each ingredient (grams per serving) is matched to a
//    typical concentration range per 100 g; ranges are scaled to the grams and summed.
// 3. Estimated from level: no ingredient has published values, so the range typical of
//    foods with the same level (High / Moderate / Low) is scaled to the serving weight.
// 4. Not quantified: no amount data exists for this compound class.
import { Food, Level } from './data/foods';
import { CONCENTRATIONS, BUNDLED_COMPONENTS, Conc } from './data/concentrations';
import { lookup, DbHit } from './compounddb';

// Compound classes with measured food data (Phenol-Explorer, USDA Flavonoid Database)
export const DB_COMPOUNDS = ['Polyphenols', 'Anthocyanins', 'Flavanols', 'Isoflavones'];
import { getCompound } from './data/compounds';

export type Confidence = 'Measured' | 'Estimated' | 'None' | 'Unknown';
// Where the amount came from: lab value, ingredient concentrations, the food's level (no data), or nothing
export type Basis = 'measured' | 'ingredients' | 'level' | 'none' | 'unknown';
export type Estimate = {
  amount: string;           // "80–250 mg", "7,325 µg", "0 mg", "Not quantified"
  confidence: Confidence;
  method: string;           // one-paragraph explanation for Data confidence
  parts: string[];          // per-ingredient working, e.g. "Blueberries · 80–250 mg per 100 g × 190 g"
  lo?: number; hi?: number; unit?: string; note?: string; // numeric range, when there is one
  mean?: number;            // best single value (mean of lab measurements), when known
  sources?: string[];       // databases the numbers came from
  basis: Basis;
};

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
const pow10 = (v: number) => {
  if (v <= 0) return '0';
  let e = Math.floor(Math.log10(v)); let m = Math.round(v / Math.pow(10, e));
  if (m === 10) { m = 1; e += 1; }
  return `${m === 1 ? '' : `${m}×`}10${String(e).split('').map((d) => SUP[d] ?? d).join('')}`;
};
export function fmtNum(v: number, unit: string): string {
  if (unit === 'CFU') return pow10(v);
  if (v >= 10000) return String(Math.round(v / 100) * 100);
  if (v >= 1000) return String(Math.round(v / 10) * 10);
  if (v >= 10) return String(Math.round(v));
  if (v >= 1) return v.toFixed(1).replace(/\.0$/, '');
  return v.toFixed(2).replace(/0$/, '');
}
const withCommas = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const range = (lo: number, hi: number, unit: string) => {
  const a = withCommas(fmtNum(lo, unit)), b = withCommas(fmtNum(hi, unit));
  return `${a === b ? a : `${a}–${b}`} ${unit}`;
};

function servingGrams(f: Food): number {
  if (f.servingGrams) return f.servingGrams;
  const m = f.serving.match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/i);
  return m ? Number(m[1]) : 100;
}
export function componentsOf(f: Food): { name: string; grams: number }[] {
  if (f.components?.length) return f.components;
  if (BUNDLED_COMPONENTS[f.id]) return BUNDLED_COMPONENTS[f.id];
  return [{ name: f.title, grams: servingGrams(f) }];
}
// "7,325 µg" → { lo, hi, unit }; compound strings like "EPA + DHA 2,149 mg · ALA 300 mg" are left alone
function measuredNumber(s: string): { lo?: number; hi?: number; unit?: string } {
  if (s.includes('·')) return {};
  const m = s.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(µg|mg|g)\b/);
  return m ? { lo: Number(m[1]), hi: Number(m[1]), unit: m[2] } : {};
}
const COOKED_RE = /cook|steam|boil|roast|saut|fried|fry|stir|blanch|microwav|grill|bak/;
const match = (entries: Conc[], name: string) => {
  const n = name.toLowerCase(); const cooked = COOKED_RE.test(n);
  return entries.find((e) => n.includes(e.key) && (e.cooked == null || e.cooked === cooked)) ?? entries.find((e) => n.includes(e.key) && e.cooked === false);
};
const midOf = (e: Conc) => e.mean ?? (e.range[0] + e.range[1]) / 2;

export function estimateAmount(f: Food, compound: string, level: Level): Estimate {
  const info = f.compoundInfo?.[compound];
  const unit = CONCENTRATIONS[compound]?.unit ?? getCompound(compound)?.unit ?? 'mg';

  if (info?.amount && info.source === 'USDA') {
    return {
      amount: info.amount, confidence: 'Measured', parts: [], basis: 'measured', ...measuredNumber(info.amount),
      method: `USDA lab measurements for ${info.from?.length ? info.from.join(', ').toLowerCase() : 'this food'}, scaled to one serving. They’re averages across samples, so a specific product can differ a little.`,
    };
  }
  if (compound === 'Dietary fiber' && f.fiber > 0) {
    return { amount: `${f.fiber} g`, confidence: 'Measured', parts: [], basis: 'measured', lo: f.fiber, hi: f.fiber, unit: 'g', method: `From this food’s nutrition facts (${f.source || 'label'}).` };
  }
  // Measured databases first, ingredient by ingredient; the hand-built table only fills gaps
  if (DB_COMPOUNDS.includes(compound)) {
    const comps = componentsOf(f); const table0 = CONCENTRATIONS[compound];
    let lo = 0, hi = 0, mean = 0, dbN = 0, est = 0, samples = 0; const parts: string[] = []; const srcs = new Set<string>();
    for (const c of comps) {
      const h: DbHit | null = lookup(compound, c.name);
      if (h) {
        const k = (c.grams / 100) * h.factor;
        lo += h.min * k; hi += h.max * k; mean += h.mean * k; dbN++; samples += h.n ?? 0; srcs.add(h.source);
        if (h.mean > 0) parts.push(`${c.name} · ${fmtNum(h.mean * h.factor, unit)} ${unit} per 100 g${h.factor !== 1 ? ' (cooked)' : ''} × ${Math.round(c.grams)} g · ${h.source}: ${h.food}`);
        continue;
      }
      const e = table0 ? match(table0.entries, c.name) : undefined;
      if (e) { lo += (e.range[0] * c.grams) / 100; hi += (e.range[1] * c.grams) / 100; mean += (midOf(e) * c.grams) / 100; est++; parts.push(`${c.name} · ${range(e.range[0], e.range[1], unit)} per 100 g × ${Math.round(c.grams)} g · typical range`); }
    }
    if (dbN || est) {
      if (mean <= 0) return { amount: `0 ${unit}`, confidence: 'None', parts: [], lo: 0, hi: 0, mean: 0, unit, basis: 'none', sources: [...srcs], method: `Not detected in lab measurements of this food’s ingredients (${[...srcs].join(', ')}).` };
      const measured = !est;
      return {
        amount: `${withCommas(fmtNum(mean, unit))} ${unit}`, confidence: measured ? 'Measured' : 'Estimated', parts, lo, hi, mean, unit, basis: 'ingredients', sources: [...srcs],
        method: measured
          ? `Average of lab measurements in ${[...srcs].join(' and ')}${samples ? ` (${samples.toLocaleString('en-US')} samples)` : ''}, scaled to one serving. Published values for this kind of food range from ${range(lo, hi, unit)}; variety, ripeness, storage and cooking decide where yours falls.`
          : `Partly from lab measurements (${[...srcs].join(', ') || 'none'}) and partly from typical ranges for ingredients those databases don’t cover. Range ${range(lo, hi, unit)}.`,
      };
    }
  }
  // Live cultures: heat treatment after fermentation kills them (Rezac et al. 2018); the FDA yogurt standard (21 CFR 131.200) requires such products to say so
  if (compound === 'Live cultures') {
    const text = [f.title, f.log, ...(f.ok || []), f.ingredients ?? ''].join(' ').toLowerCase();
    if (/heat[- ]?treated|pasteuri[sz]ed after|does not contain live|shelf[- ]stable/.test(text)) {
      return { amount: '0 CFU', confidence: 'None', parts: [], lo: 0, hi: 0, mean: 0, unit: 'CFU', basis: 'none', method: 'Heat-treated after fermentation, which kills the live cultures.' };
    }
  }
  const table = CONCENTRATIONS[compound];
  if (table) {
    const comps = componentsOf(f);
    let lo = 0, hi = 0, mean = 0; const parts: string[] = []; let matchedG = 0; const notes = new Set<string>(); const srcs = new Set<string>(); let sourced = 0, samples = 0;
    for (const c of comps) {
      const e = match(table.entries, c.name);
      if (!e) continue;
      lo += (e.range[0] * c.grams) / 100; hi += (e.range[1] * c.grams) / 100; mean += (midOf(e) * c.grams) / 100; matchedG += c.grams;
      if (e.note) notes.add(e.note);
      if (e.src) { srcs.add(e.src.replace(/ \(.*\)$/, '')); sourced++; samples += e.n ?? 0; }
      parts.push(e.mean != null
        ? `${c.name} · ${fmtNum(e.mean, unit)} ${unit} per 100 g${e.cooked ? ' (cooked)' : ''} × ${Math.round(c.grams)} g · ${e.src}`
        : `${c.name} · ${range(e.range[0], e.range[1], unit)} per 100 g × ${Math.round(c.grams)} g`);
    }
    if (parts.length) {
      const label = notes.size === 1 ? `${[...notes][0]} ` : '';
      if (sourced === parts.length) {
        if (mean <= 0) return { amount: `0 ${unit}`, confidence: 'None', parts: [], lo: 0, hi: 0, mean: 0, unit, basis: 'none', sources: [...srcs], method: `Not detected in published measurements of this food’s ingredients (${[...srcs].join(', ')}).` };
        return {
          amount: `${label}${withCommas(fmtNum(mean, unit))} ${unit}`, confidence: compound === 'Live cultures' ? 'Estimated' : 'Measured', parts, lo, hi, mean, unit, note: notes.size === 1 ? [...notes][0] : undefined, basis: 'ingredients', sources: [...srcs],
          method: `Average of published measurements of ${table.basis} (${[...srcs].join(', ')}${samples ? `; ${samples.toLocaleString('en-US')} samples` : ''}), scaled to one serving. Published values range from ${range(lo, hi, unit)}; variety, storage and cooking decide where yours falls.`,
        };
      }
      return {
        amount: `${label}${range(lo, hi, unit)}`, confidence: 'Estimated', parts, lo, hi, unit, note: notes.size === 1 ? [...notes][0] : undefined, basis: 'ingredients',
        method: `Calculated from published amounts of ${table.basis} in ${parts.length > 1 ? 'each ingredient' : 'this food'}, scaled to one serving. Not measured in this product; variety, ripeness, storage and cooking can move it anywhere in the range.`,
      };
    }
    // Data-backed nutrients (carotenoids, omega-3s, choline): the table covers the meaningful sources
    if (!table.bands) return { amount: `0 ${unit}`, confidence: 'None', parts: [], lo: 0, hi: 0, unit, basis: 'none', method: `None of this food’s ingredients contain a meaningful amount.` };
  }
  if (level === 'None') {
    return { amount: `0 ${unit}`, confidence: 'None', parts: [], lo: 0, hi: 0, unit, basis: 'none', method: `None of this food’s ingredients contain it.` };
  }
  if (table) {
    if (table.bands && level in table.bands) {
      const [bl, bh] = table.bands[level as 'High' | 'Moderate' | 'Low'];
      const g = servingGrams(f);
      if (compound === 'Prebiotic fiber' && f.fiber >= 0) { // can't exceed the food's total fiber
        const lo2 = Math.min((bl * g) / 100, f.fiber), hi2 = Math.min((bh * g) / 100, f.fiber);
        if (hi2 <= 0) return { amount: '0 g', confidence: 'None', parts: [], lo: 0, hi: 0, unit, basis: 'none', method: 'This food has no fiber, so it has no prebiotic fiber.' };
        return { amount: range(lo2, hi2, unit), confidence: 'Estimated', parts: [], lo: lo2, hi: hi2, unit, basis: 'level', method: `There are no published amounts for this food, so this is the usual range for foods with a ${level.toLowerCase()} level, capped at its total fiber (${f.fiber} g). A rough guide only.` };
      }
      return {
        amount: range((bl * g) / 100, (bh * g) / 100, unit), confidence: 'Estimated', parts: [], lo: (bl * g) / 100, hi: (bh * g) / 100, unit, basis: 'level',
        method: `There are no published amounts for this food, so this is the usual range for foods with a ${level.toLowerCase()} level (${range(bl, bh, unit)} per 100 g), scaled to the ${Math.round(g)} g serving. A rough guide only.`,
      };
    }
  }
  return {
    amount: 'Not quantified', confidence: 'Unknown', parts: [], basis: 'unknown',
    method: `Food-composition databases don’t measure ${compound.toLowerCase()} yet, so there’s no amount. The level reflects the food’s ingredients and how it’s made.`,
  };
}

// A day's amount: each logged food's estimate × servings, summed. Measured values
// (single numbers like "7,325 µg") count as both ends of the range.
export function dayEstimate(items: { food: Food; servings: number; level: Level }[], compound: string): Estimate {
  let lo = 0, hi = 0, unit = CONCENTRATIONS[compound]?.unit ?? getCompound(compound)?.unit ?? 'mg';
  let measured = 0, estimated = 0, unknown = 0; const parts: string[] = [];
  for (const { food, servings, level } of items) {
    const e = estimateAmount(food, compound, level);
    if (e.confidence === 'None') continue;
    let a = e.lo, b = e.hi;
    if (e.confidence === 'Measured') { const m = e.amount.replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(µg|mg|g)/); if (m) { a = b = Number(m[1]); unit = m[2]; } }
    if (a == null || b == null) { unknown++; continue; }
    lo += a * servings; hi += b * servings; if (e.confidence === 'Measured') measured++; else estimated++;
    parts.push(`${food.title.split(',')[0]}${servings !== 1 ? ` × ${servings}` : ''} · ${e.amount}`);
  }
  if (!parts.length) return { amount: unknown ? 'Not quantified' : `0 ${unit}`, confidence: unknown ? 'Unknown' : 'None', parts: [], basis: unknown ? 'unknown' : 'none', method: unknown ? `There isn’t reliable food-composition data for ${compound.toLowerCase()} yet.` : `None of the foods logged are a known source of ${compound.toLowerCase()}.` };
  return {
    amount: range(lo, hi, unit), confidence: estimated ? 'Estimated' : 'Measured', parts, lo, hi, unit, basis: estimated ? 'ingredients' : 'measured',
    method: `Each logged food’s amount, times the servings you logged, added together.${unknown ? ' Some foods couldn’t be quantified and aren’t included.' : ''}`,
  };
}
