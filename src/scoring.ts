// Amount → level → score. Every number here has a source; see REF and RULES, and the Methods page.
//
//   1. Estimate the amount in one serving (src/estimate.ts): USDA lab value, measured database means,
//      or the ingredient-by-ingredient estimate from published concentrations.
//   2. Compare it with a daily reference amount (REF): an official intake value, or the intake linked to
//      benefit in human trials or cohorts.
//   3. Level per serving follows the FDA's nutrient-content-claim convention (21 CFR 101.54):
//      High = 20% or more of the daily amount · Moderate ("good source") = 10–19% · Low = 2–9% · otherwise None.
//      Where an authority sets a per-serving amount (caffeine: EFSA, 75 mg; live cultures: Health Canada,
//      1 billion CFU) that amount is High instead.
//   4. Pillar score for a day = the share of that pillar's targets met, weighted by evidence:
//      100 × Σ weight × min(1, day amount ÷ daily amount) ÷ Σ weight. More of one compound stops counting once
//      its daily amount is reached. A food's points = what one serving adds to an otherwise empty day.
//   5. Weights come from the evidence for each compound–pillar link (TIER): Strong 25, Moderate 15, Early 6.
import { Food, Level, Pillar, PILLARS, registerFood } from './data/foods';
import { estimateAmount, Estimate } from './estimate';

