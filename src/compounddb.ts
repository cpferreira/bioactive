// Measured compound data: Phenol-Explorer 3.6 (polyphenols, 458 foods) and the USDA Flavonoid
// Database 3.3 (512 foods). Ingredients are matched to a database food by name; legumes and grains
// measured dry are scaled when the ingredient is cooked.
import PE from './data/phenol-explorer.json';
import USDA from './data/usda-flavonoids.json';

type Range = [number, number, number]; // mean, min, max per 100 g (or 100 ml)
type PEFood = { group: string; sub: string; unit: string; total: { mean: number; min: number; max: number; n: number; method: string } | null; classes: Record<string, Range>; compounds: [string, string, number, number, number, number, string[]][] };
type UFood = { name: string; classes: Record<string, Range>; compounds: [string, string, number, number, number, number][] };
const peFoods = (PE as any).foods as Record<string, PEFood>;
const uFoods = (USDA as any).foods as Record<string, UFood>;

// ---------- name matching ----------
const STOP = new Set(['raw', 'fresh', 'organic', 'plain', 'whole', 'baby', 'florets', 'floret', 'typical', 'product', 'the', 'and', 'with', 'of', 'a', 'in', 'style', 'natural', 'unsweetened', 'sweetened', 'dried', 'frozen', 'cooked', 'boiled', 'steamed', 'roasted', 'sauteed', 'grilled', 'baked', 'dry', 'mature', 'seeds', 'kernels', 'pieces', 'chopped', 'sliced', 'large', 'small', 'medium', 'cup', 'g', 'oz']);
const PROCESSED = ['meal', 'jam', 'juice', 'liquor', 'oil', 'tea', 'flour', 'bottled', 'beverage', 'wine', 'vinegar', 'jelly', 'nectar', 'puree', 'canned', 'syrup', 'powder', 'extract', 'sauce', 'soup'];
const NON_PLANT = /\b(milk|yogurt|kefir|cheese|butter|cream|salmon|tuna|fish|shrimp|chicken|beef|pork|turkey|eggs?|sugar|honey|syrup|water|salt|whey|gelatin)\b/;
const sing = (w: string) => (w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.endsWith('oes') ? w.slice(0, -2) : w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const words = (s: string) => s.toLowerCase().replace(/\[|\]|\(|\)|,|-|\//g, ' ').split(/\s+/).filter(Boolean).map(sing);
const keyWords = (s: string) => words(s).filter((w) => !STOP.has(w) && !/^\d/.test(w));

// Hand-picked matches where the name alone picks badly
const ALIAS: [RegExp, string][] = [
  [/blueberr/, 'Highbush blueberry, raw'], [/\bwalnut/, 'Walnut'], [/\boat/, 'Oat, rolled'], [/lentil/, 'Lentils, whole, raw'],
  [/dark chocolate|chocolate, dark/, 'Chocolate, dark'], [/green tea/, 'Tea [Green], infusion'], [/black tea|\btea\b/, 'Tea [Black], infusion'],
  [/coffee/, 'Coffee beverage [Filter]'], [/cranberr/, 'American cranberry'], [/\bspinach/, 'Spinach, raw'], [/broccoli/, 'Broccoli, raw'],
  [/strawberr/, 'Strawberry, raw'], [/raspberr/, 'Red raspberry, raw'], [/blackberr/, 'Blackberry, raw'], [/\bapple\b/, 'Apple [Dessert], whole, raw'],
  [/bell pepper|sweet pepper/, 'Sweet pepper [Red], raw'], [/brown rice|whole grain rice/, 'Rice, whole grain'], [/white rice|\brice\b/, 'Rice, refined'],
  [/green pea|\bpeas\b/, 'Fresh pea, raw'], [/\bkale/, 'Kale, raw'], [/red cabbage/, 'Common cabbage [Red], raw'], [/\bcabbage/, 'Common cabbage [Green], raw'],
  [/red wine/, 'Wine [Red]'], [/olive oil/, 'Olive, oil, extra virgin'], [/\bonion/, 'Onion [Red], raw'], [/\btofu/, 'Soy, tofu'], [/soy milk/, 'Soy, milk'],
];

function bestMatch(ing: string, names: string[]): string | null {
  const iw = keyWords(ing); if (!iw.length) return null;
  const processedIng = PROCESSED.some((p) => ing.toLowerCase().includes(p));
  let best: string | null = null, bestScore = 0;
  for (const n of names) {
    const nw = words(n); const nk = new Set(keyWords(n));
    const hits = iw.filter((w) => nk.has(w)).length;
    if (hits < iw.length) continue; // every key word of the ingredient must appear ("pumpkin seeds" ≠ "pumpkin")
    let score = hits / Math.max(iw.length, 1) - 0.05 * (nk.size - hits);
    if (nw.includes('raw') && !processedIng) score += 0.15;
    if (!processedIng && PROCESSED.some((p) => nw.includes(p))) score -= 0.6;
    if (score > bestScore) { bestScore = score; best = n; }
  }
  return bestScore >= 0.5 ? best : null;
}

const peNames = Object.keys(peFoods);
const uNames = Object.keys(uFoods).map((k) => uFoods[k].name);
const uByName: Record<string, string> = Object.fromEntries(Object.entries(uFoods).map(([k, f]) => [f.name, k]));
const memo: Record<string, { pe: string | null; usda: string | null }> = {};

export function matchFood(ing: string): { pe: string | null; usda: string | null } {
  if (memo[ing]) return memo[ing];
  const low = ing.toLowerCase();
  const alias = ALIAS.find(([re]) => re.test(low))?.[1];
  // Animal foods, sugars and water have no plant polyphenols to look up
  if (!alias && NON_PLANT.test(low)) return (memo[ing] = { pe: null, usda: null });
  const pe = alias && peFoods[alias] ? alias : bestMatch(ing, peNames);
  const un = bestMatch(ing, uNames);
  return (memo[ing] = { pe, usda: un ? uByName[un] : null });
}

// Legumes and grains are measured dry; a cooked serving weighs ~2.5–3× as much
function cookedFactor(ing: string, dbName: string): number {
  const i = ing.toLowerCase(), d = dbName.toLowerCase();
  if (/\bdry\b|uncooked|flour/.test(i)) return 1;
  if (/lentil|bean|chickpea|pea\b|soybean/.test(d) && /raw|dry|mature/.test(d) && !/\bfresh\b|sprout/.test(d)) return 0.38;
  if (/\brice\b|quinoa|barley|pasta/.test(d) && !/cooked/.test(d)) return 0.35;
  if (/\boat/.test(d) && /cooked|porridge|oatmeal/.test(i)) return 0.15;
  return 1;
}

// ---------- compound classes the app scores ----------
export type DbHit = { mean: number; min: number; max: number; source: 'Phenol-Explorer' | 'USDA Flavonoid Database'; food: string; n?: number; method?: string; factor: number };
const PE_CLASS: Record<string, string[]> = { Anthocyanins: ['Anthocyanins'], Flavanols: ['Flavanols'], Isoflavones: ['Isoflavonoids'] };
const U_CLASS: Record<string, string> = { Anthocyanins: 'Anthocyanidins', Flavanols: 'Flavan-3-ols' };

// Amount per 100 g of a compound class in one ingredient, from the best measured source
export function lookup(compound: string, ing: string): DbHit | null {
  const m = matchFood(ing);
  const pe = m.pe ? peFoods[m.pe] : null;
  if (pe) {
    const factor = cookedFactor(ing, m.pe!);
    if (compound === 'Polyphenols' && pe.total) return { mean: pe.total.mean, min: pe.total.min, max: pe.total.max, n: pe.total.n, method: pe.total.method === 'folin' ? 'total polyphenols (Folin assay)' : 'sum of individual polyphenols', source: 'Phenol-Explorer', food: m.pe!, factor };
    const cls = PE_CLASS[compound];
    if (cls) {
      const r = cls.map((c) => pe.classes[c]).filter(Boolean) as Range[];
      if (r.length) return { mean: r.reduce((a, x) => a + x[0], 0), min: r.reduce((a, x) => a + x[1], 0), max: r.reduce((a, x) => a + x[2], 0), method: `sum of individual ${compound.toLowerCase()}`, source: 'Phenol-Explorer', food: m.pe!, factor, n: pe.compounds.filter((c) => cls.includes(c[1])).reduce((a, c) => a + c[5], 0) };
    }
  }
  const u = m.usda ? uFoods[m.usda] : null;
  const uc = U_CLASS[compound];
  if (u && uc && u.classes[uc]) {
    const r = u.classes[uc];
    return { mean: r[0], min: r[1], max: r[2], source: 'USDA Flavonoid Database', food: u.name, factor: cookedFactor(ing, u.name), method: uc === 'Anthocyanidins' ? 'anthocyanidins (sugar-free form)' : 'flavan-3-ols', n: u.compounds.filter((c) => c[1] === uc).reduce((a, c) => a + c[5], 0) };
  }
  // A matched food with no entry for this class: measured, and none found
  if (pe && (compound === 'Polyphenols' || PE_CLASS[compound])) return { mean: 0, min: 0, max: 0, source: 'Phenol-Explorer', food: m.pe!, factor: 1, method: 'not detected' };
  return null;
}

const U_TO_PE: Record<string, string> = { Anthocyanidins: 'Anthocyanins', 'Flavan-3-ols': 'Flavanols' };

// Every measured compound in an ingredient, scaled to the grams eaten
export type CompoundLine = { name: string; cls: string; mg: number; min: number; max: number; n: number; source: string; food: string; pubmed?: string[] };
export function allCompounds(ing: string, grams: number): CompoundLine[] {
  const m = matchFood(ing); const out: CompoundLine[] = [];
  const peClasses = new Set<string>();
  if (m.pe) {
    const f = peFoods[m.pe]; const k = (grams / 100) * cookedFactor(ing, m.pe);
    for (const c of f.compounds) if (c[2] > 0) {
      peClasses.add(c[1]);
      const name = /^\d.*mers|^polymers/i.test(c[0]) ? `Proanthocyanidins, ${c[0].replace(/^0/, '').replace('Polymers', 'polymers')}` : c[0];
      out.push({ name, cls: c[1], mg: c[2] * k, min: c[3] * k, max: c[4] * k, n: c[5], source: 'Phenol-Explorer', food: m.pe, pubmed: c[6] });
    }
  }
  if (m.usda) { // USDA fills in only classes Phenol-Explorer has nothing for (it reports sugar-free forms, which would double count)
    const f = uFoods[m.usda]; const k = (grams / 100) * cookedFactor(ing, f.name);
    for (const c of f.compounds) {
      const cls = U_TO_PE[c[1]] ?? c[1];
      if (c[2] > 0 && !peClasses.has(cls)) out.push({ name: c[0], cls, mg: c[2] * k, min: c[3] * k, max: c[4] * k, n: c[5], source: 'USDA Flavonoid Database', food: f.name });
    }
  }
  return out;
}
