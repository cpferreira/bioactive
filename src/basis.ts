// Which numbers Plan's gaps are built from.
import { DayLog, Totals, totals, averageTotals, emptyDay } from './engine';
import { todayKey, addDays, relLabel, fmtDate } from './store';

export const SUBSTANTIAL = 0.4; // a day counts as "planned" once it holds 40% of the calorie goal

export function planBasis(days: Record<string, DayLog>, sel: string, kcalGoal: number): { t: Totals; label: string } {
  const today = todayKey();
  const dayT = totals(days[sel] ?? emptyDay());
  const name = relLabel(sel) || fmtDate(sel);
  const full = dayT.kcal >= kcalGoal * SUBSTANTIAL;
  if (sel < today) return { t: dayT, label: `Based on ${name.toLowerCase() === 'yesterday' ? 'yesterday' : name}` };
  if (full) return { t: dayT, label: sel === today ? 'Based on today so far' : `Based on your planned meals for ${name.toLowerCase() === 'tomorrow' ? 'tomorrow' : name}` };
  // Not enough logged yet: use the last 7 days that have food logged
  const week: Totals[] = [];
  for (let i = 0; i < 7; i++) { const k = addDays(today, -i); const d = days[k]; if (d && d.entries.length) { const t = totals(d); if (i > 0 || t.kcal >= kcalGoal * SUBSTANTIAL) week.push(t); } }
  if (!week.length) return { t: dayT, label: `Based on ${name}` };
  return { t: averageTotals(week), label: `Based on your ${week.length}-day average` };
}