export type Ref = { daily: number; unit: string; label: string; serving?: number; basis: string; source: string; url: string };
// Daily reference amounts
export const REF: Record<string, Ref> = {
  Polyphenols: { daily: 750, unit: 'mg', label: '750 mg', basis: 'Top intake group in PREDIMED (over 750 mg a day), which had lower all-cause mortality', source: 'Tresserra-Rimbau et al., BMC Medicine 2014', url: 'https://pubmed.ncbi.nlm.nih.gov/24886552/' },
  Anthocyanins: { daily: 50, unit: 'mg', label: '50 mg', basis: 'Lowest intake that improved cardiometabolic markers in trials in healthy adults', source: 'Systematic review and meta-analysis of RCTs and cohorts in healthy participants (University of East Anglia)', url: 'https://research-portal.uea.ac.uk/en/publications/dietary-intakes-of-anthocyanins-and-cardiometabolic-health-a-syst/' },
  Flavanols: { daily: 500, unit: 'mg', label: '500 mg', basis: 'Middle of the 400–600 mg a day recommended for cardiometabolic health', source: 'Crowe-White et al., Advances in Nutrition 2022 (Academy of Nutrition and Dietetics expert panel)', url: 'https://pubmed.ncbi.nlm.nih.gov/36190328/' },
  Isoflavones: { daily: 54, unit: 'mg', label: '54 mg', basis: 'Median dose (aglycone equivalents) in trials that reduced hot flashes', source: 'Taku et al., Menopause 2012', url: 'https://pubmed.ncbi.nlm.nih.gov/22433977/' },
  'Prebiotic fiber': { daily: 5, unit: 'g', label: '5 g', basis: 'Inulin doses of 3–20 g a day raised bifidobacteria in a meta-analysis; 5 g a day was bifidogenic in a dose trial', source: 'Crit Rev Food Sci Nutr 2023 meta-analysis; Kolida et al., Eur J Clin Nutr 2007', url: 'https://pubmed.ncbi.nlm.nih.gov/35833477/' },
  'Live cultures': { daily: 1e9, unit: 'CFU', label: '1 billion CFU', serving: 1e9, basis: 'Minimum per serving for Health Canada’s accepted probiotic claims', source: 'Health Canada, health claims about probiotic microorganisms', url: 'https://www.canada.ca/en/health-canada/services/food-nutrition/food-labelling/health-claims/microorganisms-term-probiotic.html' },
  Sulforaphane: { daily: 80, unit: 'mg', label: '80 mg of glucoraphanin', basis: 'Median glucoraphanin dose in human trials (190 µmol, about 80 mg)', source: 'Yagishita et al., Molecules 2019', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6804255/' },
  Spermidine: { daily: 12, unit: 'mg', label: '12 mg', basis: 'Top third of intake in the Bruneck study (over 79.8 µmol, about 11.6 mg a day), which had the lowest mortality', source: 'Kiechl et al., Am J Clin Nutr 2018', url: 'https://pubmed.ncbi.nlm.nih.gov/29955838/' },
  Astaxanthin: { daily: 12, unit: 'mg', label: '12 mg', basis: 'Typical dose in human trials; foods rarely reach it', source: 'Marine Drugs 2023 review of human studies; Nutr Res 2022 meta-analysis', url: 'https://pubmed.ncbi.nlm.nih.gov/35091276/' },
  'Lutein & zeaxanthin': { daily: 10000, unit: 'µg', label: '10,000 µg', basis: 'Lutein dose in AREDS2 (10 mg with 2 mg zeaxanthin)', source: 'AREDS2 Research Group, JAMA 2013', url: 'https://pubmed.ncbi.nlm.nih.gov/23644932/' },
  'Beta-carotene': { daily: 6000, unit: 'µg', label: '6,000 µg', basis: 'Top of the 3–6 mg a day the Institute of Medicine links to protective blood levels', source: 'Institute of Medicine, DRIs for Vitamin C, Vitamin E, Selenium and Carotenoids (2000)', url: 'https://www.ncbi.nlm.nih.gov/books/NBK225469/' },
  Lycopene: { daily: 12000, unit: 'µg', label: '12,000 µg', basis: 'Trials above 12 mg a day lowered systolic blood pressure', source: 'Li & Xu, Nutrients 2013; Nam et al., Food & Function 2026 umbrella review', url: 'https://pubmed.ncbi.nlm.nih.gov/24051501/' },
  Choline: { daily: 550, unit: 'mg', label: '550 mg', basis: 'Adequate Intake for adult men (425 mg for women)', source: 'NIH Office of Dietary Supplements', url: 'https://ods.od.nih.gov/factsheets/choline-healthprofessional/' },
  'Dietary fiber': { daily: 28, unit: 'g', label: '28 g', basis: 'FDA Daily Value', source: 'FDA, Daily Value for dietary fiber', url: 'https://www.accessdata.fda.gov/scripts/interactiveNutritionFactsLabel/dietary-fiber.cfm' },
  'Soluble fiber & plant sterols': { daily: 2000, unit: 'mg', label: '2,000 mg of plant sterols', basis: '1.5–3 g a day lowers LDL cholesterol 7–12%', source: 'EU-authorized health claim, Regulation (EU) No 686/2014', url: 'https://www.legislation.gov.uk/eur/2014/686/article/2/data.xht' },
  'Caffeine & L-theanine': { daily: 75, unit: 'mg', label: '75 mg of caffeine', serving: 75, basis: 'Smallest amount per serving that increased alertness', source: 'EFSA NDA Panel opinion, 2014', url: 'https://www.efsa.europa.eu/en/efsajournal/pub/3574' },
  'Omega-3 fats': { daily: 250, unit: 'mg', label: '250 mg EPA + DHA, or 1,600 mg ALA', basis: 'EFSA Adequate Intake for EPA + DHA; ALA counts against the US Adequate Intake for men', source: 'EFSA Dietary Reference Values for fats, 2010', url: 'https://www.efsa.europa.eu/en/press/news/120727' },
};
// "High" per serving, kept for screens that show it
export const HIGH: Record<string, { amount: number; unit: string; label: string }> = Object.fromEntries(Object.entries(REF).map(([n, r]) => {
  const amt = r.serving ?? r.daily * 0.2;
  const fmt = (v: number) => (v >= 1e6 ? `${v / 1e9} billion` : v >= 1000 ? Math.round(v).toLocaleString('en-US') : String(Math.round(v * 10) / 10));
  return [n, { amount: amt, unit: r.unit, label: r.serving ? r.label : n === 'Omega-3 fats' ? '50 mg EPA + DHA, or 320 mg ALA' : `${fmt(amt)} ${r.unit}` }];
}));

export type Tier = 'Strong' | 'Moderate' | 'Early';
export const TIER: Record<Tier, number> = { Strong: 25, Moderate: 15, Early: 6 };
// Strong: an authorized health claim or official intake value, or meta-analyses of trials on the outcome.
// Moderate: trial meta-analyses on markers with mixed results, or consistent cohort studies.
// Early: small trials, animal or lab studies.
export const LINKS: Record<Pillar, [string, Tier, string][]> = {
  Gut: [['Live cultures', 'Strong', 'Health Canada accepts “contributes to healthy gut flora” at 1 billion CFU'], ['Prebiotic fiber', 'Strong', 'Meta-analysis of trials: more bifidobacteria'], ['Dietary fiber', 'Strong', 'EFSA: 25 g a day adequate for normal bowel function'], ['Polyphenols', 'Early', 'Changes gut bacteria in small trials'], ['Postbiotics', 'Early', 'Early human data'], ['Fermentation compounds', 'Early', 'Early human data']],
  Heart: [['Omega-3 fats', 'Strong', 'EFSA: 250 mg EPA + DHA supports normal heart function'], ['Soluble fiber & plant sterols', 'Strong', 'EU-authorized claim: lowers LDL cholesterol'], ['Flavanols', 'Moderate', 'Expert guideline rated the evidence moderate'], ['Dietary fiber', 'Moderate', 'Consistent cohort evidence for lower heart disease'], ['Polyphenols', 'Moderate', 'PREDIMED cohort analysis'], ['Anthocyanins', 'Moderate', 'Trial and cohort meta-analyses'], ['Lycopene', 'Moderate', 'Umbrella review: high-certainty blood-pressure effect'], ['Isoflavones', 'Early', 'Heart evidence weaker than for menopause symptoms'], ['Fermentation peptides', 'Early', 'Early human data']],
  Inflammation: [['Omega-3 fats', 'Moderate', 'Lowers inflammatory markers in trials'], ['Anthocyanins', 'Moderate', 'Meta-analysis: lower CRP and TNF-α'], ['Polyphenols', 'Early', 'Mixed trial results'], ['Sulforaphane', 'Early', 'Small trials'], ['Astaxanthin', 'Early', 'Meta-analysis: mild effects'], ['Beta-carotene', 'Early', 'Observational']],
  Brain: [['Omega-3 fats', 'Strong', 'EFSA: 250 mg DHA supports normal brain function'], ['Choline', 'Moderate', 'Essential nutrient for brain function; Adequate Intake set'], ['Caffeine & L-theanine', 'Moderate', 'Positive EFSA opinion on alertness'], ['Anthocyanins', 'Early', 'Small trials on memory'], ['Flavanols', 'Early', 'Mixed trials on cognition'], ['Polyphenols', 'Early', 'Observational']],
  Repair: [['Spermidine', 'Moderate', 'Lower mortality in two cohorts'], ['Sulforaphane', 'Early', 'Small trials'], ['Glutathione precursors', 'Early', 'Early human data'], ['Polyphenols', 'Early', 'Observational'], ['Lycopene', 'Early', 'Observational'], ['Beta-carotene', 'Early', 'Observational']],
  Eyes: [['Lutein & zeaxanthin', 'Moderate', 'AREDS2: 10% lower progression in the planned main-effect analysis'], ['Beta-carotene', 'Moderate', 'Provitamin A, needed for normal vision'], ['Astaxanthin', 'Early', 'Small trials on eye fatigue'], ['Omega-3 fats', 'Early', 'No added benefit in AREDS2'], ['Lycopene', 'Early', 'Observational']],
};
export const RULES: Record<Pillar, [string, number][]> = Object.fromEntries(PILLARS.map((p) => [p, LINKS[p].map(([n, t]) => [n, TIER[t]] as [string, number])])) as Record<Pillar, [string, number][]>;
const ALL = [...new Set(PILLARS.flatMap((p) => RULES[p].map(([n]) => n)))];
// Fraction of the daily amount assumed when only a level is known (middle of each level's band)
const LEVEL_DAILY: Record<Level, number> = { High: 0.3, Moderate: 0.15, Low: 0.05, None: 0 };

// Level of one serving, from its fraction of the daily amount
export function servingLevel(compound: string, frac: number): Level {
  const r = REF[compound];
  if (r?.unit === 'CFU') return frac >= 0.999 ? 'High' : frac >= 1 / 3 ? 'Moderate' : frac > 0.02 ? 'Low' : 'None'; // log scale: 10⁹ · 10⁷ · above 10⁶
  const high = r?.serving ? r.serving / r.daily : 0.2;
  return frac >= high - 1e-9 ? 'High' : frac >= high / 2 - 1e-9 ? 'Moderate' : frac >= 0.02 ? 'Low' : 'None';
}
export const levelOf = (frac: number): Level => servingLevel('', frac);

// Fraction of the daily amount (uncapped), from an amount estimate; null if the estimate has no number
export function fractionOf(compound: string, e: Estimate): number | null {
  const h = REF[compound];
  if (!h || e.lo == null || e.hi == null) return null;
  if (e.unit === 'CFU') { // live bacteria span orders of magnitude: log scale (10⁶ → 0, 10⁹ → 1)
    const g = e.mean ?? Math.sqrt(Math.max(1, e.lo) * Math.max(1, e.hi));
    return Math.max(0, Math.min(1, (Math.log10(g) - 6) / 3));
  }
  let mid = e.mean ?? (e.lo + e.hi) / 2;
  if (compound === 'Omega-3 fats' && e.note === 'ALA') mid = mid * (250 / 1600); // ALA counts against its own, higher amount
  const unitScale = e.unit === h.unit ? 1 : e.unit === 'g' && h.unit === 'mg' ? 1000 : e.unit === 'mg' && h.unit === 'g' ? 0.001 : e.unit === 'mg' && h.unit === 'µg' ? 1000 : e.unit === 'µg' && h.unit === 'mg' ? 0.001 : 1;
  return (mid * unitScale) / h.daily;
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
    if (frac != null) out[name] = { name, level: servingLevel(name, frac), frac, estimate: e, fromAmount: true };
    else if (e.basis === 'measured' && f.compoundInfo?.[name]) out[name] = { name, level: f.compoundInfo[name].level, frac: LEVEL_DAILY[f.compoundInfo[name].level], estimate: e, fromAmount: true };
    else if (e.basis === 'none') out[name] = { name, level: 'None', frac: 0, estimate: e, fromAmount: true };
    else { const l = hint[name] ?? 'None'; out[name] = { name, level: l, frac: LEVEL_DAILY[l], estimate: e, fromAmount: false }; }
  }
  cache.set(f, out);
  return out;
}

