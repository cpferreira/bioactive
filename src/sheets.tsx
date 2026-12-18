import React, { useState } from 'react';
import { View, Pressable, ScrollView, TextInput } from 'react-native';
import { create } from 'zustand';
import { router } from 'expo-router';
import { useApp, todayKey, relLabel, fmtDate, dayKey } from './store';
import { goToDay, smart } from './motion';
import { Sheet, SheetTop, SheetScroll, Tx, Chevron, Button, Chips, Stepper, Wheel, Switch } from './ui';
import { C, F } from './theme';
import { MEALS, Meal, TARGET_RANGE, comma, gramsFrom, Split } from './engine';
import { getFood } from './data/foods';
import { unitsFor, servingGrams, round, fmtAmount, Unit } from './units';
import { prepsFor, retention } from './retention';
import { MICROS } from './data/foods';

// "Steaming keeps 85% of vitamin C and 85% of folate" — the two most heat-sensitive vitamins
function retentionNote(f: any, prep: string) {
  const r = retention(f, prep)!; const c = Math.round(r[MICROS.indexOf('Vitamin C' as any)] * 100); const fo = Math.round(r[MICROS.indexOf('Folate' as any)] * 100);
  return `${prep} keeps about ${c}% of the vitamin C and ${fo}% of the folate (USDA retention factors).`;
}

type SheetName = 'quick' | 'water' | 'activity' | 'kcal' | 'split' | 'exercise' | 'fiber' | 'food' | 'report' | 'calendar' | 'foodMenu' | 'gapsInfo' | 'copy' | 'quickAdd' | null;
type Opts = { day?: string; foodId?: string; entryId?: string; meal?: Meal; onPick?: (k: string) => void; pickLabel?: string };
export const useSheets = create<{ open: SheetName; day: string; foodId?: string; entryId?: string; meal?: Meal; onPick?: (k: string) => void; pickLabel?: string; show: (s: SheetName, o?: Opts) => void }>((set) => ({
  open: null, day: todayKey(),
  show: (s, o) => set((st) => ({ open: s, day: o?.day ?? st.day, foodId: o?.foodId ?? st.foodId, entryId: s ? o?.entryId : st.entryId, meal: s ? o?.meal : st.meal, onPick: s ? o?.onPick : undefined, pickLabel: s ? o?.pickLabel : undefined })),
}));
const close = () => useSheets.getState().show(null);
const dayName = (k: string) => relLabel(k) || fmtDate(k);

// ---------- quick log (the tab-bar +): always today ----------
function QuickLog() {
  const go = (path: '/scan' | '/search') => { useApp.getState().setLogDay(todayKey()); close(); setTimeout(() => router.push(path), 10); };
  const rows: [string, () => void][] = [
    ['Search food', () => go('/search')],
    ['Scan barcode', () => go('/scan')],
    ['Quick add calories', () => useSheets.getState().show('quickAdd', { day: todayKey() })],
    ['Add water', () => useSheets.getState().show('water', { day: todayKey() })],
    ['Add activity', () => useSheets.getState().show('activity', { day: todayKey() })],
  ];
  return (
    <>
      <SheetTop label="Log · Today" onClose={() => { close(); useApp.getState().finishLogging(); }} />
      <Tx s="value" style={{ marginBottom: 8 }}>What are you logging?</Tx>
      {rows.map(([t, fn], i) => (
        <Pressable key={t} onPress={fn} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderColor: C.line }}>
          <Tx s="row">{t}</Tx><Chevron />
        </Pressable>
      ))}
    </>
  );
}

