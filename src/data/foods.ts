// Food database, exported from the Figma prototype (17 foods).
// Micronutrient amounts are per serving, in the same order as MICROS.

export type Pillar = 'Gut' | 'Heart' | 'Inflammation' | 'Brain' | 'Repair' | 'Eyes';
export type Level = 'High' | 'Moderate' | 'Low' | 'None';
export type Flag = { name: string; where: string; note: string; status: 'Mixed evidence' | 'Evidence of concern' };

export type Food = {
  id: string;
  title: string; // food page title
  log: string; // how it appears in the Logbook
  brand: string;
  serving: string;
  source: string;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  micros: string[]; // display amounts, MICROS order
  pts: Record<Pillar, number>;
  safety: number;
  flags: Flag[];
  ok: string[];
  compounds: Record<Pillar, [string, Level][]>;
  origin?: 'bundled' | 'usda' | 'off' | 'custom';
  copiedFrom?: string; // custom foods: the food this was copied from
  quick?: boolean; // quick-add entry (calories and macros only), hidden from search
  recipe?: { items: { foodId: string; servings: number }[]; yields: number }; // built from other foods
  levelHints?: Record<string, Level>; // levels from food data / ingredient analysis, used only where no amount can be estimated
  // live foods: what the analysis pipeline needs, and what it returned
  ingredients?: string;
  category?: string;
  servingGrams?: number;
  portions?: { label: string; grams: number }[]; // household measures from USDA ("1 large" = 50 g), best first
  microsEstimated?: boolean[]; // true where a micro came from ingredient analysis, not the label
  compoundInfo?: Record<string, { level: Level; source: 'USDA' | 'AI'; amount?: string; from?: string[] }>;
  components?: { name: string; grams: number; match?: string; fdcId?: number }[];
  analyzedAt?: string;
};

export const PILLARS: Pillar[] = ['Gut', 'Heart', 'Inflammation', 'Brain', 'Repair', 'Eyes'];
export const PILLAR_NAME: Record<Pillar | 'Safety', string> = {
  Gut: 'Gut Health',
  Heart: 'Heart & Metabolism',
  Inflammation: 'Inflammation & Defense',
  Brain: 'Brain & Energy',
  Repair: 'Cellular Repair',
  Eyes: 'Eyes & Skin',
  Safety: 'Ingredient Safety',
};
export const PILLAR_SHORT: Record<Pillar | 'Safety', string> = {
  Gut: 'Gut', Heart: 'Heart', Inflammation: 'Inflammation', Brain: 'Brain', Repair: 'Repair', Eyes: 'Eyes', Safety: 'Safety',
};

