// Food analysis pipeline. Pure TypeScript with fetch injected, so it runs in the
// Supabase Edge Function (Deno) and in local tests (Node).
//
//   product (barcode / search)  →  Claude breaks it into ingredients with gram amounts,
//   rates additives, and gives levels for compounds USDA doesn't measure
//   →  each ingredient is matched to a USDA FoodData Central food
//   →  measured compounds (carotenoids, omega-3s, choline, sterols, caffeine, fiber) and
//      micronutrients are summed from USDA values  →  pillar scores + safety score.
//
// Numbers come from USDA wherever USDA measures them; the AI only supplies the
// ingredient breakdown and levels for compound classes that have no USDA data.

export const PIPELINE_VERSION = 1;

export type Level = 'High' | 'Moderate' | 'Low' | 'None';
export type Pillar = 'Gut' | 'Heart' | 'Inflammation' | 'Brain' | 'Repair' | 'Eyes';
export const PILLARS: Pillar[] = ['Gut', 'Heart', 'Inflammation', 'Brain', 'Repair', 'Eyes'];

export type ProductInput = {
  id: string; name: string; brand?: string; serving: string; servingGrams?: number;
  ingredients?: string; category?: string; kcal?: number;
};
export type Component = { name: string; usdaQuery: string; grams: number; match?: string; fdcId?: number };
export type CompoundResult = { name: string; level: Level; source: 'USDA' | 'AI'; amount?: string; from?: string[] };
export type Flag = { name: string; where: string; note: string; status: 'Mixed evidence' | 'Evidence of concern' };
export type Analysis = {
  version: number; id: string;
  components: Component[];
  pts: Record<Pillar, number>;
  compounds: Record<Pillar, [string, Level][]>;
  compoundInfo: Record<string, CompoundResult>;
  safety: number; flags: Flag[]; ok: string[];
  micros: number[] | null; // per serving, app MICROS order, summed from USDA matches
  model: string; analyzedAt: string;
};
type Fetch = (url: string, init?: any) => Promise<{ ok: boolean; status: number; json(): Promise<any>; text(): Promise<string> }>;
export type Env = { anthropicKey: string; usdaKey: string; model?: string; fetch: Fetch };

// ---------- compound vocabulary ----------
// Evidence weight follows the app's compound table (Strong / Moderate / Early / Mixed).
const EVIDENCE: Record<string, number> = { Strong: 1, Moderate: 0.8, Early: 0.5, Mixed: 0.4 };
const STRENGTH: Record<string, string> = {
  'Live cultures': 'Moderate', Postbiotics: 'Early', 'Prebiotic fiber': 'Strong', Polyphenols: 'Moderate', 'Soluble fiber & plant sterols': 'Strong',
  'Omega-3 fats': 'Moderate', 'Fermentation peptides': 'Early', 'Dairy fats (CLA)': 'Mixed', 'Fermentation compounds': 'Early', Choline: 'Moderate',
  'Milk peptides': 'Early', 'Caffeine & L-theanine': 'Moderate', Anthocyanins: 'Moderate', Spermidine: 'Early', 'Glutathione precursors': 'Early',
  Sulforaphane: 'Early', 'Lutein & zeaxanthin': 'Moderate', 'Beta-carotene': 'Moderate', Astaxanthin: 'Early', Lycopene: 'Moderate', 'Dietary fiber': 'Strong',
};
// Compounds USDA doesn't measure: the AI gives a level
export const AI_COMPOUNDS = ['Live cultures', 'Postbiotics', 'Prebiotic fiber', 'Polyphenols', 'Fermentation peptides', 'Dairy fats (CLA)', 'Fermentation compounds', 'Milk peptides', 'Anthocyanins', 'Spermidine', 'Glutathione precursors', 'Sulforaphane', 'Astaxanthin'];

// Pillar weights: points a food earns at a "High" amount of each compound
const RULES: Record<Pillar, [string, number][]> = {
  Gut: [['Live cultures', 30], ['Prebiotic fiber', 15], ['Dietary fiber', 15], ['Polyphenols', 8], ['Postbiotics', 6], ['Fermentation compounds', 6]],
  Heart: [['Omega-3 fats', 20], ['Soluble fiber & plant sterols', 15], ['Dietary fiber', 10], ['Polyphenols', 10], ['Anthocyanins', 8], ['Fermentation peptides', 4]],
  Inflammation: [['Omega-3 fats', 25], ['Polyphenols', 15], ['Anthocyanins', 15], ['Sulforaphane', 12], ['Astaxanthin', 10], ['Beta-carotene', 6]],
  Brain: [['Omega-3 fats', 25], ['Choline', 15], ['Anthocyanins', 10], ['Caffeine & L-theanine', 8], ['Polyphenols', 8]],
  Repair: [['Sulforaphane', 15], ['Spermidine', 12], ['Glutathione precursors', 10], ['Polyphenols', 10], ['Lycopene', 10], ['Beta-carotene', 6]],
  Eyes: [['Lutein & zeaxanthin', 25], ['Beta-carotene', 15], ['Astaxanthin', 12], ['Omega-3 fats', 10], ['Lycopene', 6]],
};
const LEVEL_FRAC: Record<Level, number> = { High: 1, Moderate: 0.6, Low: 0.25, None: 0 };