// ---------- log a food: amount, preparation, meal ----------
function LogFood() {
  const { foodId, day, entryId } = useSheets(); const f = getFood(foodId!)!;
  const entry = useApp.getState().days[day]?.entries.find((e) => e.id === entryId);
  const units = unitsFor(f); const sg = servingGrams(f);
  const startUnit = units.find((u) => u.key === entry?.unit) ?? units[0];
  const [unit, setUnit] = useState<Unit>(startUnit);
  const [text, setText] = useState(fmtAmount(entry ? entry.amount ?? round((entry.servings * sg) / startUnit.grams, startUnit) : 1));
  const [meal, setMeal] = useState<Meal>(entry?.meal ?? useApp.getState().mealSel);
  const preps = prepsFor(f); const [prep, setPrep] = useState(entry?.prep ?? preps[0]);
  const amount = Number(text) || 0;
  const grams = amount * unit.grams; const n = grams / sg; // servings
  const switchUnit = (u: Unit) => { setUnit(u); setText(fmtAmount(round(grams / u.grams, u))); };
  const step = (d: number) => setText(fmtAmount(Math.max(0, round(amount + d * unit.step, unit))));
  const save = () => {
    if (!(amount > 0)) return;
    const patch = { servings: n, amount, unit: unit.key, prep: preps.length > 1 ? prep : undefined, meal };
    if (entry) useApp.getState().updateEntry(entry.id, patch, day);
    else useApp.getState().addFood(f.id, patch, day);
    close();
  };
  const btn = { width: 48, height: 56, borderWidth: 1, borderColor: C.line, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <SheetScroll>
      <SheetTop label={entry ? `Edit · ${dayName(day)}` : `Add to ${dayName(day)}`} closeLabel="Cancel" onClose={close} />
      <Tx s="value" numberOfLines={2}>{f.title}</Tx>
      <Tx s="label" style={{ marginTop: 6 }}>1 serving · {f.serving}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 }}>
        <Pressable onPress={() => step(-1)} style={btn}><Tx s="smallValue">−</Tx></Pressable>
        <View style={{ flex: 1, height: 56, borderWidth: 1, borderColor: C.ink, justifyContent: 'center', paddingHorizontal: 14 }}>
          <TextInput value={text} onChangeText={(t) => setText(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" selectTextOnFocus
            style={{ color: C.ink, fontFamily: F.serif, fontSize: 28, textAlign: 'center', padding: 0 }} />
        </View>
        <Pressable onPress={() => step(1)} style={btn}><Tx s="smallValue">+</Tx></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingTop: 12 }}>
        {units.map((u) => (
          <Pressable key={u.key} onPress={() => switchUnit(u)} style={{ borderWidth: 1, borderColor: u.key === unit.key ? C.ink : C.line, paddingHorizontal: 14, paddingVertical: 9 }}>
            <Tx s="caption" style={{ color: u.key === unit.key ? C.ink : C.muted }}>{u.label}</Tx>
          </Pressable>
        ))}
      </ScrollView>
      <Tx s="caption" style={{ marginTop: 10 }}>{unit.key === 'g' ? `${fmtAmount(Math.round(n * 100) / 100)} servings` : `= ${Math.round(grams)} g · ${fmtAmount(Math.round(n * 100) / 100)} serving${Math.abs(n - 1) < 0.005 ? '' : 's'}`}</Tx>
      {preps.length > 1 ? (<><Tx s="row" style={{ marginTop: 20 }}>Preparation</Tx><Chips items={preps} value={prep} onChange={setPrep} />{retention(f, prep) ? <Tx s="desc" style={{ marginTop: 8 }}>{retentionNote(f, prep!)}</Tx> : null}</>) : null}
      <Tx s="row" style={{ marginTop: 20 }}>Meal</Tx>
      <Chips items={MEALS} value={meal} onChange={setMeal} />
      <View style={{ flexDirection: 'row', marginTop: 20, borderWidth: 1, borderColor: C.line }}>
        {[[f.kcal, 'kcal'], [f.protein, 'Pro g'], [f.carbs, 'Carb g'], [f.fat, 'Fat g']].map(([v, l], i) => (
          <View key={String(l)} style={{ flex: 1, alignItems: 'center', paddingVertical: 12, borderLeftWidth: i ? 1 : 0, borderColor: C.line }}>
            <Tx s="smallValue">{comma((v as number) * n)}</Tx><Tx s="caption" style={{ marginTop: 4 }}>{l}</Tx>
          </View>
        ))}
      </View>
      <Button label={entry ? 'Save' : 'Add to logbook'} style={{ opacity: amount > 0 ? 1 : 0.35 }} onPress={save} />
      {entry ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
          <Pressable onPress={() => { useApp.getState().removeEntry(entry.id, day); close(); }}><Tx s="label" style={{ color: C.accent }}>Remove</Tx></Pressable>
          <Pressable onPress={() => { close(); setTimeout(() => router.push(`/food/${f.id}`), 10); }}><Tx s="label" style={{ color: C.ink }}>Food details →</Tx></Pressable>
        </View>
      ) : null}
    </SheetScroll>
  );
}

