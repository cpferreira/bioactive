import React, { useState } from 'react';
import { View, TextInput, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp, Profile } from '../src/store';
import { comma } from '../src/engine';
import { Screen, Title, Section, Tx, Button, Chips } from '../src/ui';
import { C, F } from '../src/theme';
import { DISCLAIMER } from '../src/legal';

// Activity multipliers (FAO/WHO/UNU physical activity levels) applied to resting energy from the Mifflin–St Jeor equation
const ACTIVITY: [string, number, string][] = [
  ['Mostly sitting', 1.2, 'Desk job, little exercise'], ['Lightly active', 1.375, 'Exercise 1–3 days a week'],
  ['Active', 1.55, 'Exercise 3–5 days a week'], ['Very active', 1.725, 'Hard exercise 6–7 days a week'],
];
const GOALS = ['Lose', 'Maintain', 'Gain'] as const;
const GOAL_KCAL = { Lose: -500, Maintain: 0, Gain: 300 }; // about 0.5 kg (1 lb) a week either way

export function suggestTargets(p: Profile) {
  if (!p.sex || !p.age || !p.heightCm || !p.weightKg) return null;
  const rest = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'Male' ? 5 : -161); // Mifflin–St Jeor, 1990
  const kcal = Math.max(1200, Math.round((rest * (p.activity ?? 1.375) + GOAL_KCAL[p.goal ?? 'Maintain']) / 10) * 10);
  return { rest: Math.round(rest), kcal, fiber: Math.round((kcal / 1000) * 14) }; // fiber: 14 g per 1,000 kcal (Dietary Guidelines for Americans)
}

function Num({ label, value, onChange, unit }: { label: string; value: string; onChange: (s: string) => void; unit: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderColor: C.line }}>
      <Tx s="row">{label}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <TextInput value={value} onChangeText={(t) => onChange(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" placeholder="0" placeholderTextColor={C.muted}
          style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, textAlign: 'right', minWidth: 60, paddingVertical: 6 }} />
        <Tx s="label" style={{ width: 28 }}>{unit}</Tx>
      </View>
    </View>
  );
}

