// Apple Health (HealthKit) sync: workouts, active calories and steps for a day.
// Works only in an installed build of the app (EAS build); in Expo Go and on web it reports unavailable.
import { Platform, TurboModuleRegistry } from 'react-native';
import { useApp, dayKey } from './store';
import { Activity, uid } from './engine';

let HK: any = null;
let tried = false;
function hk() {
  if (tried) return HK;
  tried = true;
  if (Platform.OS !== 'ios') return null;
  // Expo Go has no HealthKit native code: check before loading the library, which errors loudly when it's missing
  if (!TurboModuleRegistry.get('NitroModules')) return null;
  try {
    const m = require('@kingstinct/react-native-healthkit');
    HK = m.isHealthDataAvailable?.() ? m : null;
  } catch { HK = null; } // native module missing (Expo Go)
  return HK;
}

export const healthAvailable = () => !!hk();

const READ = [
  'HKWorkoutTypeIdentifier',
  'HKQuantityTypeIdentifierStepCount',
  'HKQuantityTypeIdentifierActiveEnergyBurned',
] as const;

export async function connectHealth(): Promise<boolean> {
  const m = hk(); if (!m) return false;
  try { return await m.requestAuthorization({ toRead: READ }); } catch { return false; }
}

// HKWorkoutActivityType raw values → app types
const TYPE: Record<number, string> = { 37: 'Run', 52: 'Walk', 13: 'Cycle', 46: 'Swim', 50: 'Strength', 20: 'Strength', 63: 'HIIT', 57: 'Yoga' };
const clock = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export async function syncDay(key: string): Promise<void> {
  const st = useApp.getState();
  if (!st.prefs.watch || !st.prefs.syncActivity) return;
  const m = hk(); if (!m) return;
  const [y, mo, d] = key.split('-').map(Number);
  const startDate = new Date(y, mo - 1, d); const endDate = new Date(y, mo - 1, d + 1);
  if (startDate > new Date()) return; // nothing to sync for future days
  try {
    const filter = { date: { startDate, endDate } };
    const workouts: any[] = await m.queryWorkoutSamples({ filter, limit: 0, ascending: true });
    const acts: Activity[] = workouts.map((w) => ({
      id: uid(),
      type: TYPE[w.workoutActivityType] ?? 'Workout',
      minutes: Math.round((w.duration?.unit === 'min' ? w.duration.quantity : (w.duration?.quantity ?? 0) / 60)),
      kcal: w.totalEnergyBurned ? Math.round(w.totalEnergyBurned.quantity) : undefined,
      source: 'watch',
      time: clock(new Date(w.startDate)),
    }));
    const stepsRes = await m.queryStatisticsForQuantity('HKQuantityTypeIdentifierStepCount', ['cumulativeSum'], { filter, unit: 'count' });
    const steps = stepsRes?.sumQuantity ? Math.round(stepsRes.sumQuantity.quantity) : undefined;
    useApp.getState().setSynced(key, acts, steps);
  } catch { /* permission denied or no data: leave the day as is */ }
}

export const syncToday = () => syncDay(dayKey(new Date()));