function Water() {
  const day = useSheets((s) => s.day);
  const [amt, setAmt] = useState(8); const [added, setAdded] = useState(false);
  const metric = useApp((s) => s.prefs.metric);
  const lab = (oz: number) => (metric ? `${comma(oz * 29.5735)} ml` : `${oz} oz`);
  return (
    <>
      <SheetTop label={`Add water · ${dayName(day)}`} onClose={close} />
      <Tx s="value">How much did you drink?</Tx>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
        <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, height: 56, justifyContent: 'center' }}><Tx s="smallValue">{lab(amt)}</Tx></View>
        <Pressable onPress={() => { if (added) return; useApp.getState().addWater(amt, day); setAdded(true); setTimeout(() => { setAdded(false); close(); }, 500); }} style={{ width: 56, height: 56, borderWidth: 1, borderColor: C.ink, backgroundColor: added ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
          <Tx s="smallValue" style={{ color: added ? C.bg : C.ink }}>{added ? '✓' : '+'}</Tx>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
        {[4, 8, 12, 16, 20].map((o) => (
          <Pressable key={o} onPress={() => setAmt(o)} style={{ flex: 1, borderWidth: 1, borderColor: amt === o ? C.ink : C.line, paddingVertical: 10, alignItems: 'center' }}>
            <Tx s="caption" style={{ color: amt === o ? C.ink : C.muted }}>{lab(o)}</Tx>
          </Pressable>
        ))}
      </View>
    </>
  );
}

