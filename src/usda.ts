// Live food lookup: USDA FoodData Central (search + UPC) with Open Food Facts as barcode fallback.
// Set EXPO_PUBLIC_USDA_KEY in .env (free key from api.data.gov). DEMO_KEY works but is rate-limited.
import { Food, MICROS, PILLARS } from './data/foods';

import { serverConfigured, callFunction } from './supabase';
// With the server set up, USDA calls go through it (key stays secret, results cached). Without it, the app
// calls USDA directly with EXPO_PUBLIC_USDA_KEY — fine for development only.
const KEY = process.env.EXPO_PUBLIC_USDA_KEY || 'DEMO_KEY';
const FDC = 'https://api.nal.usda.gov/fdc/v1';
// FDC nutrient numbers in MICROS order
const MICRO_NUM = ['320', '415', '418', '401', '328', '323', '430', '435', '406', '405', '404', '301', '312', '303', '304', '315', '305', '306', '317', '309'];
const UNITS = ['µg', 'mg', 'µg', 'mg', 'µg', 'mg', 'µg', 'µg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'µg', 'mg'];
// Open Food Facts nutriment keys, MICROS order
const OFF_KEYS = ['vitamin-a', 'vitamin-b6', 'vitamin-b12', 'vitamin-c', 'vitamin-d', 'vitamin-e', 'vitamin-k', 'vitamin-b9', 'vitamin-pp', 'vitamin-b2', 'vitamin-b1', 'calcium', 'copper', 'iron', 'magnesium', 'manganese', 'phosphorus', 'potassium', 'selenium', 'zinc'];
const DEC = [0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 2, 1, 0, 1, 0, 0, 0, 1];

export type SearchHit = { fdcId: number; title: string; brand: string; kcal: number; serving: string };

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s,(])([a-z])/g, (_, a, b) => a + b.toUpperCase());
const fmt = (v: number, i: number) => (v > 0 && v < Math.pow(10, -DEC[i]) / 2 ? 'Trace' : `${v.toFixed(DEC[i]).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} ${UNITS[i]}`);

function nutrientMap(list: any[]): Record<string, number> {
  const m: Record<string, number> = {};
  for (const n of list || []) {
    const num = n.nutrientNumber ?? n.nutrient?.number; const v = n.value ?? n.amount;
    if (num && typeof v === 'number') m[String(num)] = v;
  }
  return m;
}

// Household measures USDA lists for basic foods (SR Legacy, Foundation, survey foods),
// e.g. "1 large" = 50 g for an egg. Branded foods use their label serving instead.
const FRAC: Record<string, string> = { '0.25': '1/4', '0.33': '1/3', '0.50': '1/2', '0.67': '2/3', '0.75': '3/4', '1.50': '1 1/2' };
const amt = (a: number) => FRAC[a.toFixed(2)] ?? String(Math.round(a * 100) / 100);
export function portionsOf(d: any): { label: string; grams: number; amount: number }[] {
  const out: { label: string; grams: number; amount: number }[] = [];
  // food details carry foodPortions; search results carry foodMeasures ({ disseminationText, gramWeight })
  const raw = [...(d.foodPortions || []), ...(d.foodMeasures || []).map((m: any) => ({ portionDescription: m.disseminationText, gramWeight: m.gramWeight }))];
  for (const p of raw) {
    const g = Number(p.gramWeight); if (!(g > 0) || g > 1500) continue;
    let label = '';
    const desc = (p.portionDescription || '').trim();
    if (desc && !/quantity not specified/i.test(desc)) label = desc;
    else {
      const unit = p.measureUnit?.name && !/undetermined/i.test(p.measureUnit.name) ? p.measureUnit.name : '';
      const mod = p.modifier && !/^\d+$/.test(String(p.modifier)) ? String(p.modifier) : '';
      label = [amt(Number(p.amount) || 1), unit, unit && mod ? `, ${mod}` : mod].filter(Boolean).join(' ').replace(' ,', ',');
    }
    if (!label || /^[\d./ ]+$/.test(label)) continue;
    // drop size notes in parentheses ("medium (3\" dia)" → "medium") and tidy spacing
    // and notes after a comma ("breast, bone and skin removed" → "breast")
    label = label.replace(/\s*\([^)]*\)/g, '').replace(/,.*$/, '').replace(/^0\.5\b/, '1/2').replace(/^0\.25\b/, '1/4').replace(/\bNLEA serving\b/i, 'serving').replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim();
    if (!/^[\d½¼¾]/.test(label)) label = `1 ${label}`;
    if (!out.some((o) => o.label === label)) out.push({ label, grams: g, amount: Number(p.amount) || 1 });
  }
  return out;
}
// Which measure counts as "one standard serving": a whole item first (one medium apple,
// one large egg, one slice), then the FDA reference serving, then cups and spoons.
const WHOLE = /\b(egg|fruit|slice|piece|each|item|whole|patty|link|fillet|breast|thigh|drumstick|wing|bar|cookie|muffin|bagel|tortilla|banana|apple|orange|pear|peach|stalk|spear|clove|leaf|pod|cracker|bun|roll|biscuit|pancake|waffle|sausage|frank|chop|steak|potato|tomato|carrot|onion|pepper|avocado)s?\b/i;
function rank(label: string, title: string): number {
  const l = label.toLowerCase();
  const spoon = /\b(cup|tbsp|tablespoon|tsp|teaspoon|fl oz)\b/.test(l);
  if (!spoon && /egg/i.test(title) && /\blarge\b/.test(l) && !/extra|jumbo/.test(l)) return 0; // US nutrition data uses large eggs
  if (spoon) return 5;
  if (/\bmedium\b/.test(l)) return 1;
  if (/^1 serving$/.test(l)) return 2;
  if (/\blarge\b/.test(l) && !/extra|jumbo/.test(l)) return 3;
  if (WHOLE.test(l)) return 4;
  if (/\b(cup|tbsp|tablespoon|tsp|teaspoon|fl oz)\b/.test(l)) return 5;
  if (/\b(small|extra large|jumbo)\b/.test(l)) return 6;
  if (/\b(oz|lb|pound|package|container)\b/.test(l)) return 8;
  return 7;
}
export function rankedPortions(d: any): { label: string; grams: number; amount: number }[] {
  const t = String(d.description || '');
  return portionsOf(d).map((p, i) => ({ p, r: rank(p.label, t) * 100 + (p.amount === 1 ? 0 : 50) + i })).sort((a, b) => a.r - b.r).map((x) => x.p);
}

