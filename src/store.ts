import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DayLog, Entry, Meal, Activity, Targets, DEFAULT_TARGETS, DEFAULT_SPLIT, Split, gramsFrom, emptyDay, uid, nowTime, ExercisePlan, DEFAULT_EXERCISE } from './engine';
import { registerFood, Food, FOODS, MICROS, MICRO_UNIT, PILLARS } from './data/foods';
import { deriveFood, deriveAndRegister } from './scoring';

// Built-in foods: levels and scores come from estimated amounts
FOODS.forEach((f) => Object.assign(f, deriveFood(f)));

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (key: string, n: number) => { const [y, m, d] = key.split('-').map(Number); const dt = new Date(y, m - 1, d + n); return dayKey(dt); };
export const todayKey = () => dayKey(new Date());
export const relLabel = (key: string) => { const t = todayKey(); if (key === t) return 'Today'; if (key === addDays(t, -1)) return 'Yesterday'; if (key === addDays(t, 1)) return 'Tomorrow'; return ''; };
export const fmtDate = (key: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-US', opts); };

export type Profile = { name?: string; sex?: 'Female' | 'Male'; age?: number; heightCm?: number; weightKg?: number; activity?: number; goal?: 'Lose' | 'Maintain' | 'Gain' };
export type Prefs = { recs: boolean; reminders: boolean; metric: boolean; watch: boolean; syncActivity: boolean; exerciseKcal: boolean };
export type LogOpts = { servings: number; amount?: number; unit?: string; prep?: string; meal: Meal };

type State = {
  days: Record<string, DayLog>;
  day: string; // selected day
  mealSel: Meal;
  targets: Targets;
  split: Split;
  exercise: ExercisePlan;
  prefs: Prefs;
  logDay: string | null; // day the current search/quick-log session adds to
  list: Record<string, boolean>; // shopping list
  devices: Record<string, boolean>;
  customFoods: Record<string, Food>;
  favorites: Record<string, boolean>;
  stamps: Record<string, number>; // last-changed times for sync: day keys, 'cf:<food id>', 'del:<food id>', '__settings'
  pendingLog: boolean;
  logPulse: number; // increments to play the tab-bar check
  seeded: boolean;
  profile: Profile;
  onboarded: boolean;
  // actions
  getDay: (k?: string) => DayLog;
  setDay: (k: string) => void;
  setMeal: (m: Meal) => void;
  toggleFood: (foodId: string, dayK?: string) => boolean; // returns new logged state
  addFood: (foodId: string, opts: LogOpts, dayK?: string) => void;
  setLogDay: (k: string | null) => void;
  setSplit: (sp: Split) => void;
  setExercise: (ex: ExercisePlan) => void;
  setSynced: (k: string, acts: Activity[], steps?: number) => void;
  isAdded: (foodId: string, dayK?: string) => boolean;
  removeEntry: (entryId: string, dayK?: string) => void;
  updateEntry: (entryId: string, patch: Partial<Entry>, dayK?: string) => void;
  removeActivity: (id: string, dayK?: string) => void;
  addWater: (oz: number, dayK?: string) => void;
  addActivity: (a: Omit<Activity, 'id' | 'time' | 'source'>, dayK?: string) => void;
  finishLogging: () => void;
  setTarget: (k: keyof Targets, v: number) => void;
  setPref: (k: keyof Prefs, v: boolean) => void;
  toggleList: (id: string) => void;
  toggleDevice: (id: string) => void;
  saveCustomFood: (f: Food) => void;
  deleteCustomFood: (id: string) => void;
  toggleFavorite: (id: string) => void;
  seed: () => void;
  copyEntries: (from: string, to: string, meal?: Meal) => number;
  quickAdd: (q: { name: string; kcal: number; protein: number; carbs: number; fat: number; meal: Meal }, dayK?: string) => void;
  setProfile: (p: Profile) => void;
  finishOnboarding: () => void;
};

const mealForNow = (): Meal => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 18 ? 'Snack' : 'Dinner'; };