const TYPES: [string, boolean][] = [['Run', true], ['Walk', true], ['Cycle', true], ['Swim', true], ['Strength', false], ['HIIT', false], ['Yoga', false]];
function NumField({ label, unit, value, onChange }: { label: string; unit: string; value: string; onChange: (s: string) => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
      <Tx s="row">{label}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={value} onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="Optional" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, textAlign: 'right', minWidth: 80, paddingVertical: 6 }} />
        <Tx s="label" style={{ width: 40 }}>{unit}</Tx>
      </View>
    </View>
  );
}
function ActivitySheet() {
  const day = useSheets((s) => s.day);
  const [type, setType] = useState('Run'); const [open, setOpen] = useState<'type' | 'int' | null>(null);
  const [h, setH] = useState(0); const [m, setM] = useState(45); const [intensity, setInt] = useState<string | undefined>();
  const [dist, setDist] = useState(''); const [hr, setHr] = useState(''); const [kcal, setKcal] = useState(''); const [notes, setNotes] = useState('');
  const cardio = TYPES.find((t) => t[0] === type)![1];
  const Dd = ({ label, value, onPress }: { label: string; value: string; onPress: () => void }) => (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
      <Tx s="row">{label}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx s="label">{value}</Tx><Chevron dir="down" /></View>
    </Pressable>
  );
  const Step = ({ v, set, step, max, unit }: { v: number; set: (n: number) => void; step: number; max: number; unit: string }) => (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable onPress={() => set(Math.max(0, v - step))} style={{ width: 36, height: 36, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}><Tx s="row">−</Tx></Pressable>
      <Tx s="row" style={{ flex: 1, textAlign: 'center' }}>{v} {unit}</Tx>
      <Pressable onPress={() => set(Math.min(max, v + step))} style={{ width: 36, height: 36, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}><Tx s="row">+</Tx></Pressable>
    </View>
  );
  return (
    <SheetScroll>
      <SheetTop label={`Add activity · ${dayName(day)}`} closeLabel="Cancel" onClose={close} />
      <Tx s="value">Log a workout</Tx>
      <Dd label="Type" value={type} onPress={() => setOpen(open === 'type' ? null : 'type')} />
      {open === 'type' && TYPES.map(([t, c]) => (
        <Pressable key={t} onPress={() => { setType(t); setOpen(null); }} style={{ paddingLeft: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between' }}><Tx s="row">{t}</Tx><Tx s="caption">{c ? 'Cardio' : ''}</Tx></Pressable>
      ))}
      <Tx s="row" style={{ paddingTop: 14 }}>Duration</Tx>
      <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
        <Step v={h} set={setH} step={1} max={9} unit="h" /><Step v={m} set={setM} step={5} max={55} unit="min" />
      </View>
      {cardio ? <NumField label="Distance" unit="mi" value={dist} onChange={setDist} /> : null}
      <NumField label="Avg heart rate" unit="bpm" value={hr} onChange={setHr} />
      <Dd label="Intensity" value={intensity ?? 'Optional'} onPress={() => setOpen(open === 'int' ? null : 'int')} />
      {open === 'int' && ['Light', 'Moderate', 'Vigorous'].map((t) => (
        <Pressable key={t} onPress={() => { setInt(t); setOpen(null); }} style={{ paddingLeft: 16, paddingVertical: 12 }}><Tx s="row">{t}</Tx></Pressable>
      ))}
      <NumField label="Calories burned" unit="kcal" value={kcal} onChange={setKcal} />
      <View style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
        <TextInput value={notes} onChangeText={setNotes} placeholder="Notes (optional)" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, paddingVertical: 6 }} />
      </View>
      <Button label="Save activity" onPress={() => {
        if (h * 60 + m === 0) return;
        useApp.getState().addActivity({ type, minutes: h * 60 + m, intensity, kcal: kcal ? Math.round(+kcal) : undefined }, day); close();
      }} />
    </SheetScroll>
  );
}

function Calories() {
  const cur = useApp((s) => s.targets.kcal); const split = useApp((s) => s.split);
  const [v, setV] = useState(cur); const [lo, hi, step] = TARGET_RANGE.kcal; const warn = v < lo || v > hi;
  const g = gramsFrom(v, split);
  return (
    <>
      <SheetTop label="Daily target" closeLabel="Cancel" onClose={close} />
      <Tx s="value">Calories</Tx>
      <View style={{ marginTop: 20 }}><Stepper label={`${comma(v)} kcal`} onMinus={() => setV(Math.max(0, v - step))} onPlus={() => setV(v + step)} /></View>
      <Tx s="desc" style={{ marginTop: 12 }}>{warn ? 'That’s well outside the typical range for most adults. Tap Save anyway if this is intentional, for example on advice from a dietitian.' : `Macros follow your split: ${g.protein} g protein · ${g.carbs} g carbs · ${g.fat} g fat`}</Tx>
      <Button label={warn ? 'Save anyway' : 'Save'} onPress={() => { useApp.getState().setTarget('kcal', v); close(); }} />
    </>
  );
}

const PCTS = Array.from({ length: 76 }, (_, i) => i + 5); // 5–80 %
// Protein · carbs · fat wheels (% of calories), shared by the macro split and exercise sheets
function SplitWheels({ sp, setSp, kcal }: { sp: Split; setSp: (s: Split) => void; kcal: number }) {
  const total = sp.protein + sp.carbs + sp.fat; const g = gramsFrom(kcal, sp);
  const col = (k: keyof Split, label: string) => (
    <View style={{ alignItems: 'center' }}>
      <Tx s="label">{label}</Tx>
      <Wheel values={PCTS} value={sp[k]} onChange={(v) => setSp({ ...sp, [k]: v })} format={(v) => `${v}%`} />
      <Tx s="smallValue" style={{ marginTop: 8 }}>{g[k]} g</Tx>
    </View>
  );
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>{col('protein', 'Protein')}{col('carbs', 'Carbs')}{col('fat', 'Fat')}</View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 }}>
        <Tx s="label">Total</Tx><Tx s="label" style={{ color: total === 100 ? C.ink : C.accent }}>{total}%{total === 100 ? '' : ` · must equal 100%`}</Tx>
      </View>
    </>
  );
}
const sum = (sp: Split) => sp.protein + sp.carbs + sp.fat;