function servingInfo(d: any): { grams: number; label: string } {
  if (d.servingSize && /^(g|ml|grm|mlt)$/i.test(d.servingSizeUnit || '')) {
    const u = /^(ml|mlt)$/i.test(d.servingSizeUnit) ? 'ml' : 'g';
    return { grams: d.servingSize, label: d.householdServingFullText ? `${d.householdServingFullText} (${Math.round(d.servingSize)} ${u})` : `${Math.round(d.servingSize)} ${u}` };
  }
  const best = rankedPortions(d)[0];
  if (best) return { grams: best.grams, label: `${best.label} (${Math.round(best.grams)} g)` };
  return { grams: 100, label: '100 g' };
}

export function toFood(d: any, source = 'USDA FoodData Central'): Food {
  const n = nutrientMap(d.foodNutrients); const { grams, label } = servingInfo(d); const k = grams / 100;
  const micros = MICRO_NUM.map((num, i) => fmt((n[num] ?? (num === '435' ? n['417'] ?? 0 : 0)) * k, i));
  const title = titleCase(d.description || 'Food');
  return {
    id: `fdc-${d.fdcId}`, title, log: `${title} · ${label}`, brand: d.brandOwner || d.brandName || 'Typical product', serving: label, source,
    kcal: Math.round((n['208'] ?? 0) * k), protein: Math.round((n['203'] ?? 0) * k), carbs: Math.round((n['205'] ?? 0) * k), fat: Math.round((n['204'] ?? 0) * k), fiber: Math.round((n['291'] ?? 0) * k),
    micros, pts: Object.fromEntries(PILLARS.map((p) => [p, 0])) as any, safety: -1, flags: [], ok: d.ingredients ? String(d.ingredients).split(/,\s*/).slice(0, 8).map(titleCase) : [],
    compounds: {} as any, origin: 'usda',
    ingredients: d.ingredients || undefined, category: d.brandedFoodCategory || d.foodCategory?.description || undefined, servingGrams: grams,
    portions: d.servingSize ? undefined : rankedPortions(d).slice(0, 6).map(({ label, grams }) => ({ label, grams })),
  };
}

