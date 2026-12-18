// Typical compound concentrations per 100 g (or 100 ml), as [low, high] ranges.
// Ranges are deliberately wide: real amounts vary with variety, ripeness, growing
// conditions, storage and preparation. These are typical published ranges; they are
// meant to be replaced by Phenol-Explorer / USDA flavonoid database values on import.
// Keys are matched against ingredient names in order, so put specific keys first.

export type Conc = { key: string; range: [number, number]; note?: string };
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
  'Prebiotic fiber': {
    unit: 'g', basis: 'inulin, oligosaccharides, beta-glucan and resistant starch',
    entries: [
      { key: 'chicory', range: [35, 47] }, { key: 'jerusalem artichoke', range: [16, 20] }, { key: 'garlic', range: [9, 16] }, { key: 'leek', range: [3, 10] },
      { key: 'onion', range: [1, 6] }, { key: 'asparagus', range: [2, 3] }, { key: 'barley', range: [3, 8] }, { key: 'oat', range: [3, 5] },
      { key: 'lentils, dry', range: [1.5, 4] }, { key: 'lentil', range: [0.5, 1.5] }, { key: 'chickpea', range: [0.5, 1.5] }, { key: 'black bean', range: [0.5, 1.5] },
      { key: 'whole wheat', range: [1, 4] }, { key: 'brown rice', range: [0.5, 1.5] }, { key: 'banana', range: [0.3, 0.7] },
    ],
    bands: { High: [3, 15], Moderate: [1, 3], Low: [0.2, 1] },
  },
  'Live cultures': {
    unit: 'CFU', basis: 'live bacteria (colony-forming units)',
    entries: [
      { key: 'kefir', range: [1e9, 1e11] }, { key: 'kimchi', range: [1e8, 1e11] }, { key: 'yogurt', range: [1e8, 1e11] },
      { key: 'sauerkraut', range: [1e8, 1e10] }, { key: 'kombucha', range: [1e7, 1e9] }, { key: 'miso', range: [1e6, 1e8] },
    ],
    bands: { High: [1e9, 1e11], Moderate: [1e7, 1e9], Low: [1e5, 1e7] },
  },
  Sulforaphane: {
    unit: 'mg', basis: 'glucoraphanin, the precursor your body and gut bacteria turn into sulforaphane',
    entries: [
      { key: 'broccoli sprout', range: [300, 1000] }, { key: 'broccoli', range: [20, 150] }, { key: 'kale', range: [5, 50] },
      { key: 'brussels', range: [5, 40] }, { key: 'cabbage', range: [1, 20] }, { key: 'cauliflower', range: [1, 10] },
    ],
    bands: { High: [20, 150], Moderate: [5, 20], Low: [0.5, 5] },
  },
  Spermidine: {
    unit: 'mg', basis: 'spermidine',
    entries: [
      { key: 'wheat germ', range: [15, 35] }, { key: 'soybean', range: [5, 20] }, { key: 'aged cheese', range: [2, 20] }, { key: 'cheddar', range: [2, 20] },
      { key: 'mushroom', range: [3, 10] }, { key: 'green pea', range: [2, 6] }, { key: 'tofu', range: [1, 8] }, { key: 'broccoli', range: [1, 4] },
    ],
    bands: { High: [5, 30], Moderate: [2, 5], Low: [0.3, 2] },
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
