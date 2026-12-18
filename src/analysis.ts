// Client side of the food analysis pipeline (server code: supabase/functions/analyze).
// Foods that come from search or a barcode are sent once; the result fills in health
// scores, compound levels, ingredient safety and any micronutrients the label leaves out.
import { create } from 'zustand';
import { useApp } from './store';
import { Food, getFood, MICROS, MICRO_UNIT, MICRO_DEC, amt, Pillar, Level } from './data/foods';

const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const analysisConfigured = () => !!(URL_ && ANON);

type Status = { state: 'running' } | { state: 'error'; message: string };
export const useAnalysis = create<{ status: Record<string, Status> }>(() => ({ status: {} }));
const setStatus = (id: string, s: Status | null) => useAnalysis.setState((st) => { const n = { ...st.status }; if (s) n[id] = s; else delete n[id]; return { status: n }; });

const fmtMicro = (v: number, i: number) => (v > 0 && v < Math.pow(10, -MICRO_DEC[i]) / 2 ? 'Trace' : `${v.toFixed(MICRO_DEC[i]).replace(/\B(?=(\d{3})+(?!\d))/g, ',')} ${MICRO_UNIT[i]}`);

export const needsAnalysis = (f?: Food) => !!f && (f.origin === 'usda' || f.origin === 'off' || f.origin === 'custom') && !f.analyzedAt;

export async function analyzeFood(id: string): Promise<void> {
  const f = getFood(id);
  if (!f || !needsAnalysis(f) || useAnalysis.getState().status[id]?.state === 'running') return;
  if (!analysisConfigured()) { setStatus(id, { state: 'error', message: 'Analysis server isn’t set up yet.' }); return; }
  setStatus(id, { state: 'running' });
  try {
    const r = await fetch(`${URL_}/functions/v1/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ANON}`, apikey: ANON! },
      body: JSON.stringify({ product: { id: f.id, name: f.title, brand: f.brand, serving: f.serving, servingGrams: f.servingGrams, ingredients: f.ingredients, category: f.category, kcal: f.kcal } }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.analysis) throw new Error(j.error || `Server error ${r.status}`);
    const a = j.analysis;
    // Fill micros the label doesn't list with values summed from the matched USDA ingredients
    const est: boolean[] = MICROS.map(() => false);
    const micros = f.micros.map((m, i) => {
      if (amt(m) > 0 || !a.micros || !(a.micros[i] > 0)) return m;
      est[i] = true; return fmtMicro(a.micros[i], i);
    });
    const next: Food = {
      ...f, micros, microsEstimated: est,
      pts: a.pts as Record<Pillar, number>, compounds: a.compounds as Record<Pillar, [string, Level][]>, compoundInfo: a.compoundInfo,
      safety: a.safety, flags: a.flags, ok: a.ok, components: a.components, analyzedAt: a.analyzedAt, levelHints: undefined,
    };
    useApp.getState().saveCustomFood(next);
    setStatus(id, null);
  } catch (e: any) {
    setStatus(id, { state: 'error', message: e?.message?.includes('Network') ? 'No connection. Scores will be added when you’re back online.' : `Couldn’t analyze this food (${e?.message ?? 'unknown error'}).` });
  }
}

// Analyze every saved live food that hasn't been analyzed (on launch and whenever one is added)
export function startAutoAnalysis() {
  const run = () => Object.values(useApp.getState().customFoods).forEach((f) => { if (needsAnalysis(f) && !useAnalysis.getState().status[f.id]) analyzeFood(f.id); });
  run();
  return useApp.subscribe((s, p) => { if (s.customFoods !== p.customFoods) run(); });
}