export async function searchFoods(q: string, types = 'Foundation,SR Legacy,Branded'): Promise<SearchHit[]> {
  if (q.trim().length < 2) return [];
  let j: any;
  if (serverConfigured()) j = await callFunction('food', { action: 'search', q, types });
  else {
    const r = await fetch(`${FDC}/foods/search?api_key=${KEY}&pageSize=15&dataType=${encodeURIComponent(types)}&query=${encodeURIComponent(q)}`);
    if (!r.ok) throw new Error(`USDA ${r.status}`);
    j = await r.json();
    // search results carry no household measures for basic foods; fetch them in one batch
    const ids = (j.foods || []).filter((d: any) => d.dataType !== 'Branded').map((d: any) => d.fdcId);
    if (ids.length) try {
      const b = await fetch(`${FDC}/foods?api_key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fdcIds: ids, format: 'full' }) });
      if (b.ok) { const full: any[] = await b.json(); const by = new Map(full.map((f) => [f.fdcId, f.foodPortions])); for (const d of j.foods) if (by.get(d.fdcId)) d.foodPortions = by.get(d.fdcId); }
    } catch {}
  }
  return (j.foods || []).map((d: any) => {
    const n = nutrientMap(d.foodNutrients); const s = servingInfo(d);
    return { fdcId: d.fdcId, title: titleCase(d.description), brand: d.brandOwner || '', kcal: Math.round((n['208'] ?? 0) * (s.grams / 100)), serving: s.label };
  });
}

export async function getFoodDetail(fdcId: number): Promise<Food> {
  if (serverConfigured()) return toFood(await callFunction('food', { action: 'detail', fdcId }));
  const r = await fetch(`${FDC}/food/${fdcId}?api_key=${KEY}`);
  if (!r.ok) throw new Error(`USDA ${r.status}`);
  return toFood(await r.json());
}

// Barcode: USDA branded by UPC first, then Open Food Facts.
export async function lookupBarcode(upc: string): Promise<Food | null> {
  try {
    if (serverConfigured()) {
      const d = await callFunction('food', { action: 'barcode', upc });
      if (d && !d.notFound) return toFood(d, 'Barcode matched · USDA Branded Foods');
    } else {
      const r = await fetch(`${FDC}/foods/search?api_key=${KEY}&dataType=Branded&pageSize=1&query=${upc}`);
      const j = await r.json(); const d = (j.foods || []).find((x: any) => String(x.gtinUpc || '').replace(/^0+/, '') === upc.replace(/^0+/, ''));
      if (d) return toFood(await (await fetch(`${FDC}/food/${d.fdcId}?api_key=${KEY}`)).json(), 'Barcode matched · USDA Branded Foods');
    }
  } catch {}
  const f = await lookupOFF(upc);
  if (f) f.source = 'Barcode matched · Open Food Facts';
  return f;
}

// Open Food Facts product (barcode = code) → Food
export async function lookupOFF(upc: string): Promise<Food | null> {
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${upc}.json`);
    const j = await r.json(); if (j.status !== 1) return null;
    return offToFood(upc, j.product);
  } catch { return null; }
}

function offToFood(upc: string, p: any): Food {
  const nm = p.nutriments || {};
  const per = p.serving_quantity ? p.serving_quantity / 100 : 1; const label = p.serving_size || '100 g';
  const g = (k: string) => (nm[`${k}_serving`] ?? (nm[`${k}_100g`] ?? 0) * per) as number;
  // Open Food Facts stores nutrients in grams per 100 g; convert to each micro's unit per serving
  const micros = MICROS.map((_, i) => {
    const v = nm[`${OFF_KEYS[i]}_serving`] ?? (nm[`${OFF_KEYS[i]}_100g`] != null ? nm[`${OFF_KEYS[i]}_100g`] * per : undefined);
    return fmt(typeof v === 'number' ? v * (UNITS[i] === 'µg' ? 1e6 : 1e3) : 0, i);
  });
  const title = p.product_name || 'Scanned product';
  return {
    id: `off-${upc}`, title, log: `${title} · ${label}`, brand: p.brands || 'Scanned product', serving: label, source: 'Open Food Facts',
    kcal: Math.round(g('energy-kcal')), protein: Math.round(g('proteins')), carbs: Math.round(g('carbohydrates')), fat: Math.round(g('fat')), fiber: Math.round(g('fiber')),
    micros, pts: Object.fromEntries(PILLARS.map((x) => [x, 0])) as any, safety: -1, flags: [], ok: (p.ingredients_text || '').split(/,\s*/).filter(Boolean).slice(0, 8), compounds: {} as any, origin: 'off',
    ingredients: p.ingredients_text || undefined, category: (p.categories || '').split(',').pop()?.trim() || undefined, servingGrams: p.serving_quantity ? Number(p.serving_quantity) : 100,
  };
}

// Open Food Facts text search (brands and packaged products)
export type OffHit = { code: string; title: string; brand: string; kcal: number; serving: string };
export async function searchOFF(q: string): Promise<OffHit[]> {
  if (q.trim().length < 2) return [];
  const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=15&fields=code,product_name,brands,nutriments,serving_size,serving_quantity`);
  if (!r.ok) throw new Error(`OFF ${r.status}`);
  const j = await r.json();
  return (j.products || []).filter((p: any) => p.code && p.product_name).map((p: any) => {
    const nm = p.nutriments || {}; const per = p.serving_quantity ? p.serving_quantity / 100 : 1;
    return { code: String(p.code), title: p.product_name, brand: (p.brands || '').split(',')[0], kcal: Math.round(nm['energy-kcal_serving'] ?? (nm['energy-kcal_100g'] ?? 0) * per), serving: p.serving_size || '100 g' };
  });
}