function MacroSplit() {
  const kcal = useApp((s) => s.targets.kcal); const cur = useApp((s) => s.split);
  const [sp, setSp] = useState<Split>(cur); const ok = sum(sp) === 100;
  return (
    <SheetScroll>
      <SheetTop label="Macro split" closeLabel="Cancel" onClose={close} />
      <Tx s="value">Of {comma(kcal)} kcal</Tx>
      <SplitWheels sp={sp} setSp={setSp} kcal={kcal} />
      <Button label="Save" style={{ opacity: ok ? 1 : 0.35 }} onPress={() => { if (!ok) return; useApp.getState().setSplit(sp); close(); }} />
    </SheetScroll>
  );
}

// Exercise the calorie goal already expects; only workouts beyond it add calories, split by the wheels
function Exercise() {
  const cur = useApp((s) => s.exercise); const on0 = useApp((s) => s.prefs.exerciseKcal); const macro = useApp((s) => s.split);
  const [on, setOn] = useState(on0); const [planned, setPlanned] = useState(cur.planned); const [custom, setCustom] = useState<Split | null>(cur.split);
  const sp = custom ?? macro; const setSp = (s: Split) => setCustom(s);
  const ok = sum(sp) === 100; const ex = 300; // worked example: 300 kcal beyond the plan
  return (
    <SheetScroll>
      <SheetTop label="Daily targets" closeLabel="Cancel" onClose={close} />
      <Tx s="value">Exercise calories</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 }}>
        <View style={{ flex: 1 }}><Tx s="row">Add extra exercise to the day</Tx><Tx s="desc">Raises that day’s calorie and macro goals</Tx></View>
        <Switch on={on} onChange={setOn} />
      </View>
      {on ? (
        <>
          <Tx s="row" style={{ marginTop: 24 }}>Exercise already in your goal</Tx>
          <Tx s="desc" style={{ marginBottom: 12 }}>If your calorie goal already counts a daily workout, enter what it burns. Only exercise beyond this adds calories.</Tx>
          <Stepper label={`${comma(planned)} kcal`} onMinus={() => setPlanned(Math.max(0, planned - 50))} onPlus={() => setPlanned(Math.min(3000, planned + 50))} />
          <Tx s="row" style={{ marginTop: 24 }}>Extra calories go to</Tx>
          <Tx s="desc">{custom ? 'Custom split.' : 'Follows your macro split.'} Grams shown for {ex} kcal of extra exercise.</Tx>
          <SplitWheels key={custom ? 'c' : 'm'} sp={sp} setSp={setSp} kcal={ex} />
          {custom ? <Pressable onPress={() => setCustom(null)} style={{ paddingTop: 12 }}><Tx s="label" style={{ color: C.ink }}>Match my macro split</Tx></Pressable> : null}
          <Tx s="desc" style={{ marginTop: 16 }}>Example: log a {comma(planned + ex)} kcal workout and the day’s goal rises by {ex} kcal.</Tx>
        </>
      ) : null}
      <Button label="Save" style={{ opacity: !on || ok ? 1 : 0.35 }} onPress={() => {
        if (on && !ok) return;
        const st = useApp.getState(); st.setPref('exerciseKcal', on); if (on) st.setExercise({ planned, split: custom && (custom.protein !== macro.protein || custom.carbs !== macro.carbs || custom.fat !== macro.fat) ? custom : null }); close();
      }} />
    </SheetScroll>
  );
}

function Fiber() {
  const cur = useApp((s) => s.targets.fiber); const [v, setV] = useState(cur); const [lo, hi] = TARGET_RANGE.fiber;
  return (
    <>
      <SheetTop label="Daily target" closeLabel="Cancel" onClose={close} />
      <Tx s="value">Fiber</Tx>
      <View style={{ marginTop: 20 }}><Stepper label={`${v} g`} onMinus={() => setV(Math.max(0, v - 1))} onPlus={() => setV(v + 1)} /></View>
      <Tx s="desc" style={{ marginTop: 12 }}>Typical range for most adults: {lo}–{hi} g</Tx>
      <Button label="Save" onPress={() => { useApp.getState().setTarget('fiber', v); close(); }} />
    </>
  );
}