export default function Onboarding() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const p0 = useApp.getState().profile; const metric = useApp((s) => s.prefs.metric);
  const [name, setName] = useState(p0.name ?? '');
  const [sex, setSex] = useState<Profile['sex']>(p0.sex);
  const [age, setAge] = useState(p0.age ? String(p0.age) : '');
  const ft0 = p0.heightCm ? Math.floor(p0.heightCm / 30.48) : undefined;
  const [cm, setCm] = useState(p0.heightCm ? String(Math.round(p0.heightCm)) : '');
  const [ft, setFt] = useState(ft0 != null ? String(ft0) : ''); const [inch, setInch] = useState(p0.heightCm ? String(Math.round(p0.heightCm / 2.54 - (ft0 ?? 0) * 12)) : '');
  const [wt, setWt] = useState(p0.weightKg ? String(Math.round(metric ? p0.weightKg : p0.weightKg / 0.4536)) : '');
  const [activity, setActivity] = useState(p0.activity ?? 1.375);
  const [goal, setGoal] = useState<NonNullable<Profile['goal']>>(p0.goal ?? 'Maintain');
  const heightCm = metric ? Number(cm) || 0 : ((Number(ft) || 0) * 12 + (Number(inch) || 0)) * 2.54;
  const weightKg = metric ? Number(wt) || 0 : (Number(wt) || 0) * 0.4536;
  const profile: Profile = { name: name.trim() || undefined, sex, age: Number(age) || undefined, heightCm: heightCm || undefined, weightKg: weightKg || undefined, activity, goal };
  const s = suggestTargets(profile);
  const entered = !!(profile.name || profile.sex || profile.age || profile.heightCm || profile.weightKg);
  // save = keep these details; skip = leave without saving anything new
  const finish = (apply: boolean, save = true) => {
    const st = useApp.getState();
    if (save) st.setProfile(profile);
    if (apply && s) { st.setTarget('kcal', s.kcal); st.setTarget('fiber', s.fiber); }
    st.finishOnboarding();
    if (edit) router.back(); else router.replace('/');
  };
  return (
    <Screen back={!!edit}>
      <Title sub="A few details to set your daily targets. You can change any of it later in Profile.">{edit ? 'Your details' : 'Welcome to Probe'}</Title>
      <Section label="You" />
      <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8 }}>
        <TextInput value={name} onChangeText={setName} placeholder="First name (optional)" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, paddingVertical: 6 }} />
      </View>
      <Tx s="row" style={{ marginTop: 16 }}>Sex</Tx>
      <Tx s="desc">Only used to calculate your calorie target.</Tx>
      <Chips items={['Female', 'Male']} value={sex ?? ''} onChange={(v: string) => setSex(v as Profile['sex'])} />
      <Num label="Age" value={age} onChange={setAge} unit="yr" />
      {metric ? <Num label="Height" value={cm} onChange={setCm} unit="cm" /> : (
        <><Num label="Height" value={ft} onChange={setFt} unit="ft" /><Num label="" value={inch} onChange={setInch} unit="in" /></>
      )}
      <Num label="Weight" value={wt} onChange={setWt} unit={metric ? 'kg' : 'lb'} />
      <Section label="Activity" />
      {ACTIVITY.map(([label, v, desc]) => (
        <Pressable key={label} onPress={() => setActivity(v)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <View><Tx s="row">{label}</Tx><Tx s="desc">{desc}</Tx></View>
          <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
            {activity === v ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.accent }} /> : null}
          </View>
        </Pressable>
      ))}
      <Section label="Goal" />
      <Chips items={[...GOALS]} value={goal} onChange={(v: string) => setGoal(v as typeof goal)} />
      {s ? (
        <>
          <Section label="Your targets" />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16 }}>
            <View><Tx s="value">{comma(s.kcal)}</Tx><Tx s="caption">kcal a day</Tx></View>
            <View><Tx s="value">{s.fiber} g</Tx><Tx s="caption">fiber a day</Tx></View>
          </View>
          <Tx s="desc" style={{ marginTop: 12 }}>Resting energy {comma(s.rest)} kcal (Mifflin–St Jeor equation) × your activity level{goal !== 'Maintain' ? `, ${goal === 'Lose' ? 'minus 500' : 'plus 300'} kcal for your goal` : ''}. Fiber is 14 g per 1,000 kcal, from the Dietary Guidelines for Americans. Protein, carbs and fat follow your macro split.</Tx>
          <Button label="Save and use these targets" onPress={() => finish(true)} />
          <Pressable onPress={() => finish(false)} style={{ paddingTop: 20, alignItems: 'center' }}><Tx s="label" style={{ color: C.ink }}>Save, keep current targets</Tx></Pressable>
        </>
      ) : (
        <>
          <Tx s="desc" style={{ marginTop: 20 }}>Fill in sex, age, height and weight to see suggested targets.</Tx>
          <Button label="Save" style={{ opacity: entered || edit ? 1 : 0.35 }} onPress={() => { if (entered || edit) finish(false); }} />
        </>
      )}
      {!edit ? <Pressable onPress={() => finish(false, false)} style={{ paddingVertical: 20, alignItems: 'center' }}><Tx s="label">Skip for now</Tx></Pressable> : <View style={{ height: 24 }} />}
      {!edit ? (
        <>
          <Tx s="desc">{DISCLAIMER}</Tx>
          <Pressable onPress={() => router.push('/privacy')} style={{ paddingVertical: 16, paddingBottom: 32 }}><Tx s="label" style={{ color: C.ink }}>Privacy policy →</Tx></Pressable>
        </>
      ) : null}
    </Screen>
  );
}
