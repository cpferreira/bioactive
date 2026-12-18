// Pure functions: everything the Figma prototype faked with variables.
import { retention } from './retention';
import { pillarScores } from './scoring';
import { FOODS, getFood, MICROS, MICRO_DV, MICRO_DEC, MICRO_UNIT, PILLARS, Pillar, microNum, PRODUCT_IDS, Food } from './data/foods';

export type Meal = 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner';
export const MEALS: Meal[] = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
export type Entry = { id: string; foodId: string; meal: Meal; time: string; servings: number; amount?: number; unit?: string; prep?: string; isNew?: boolean };
export type Activity = { id: string; type: string; minutes: number; intensity?: string; kcal?: number; source: 'watch' | 'manual'; time: string };
export type DayLog = { entries: Entry[]; waterOz: number; activities: Activity[]; steps?: number };
export type Targets = { kcal: number; protein: number; carbs: number; fat: number; fiber: number };
export type Split = { protein: number; carbs: number; fat: number }; // % of calories, sums to 100
export const DEFAULT_SPLIT: Split = { protein: 24, carbs: 47, fat: 29 };
// Cronometer-style: grams follow from calories × split (4 / 4 / 9 kcal per g)
export const gramsFrom = (kcal: number, sp: Split) => ({ protein: Math.round((kcal * sp.protein) / 100 / 4), carbs: Math.round((kcal * sp.carbs) / 100 / 4), fat: Math.round((kcal * sp.fat) / 100 / 9) });
export const activityKcal = (day: DayLog) => day.activities.reduce((n, a) => n + (a.kcal || 0), 0);
// Exercise the person already counts in their calorie goal. Only logged exercise beyond
// `planned` adds to a day's goal, and those extra calories go to macros by `split`.
export type ExercisePlan = { planned: number; split: Split };
export const EVEN_SPLIT: Split = { protein: 33, carbs: 34, fat: 33 };
export const DEFAULT_EXERCISE: ExercisePlan = { planned: 0, split: EVEN_SPLIT };
export const exerciseBonus = (day: DayLog, ex: ExercisePlan | null) => (ex ? Math.max(0, activityKcal(day) - ex.planned) : 0);
// Day's targets: the base goal, plus any exercise beyond the plan (when that preference is on)
export function dayTargets(base: Targets, sp: Split, day: DayLog, ex: ExercisePlan | null): Targets & { bonus: number } {
  const bonus = exerciseBonus(day, ex);
  const g0 = gramsFrom(base.kcal, sp); const g1 = gramsFrom(bonus, ex?.split ?? sp);
  return { ...base, kcal: base.kcal + bonus, protein: g0.protein + g1.protein, carbs: g0.carbs + g1.carbs, fat: g0.fat + g1.fat, bonus };
}

export const WATER_GOAL_OZ = 91;
export const DEFAULT_TARGETS: Targets = { kcal: 2000, protein: 120, carbs: 235, fat: 64, fiber: 30 };
export const TARGET_RANGE: Record<keyof Targets, [number, number, number, string]> = {
  kcal: [1200, 4000, 50, 'kcal'], protein: [40, 250, 5, 'g'], carbs: [100, 400, 5, 'g'], fat: [30, 150, 2, 'g'], fiber: [20, 60, 1, 'g'],
};

export const emptyDay = (): DayLog => ({ entries: [], waterOz: 0, activities: [] });

export type Totals = {
  kcal: number; protein: number; carbs: number; fat: number; fiber: number;
  micros: number[]; scores: Record<Pillar, number>; safety: number | null; meals: Record<Meal, number>; count: number;
};

export function totals(day: DayLog): Totals {
  const t: Totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, micros: MICROS.map(() => 0), scores: { Gut: 0, Heart: 0, Inflammation: 0, Brain: 0, Repair: 0, Eyes: 0 }, safety: null, meals: { Breakfast: 0, Lunch: 0, Snack: 0, Dinner: 0 }, count: 0 };
  let safetyW = 0; let safetyK = 0;
  for (const e of day.entries) {
    const f = getFood(e.foodId); if (!f) continue;
    const s = e.servings;
    t.kcal += f.kcal * s; t.protein += f.protein * s; t.carbs += f.carbs * s; t.fat += f.fat * s; t.fiber += f.fiber * s;
    const ret = retention(f, e.prep); // cooking losses (USDA retention factors)
    microNum(f).forEach((v, i) => (t.micros[i] += v * s * (ret ? ret[i] : 1)));
    if (f.safety >= 0) { safetyW += f.kcal * s * f.safety; safetyK += f.kcal * s; }
    t.meals[e.meal] += f.kcal * s;
    t.count += 1;
  }
  // Pillar scores come from the day's summed compound amounts, so each compound stops counting at its daily amount
  t.scores = pillarScores(day.entries.map((e) => ({ food: getFood(e.foodId)!, servings: e.servings })).filter((x) => x.food));
  t.safety = safetyK > 0 ? Math.round(safetyW / safetyK) : null;
  t.kcal = Math.round(t.kcal);
  return t;
}

// Average of several days' totals (for weekly gaps)
export function averageTotals(list: Totals[]): Totals {
  const base = totals(emptyDay()); const n = list.length;
  if (!n) return base;
  const avg = (f: (t: Totals) => number) => list.reduce((a, t) => a + f(t), 0) / n;
  base.kcal = Math.round(avg((t) => t.kcal)); base.protein = avg((t) => t.protein); base.carbs = avg((t) => t.carbs); base.fat = avg((t) => t.fat); base.fiber = avg((t) => t.fiber);
  base.micros = base.micros.map((_, i) => avg((t) => t.micros[i]));
  for (const p of PILLARS) base.scores[p] = Math.round(avg((t) => t.scores[p]));
  base.count = Math.round(avg((t) => t.count));
  return base;
}