// ---------- report a problem with a food's data ----------
const ISSUES = ['Wrong nutrients', 'Wrong serving size', 'Wrong product', 'Wrong ingredients', 'Duplicate', 'Other'];
function Report() {
  const foodId = useSheets((s) => s.foodId); const f = getFood(foodId!);
  const [issue, setIssue] = useState(ISSUES[0]); const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle'); const [msg, setMsg] = useState('');
  if (!f) return null;
  const send = async () => {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL, anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) { setState('error'); setMsg('Reporting needs the app’s server to be set up.'); return; }
    setState('sending');
    try {
      const r = await fetch(`${url}/rest/v1/reports`, {
        method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ food_id: f.id, food_title: f.title, issue, note: note.trim() || null, food_snapshot: { title: f.title, brand: f.brand, serving: f.serving, source: f.source, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, fiber: f.fiber, micros: f.micros } }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState('sent'); setTimeout(close, 900);
    } catch { setState('error'); setMsg('Couldn’t send the report. Check your connection and try again.'); }
  };
  return (
    <SheetScroll>
      <SheetTop label="Report an issue" closeLabel="Cancel" onClose={close} />
      <Tx s="value" numberOfLines={2}>{f.title}</Tx>
      <Tx s="row" style={{ marginTop: 20 }}>What’s wrong?</Tx>
      <Chips items={ISSUES} value={issue} onChange={setIssue} />
      <View style={{ marginTop: 16, borderWidth: 1, borderColor: C.line, padding: 12, minHeight: 96 }}>
        <TextInput value={note} onChangeText={setNote} multiline placeholder="Details (optional), e.g. the label says 180 kcal" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, minHeight: 72, textAlignVertical: 'top' }} />
      </View>
      {state === 'error' ? <Tx s="desc" style={{ marginTop: 12 }}>{msg}</Tx> : null}
      <Button label={state === 'sending' ? 'Sending…' : state === 'sent' ? 'Thanks, reported' : 'Send report'} onPress={() => { if (state === 'idle' || state === 'error') send(); }} />
      <Tx s="desc" style={{ marginTop: 12 }}>Want it fixed for you right away? Use “Edit a copy” to make your own corrected version.</Tx>
    </SheetScroll>
  );
}

// ---------- quick add: calories and macros without a food ----------
function QuickAdd() {
  const day = useSheets((s) => s.day);
  const [name, setName] = useState(''); const [kcal, setKcal] = useState(''); const [p, setP] = useState(''); const [c, setC] = useState(''); const [fat, setFat] = useState('');
  const [meal, setMeal] = useState<Meal>(useApp.getState().mealSel);
  const n = (v: string) => Number(v) || 0;
  const fromMacros = Math.round(n(p) * 4 + n(c) * 4 + n(fat) * 9);
  const total = n(kcal) || fromMacros;
  return (
    <SheetScroll>
      <SheetTop label={`Quick add · ${dayName(day)}`} closeLabel="Cancel" onClose={close} />
      <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingVertical: 6 }}>
        <TextInput value={name} onChangeText={setName} placeholder="Name (optional), e.g. Restaurant lunch" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, paddingVertical: 6 }} />
      </View>
      <NumField label="Calories" unit="kcal" value={kcal} onChange={setKcal} />
      <NumField label="Protein" unit="g" value={p} onChange={setP} />
      <NumField label="Carbs" unit="g" value={c} onChange={setC} />
      <NumField label="Fat" unit="g" value={fat} onChange={setFat} />
      {!n(kcal) && fromMacros ? <Tx s="desc" style={{ marginTop: 8 }}>{comma(fromMacros)} kcal from the macros (4 per g of protein and carbs, 9 per g of fat).</Tx> : null}
      <Tx s="row" style={{ marginTop: 20 }}>Meal</Tx>
      <Chips items={MEALS} value={meal} onChange={setMeal} />
      <Button label={total ? `Add ${comma(total)} kcal` : 'Add'} onPress={() => { if (!total) return; useApp.getState().quickAdd({ name, kcal: total, protein: n(p), carbs: n(c), fat: n(fat), meal }, day); close(); }} />
      <Tx s="desc" style={{ marginTop: 12 }}>Quick adds count toward calories and macros only; they don’t add compounds or health points.</Tx>
    </SheetScroll>
  );
}