// The sample days earlier versions wrote on first launch, matched exactly (food, meal, time,
// 1 serving; the watch workouts by type, length and calories). Anything the person logged stays.
const SAMPLE_ENTRIES = new Set([
  'greek-yogurt|Breakfast|08:10', 'blueberries|Breakfast|08:10', 'walnuts|Breakfast|08:10', 'salmon-bowl|Lunch|12:40', 'kefir|Snack|15:30',
  'overnight-oats|Breakfast|08:00', 'banana|Breakfast|08:00', 'lentil-soup|Lunch|13:10', 'tofu-stirfry|Dinner|19:30', 'brown-rice|Dinner|19:30',
]);
const SAMPLE_ACTS = new Set(['Run|45|520|7:10 AM', 'Strength|50|310|6:30 PM']);
export function removeSamples(days: Record<string, DayLog>): Record<string, DayLog> {
  const out: Record<string, DayLog> = {};
  for (const [k, d] of Object.entries(days)) {
    const entries = d.entries.filter((e) => !(e.servings === 1 && SAMPLE_ENTRIES.has(`${e.foodId}|${e.meal}|${e.time}`)));
    const activities = (d.activities ?? []).filter((a) => !(a.source === 'watch' && SAMPLE_ACTS.has(`${a.type}|${a.minutes}|${a.kcal}|${a.time}`)));
    const hadSample = entries.length < d.entries.length;
    const waterOz = hadSample && (d.waterOz === 40 || d.waterOz === 88) ? 0 : d.waterOz;
    if (!entries.length && !activities.length && !waterOz) continue; // nothing of the person's left
    out[k] = { ...d, entries, activities, waterOz };
  }
  return out;
}