export const MICROS = [
  'Vitamin A', 'Vitamin B6', 'Vitamin B12', 'Vitamin C', 'Vitamin D', 'Vitamin E', 'Vitamin K', 'Folate', 'Niacin',
  'Riboflavin', 'Thiamin', 'Calcium', 'Copper', 'Iron', 'Magnesium', 'Manganese', 'Phosphorus', 'Potassium', 'Selenium', 'Zinc',
] as const;
export const MICRO_UNIT = ['µg', 'mg', 'µg', 'mg', 'µg', 'mg', 'µg', 'µg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'mg', 'µg', 'mg'];
export const MICRO_DV = [900, 1.7, 2.4, 90, 20, 15, 120, 400, 16, 1.3, 1.2, 1300, 0.9, 18, 420, 2.3, 1250, 4700, 55, 11];
export const MICRO_DEC = [0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1];
// The eight shown on Home
export const HOME_MICROS = ['Vitamin D', 'Vitamin B12', 'Folate', 'Vitamin C', 'Iron', 'Calcium', 'Magnesium', 'Potassium'];

const m = (s: string) => s.split(',');
const pts = (s: string): Record<Pillar, number> => {
  const o: any = {};
  s.split(',').forEach((kv) => { const [k, v] = kv.split(':'); o[k] = +v; });
  return o;
};
const cp = (s: string): Record<Pillar, [string, Level][]> => {
  const o: any = {};
  s.split(' / ').forEach((block) => {
    const [p, rows] = block.split('=');
    o[p] = rows.split(';').map((r) => r.split('|') as [string, Level]);
  });
  return o;
};
const CARAMEL = 'Some types contain 4-MEI, a byproduct linked to cancer in animal studies. Amounts in food are usually low, and regulators set different limits.';

// Move a built-in food to a standard serving: calories, macros and every micronutrient scale
// by the new weight; compound amounts already follow the serving weight.
function rescale(f: Food, grams: number, label: string): Food {
  const old = Number((f.serving.match(/(\d+(?:\.\d+)?)\s*g\b/) ?? [])[1]); if (!old) return f;
  const k = grams / old;
  const micro = (v: string) => { const mm = v.match(/^([\d.,]+)\s*(µg|mg|g)$/); if (!mm) return v; const n = Number(mm[1].replace(/,/g, '')) * k; return `${n < 1 ? Math.round(n * 100) / 100 : n < 10 ? Math.round(n * 10) / 10 : Math.round(n)} ${mm[2]}`; };
  return { ...f, serving: label, servingGrams: grams, log: `${f.log.split(' · ')[0]} · ${label}`,
    kcal: Math.round(f.kcal * k), protein: Math.round(f.protein * k), carbs: Math.round(f.carbs * k), fat: Math.round(f.fat * k), fiber: Math.round(f.fiber * k), micros: f.micros.map(micro) };
}
const STANDARD: Record<string, [number, string]> = {
  'greek-yogurt': [170, '1 container (170 g)'], blueberries: [148, '1 cup (148 g)'], walnuts: [28, '1 oz (28 g)'],
};

export const FOODS: Food[] = ([
  {
    id: 'kefir', title: 'Plain Whole Milk Kefir', log: 'Plain whole milk kefir', brand: 'Lifeway', serving: '1 cup (240 ml)', source: 'Barcode matched · USDA Branded Foods',
    kcal: 156, protein: 9, carbs: 12, fat: 8, fiber: 0,
    micros: m('70 µg,0.1 mg,0.9 µg,2 mg,0.9 µg,0.1 mg,1 µg,20 µg,0.2 mg,0.4 mg,0.1 mg,300 mg,0.03 mg,0.1 mg,30 mg,Trace,230 mg,380 mg,5 µg,1 mg'),
    pts: pts('Gut:46,Heart:10,Inflammation:8,Brain:6,Repair:4,Eyes:2'), safety: 100, flags: [], ok: ['Pasteurized whole milk', 'Live active cultures'],
    compounds: cp('Gut=Live cultures|High;Postbiotics|Moderate;Prebiotic fiber|None / Heart=Fermentation peptides|Moderate;Dairy fats (CLA)|Low;Soluble fiber & plant sterols|None / Inflammation=Omega-3 fats|Low;Fermentation compounds|Low;Polyphenols|None / Brain=Choline|Low;Milk peptides|Low;Caffeine & L-theanine|None / Repair=Spermidine|Low;Glutathione precursors|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|Low;Astaxanthin|None'),
  },
  {
    id: 'greek-yogurt', title: 'Greek Yogurt, Plain, 2%', log: 'Greek yogurt, plain 2% · 220 g', brand: 'Typical product', serving: '220 g', source: 'USDA FoodData Central',
    kcal: 161, protein: 22, carbs: 9, fat: 4, fiber: 0,
    micros: m('20 µg,0.1 mg,1.6 µg,0 mg,0 µg,Trace,Trace,15 µg,0.5 mg,0.6 mg,0.1 mg,253 mg,0.02 mg,0.1 mg,24 mg,0.02 mg,301 mg,310 mg,21 µg,1.1 mg'),
    pts: pts('Inflammation:6,Gut:8,Heart:4,Brain:2,Repair:4,Eyes:5'), safety: 72,
    flags: [{ name: 'Carrageenan', where: 'In the Greek yogurt', note: 'A seaweed-based thickener. Some animal and cell studies suggest gut irritation; human evidence is limited.', status: 'Mixed evidence' }],
    ok: ['Cultured milk', 'Live cultures'],
    compounds: cp('Gut=Live cultures|High;Prebiotic fiber|None;Polyphenols|None / Heart=Omega-3 fats|Low;Soluble fiber & plant sterols|None;Polyphenols|None / Inflammation=Fermentation compounds|High;Omega-3 fats|Low;Polyphenols|None / Brain=Choline|Moderate;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Glutathione precursors|Moderate;Spermidine|Low;Sulforaphane|None / Eyes=Beta-carotene|Low;Lutein & zeaxanthin|None;Astaxanthin|None'),
  },
  {
    id: 'blueberries', title: 'Blueberries, Raw', log: 'Blueberries · 190 g', brand: 'Typical product', serving: '190 g', source: 'USDA FoodData Central',
    kcal: 108, protein: 1, carbs: 28, fat: 1, fiber: 5,
    micros: m('6 µg,0.1 mg,0 µg,18 mg,0 µg,1.1 mg,37 µg,11 µg,0.8 mg,0.1 mg,0.1 mg,11 mg,0.11 mg,0.5 mg,11 mg,0.6 mg,23 mg,146 mg,Trace,0.3 mg'),
    pts: pts('Inflammation:12,Gut:3,Heart:8,Brain:10,Repair:6,Eyes:3'), safety: 100, flags: [], ok: ['Blueberries'],
    compounds: cp('Gut=Polyphenols|High;Prebiotic fiber|Moderate;Live cultures|None / Heart=Polyphenols|High;Soluble fiber & plant sterols|Moderate;Omega-3 fats|Low / Inflammation=Polyphenols|High;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Glutathione precursors|Low;Spermidine|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|Low;Astaxanthin|None'),
  },
  {
    id: 'walnuts', title: 'Walnuts, English', log: 'Walnuts · 16 g', brand: 'Typical product', serving: '16 g', source: 'USDA FoodData Central',
    kcal: 105, protein: 2, carbs: 2, fat: 10, fiber: 1,
    micros: m('Trace,0.1 mg,0 µg,Trace,0 µg,0.1 mg,Trace,16 µg,0.2 mg,0.02 mg,0.1 mg,16 mg,0.25 mg,0.5 mg,25 mg,0.5 mg,55 mg,71 mg,1 µg,0.5 mg'),
    pts: pts('Inflammation:12,Gut:1,Heart:14,Brain:6,Repair:12,Eyes:0'), safety: 100, flags: [], ok: ['Walnuts'],
    compounds: cp('Gut=Polyphenols|High;Prebiotic fiber|Low;Live cultures|None / Heart=Omega-3 fats|High;Polyphenols|High;Soluble fiber & plant sterols|Low / Inflammation=Polyphenols|High;Omega-3 fats|High;Fermentation compounds|None / Brain=Omega-3 fats|High;Choline|Low;Caffeine & L-theanine|None / Repair=Spermidine|Moderate;Glutathione precursors|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|None;Astaxanthin|None'),
  },
  {
    id: 'salmon-bowl', title: 'Salmon & Quinoa Bowl', log: 'Salmon & quinoa bowl', brand: 'Store-made', serving: '1 bowl (410 g)', source: 'USDA FoodData Central',
    kcal: 534, protein: 38, carbs: 46, fat: 22, fiber: 7,
    micros: m('420 µg,0.9 mg,3 µg,30 mg,12.5 µg,2.5 mg,80 µg,115 µg,9.5 mg,0.3 mg,0.4 mg,80 mg,0.5 mg,3.5 mg,138 mg,1.2 mg,450 mg,780 mg,40 µg,2.6 mg'),
    pts: pts('Inflammation:40,Heart:35,Eyes:35,Brain:28,Repair:12,Gut:3'), safety: 32,
    flags: [
      { name: 'Sodium nitrite', where: 'In the smoked salmon', note: 'A curing salt that can form nitrosamines, compounds linked to cancer risk in processed meats. One serving holds a small amount; the rating is for the compound, not a verdict on the meal.', status: 'Evidence of concern' },
      { name: 'Caramel color (Class IV)', where: 'In the teriyaki glaze', note: CARAMEL, status: 'Mixed evidence' },
    ],
    ok: ['Xanthan gum', 'Citric acid', 'Quinoa', 'Kale'],
    compounds: cp('Gut=Prebiotic fiber|Low;Live cultures|None;Postbiotics|None / Heart=Omega-3 fats|High;Soluble fiber & plant sterols|Low;Polyphenols|Low / Inflammation=Omega-3 fats|High;Astaxanthin|Moderate;Polyphenols|Low / Brain=Omega-3 fats|High;Choline|Moderate;Caffeine & L-theanine|None / Repair=Glutathione precursors|Moderate;Sulforaphane|Low;Spermidine|Low / Eyes=Astaxanthin|High;Lutein & zeaxanthin|High;Beta-carotene|Moderate'),
  },
  // Yesterday's meals
  {
    id: 'overnight-oats', title: 'Overnight Oats', log: 'Overnight oats', brand: 'Homemade', serving: '1 jar (280 g)', source: 'USDA FoodData Central',
    kcal: 307, protein: 12, carbs: 49, fat: 7, fiber: 7,
    micros: m('150 µg,0.2 mg,1.2 µg,2 mg,2.9 µg,0.6 mg,4 µg,30 µg,0.9 mg,0.4 mg,0.4 mg,250 mg,0.3 mg,2.1 mg,80 mg,1.6 mg,300 mg,420 mg,6 µg,1.8 mg'),
    pts: pts('Heart:18,Gut:14,Inflammation:10,Brain:8,Repair:6,Eyes:2'), safety: 100, flags: [], ok: ['Rolled oats', 'Whole milk', 'Chia seeds', 'Cinnamon'],
    compounds: cp('Gut=Prebiotic fiber|High;Polyphenols|Low;Live cultures|None / Heart=Soluble fiber & plant sterols|High;Polyphenols|Low;Omega-3 fats|Low / Inflammation=Polyphenols|Low;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Glutathione precursors|Low;Spermidine|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|None;Astaxanthin|None'),
  },
  {
    id: 'banana', title: 'Banana', log: 'Banana', brand: 'Fresh produce', serving: '1 medium (118 g)', source: 'USDA FoodData Central',
    kcal: 105, protein: 1, carbs: 23, fat: 1, fiber: 3,
    micros: m('4 µg,0.4 mg,0 µg,10 mg,0 µg,0.1 mg,1 µg,24 µg,0.8 mg,0.1 mg,0 mg,6 mg,0.1 mg,0.3 mg,32 mg,0.3 mg,26 mg,422 mg,1 µg,0.2 mg'),
    pts: pts('Gut:6,Brain:5,Inflammation:4,Heart:4,Repair:3,Eyes:2'), safety: 100, flags: [], ok: ['Banana'],
    compounds: cp('Gut=Prebiotic fiber|Moderate;Polyphenols|Low;Live cultures|None / Heart=Soluble fiber & plant sterols|Low;Polyphenols|Low;Omega-3 fats|None / Inflammation=Polyphenols|Low;Omega-3 fats|None;Fermentation compounds|None / Brain=Choline|Low;Anthocyanins|None;Caffeine & L-theanine|None / Repair=Spermidine|Low;Glutathione precursors|None;Sulforaphane|None / Eyes=Beta-carotene|Low;Lutein & zeaxanthin|Low;Astaxanthin|None'),
  },
  {
    id: 'lentil-soup', title: 'Lentil & Spinach Soup', log: 'Lentil & spinach soup', brand: 'Store-bought', serving: '1 bowl (400 g)', source: 'USDA FoodData Central',
    kcal: 486, protein: 26, carbs: 64, fat: 14, fiber: 7,
    micros: m('290 µg,0.5 mg,0 µg,18 mg,0 µg,1.9 mg,215 µg,150 µg,2.3 mg,0.3 mg,0.4 mg,120 mg,0.7 mg,4.6 mg,72 mg,1.0 mg,340 mg,980 mg,6 µg,3.0 mg'),
    pts: pts('Eyes:26,Inflammation:18,Heart:16,Repair:14,Gut:12,Brain:12'), safety: 74,
    flags: [{ name: 'Caramel color (Class IV)', where: 'In the vegetable broth', note: CARAMEL, status: 'Mixed evidence' }],
    ok: ['Lentils', 'Spinach', 'Onion', 'Garlic', 'Olive oil'],
    compounds: cp('Gut=Prebiotic fiber|High;Polyphenols|Moderate;Live cultures|None / Heart=Soluble fiber & plant sterols|High;Polyphenols|Moderate;Omega-3 fats|Low / Inflammation=Polyphenols|Moderate;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Moderate;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Spermidine|Moderate;Glutathione precursors|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|High;Beta-carotene|High;Astaxanthin|None'),
  },
  {
    id: 'tofu-stirfry', title: 'Tofu & Broccoli Stir‑fry', log: 'Tofu & broccoli stir-fry', brand: 'Homemade', serving: '1 plate (450 g)', source: 'USDA FoodData Central',
    kcal: 692, protein: 58, carbs: 34, fat: 36, fiber: 5,
    micros: m('190 µg,0.6 mg,1.9 µg,65 mg,3.1 µg,2.4 mg,195 µg,96 µg,4.4 mg,0.3 mg,0.3 mg,370 mg,0.8 mg,2.4 mg,82 mg,0.7 mg,640 mg,890 mg,21 µg,3.4 mg'),
    pts: pts('Eyes:38,Inflammation:28,Repair:26,Brain:18,Heart:16,Gut:6'), safety: 68,
    flags: [{ name: 'Caramel color (Class IV)', where: 'In the soy sauce', note: CARAMEL, status: 'Mixed evidence' }],
    ok: ['Firm tofu', 'Broccoli', 'Garlic', 'Ginger', 'Sesame oil'],
    compounds: cp('Gut=Polyphenols|Moderate;Prebiotic fiber|Low;Live cultures|None / Heart=Soluble fiber & plant sterols|Moderate;Polyphenols|Moderate;Omega-3 fats|Low / Inflammation=Polyphenols|Moderate;Omega-3 fats|Low;Fermentation compounds|Low / Brain=Choline|Moderate;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Sulforaphane|High;Glutathione precursors|Moderate;Spermidine|Moderate / Eyes=Lutein & zeaxanthin|High;Beta-carotene|Moderate;Astaxanthin|None'),
  },
  {
    id: 'brown-rice', title: 'Brown Rice', log: 'Brown rice, 1 cup', brand: 'Homemade', serving: '1 cup (170 g)', source: 'USDA FoodData Central',
    kcal: 216, protein: 5, carbs: 40, fat: 4, fiber: 2,
    micros: m('6 µg,0.2 mg,0 µg,0 mg,0 µg,0.2 mg,5 µg,10 µg,3.0 mg,0.1 mg,0.2 mg,14 mg,0.2 mg,0.4 mg,44 mg,1.8 mg,174 mg,188 mg,4 µg,1.2 mg'),
    pts: pts('Inflammation:4,Heart:4,Brain:4,Gut:2,Repair:2,Eyes:2'), safety: 100, flags: [], ok: ['Brown rice'],
    compounds: cp('Gut=Prebiotic fiber|Low;Polyphenols|Low;Live cultures|None / Heart=Soluble fiber & plant sterols|Low;Polyphenols|Low;Omega-3 fats|None / Inflammation=Polyphenols|Low;Omega-3 fats|None;Fermentation compounds|None / Brain=Choline|Low;Anthocyanins|None;Caffeine & L-theanine|None / Repair=Glutathione precursors|Low;Spermidine|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|None;Astaxanthin|None'),
  },
  // Plan products
  {
    id: 'green-lentils', title: 'Green Lentils', log: 'Green lentils · ¼ cup dry', brand: 'Typical product', serving: '¼ cup dry (45 g)', source: 'USDA FoodData Central',
    kcal: 160, protein: 12, carbs: 28, fat: 0, fiber: 6,
    micros: m('1 µg,0.2 mg,0 µg,2 mg,0 µg,0.2 mg,2 µg,216 µg,1.2 mg,0.1 mg,0.4 mg,16 mg,0.3 mg,2.9 mg,21 mg,0.6 mg,126 mg,305 mg,4 µg,1.5 mg'),
    pts: pts('Heart:16,Gut:14,Repair:10,Inflammation:8,Brain:6,Eyes:2'), safety: 100, flags: [], ok: ['Green lentils'],
    compounds: cp('Gut=Prebiotic fiber|High;Polyphenols|Moderate;Live cultures|None / Heart=Soluble fiber & plant sterols|High;Polyphenols|Moderate;Omega-3 fats|Low / Inflammation=Polyphenols|Moderate;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Moderate;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Spermidine|Moderate;Glutathione precursors|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|Low;Astaxanthin|None'),
  },
  {
    id: 'avocado', title: 'Hass Avocado', log: 'Hass avocado · ½ fruit', brand: 'Typical product', serving: '½ fruit (100 g)', source: 'USDA FoodData Central',
    kcal: 160, protein: 2, carbs: 9, fat: 15, fiber: 7,
    micros: m('7 µg,0.3 mg,0 µg,9 mg,0 µg,2.0 mg,21 µg,89 µg,1.9 mg,0.1 mg,0.1 mg,13 mg,0.2 mg,0.6 mg,29 mg,0.2 mg,54 mg,507 mg,0 µg,0.7 mg'),
    pts: pts('Heart:18,Eyes:12,Gut:10,Inflammation:10,Brain:6,Repair:4'), safety: 100, flags: [], ok: ['Avocado'],
    compounds: cp('Gut=Prebiotic fiber|Moderate;Polyphenols|Low;Live cultures|None / Heart=Soluble fiber & plant sterols|High;Omega-3 fats|Low;Polyphenols|Low / Inflammation=Polyphenols|Low;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Glutathione precursors|Moderate;Spermidine|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Moderate;Beta-carotene|Low;Astaxanthin|None'),
  },
  {
    id: 'broccoli', title: 'Broccoli Florets', log: 'Broccoli florets · 1 cup', brand: 'Typical product', serving: '1 cup (91 g)', source: 'USDA FoodData Central',
    kcal: 30, protein: 2, carbs: 6, fat: 0, fiber: 2,
    micros: m('28 µg,0.2 mg,0 µg,81 mg,0 µg,0.7 mg,92 µg,57 µg,0.6 mg,0.1 mg,0.1 mg,43 mg,0 mg,0.7 mg,19 mg,0.2 mg,60 mg,288 mg,2 µg,0.4 mg'),
    pts: pts('Repair:24,Inflammation:10,Eyes:10,Heart:6,Gut:6,Brain:2'), safety: 100, flags: [], ok: ['Broccoli'],
    compounds: cp('Gut=Polyphenols|Moderate;Prebiotic fiber|Low;Live cultures|None / Heart=Polyphenols|Moderate;Soluble fiber & plant sterols|Low;Omega-3 fats|Low / Inflammation=Polyphenols|Moderate;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Sulforaphane|High;Glutathione precursors|Low;Spermidine|Low / Eyes=Lutein & zeaxanthin|Moderate;Beta-carotene|Moderate;Astaxanthin|None'),
  },
  {
    id: 'sunflower-seeds', title: 'Roasted Sunflower Seeds', log: 'Sunflower seeds · ¼ cup', brand: 'Typical product', serving: '¼ cup (32 g)', source: 'USDA FoodData Central',
    kcal: 190, protein: 6, carbs: 7, fat: 16, fiber: 3,
    micros: m('0 µg,0.3 mg,0 µg,0 mg,0 µg,8.4 mg,1 µg,76 µg,2.3 mg,0.1 mg,0 mg,22 mg,0.6 mg,1.2 mg,41 mg,0.7 mg,370 mg,272 mg,25 µg,1.7 mg'),
    pts: pts('Heart:12,Inflammation:10,Brain:8,Repair:6,Eyes:4,Gut:2'), safety: 100, flags: [], ok: ['Sunflower seeds'],
    compounds: cp('Gut=Polyphenols|Moderate;Prebiotic fiber|Low;Live cultures|None / Heart=Soluble fiber & plant sterols|Moderate;Polyphenols|Moderate;Omega-3 fats|None / Inflammation=Polyphenols|Moderate;Omega-3 fats|None;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|None;Caffeine & L-theanine|None / Repair=Spermidine|Moderate;Glutathione precursors|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|Low;Beta-carotene|Low;Astaxanthin|None'),
  },
  {
    id: 'coconut-water', title: 'Coconut Water', log: 'Coconut water · 1 cup', brand: 'Typical product', serving: '1 cup (240 ml)', source: 'USDA FoodData Central',
    kcal: 45, protein: 0, carbs: 11, fat: 0, fiber: 0,
    micros: m('0 µg,0.1 mg,0 µg,6 mg,0 µg,0 mg,0 µg,7 µg,0.2 mg,0.1 mg,0.1 mg,58 mg,0.1 mg,0.7 mg,60 mg,0.3 mg,48 mg,600 mg,2 µg,0.2 mg'),
    pts: pts('Heart:4,Brain:2,Inflammation:2,Gut:0,Repair:0,Eyes:0'), safety: 100, flags: [], ok: ['Coconut water'],
    compounds: cp('Gut=Prebiotic fiber|None;Polyphenols|None;Live cultures|None / Heart=Polyphenols|Low;Soluble fiber & plant sterols|None;Omega-3 fats|None / Inflammation=Polyphenols|Low;Omega-3 fats|None;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|None;Caffeine & L-theanine|None / Repair=Glutathione precursors|None;Spermidine|None;Sulforaphane|None / Eyes=Lutein & zeaxanthin|None;Beta-carotene|None;Astaxanthin|None'),
  },
  {
    id: 'baby-spinach', title: 'Organic Baby Spinach', log: 'Baby spinach · 3 cups', brand: 'Typical product', serving: '3 cups (85 g)', source: 'USDA FoodData Central',
    kcal: 20, protein: 2, carbs: 3, fat: 0, fiber: 2,
    micros: m('399 µg,0.2 mg,0 µg,24 mg,0 µg,1.7 mg,410 µg,165 µg,0.6 mg,0.2 mg,0.1 mg,84 mg,0.1 mg,2.3 mg,67 mg,0.8 mg,42 mg,474 mg,1 µg,0.5 mg'),
    pts: pts('Eyes:30,Inflammation:10,Brain:8,Heart:8,Repair:6,Gut:4'), safety: 100, flags: [], ok: ['Organic baby spinach'],
    compounds: cp('Gut=Polyphenols|Moderate;Prebiotic fiber|Low;Live cultures|None / Heart=Polyphenols|Moderate;Soluble fiber & plant sterols|Low;Omega-3 fats|Low / Inflammation=Polyphenols|Moderate;Omega-3 fats|Low;Fermentation compounds|None / Brain=Choline|Low;Omega-3 fats|Low;Caffeine & L-theanine|None / Repair=Glutathione precursors|Moderate;Spermidine|Low;Sulforaphane|None / Eyes=Lutein & zeaxanthin|High;Beta-carotene|High;Astaxanthin|None'),
  },
  {
    id: 'teriyaki-salmon', title: 'Teriyaki Salmon (frozen)', log: 'Teriyaki salmon · 1 fillet', brand: 'Typical product', serving: '1 fillet (113 g)', source: 'USDA FoodData Central',
    kcal: 200, protein: 22, carbs: 8, fat: 9, fiber: 0,
    micros: m('78 µg,0.7 mg,3.2 µg,4 mg,12.4 µg,1.6 mg,1 µg,38 µg,9.0 mg,0.2 mg,0.4 mg,17 mg,0.1 mg,0.4 mg,34 mg,0 mg,285 mg,434 mg,47 µg,0.5 mg'),
    pts: pts('Inflammation:32,Heart:28,Brain:22,Eyes:20,Repair:8,Gut:2'), safety: 32,
    flags: [{ name: 'Caramel color (Class IV)', where: 'In the teriyaki glaze', note: CARAMEL, status: 'Mixed evidence' }],
    ok: ['Atlantic salmon', 'Soy sauce', 'Ginger', 'Garlic'],
    compounds: cp('Gut=Polyphenols|Low;Prebiotic fiber|None;Live cultures|None / Heart=Omega-3 fats|High;Polyphenols|None;Soluble fiber & plant sterols|None / Inflammation=Omega-3 fats|High;Astaxanthin|Moderate;Polyphenols|None / Brain=Omega-3 fats|High;Choline|Moderate;Caffeine & L-theanine|None / Repair=Glutathione precursors|Moderate;Spermidine|None;Sulforaphane|None / Eyes=Astaxanthin|Moderate;Lutein & zeaxanthin|None;Beta-carotene|None'),
  },
] as Food[]).map((f) => (STANDARD[f.id] ? rescale(f, ...STANDARD[f.id]) : f));

export const PRODUCT_IDS = ['baby-spinach', 'avocado', 'broccoli', 'green-lentils', 'coconut-water', 'sunflower-seeds'];
export const RECENT_IDS = ['kefir', 'greek-yogurt', 'blueberries', 'walnuts', 'salmon-bowl'];

const extra: Record<string, Food> = {};
export const registerFood = (f: Food) => { extra[f.id] = f; };
export const getFood = (id: string): Food | undefined => FOODS.find((f) => f.id === id) ?? extra[id];

// Parse "1,687 mg" / "Trace" → number
export const amt = (s: string) => (!s || /trace/i.test(s) ? 0 : parseFloat(s.replace(/,/g, '')) || 0);
export const microNum = (f: Food) => f.micros.map(amt);