// Fraction of each compound's daily amount reached by a set of servings
export function dayFraction(items: { food: Food; servings: number }[], name: string): number {
  if (REF[name]?.unit === 'CFU') { // add live bacteria counts, then back onto the log scale
    const cfu = items.reduce((a, d) => { const f = scoreCompounds(d.food)[name]?.frac ?? 0; return a + (f > 0 ? 10 ** (6 + 3 * f) * d.servings : 0); }, 0);
    return cfu > 1e6 ? Math.min(1, (Math.log10(cfu) - 6) / 3) : 0;
  }
  return items.reduce((a, d) => a + (scoreCompounds(d.food)[name]?.frac ?? 0) * d.servings, 0);
}

// Pillar scores (0–100) for a set of servings: share of evidence-weighted daily targets met
export function pillarScores(items: { food: Food; servings: number }[]): Record<Pillar, number> {
  const out = {} as Record<Pillar, number>;
  for (const p of PILLARS) {
    let got = 0, max = 0;
    for (const [name, w] of RULES[p]) { got += w * Math.min(1, dayFraction(items, name)); max += w; }
    out[p] = Math.round((100 * got) / max);
  }
  return out;
}

// Recompute a food's compound levels and pillar points from amounts
export function deriveFood(f: Food): Food {
  if ((f.origin === 'usda' || f.origin === 'off') && !f.analyzedAt) return f; // live foods wait for analysis
  const base = f.levelHints ? f : { ...f, levelHints: hints(f) }; // keep the original levels as fallbacks
  const sc = scoreCompounds(base);
  const order: Record<Level, number> = { High: 3, Moderate: 2, Low: 1, None: 0 };
  const pts = pillarScores([{ food: base, servings: 1 }]);
  const compounds = {} as Record<Pillar, [string, Level][]>;
  for (const p of PILLARS) {
    const rows: [string, Level, number][] = RULES[p].map(([name]) => [name, sc[name].level, sc[name].frac]);
    compounds[p] = rows.sort((a, b) => order[b[1]] - order[a[1]] || b[2] - a[2]).slice(0, 4).map(([n, l]) => [n, l]);
  }
  return { ...base, pts, compounds };
}

// A day's level for a compound: High = daily amount reached · Moderate = half · Low = 5% · otherwise None
export function dayLevel(items: { food: Food; servings: number }[], name: string): { level: Level; frac: number } {
  const fr = dayFraction(items, name);
  return { level: fr >= 0.999 ? 'High' : fr >= 0.5 ? 'Moderate' : fr >= 0.05 ? 'Low' : 'None', frac: fr };
}
export function deriveAndRegister(f: Food): Food { const d = deriveFood(f); registerFood(d); return d; }
