// Typical compound concentrations per 100 g (or 100 ml), as [low, high] ranges.
// Ranges are deliberately wide: real amounts vary with variety, ripeness, growing
// conditions, storage and preparation. These are typical published ranges; they are
// meant to be replaced by Phenol-Explorer / USDA flavonoid database values on import.
// Keys are matched against ingredient names in order, so put specific keys first.

import GSL from './usda-glucosinolates.json';

// mean: measured or published average per 100 g · src: where the numbers come from (sourced entries count as measured)
// cooked: true = only for cooked ingredients, false = only for raw ones, unset = either
export type Conc = { key: string; range: [number, number]; note?: string; mean?: number; src?: string; n?: number; cooked?: boolean };
export type CompoundTable = { unit: string; basis: string; entries: Conc[]; bands?: Record<'High' | 'Moderate' | 'Low', [number, number]> };

export const CONCENTRATIONS: Record<string, CompoundTable> = {
  Polyphenols: {
    unit: 'mg', basis: 'total polyphenols',
    entries: [
      { key: 'dark chocolate', range: [1000, 3000] }, { key: 'cocoa', range: [1500, 5000] },
      { key: 'blueberr', range: [300, 700] }, { key: 'blackberr', range: [200, 600] }, { key: 'dried cranberr', range: [150, 500] }, { key: 'cranberr', range: [200, 600] },
      { key: 'strawberr', range: [150, 350] }, { key: 'raspberr', range: [100, 250] }, { key: 'cherr', range: [100, 300] }, { key: 'apple', range: [100, 300] }, { key: 'grape', range: [50, 250] },
      { key: 'pecan', range: [1000, 2000] }, { key: 'walnut', range: [1000, 2000] }, { key: 'hazelnut', range: [400, 900] }, { key: 'almond', range: [150, 400] }, { key: 'peanut', range: [100, 400] },
      { key: 'sunflower seed', range: [100, 400] }, { key: 'pumpkin seed', range: [20, 70] },
      { key: 'green tea', range: [60, 140] }, { key: 'black tea', range: [60, 120] }, { key: 'coffee', range: [100, 300] }, { key: 'red wine', range: [100, 250] }, { key: 'olive oil', range: [10, 80] },
      { key: 'kale', range: [100, 300] }, { key: 'spinach', range: [50, 250] }, { key: 'broccoli', range: [40, 200] }, { key: 'onion', range: [30, 150] }, { key: 'bell pepper', range: [20, 100] },
      { key: 'tomato', range: [10, 60] }, { key: 'carrot', range: [5, 40] },
      { key: 'lentils, dry', range: [100, 700] }, { key: 'lentil', range: [50, 300] }, { key: 'black bean', range: [50, 300] }, { key: 'soybean', range: [50, 200] }, { key: 'tofu', range: [30, 80] },
      { key: 'oat', range: [20, 100] }, { key: 'whole wheat', range: [50, 150] }, { key: 'brown rice', range: [10, 50] },
      { key: 'banana', range: [20, 150] }, { key: 'avocado', range: [20, 100] }, { key: 'coconut water', range: [5, 30] },
    ],
    bands: { High: [300, 1500], Moderate: [100, 300], Low: [20, 100] },
  },
  Anthocyanins: {
    unit: 'mg', basis: 'total anthocyanins',
    entries: [
      { key: 'red cabbage', range: [100, 250] }, { key: 'blueberr', range: [80, 250] }, { key: 'blackberr', range: [90, 250] }, { key: 'cherr', range: [30, 120] },
      { key: 'raspberr', range: [20, 90] }, { key: 'dried cranberr', range: [5, 40] }, { key: 'cranberr', range: [20, 100] }, { key: 'strawberr', range: [15, 40] },
      { key: 'red grape', range: [20, 120] }, { key: 'plum', range: [5, 60] }, { key: 'red onion', range: [5, 40] }, { key: 'black bean', range: [5, 45] },
    ],
    bands: { High: [80, 250], Moderate: [20, 80], Low: [2, 20] },
  },
  // Inulin-type fructans (Van Loo et al. 1995) and galacto-oligosaccharides in legumes (Johnson et al.): the
  // fiber types ISAPP accepts as prebiotics. Cooked legumes: dry values × 0.38 (cooked weight) × 0.8 (soaking and cooking losses, Njoumi et al. 2019).
  'Prebiotic fiber': {
    unit: 'g', basis: 'inulin, oligofructose and galacto-oligosaccharides',
    entries: [
      { key: 'chicory', range: [35.7, 47.6], mean: 41.6, src: 'Van Loo et al. 1995' }, { key: 'jerusalem artichoke', range: [16, 20], mean: 18, src: 'Van Loo et al. 1995' },
      { key: 'dandelion', range: [12, 15], mean: 13.5, src: 'Van Loo et al. 1995' }, { key: 'garlic', range: [9, 16], mean: 12.5, src: 'Van Loo et al. 1995' },
      { key: 'leek', range: [3, 10], mean: 6.5, src: 'Van Loo et al. 1995' }, { key: 'onion', range: [1.1, 7.5], mean: 4.3, src: 'Van Loo et al. 1995' },
      { key: 'asparagus', range: [2, 3], mean: 2.5, src: 'Van Loo et al. 1995' }, { key: 'whole wheat', range: [1, 4], mean: 2.5, src: 'Van Loo et al. 1995' },
      { key: 'wheat', range: [1, 4], mean: 2.5, src: 'Van Loo et al. 1995' }, { key: 'barley', range: [0.5, 1], mean: 0.75, src: 'Van Loo et al. 1995' },
      { key: 'rye', range: [0.5, 1], mean: 0.75, src: 'Van Loo et al. 1995' }, { key: 'banana', range: [0.3, 0.7], mean: 0.5, src: 'Van Loo et al. 1995' },
      { key: 'lentils, dry', range: [3.6, 4.6], mean: 4.1, src: 'Johnson et al., legume prebiotic carbohydrates' }, { key: 'lentil', range: [1.1, 1.4], mean: 1.25, src: 'Johnson et al. (dry, scaled to cooked)' },
      { key: 'chickpeas, dry', range: [2.2, 2.8], mean: 2.5, src: 'Njoumi et al. 2019' }, { key: 'chickpea', range: [0.65, 0.85], mean: 0.76, src: 'Njoumi et al. 2019 (dry, scaled to cooked)' },
      { key: 'black beans, dry', range: [3.0, 3.6], mean: 3.3, src: 'Johnson et al., legume prebiotic carbohydrates' }, { key: 'black bean', range: [0.9, 1.1], mean: 1.0, src: 'Johnson et al. (dry, scaled to cooked)' },
      { key: 'kidney bean', range: [0.9, 1.1], mean: 1.0, src: 'Johnson et al. (dry, scaled to cooked)' },
    ],
  },
  // Rules, not a database: live bacteria depend on how a product is made and stored (Rezac et al. 2018).
  // Refrigerated yogurt and cultured dairy with the Live & Active Cultures seal: 10⁸ per g at manufacture (IDFA);
  // counts fall over shelf life, so the low end follows retail surveys (above 10⁶ per g at end of shelf life).
  'Live cultures': {
    unit: 'CFU', basis: 'live bacteria (colony-forming units)',
    entries: [
      { key: 'kefir', range: [1e7, 1e11], mean: 1e10, src: 'Rezac et al. 2018 (retail counts)' }, { key: 'yogurt', range: [1e8, 1e10], mean: 1e9, src: 'IDFA Live & Active Cultures seal; Rezac et al. 2018' },
      { key: 'kimchi', range: [1e9, 1e10], mean: 3e9, src: 'Rezac et al. 2018 (Korean retail)' }, { key: 'sauerkraut', range: [1e5, 1e10], mean: 1e8, src: 'Rezac et al. 2018 (unpasteurized)' },
      { key: 'tempeh', range: [1e5, 1e11], mean: 1e9, src: 'Rezac et al. 2018' }, { key: 'kombucha', range: [1e8, 1e9], mean: 3e8, src: 'Rezac et al. 2018' },
      { key: 'miso', range: [1e4, 1e9], mean: 1e6, src: 'Rezac et al. 2018' },
    ],
  },
  // Glucoraphanin from the USDA and ODS-NIH Database for the Glucosinolate Content of Foods, Release 1.0 (May 2026)
  Sulforaphane: {
    unit: 'mg', basis: 'glucoraphanin, the precursor your body and gut bacteria turn into sulforaphane',
    entries: (GSL as { groups: { key: string; cooked: boolean; mean: number; min: number; max: number; n: number }[] }).groups
      .filter((g) => !g.cooked || g.n >= 3) // cooked groups with fewer than 3 samples fall back to raw values
      .map((g) => ({ key: g.key, range: [g.min, g.max] as [number, number], mean: g.mean, n: g.n, cooked: g.cooked ? true : undefined, src: 'USDA Glucosinolate Database 1.0' })),
  },
  // Food polyamine database (Ali et al., Food & Nutrition Research 2011): mean of the reported country values, mg/kg ÷ 10
  Spermidine: {
    unit: 'mg', basis: 'spermidine',
    entries: [
      { key: 'soybean', range: [12.8, 20.7], mean: 16.8, src: 'Ali et al. 2011' }, { key: 'miso', range: [1.2, 1.2], mean: 1.17, src: 'Ali et al. 2011' },
      { key: 'mushroom', range: [6.2, 13.9], mean: 8.9, src: 'Ali et al. 2011' }, { key: 'aged cheddar', range: [19.7, 20.2], mean: 20.0, src: 'Ali et al. 2011' },
      { key: 'cheddar', range: [8.1, 20.2], mean: 14.0, src: 'Ali et al. 2011' }, { key: 'blue cheese', range: [2.0, 2.9], mean: 2.2, src: 'Ali et al. 2011' },
      { key: 'green pea', range: [0.3, 8.8], mean: 5.6, src: 'Ali et al. 2011' }, { key: 'broccoli', range: [1.7, 5.2], mean: 3.4, src: 'Ali et al. 2011' },
      { key: 'cauliflower', range: [1.7, 4.5], mean: 2.8, src: 'Ali et al. 2011' }, { key: 'corn', range: [0.8, 4.3], mean: 3.2, src: 'Ali et al. 2011' },
      { key: 'hazelnut', range: [2.1, 2.1], mean: 2.1, src: 'Ali et al. 2011' }, { key: 'whole grain bread', range: [1.0, 2.7], mean: 1.8, src: 'Ali et al. 2011' },
      { key: 'whole wheat', range: [1.0, 2.7], mean: 1.8, src: 'Ali et al. 2011' }, { key: 'peanut', range: [1.6, 1.6], mean: 1.6, src: 'Ali et al. 2011' },
      { key: 'spinach', range: [0.1, 2.2], mean: 1.25, src: 'Ali et al. 2011' }, { key: 'potato', range: [0.8, 2.4], mean: 1.3, src: 'Ali et al. 2011' },
      { key: 'pistachio', range: [1.1, 1.1], mean: 1.1, src: 'Ali et al. 2011' }, { key: 'chicken', range: [0.3, 2.6], mean: 0.9, src: 'Ali et al. 2011' },
      { key: 'banana', range: [0.4, 1.1], mean: 0.86, src: 'Ali et al. 2011' }, { key: 'lettuce', range: [0.4, 1.0], mean: 0.77, src: 'Ali et al. 2011' },
      { key: 'brown rice', range: [0.64, 0.64], mean: 0.64, src: 'Ali et al. 2011' }, { key: 'almond', range: [0.6, 0.6], mean: 0.6, src: 'Ali et al. 2011' },
      { key: 'beef', range: [0.1, 1.9], mean: 0.5, src: 'Ali et al. 2011' }, { key: 'orange', range: [0.04, 1.2], mean: 0.48, src: 'Ali et al. 2011' },
      { key: 'cashew', range: [0.46, 0.46], mean: 0.46, src: 'Ali et al. 2011' }, { key: 'salmon', range: [0.04, 0.65], mean: 0.4, src: 'Ali et al. 2011' },
      { key: 'tomato', range: [0.16, 0.36], mean: 0.22, src: 'Ali et al. 2011' }, { key: 'apple', range: [0.1, 0.28], mean: 0.18, src: 'Ali et al. 2011' },
      { key: 'rice', range: [0.03, 0.16], mean: 0.15, src: 'Ali et al. 2011' }, { key: 'milk', range: [0.02, 0.15], mean: 0.05, src: 'Ali et al. 2011' },
      { key: 'yogurt', range: [0, 0.13], mean: 0.03, src: 'Ali et al. 2011' }, { key: 'egg', range: [0, 0.02], mean: 0.02, src: 'Ali et al. 2011' },
    ],
  },
  Astaxanthin: {
    unit: 'mg', basis: 'astaxanthin',
    entries: [
      { key: 'sockeye', range: [2.5, 4] }, { key: 'wild salmon', range: [2.5, 4] }, { key: 'salmon', range: [0.5, 1] },
      { key: 'trout', range: [0.3, 0.8] }, { key: 'shrimp', range: [0.3, 1.5] },
    ],
    bands: { High: [2, 4], Moderate: [0.5, 2], Low: [0.1, 0.5] },
  },
  'Lutein & zeaxanthin': {
    unit: 'µg', basis: 'lutein + zeaxanthin',
    entries: [
      { key: 'spinach', range: [6000, 12200] }, { key: 'kale', range: [4000, 9000] }, { key: 'green pea', range: [1500, 2500] }, { key: 'broccoli', range: [1000, 1500] },
      { key: 'corn', range: [600, 1000] }, { key: 'egg', range: [300, 700] }, { key: 'avocado', range: [200, 300] },
    ],
  },
  'Beta-carotene': {
    unit: 'µg', basis: 'beta-carotene',
    entries: [
      { key: 'sweet potato', range: [7000, 11000] }, { key: 'carrot', range: [6000, 9000] }, { key: 'spinach', range: [4000, 6000] }, { key: 'kale', range: [3000, 6000] },
      { key: 'cantaloupe', range: [1500, 2000] }, { key: 'mango', range: [400, 700] }, { key: 'broccoli', range: [300, 500] },
    ],
  },
  'Omega-3 fats': {
    unit: 'mg', basis: 'omega-3 fats',
    entries: [
      { key: 'flax', range: [22000, 23000], note: 'ALA' }, { key: 'chia', range: [17000, 18000], note: 'ALA' }, { key: 'walnut', range: [8500, 9500], note: 'ALA' },
      { key: 'salmon', range: [1500, 2500], note: 'EPA + DHA' }, { key: 'mackerel', range: [1500, 2500], note: 'EPA + DHA' }, { key: 'sardine', range: [1000, 1500], note: 'EPA + DHA' },
      { key: 'trout', range: [800, 1000], note: 'EPA + DHA' }, { key: 'tuna', range: [200, 1300], note: 'EPA + DHA' },
    ],
  },
  Choline: {
    unit: 'mg', basis: 'choline',
    entries: [
      { key: 'liver', range: [330, 420] }, { key: 'egg', range: [250, 300] }, { key: 'salmon', range: [80, 95] }, { key: 'chicken', range: [60, 85] },
      { key: 'tofu', range: [25, 30] }, { key: 'broccoli', range: [15, 40] }, { key: 'yogurt', range: [15, 20] }, { key: 'kefir', range: [14, 17] }, { key: 'milk', range: [14, 17] },
    ],
  },
};