// ---------- formatting ----------
export const comma = (n: number) => Math.round(n).toLocaleString('en-US');
export const microPct = (i: number, v: number) => Math.round((v / MICRO_DV[i]) * 100);
export function fmtMicro(i: number, v: number) {
  const d = MICRO_DEC[i];
  const s = d ? (Math.round(v * 10) / 10).toFixed(1) : comma(v);
  return `${s} ${MICRO_UNIT[i]}`;
}
export const fmtOz = (oz: number, metric: boolean) => (metric ? `${comma(oz * 29.5735)} ml` : `${comma(oz)} oz`);

// ---------- gaps (Plan) ----------
export type Gap = { key: string; label: string; have: number; target: number; unit: string; pct: number; kind: 'micro' | 'fiber' | 'pillar'; index?: number };

export function gaps(t: Totals, targets: Targets, limit = 5): Gap[] {
  const out: Gap[] = [];
  MICROS.forEach((name, i) => out.push({ key: name, label: name, have: t.micros[i], target: MICRO_DV[i], unit: MICRO_UNIT[i], pct: t.micros[i] / MICRO_DV[i], kind: 'micro', index: i }));
  out.push({ key: 'Fiber', label: 'Fiber', have: t.fiber, target: targets.fiber, unit: 'g', pct: t.fiber / targets.fiber, kind: 'fiber' });
  for (const p of PILLARS) out.push({ key: p, label: pillarLabel(p), have: t.scores[p], target: 100, unit: 'pts', pct: t.scores[p] / 100, kind: 'pillar' });
  // Vitamin D and B12 etc. fully met drop out; skip micros that are nearly impossible from food alone? keep all.
  return out.filter((g) => g.pct < 1).sort((a, b) => a.pct - b.pct).slice(0, limit);
}
export const pillarLabel = (p: Pillar) => ({ Gut: 'Gut Health', Heart: 'Heart & Metabolism', Inflammation: 'Inflammation & Defense', Brain: 'Brain & Energy', Repair: 'Cellular Repair', Eyes: 'Eyes & Skin' }[p]);

export function fmtGap(g: Gap) {
  const left = Math.max(0, g.target - g.have);
  if (g.kind === 'pillar') return { sub: `${Math.round(g.have)} of 100`, go: left <= 0 ? 'Met' : `${Math.round(left)} pts` };
  if (g.kind === 'fiber') return { sub: `${Math.round(g.have)} of ${g.target} g`, go: left <= 0 ? 'Met' : `${Math.round(left)} g` };
  const i = g.index!;
  const dec = MICRO_DEC[i];
  const f = (v: number) => (dec ? (Math.round(v * 10) / 10).toFixed(1) : comma(v));
  return { sub: `${f(g.have)} of ${f(g.target)} ${g.unit}`, go: left <= 0 ? 'Met' : `${f(left)} ${g.unit}` };
}

// Foods (from Plan products) that contain a gap nutrient, best first.
export function foodsFor(g: Gap): { food: Food; caption: string }[] {
  const prods = PRODUCT_IDS.concat('teriyaki-salmon').map((id) => getFood(id)!);
  const scored = prods.map((f) => {
    if (g.kind === 'micro') { const v = microNum(f)[g.index!]; return { f, v, cap: `+${fmtMicro(g.index!, v)}` }; }
    if (g.kind === 'fiber') return { f, v: f.fiber, cap: `+${f.fiber} g` };
    const v = f.pts[g.key as Pillar]; const lvl = v >= 12 ? 'High' : v >= 5 ? 'Moderate' : 'Low';
    const comp = (f.compounds[g.key as Pillar] || []).find((c) => c[1] !== 'None');
    return { f, v, cap: `${lvl} ${comp ? comp[0].toLowerCase() : ''}`.trim() };
  });
  return scored.filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, 3).map((x) => ({ food: x.f, caption: x.cap }));
}

// ---------- recommendations (Home) ----------
export type Rec = { title: string; body: string; target?: string };
export function recommendations(day: DayLog, t: Totals, metric: boolean): Rec[] {
  const recs: Rec[] = [];
  const run = day.activities.find((a) => /run|hiit|cycle/i.test(a.type));
  const kPct = Math.round((t.micros[17] / 4700) * 100);
  if (run) recs.push({ title: 'Replace electrolytes', body: `Your ${run.minutes}-min ${run.type.toLowerCase()} likely cost about ${(run.minutes * 0.018).toFixed(1)} L of sweat, and potassium is at ${kPct}%. Coconut water or a banana helps.`, target: 'coconut-water' });
  if (day.waterOz < WATER_GOAL_OZ) recs.push({ title: 'Drink more water', body: `${fmtOz(day.waterOz, metric).replace(/ (oz|ml)$/, '')} of ${fmtOz(WATER_GOAL_OZ, metric)} so far. Keep sipping through the afternoon.` });
  const low = PILLARS.slice().sort((a, b) => t.scores[a] - t.scores[b])[0];
  const best = PRODUCT_IDS.map((id) => getFood(id)!).sort((a, b) => b.pts[low] - a.pts[low])[0];
  const comp = (best.compounds[low] || []).find((c) => c[1] !== 'None');
  const what = comp ? `${comp[1] === 'High' ? 'rich in' : 'a good source of'} ${comp[0].toLowerCase()}` : 'a good fit';
  recs.push({ title: `Boost ${pillarLabel(low)}`, body: `${best.title.split(',')[0]} is ${what}. One serving adds about ${best.pts[low]} points to ${pillarLabel(low)}.`, target: best.id });
  return recs;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const nowTime = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const allFoods = () => FOODS;