// ---------- copy a day or a meal to another day ----------
function CopySheet() {
  const { day, meal } = useSheets();
  const today = todayKey(); const [y, m, d] = day.split('-').map(Number);
  const plus = (k: number) => dayKey(new Date(y, m - 1, d + k));
  const count = (useApp.getState().days[day]?.entries ?? []).filter((e) => !meal || e.meal === meal).length;
  const copyTo = (to: string) => {
    const n = useApp.getState().copyEntries(day, to, meal); close();
    if (n) setTimeout(() => goToDay(to), 60);
  };
  const what = meal ? meal.toLowerCase() : 'day';
  const targets: [string, string][] = [...new Set([today, plus(1), dayKey(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate() + 1))])].filter((k) => k !== day).map((k) => [dayName(k), k]);
  return (
    <>
      <SheetTop label={`Copy ${what} · ${count} item${count === 1 ? '' : 's'}`} onClose={close} />
      <Tx s="value" style={{ marginBottom: 8 }}>Copy {meal ? `${dayName(day)}’s ${what}` : dayName(day)} to…</Tx>
      {targets.map(([label, k]) => (
        <Pressable key={k} onPress={() => copyTo(k)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}>
          <Tx s="row">{label}</Tx><Tx s="caption">{fmtDate(k)}</Tx>
        </Pressable>
      ))}
      <Pressable onPress={() => useSheets.getState().show('calendar', { day, meal, pickLabel: `Copy ${what} to`, onPick: (k) => { useApp.getState().copyEntries(day, k, meal); goToDay(k); } })} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
        <Tx s="row">Choose a day</Tx><Chevron />
      </Pressable>
    </>
  );
}