// ---------- USDA nutrient numbers ----------
// Micronutrients in the app's MICROS order (A RAE, B6, B12, C, D, E, K, folate DFE, niacin, riboflavin, thiamin, Ca, Cu, Fe, Mg, Mn, P, K, Se, Zn)
const MICRO_NUM = ['320', '415', '418', '401', '328', '323', '430', '435', '406', '405', '404', '301', '312', '303', '304', '315', '305', '306', '317', '309'];
// Measured compounds: [display name, nutrient numbers, unit, reference amount per serving that counts as "High"]
const MEASURED: { name: string; nums: string[]; unit: string; ref: number; scale?: number }[] = [
  { name: 'Lutein & zeaxanthin', nums: ['338'], unit: 'µg', ref: 2000 },
  { name: 'Beta-carotene', nums: ['321'], unit: 'µg', ref: 3000 },
  { name: 'Lycopene', nums: ['337'], unit: 'µg', ref: 5000 },
  { name: 'Choline', nums: ['421'], unit: 'mg', ref: 110 },
  { name: 'Soluble fiber & plant sterols', nums: ['636'], unit: 'mg', ref: 200 },
  { name: 'Caffeine & L-theanine', nums: ['262'], unit: 'mg', ref: 80 },
  { name: 'Dietary fiber', nums: ['291'], unit: 'g', ref: 6 },
];
const N = { kcal: '208', epa: '629', dha: '621', dpa: '631', ala: '851', alaAny: '619' };

function nutrientMap(list: any[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const n of list || []) {
    const num = n.nutrientNumber ?? n.nutrient?.number; const v = n.value ?? n.amount;
    if (num && typeof v === 'number') m[String(num)] = v;
  }
  return m;
}
const fmtAmt = (v: number, unit: string) => `${v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(0) : v.toFixed(1)} ${unit}`;
const levelOf = (frac: number): Level => (frac >= 0.66 ? 'High' : frac >= 0.33 ? 'Moderate' : frac > 0.02 ? 'Low' : 'None');

// ---------- step 1: AI ingredient breakdown ----------
const SYSTEM = `You analyze foods for a nutrition app. Reply with one JSON object only, no prose, no code fences.

Given a food product, return:
{
  "components": [{ "name": string, "usdaQuery": string, "grams": number }],
  "compounds": [{ "name": string, "level": "High" | "Moderate" | "Low", "from": string }],
  "ingredients": [{ "name": string, "rating": "No concern" | "Mixed evidence" | "Evidence of concern", "note": string }]
}

components: the whole foods that make up ONE serving, with estimated grams that add up to the serving weight. Use the ingredient list order and typical recipes to estimate proportions. For a single food (e.g. "Blueberries, raw") return one component. usdaQuery must be a plain generic description that matches a USDA SR Legacy or Foundation food (e.g. "Oats, rolled, dry", "Almonds, raw", "Salmon, Atlantic, farmed, cooked"). Skip additives, salt, water and anything under 1 g.

compounds: ONLY these names, and only when the food plausibly contains a meaningful amount: ${AI_COMPOUNDS.join(', ')}. "Live cultures" only for products that are fermented AND not heat-treated after fermentation (e.g. kefir, yogurt with live cultures, unpasteurized sauerkraut). Be conservative: when unsure, use a lower level or leave it out. "from" names the component it comes from.

ingredients: every ingredient on the label (or the food itself if there is no list), rated on human evidence and FDA/EFSA reviews. Being processed is not a concern by itself. Use "Evidence of concern" only for additives with consistent evidence of harm at normal intakes (e.g. partially hydrogenated oils, potassium bromate). Notes are one short neutral sentence and only for non-"No concern" items.`;

export async function breakdown(p: ProductInput, env: Env): Promise<{ components: Component[]; compounds: { name: string; level: Level; from: string }[]; ingredients: { name: string; rating: string; note: string }[] }> {
  const user = JSON.stringify({ name: p.name, brand: p.brand, serving: p.serving, servingGrams: p.servingGrams, category: p.category, ingredients: p.ingredients, kcalPerServing: p.kcal });
  const r = await env.fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: env.model ?? 'claude-haiku-5-5', max_tokens: 2000, system: SYSTEM, messages: [{ role: 'user', content: user }] }),
  });
  if (!r.ok) throw new Error(`AI ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  const text: string = (j.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  const out = JSON.parse(text.slice(s, e + 1));
  return {
    components: (out.components || []).filter((c: any) => c && c.usdaQuery && c.grams > 0).slice(0, 12).map((c: any) => ({ name: String(c.name), usdaQuery: String(c.usdaQuery), grams: Number(c.grams) })),
    compounds: (out.compounds || []).filter((c: any) => AI_COMPOUNDS.includes(c.name) && ['High', 'Moderate', 'Low'].includes(c.level)),
    ingredients: (out.ingredients || []).filter((i: any) => i && i.name).slice(0, 40),
  };
}

// ---------- step 2: match components to USDA ----------
export async function matchUSDA(c: Component, env: Env): Promise<Record<string, number> | null> {
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${env.usdaKey}&pageSize=1&dataType=Foundation,SR%20Legacy&query=${encodeURIComponent(c.usdaQuery)}`;
  const r = await env.fetch(url);
  if (!r.ok) return null;
  const f = (await r.json()).foods?.[0];
  if (!f) return null;
  c.match = f.description; c.fdcId = f.fdcId;
  return nutrientMap(f.foodNutrients); // per 100 g
}

