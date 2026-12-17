import React, { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { create } from 'zustand';
import { router } from 'expo-router';
import { useApp } from './store';
import { Sheet, SheetTop, Tx, Chevron, Button, Divider } from './ui';
import { C, S } from './theme';
import { Targets, TARGET_RANGE, comma } from './engine';

type SheetName = 'quick' | 'water' | 'activity' | 'target' | null;
export const useSheets = create<{ open: SheetName; target?: keyof Targets; show: (s: SheetName, target?: keyof Targets) => void }>((set) => ({
  open: null,
  show: (s, target) => set({ open: s, target }),
}));

const QUICK_ROWS: [string, () => void][] = [
  ['Scan barcode', () => { useSheets.getState().show(null); router.push('/scan'); }],
  ['Search food', () => { useSheets.getState().show(null); router.push('/search'); }],
  ['Add water', () => useSheets.getState().show('water')],
  ['Add activity', () => useSheets.getState().show('activity')],
];

function QuickLog() {
  return (
    <>
      <SheetTop label="Log" onClose={() => { useSheets.getState().show(null); useApp.getState().finishLogging(); }} />
      <Tx s="value" style={{ marginBottom: 8 }}>What are you logging?</Tx>
      {QUICK_ROWS.map(([t, fn]) => (
        <Pressable key={t} onPress={fn} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}>
          <Tx s="row">{t}</Tx><Chevron />
        </Pressable>
      ))}
    </>
  );
}

function Water() {
  const [amt, setAmt] = useState(8);
  const [added, setAdded] = useState(false);
  const metric = useApp((s) => s.prefs.metric);
  const lab = (oz: number) => (metric ? `${comma(oz * 29.5735)} ml` : `${oz} oz`);
  return (
    <>
      <SheetTop label="Add water" onClose={() => useSheets.getState().show(null)} />
      <Tx s="value">How much did you drink?</Tx>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
        <View style={{ flex: 1, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, height: 56, justifyContent: 'center' }}>
          <Tx s="smallValue">{lab(amt)}</Tx>
        </View>
        <Pressable onPress={() => { useApp.getState().addWater(amt); setAdded(true); setTimeout(() => { setAdded(false); useSheets.getState().show(null); }, 500); }} style={{ width: 56, height: 56, borderWidth: 1, borderColor: C.ink, backgroundColor: added ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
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
function ActivitySheet() {
  const [type, setType] = useState('Run'); const [open, setOpen] = useState<'type' | 'int' | null>(null);
  const [h, setH] = useState(0); const [m, setM] = useState(45); const [intensity, setInt] = useState<string | undefined>();
  const cardio = TYPES.find((t) => t[0] === type)![1];
  const Field = ({ label, value, onPress, dd }: { label: string; value: string; onPress?: () => void; dd?: boolean }) => (
    <Pressable onPress={onPress} disabled={!onPress} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
      <Tx s="row">{label}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx s="label" style={{ textTransform: 'none' }}>{value}</Tx>{dd ? <Chevron dir="down" /> : null}</View>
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
    <ScrollView style={{ maxHeight: 620 }}>
      <SheetTop label="Add activity" closeLabel="Cancel" onClose={() => useSheets.getState().show(null)} />
      <Tx s="value">Log a workout</Tx>
      <Field label="Type" value={type} dd onPress={() => setOpen(open === 'type' ? null : 'type')} />
      {open === 'type' && TYPES.map(([t, c]) => (
        <Pressable key={t} onPress={() => { setType(t); setOpen(null); }} style={{ paddingLeft: 16, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between' }}><Tx s="row">{t}</Tx><Tx s="caption">{c ? 'Cardio' : ''}</Tx></Pressable>
      ))}
      <Tx s="row" style={{ paddingTop: 14 }}>Duration</Tx>
      <View style={{ flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
        <Step v={h} set={setH} step={1} max={9} unit="h" /><Step v={m} set={setM} step={5} max={55} unit="min" />
      </View>
      {cardio ? <Field label="Distance" value="Optional · mi" /> : null}
      <Field label="Avg heart rate" value="Optional · bpm" />
      <Field label="Intensity" value={intensity ?? 'Optional'} dd onPress={() => setOpen(open === 'int' ? null : 'int')} />
      {open === 'int' && ['Light', 'Moderate', 'Vigorous'].map((t) => (
        <Pressable key={t} onPress={() => { setInt(t); setOpen(null); }} style={{ paddingLeft: 16, paddingVertical: 12 }}><Tx s="row">{t}</Tx></Pressable>
      ))}
      <Field label="Calories burned" value="Optional · kcal" />
      <Field label="Notes" value="Optional" />
      <Button label="Save activity" onPress={() => { useApp.getState().addActivity({ type, minutes: h * 60 + m, intensity }); useSheets.getState().show(null); }} />
    </ScrollView>
  );
}

function EditTarget() {
  const k = useSheets((s) => s.target)!; const cur = useApp((s) => s.targets[k]);
  const [v, setV] = useState(cur); const [lo, hi, step, unit] = TARGET_RANGE[k];
  const warn = v < lo || v > hi;
  const label = { kcal: 'Calories', protein: 'Protein', carbs: 'Carbs', fat: 'Fat', fiber: 'Fiber' }[k];
  return (
    <>
      <SheetTop label="Daily target" closeLabel="Cancel" onClose={() => useSheets.getState().show(null)} />
      <Tx s="value">{label}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 20 }}>
        <Pressable onPress={() => setV(Math.max(0, v - step))} style={{ width: 56, height: 56, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}><Tx s="smallValue">−</Tx></Pressable>
        <Tx s="value" style={{ flex: 1, textAlign: 'center' }}>{comma(v)} {unit}</Tx>
        <Pressable onPress={() => setV(v + step)} style={{ width: 56, height: 56, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' }}><Tx s="smallValue">+</Tx></Pressable>
      </View>
      <Tx s="desc" style={{ marginTop: 12 }}>{warn ? 'That’s well outside the typical range for most adults. Tap Save anyway if this is intentional, for example on advice from a dietitian.' : `Typical range for most adults: ${comma(lo)}–${comma(hi)} ${unit}`}</Tx>
      <Button label={warn ? 'Save anyway' : 'Save'} onPress={() => { useApp.getState().setTarget(k, v); useSheets.getState().show(null); }} />
    </>
  );
}

export function Sheets() {
  const open = useSheets((s) => s.open);
  const close = () => useSheets.getState().show(null);
  return (
    <>
      <Sheet visible={open === 'quick'} onClose={() => { close(); useApp.getState().finishLogging(); }}><QuickLog /></Sheet>
      <Sheet visible={open === 'water'} onClose={close}><Water /></Sheet>
      <Sheet visible={open === 'activity'} onClose={close}><ActivitySheet /></Sheet>
      <Sheet visible={open === 'target'} onClose={close}>{open === 'target' ? <EditTarget /> : null}</Sheet>
    </>
  );
}
