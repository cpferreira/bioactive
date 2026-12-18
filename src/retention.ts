// How cooking changes a food's vitamins and minerals, from the USDA Table of Nutrient Retention
// Factors (Release 6). A factor of 75 means 75% of that nutrient survives the cooking method.
// Applied only to foods whose nutrient data describes the raw food.
import R from './data/retention.json';
import { Food } from './data/foods';

const METHODS = (R as any).methods as Record<string, Record<string, number>>;
type Cat = 'greens' | 'veg' | 'roots' | 'nuts' | 'fish' | 'fruit';

const CAT: [Cat, RegExp][] = [
  ['greens', /spinach|kale|chard|collard|arugula|bok choy|greens|lettuce/],
  ['roots', /carrot|beet|sweet potato|potato|parsnip|turnip|radish|onion/],
  ['veg', /broccoli|cauliflower|pepper|zucchini|squash|asparagus|green bean|\bpeas?\b|brussels|cabbage|tomato|mushroom|eggplant|celery/],
  ['nuts', /walnut|almond|pecan|cashew|hazelnut|pistachio|peanut|seeds?\b/],
  ['fish', /salmon|trout|mackerel|sardine|tuna|cod|halibut|fish/],
  ['fruit', /berr|cherr|grape|apple|peach|mango|pineapple|plum/],
];
const PREPS: Record<Cat, Record<string, string | null>> = {
  greens: { Raw: null, Steamed: 'VEG,GREENS,BOILD,LITTLE WATER DRAIN', Boiled: 'VEG,GREENS,BOILED,WATER COVER DRAIN', Sautéed: 'VEG,GREENS,STIR FRY', Roasted: 'VEG,GREENS,BAKED' },
  veg: { Raw: null, Steamed: 'VEG,OTHER,STEAMED', Boiled: 'VEG,OTHER,BLD,WATER COVER,DRAINED', Sautéed: 'VEG,OTHER,STIR FRY', Roasted: 'VEG,OTHER,BAKED', Fried: 'VEG,OTHER,FRIED' },
  roots: { Raw: null, Steamed: 'VEG,ROOTS,ETC,STEAMED', Boiled: 'VEG,ROOTS,ETC,BLD,DRAIND,WTR COVER', Sautéed: 'VEG,ROOTS,ETC,SAUTEED', Roasted: 'VEG,ROOTS,ETC,BAKED' },
  nuts: { Raw: null, Roasted: 'NUTS,ROASTED' },
  fish: { Raw: null, Baked: 'FINFISH,>5%FAT,BAKED,WO/DRIPPINGS', Grilled: 'FINFISH,>5%FAT,BROILED,WO/DRIPPNG', 'Pan-seared': 'FINFISH,>5%FAT,FRIED,WO/COATING' },
  fruit: { Fresh: null, Frozen: 'FRUITS,FROZEN', Baked: 'FRUITS,FRESH(NOT CITRUS),BAKED' },
};
// USDA nutrient numbers in the app's MICROS order (vitamins D, E, K, manganese and selenium aren't in the table)
const NUM = ['392', '415', '418', '401', null, null, null, '417', '406', '405', '404', '301', '312', '303', '304', null, '305', '306', null, '309'];

const COOKED = /cooked|baked|grilled|roasted|boiled|steamed|fried|toasted|canned|teriyaki|soup|stir|bowl/i;
function category(f: Food): Cat | null {
  const n = f.title.toLowerCase();
  return CAT.find(([, re]) => re.test(n))?.[0] ?? null;
}
// Is this food's nutrient data for the raw food (so a cooking choice should change it)?
export const isRawData = (f: Food) => !COOKED.test(`${f.title} ${f.serving}`) && f.origin !== 'custom';

export function prepsFor(f: Food): string[] {
  const c = category(f);
  return c && isRawData(f) ? Object.keys(PREPS[c]) : [];
}

// Retention factor (0–1) for each micronutrient, for a food cooked a given way
export function retention(f: Food, prep?: string): number[] | null {
  if (!prep) return null;
  const c = category(f); if (!c || !isRawData(f)) return null;
  const m = PREPS[c][prep]; if (!m || !METHODS[m]) return null;
  return NUM.map((n) => (n && METHODS[m][n] != null ? METHODS[m][n] / 100 : 1));
}
export const methodName = (f: Food, prep?: string) => { const c = category(f); return c && prep ? PREPS[c][prep] ?? null : null; };