// ---------- step 3: combine and score ----------
export function score(p: ProductInput, comps: Component[], per100: (Record<string, number> | null)[], ai: { name: string; level: Level; from: string }[], ingr: { name: string; rating: string; note: string }[], model: string): Analysis {
  // Calibrate grams so matched components add up to the label's calories, when known
  let compKcal = 0;
  comps.forEach((c, i) => { const n = per100[i]; if (n) compKcal += ((n[N.kcal] ?? 0) * c.grams) / 100; });
  const cal = p.kcal && compKcal > 0 ? Math.min(2, Math.max(0.5, p.kcal / compKcal)) : 1;
  const sum = (nums: string[]) => {
    let total = 0; const from: string[] = [];
    comps.forEach((c, i) => { const n = per100[i]; if (!n) return; const v = nums.reduce((a, k) => a + (n[k] ?? 0), 0) * (c.grams * cal) / 100; if (v > 0) { total += v; from.push(c.name); } });
    return { total, from };
  };
  const info: Record<string, CompoundResult> = {};
  const frac: Record<string, number> = {};
  for (const m of MEASURED) {
    const { total, from } = sum(m.nums);
    const f = Math.min(1, total / m.ref); frac[m.name] = f;
    if (total > 0) info[m.name] = { name: m.name, level: levelOf(f), source: 'USDA', amount: fmtAmt(total, m.unit), from };
  }
  // Omega-3: EPA + DHA (+DPA) count fully; plant ALA against a higher reference
  const marine = sum([N.epa, N.dha, N.dpa]); const alaA = sum([N.ala]); const ala = alaA.total > 0 ? alaA : sum([N.alaAny]);
  const marineMg = marine.total * 1000, alaMg = ala.total * 1000;
  frac['Omega-3 fats'] = Math.min(1, Math.max(marineMg / 250, alaMg / 1600));
  if (marineMg + alaMg > 0) info['Omega-3 fats'] = { name: 'Omega-3 fats', level: levelOf(frac['Omega-3 fats']), source: 'USDA', amount: [marineMg > 0 ? `EPA + DHA ${fmtAmt(marineMg, 'mg')}` : '', alaMg > 0 ? `ALA ${fmtAmt(alaMg, 'mg')}` : ''].filter(Boolean).join(' · '), from: [...new Set([...marine.from, ...ala.from])] };
  for (const a of ai) { if (info[a.name]) continue; frac[a.name] = LEVEL_FRAC[a.level]; info[a.name] = { name: a.name, level: a.level, source: 'AI', from: a.from ? [a.from] : [] }; }

  const pts = {} as Record<Pillar, number>; const compounds = {} as Record<Pillar, [string, Level][]>;
  for (const p of PILLARS) {
    let total = 0; const rows: [string, Level][] = [];
    for (const [name, w] of RULES[p]) {
      const f = frac[name] ?? 0;
      total += w * f * (EVIDENCE[STRENGTH[name]] ?? 0.5);
      rows.push([name, info[name]?.level ?? 'None']);
    }
    pts[p] = Math.min(40, Math.round(total));
    const order: Record<Level, number> = { High: 3, Moderate: 2, Low: 1, None: 0 };
    compounds[p] = rows.sort((a, b) => order[b[1]] - order[a[1]]).slice(0, 4);
  }

  // Micronutrients summed from matched components (used where the label lists none)
  const anyMatch = per100.some(Boolean);
  const micros = anyMatch ? MICRO_NUM.map((num) => sum([num]).total) : null;

  // Ingredient safety
  const flags: Flag[] = []; const ok: string[] = [];
  for (const i of ingr) {
    if (i.rating === 'Evidence of concern' || i.rating === 'Mixed evidence') flags.push({ name: i.name, where: p.name, note: i.note || '', status: i.rating as Flag['status'] });
    else ok.push(i.name);
  }
  const safety = Math.max(0, 100 - flags.reduce((a, f) => a + (f.status === 'Evidence of concern' ? 20 : 8), 0));

  return { version: PIPELINE_VERSION, id: p.id, components: comps.map((c) => ({ ...c, grams: Math.round(c.grams * cal) })), pts, compounds, compoundInfo: info, safety, flags, ok, micros, model, analyzedAt: new Date().toISOString() };
}

export async function analyze(p: ProductInput, env: Env): Promise<Analysis> {
  const b = await breakdown(p, env);
  const per100 = await Promise.all(b.components.map((c) => matchUSDA(c, env).catch(() => null)));
  return score(p, b.components, per100, b.compounds as any, b.ingredients, env.model ?? 'claude-haiku-5-5');
}