// Whole-food breakdown of the app's built-in foods (grams per serving)
export const BUNDLED_COMPONENTS: Record<string, { name: string; grams: number }[]> = {
  kefir: [{ name: 'Kefir', grams: 240 }],
  'greek-yogurt': [{ name: 'Greek yogurt', grams: 220 }],
  blueberries: [{ name: 'Blueberries', grams: 190 }],
  walnuts: [{ name: 'Walnuts', grams: 16 }],
  'salmon-bowl': [{ name: 'Salmon', grams: 113 }, { name: 'Brown rice', grams: 150 }, { name: 'Spinach', grams: 60 }, { name: 'Avocado', grams: 50 }],
  'overnight-oats': [{ name: 'Oats', grams: 40 }, { name: 'Milk', grams: 200 }, { name: 'Blueberries', grams: 40 }],
  banana: [{ name: 'Banana', grams: 118 }],
  'lentil-soup': [{ name: 'Lentils', grams: 150 }, { name: 'Tomato', grams: 80 }, { name: 'Carrot', grams: 40 }, { name: 'Onion', grams: 30 }, { name: 'Spinach', grams: 20 }],
  'tofu-stirfry': [{ name: 'Tofu', grams: 150 }, { name: 'Broccoli', grams: 100 }, { name: 'Bell pepper', grams: 60 }, { name: 'Brown rice', grams: 120 }],
  'brown-rice': [{ name: 'Brown rice', grams: 170 }],
  'green-lentils': [{ name: 'Lentils, dry', grams: 45 }],
  avocado: [{ name: 'Avocado', grams: 100 }],
  broccoli: [{ name: 'Broccoli', grams: 91 }],
  'sunflower-seeds': [{ name: 'Sunflower seeds', grams: 32 }],
  'coconut-water': [{ name: 'Coconut water', grams: 240 }],
  'baby-spinach': [{ name: 'Spinach', grams: 85 }],
  'teriyaki-salmon': [{ name: 'Salmon', grams: 113 }],
};