// ---------- month calendar ----------
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
function Calendar() {
  const { onPick, pickLabel } = useSheets(); const sel = useApp((s) => s.day); const days = useApp((s) => s.days);
  const [y0, m0] = sel.split('-').map(Number);
  const [ym, setYm] = useState({ y: y0, m: m0 - 1 });
  const first = new Date(ym.y, ym.m, 1); const n = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (string | null)[] = [...Array(first.getDay()).fill(null), ...Array.from({ length: n }, (_, i) => dayKey(new Date(ym.y, ym.m, i + 1)))];
  while (cells.length % 7) cells.push(null);
  const today = todayKey();
  const move = (d: number) => { smart(250); setYm(({ y, m }) => { const t = new Date(y, m + d, 1); return { y: t.getFullYear(), m: t.getMonth() }; }); };
  return (
    <>
      <SheetTop label={pickLabel ?? 'Go to day'} onClose={close} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Pressable hitSlop={12} onPress={() => move(-1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron dir="left" /></Pressable>
        <Tx s="value">{first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Tx>
        <Pressable hitSlop={12} onPress={() => move(1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron dir="right" /></Pressable>
      </View>
      <View style={{ flexDirection: 'row', marginTop: 12 }}>
        {WD.map((d, i) => <View key={i} style={{ flex: 1, alignItems: 'center' }}><Tx s="caption">{d}</Tx></View>)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
        {cells.map((k, i) => {
          const logged = !!(k && days[k]?.entries.length); const on = k === sel;
          return (
            <View key={i} style={{ width: `${100 / 7}%`, aspectRatio: 1, padding: 3 }}>
              {k ? (
                <Pressable onPress={() => { close(); if (onPick) setTimeout(() => onPick(k), 60); else setTimeout(() => goToDay(k), 60); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: on ? C.ink : 'transparent' }}>
                  <Tx s="row" style={{ color: on || k === today ? C.ink : C.muted, fontFamily: k === today ? F.sans : F.sansLight }}>{Number(k.slice(8))}</Tx>
                  <View style={{ width: 4, height: 4, borderRadius: 2, marginTop: 3, backgroundColor: logged ? C.accent : 'transparent' }} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: C.accent }} /><Tx s="caption">Food logged</Tx></View>
        <Pressable onPress={() => { close(); setTimeout(() => goToDay(today), 60); }}><Tx s="label" style={{ color: C.ink }}>Today →</Tx></Pressable>
      </View>
    </>
  );
}

// ---------- food page menu ----------
function FoodMenu() {
  const foodId = useSheets((s) => s.foodId); const f = getFood(foodId!);
  if (!f) return null;
  const go = (fn: () => void) => { close(); setTimeout(fn, 260); };
  const rows: [string, string, () => void][] = f.origin === 'custom' ? [
    ['Edit', f.copiedFrom ? `Your copy of ${getFood(f.copiedFrom)?.title ?? 'a food'}` : 'Your custom food', () => go(() => router.push(f.recipe ? { pathname: '/recipe/new', params: { edit: f.id } } : { pathname: '/food/new', params: { edit: f.id } }))],
    ...(f.copiedFrom ? [['Report an issue with the original', 'So it gets fixed for everyone', () => go(() => useSheets.getState().show('report', { foodId: f.copiedFrom }))] as [string, string, () => void]] : []),
    ['Delete custom food', 'Removes it from your foods', () => { close(); useApp.getState().deleteCustomFood(f.id); router.back(); }],
  ] : [
    ['Edit a copy', 'Fix outdated or wrong data in your own version', () => go(() => router.push({ pathname: '/food/new', params: { from: f.id } }))],
    ['Report an issue', 'Tell us what’s wrong with this food’s data', () => go(() => useSheets.getState().show('report', { foodId: f.id }))],
  ];
  return (
    <>
      <SheetTop label={f.title.split(',')[0]} onClose={close} />
      {rows.map(([t, cap, fn], i) => (
        <Pressable key={t} onPress={fn} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderColor: C.line }}>
          <View style={{ flex: 1 }}><Tx s="row" style={{ color: t.startsWith('Delete') ? C.accent : C.ink }}>{t}</Tx><Tx s="desc">{cap}</Tx></View>
          <Chevron />
        </Pressable>
      ))}
    </>
  );
}

// ---------- how Plan's gaps are calibrated ----------
function GapsInfo() {
  const P = ({ t }: { t: string }) => <Tx s="desc" style={{ marginTop: 10 }}>{t}</Tx>;
  return (
    <SheetScroll>
      <SheetTop label="How gaps work" onClose={close} />
      <Tx s="value">What your gaps are based on</Tx>
      <P t="Gaps are the nutrients and health scores furthest from their targets. Plan picks the most useful day to measure them against:" />
      <Tx s="row" style={{ marginTop: 16 }}>A future day you’ve planned</Tx>
      <P t="Once a day has at least 40% of your calorie goal logged, its gaps come from those planned meals." />
      <Tx s="row" style={{ marginTop: 16 }}>Today</Tx>
      <P t="After you’ve logged 40% of your calorie goal, gaps reflect what you’ve eaten so far. Before that, they use your recent average, so the morning doesn’t show every nutrient as missing." />
      <Tx s="row" style={{ marginTop: 16 }}>Your recent average</Tx>
      <P t="The average of the last 7 days with food logged. Used for today early on and for future days you haven’t planned yet." />
      <Tx s="row" style={{ marginTop: 16 }}>A past day</Tx>
      <P t="Exactly what you logged that day." />
      <Tx s="row" style={{ marginTop: 16 }}>Targets</Tx>
      <P t="Micronutrients use the FDA daily values for adults, fiber uses your fiber target, and health scores aim for 100. Foods are suggested by how much of the gap one serving covers." />
    </SheetScroll>
  );
}

export function Sheets() {
  const open = useSheets((s) => s.open);
  const body = open === 'quick' ? <QuickLog /> : open === 'water' ? <Water /> : open === 'activity' ? <ActivitySheet /> : open === 'kcal' ? <Calories /> : open === 'split' ? <MacroSplit /> : open === 'exercise' ? <Exercise /> : open === 'fiber' ? <Fiber /> : open === 'food' ? <LogFood key={`${useSheets.getState().foodId}-${useSheets.getState().entryId ?? ''}`} /> : open === 'report' ? <Report key={useSheets.getState().foodId} /> : open === 'calendar' ? <Calendar /> : open === 'foodMenu' ? <FoodMenu /> : open === 'gapsInfo' ? <GapsInfo /> : open === 'copy' ? <CopySheet /> : open === 'quickAdd' ? <QuickAdd /> : null;
  return <Sheet visible={open !== null} onClose={() => { if (open === 'quick') useApp.getState().finishLogging(); close(); }}>{body}</Sheet>;
}