export const useApp = create<State>()(
  persist(
    (set, get) => ({
      days: {}, day: todayKey(), mealSel: mealForNow(), targets: DEFAULT_TARGETS, split: DEFAULT_SPLIT, exercise: DEFAULT_EXERCISE, logDay: null,
      prefs: { recs: true, reminders: true, metric: false, watch: true, syncActivity: true, exerciseKcal: false }, list: {}, devices: {}, customFoods: {}, favorites: {}, stamps: {},
      pendingLog: false, logPulse: 0, seeded: false, profile: {}, onboarded: false,
      getDay: (k) => get().days[k ?? get().day] ?? emptyDay(),
      setDay: (k) => set({ day: k }),
      setMeal: (m) => set({ mealSel: m }),
      isAdded: (foodId, k) => (get().days[k ?? get().day]?.entries ?? []).some((e) => e.foodId === foodId && e.isNew),
      toggleFood: (foodId, k) => {
        const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) };
        const existing = d.entries.find((e) => e.foodId === foodId && e.isNew);
        if (existing) { d.entries = d.entries.filter((e) => e !== existing); set({ days: { ...get().days, [key]: d } }); return false; }
        const e: Entry = { id: uid(), foodId, meal: get().mealSel, time: 'Now', servings: 1, isNew: true };
        d.entries = [...d.entries, e];
        set({ days: { ...get().days, [key]: d }, pendingLog: true });
        return true;
      },
      addFood: (foodId, o, k) => {
        const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) };
        const e: Entry = { id: uid(), foodId, meal: o.meal, time: key === todayKey() ? nowTime() : 'Planned', servings: o.servings, amount: o.amount, unit: o.unit, prep: o.prep, isNew: true };
        d.entries = [...d.entries, e];
        set({ days: { ...get().days, [key]: d }, pendingLog: get().pendingLog || get().logDay !== null, mealSel: o.meal });
      },
      setLogDay: (k) => set({ logDay: k }),
      setExercise: (ex) => set({ exercise: ex }),
      setSplit: (sp) => set({ split: sp, targets: { ...get().targets, ...gramsFrom(get().targets.kcal, sp) } }),
      setSynced: (k, acts, steps) => { const d = { ...(get().days[k] ?? emptyDay()) }; d.activities = [...d.activities.filter((a) => a.source !== 'watch'), ...acts]; if (steps != null) d.steps = steps; set({ days: { ...get().days, [k]: d } }); },
      updateEntry: (id, patch, k) => { const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) }; d.entries = d.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)); set({ days: { ...get().days, [key]: d } }); },
      removeEntry: (id, k) => { const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) }; d.entries = d.entries.filter((e) => e.id !== id); set({ days: { ...get().days, [key]: d } }); },
      removeActivity: (id, k) => { const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) }; d.activities = d.activities.filter((a) => a.id !== id); set({ days: { ...get().days, [key]: d } }); },
      addWater: (oz, k) => { const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) }; d.waterOz += oz; set({ days: { ...get().days, [key]: d }, logPulse: get().logPulse + 1 }); },
      addActivity: (a, k) => { const key = k ?? get().day; const d = { ...(get().days[key] ?? emptyDay()) }; d.activities = [...d.activities, { ...a, id: uid(), time: nowTime(), source: 'manual' }]; set({ days: { ...get().days, [key]: d }, logPulse: get().logPulse + 1 }); },
      finishLogging: () => { if (get().pendingLog) set({ pendingLog: false, logPulse: get().logPulse + 1 }); },
      setTarget: (k, v) => { const t = { ...get().targets, [k]: v }; set({ targets: k === 'kcal' ? { ...t, ...gramsFrom(v, get().split) } : t }); },
      setPref: (k, v) => set({ prefs: { ...get().prefs, [k]: v } }),
      toggleList: (id) => set({ list: { ...get().list, [id]: !get().list[id] } }),
      toggleDevice: (id) => set({ devices: { ...get().devices, [id]: !get().devices[id] } }),
      saveCustomFood: (f) => { const d = deriveAndRegister(f); set({ customFoods: { ...get().customFoods, [d.id]: d } }); },
      deleteCustomFood: (id) => { const c = { ...get().customFoods }; delete c[id]; const fav = { ...get().favorites }; delete fav[id]; set({ customFoods: c, favorites: fav }); },
      toggleFavorite: (id) => { const fav = { ...get().favorites }; if (fav[id]) delete fav[id]; else fav[id] = true; set({ favorites: fav }); },
      copyEntries: (from, to, meal) => {
        const src = (get().days[from]?.entries ?? []).filter((e) => !meal || e.meal === meal);
        if (!src.length) return 0;
        const d = { ...(get().days[to] ?? emptyDay()) };
        d.entries = [...d.entries, ...src.map((e) => ({ ...e, id: uid(), isNew: false, time: to === todayKey() ? e.time : e.time }))];
        set({ days: { ...get().days, [to]: d }, logPulse: get().logPulse + 1 });
        return src.length;
      },
      quickAdd: (q, k) => {
        const id = `quick-${uid()}`; const name = q.name.trim() || 'Quick add';
        const f: Food = { id, title: name, log: name, brand: 'Quick add', serving: '1 entry', source: 'Quick add', kcal: Math.round(q.kcal), protein: q.protein, carbs: q.carbs, fat: q.fat, fiber: 0,
          micros: MICROS.map((_, i) => `0 ${MICRO_UNIT[i]}`), pts: Object.fromEntries(PILLARS.map((p) => [p, 0])) as any, compounds: {} as any, safety: -1, flags: [], ok: [], origin: 'custom', quick: true };
        get().saveCustomFood(f);
        get().addFood(id, { servings: 1, meal: q.meal }, k);
        set({ logPulse: get().logPulse + 1 });
      },
      setProfile: (p) => set({ profile: { ...get().profile, ...p } }),
      finishOnboarding: () => set({ onboarded: true }),
      // New users start empty: no sample foods, water or workouts. Kept as a no-op so callers don't change.
      seed: () => { if (!get().seeded) set({ seeded: true }); },
    }),
    {
      name: 'bioactive-v1',
      version: 5,
      migrate: (s: any, v) => {
        if (v < 2 && s) {
          const t = s.targets ?? DEFAULT_TARGETS; const k = t.kcal || 2000;
          const p = Math.round((t.protein * 4 * 100) / k), f = Math.round((t.fat * 9 * 100) / k);
          s.split = { protein: p, fat: f, carbs: 100 - p - f };
          s.prefs = { syncActivity: true, exerciseKcal: false, ...s.prefs };
        }
        if (v < 3 && s) s.exercise = { ...DEFAULT_EXERCISE };
        if (v < 5 && s?.days) s.days = removeSamples(s.days);
        if (v < 4 && s?.exercise && s.exercise.split?.protein === 33 && s.exercise.split?.carbs === 34) s.exercise.split = null; // old even default → follow macro split
        return s;
      },
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ days: s.days, targets: s.targets, split: s.split, exercise: s.exercise, prefs: s.prefs, list: s.list, devices: s.devices, customFoods: s.customFoods, favorites: s.favorites, stamps: s.stamps, seeded: s.seeded, profile: s.profile, onboarded: s.onboarded }),
      onRehydrateStorage: () => (s) => { if (s) Object.values(s.customFoods || {}).forEach(deriveAndRegister); },
    },
  ),
);
