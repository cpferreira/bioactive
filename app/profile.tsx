import React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../src/store';
import { comma, Split } from '../src/engine';
import { useSheets } from '../src/sheets';
import { Screen, Section, Row, Switch, Tx, Chevron } from '../src/ui';
import { C } from '../src/theme';
import { healthAvailable, connectHealth } from '../src/health';
import { useAuth } from '../src/sync';
import { DISCLAIMER } from '../src/legal';

const MACROS: [keyof Split, string, number][] = [['protein', 'Protein', 0.9], ['carbs', 'Carbs', 0.55], ['fat', 'Fat', 0.25]];
// One row: grams on the right, a bar split by share of calories, and the % under each part
function MacroRow() {
  const split = useApp((s) => s.split); const t = useApp((s) => s.targets);
  const g = { protein: t.protein, carbs: t.carbs, fat: t.fat };
  return (
    <Pressable onPress={() => useSheets.getState().show('split')} style={{ paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Tx s="row" style={{ flex: 1 }}>Macros</Tx>
        <Tx s="rowValue">{g.protein} · {g.carbs} · {g.fat} g</Tx>
        <Chevron />
      </View>
      <View style={{ flexDirection: 'row', height: 4, marginTop: 12, gap: 2 }}>
        {MACROS.map(([k, , o]) => <View key={k} style={{ flex: split[k], backgroundColor: C.accent, opacity: o }} />)}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 8, gap: 2 }}>
        {MACROS.map(([k, l]) => <Tx key={k} s="caption" numberOfLines={1} style={{ flex: split[k] }}>{l} {split[k]}%</Tx>)}
      </View>
    </Pressable>
  );
}

export default function Profile() {
  const targets = useApp((s) => s.targets); const exercise = useApp((s) => s.exercise); const prefs = useApp((s) => s.prefs); const devices = useApp((s) => s.devices);
  const set = useApp.getState().setPref;
  const toggle = (k: keyof typeof prefs, label: string, caption: string, last = false) => (
    <Row title={label} caption={caption} right={<Switch on={prefs[k]} onChange={(v) => set(k, v)} />} divider={!last} />
  );
  const extra = Object.entries(devices).filter(([, on]) => on).map(([id]) => id);
  const show = useSheets.getState().show;
  const { user, status } = useAuth();
  const profileName = useApp((s) => s.profile.name); const initials = (profileName || 'You').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingTop: 8 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><Tx s="smallValue">{initials}</Tx></View>
        <View><Tx s="value">{profileName || 'You'}</Tx>{user ? <Tx s="label">Synced</Tx> : null}</View>
      </View>

      <Section label="Account" />
      <Row title={user ? user.email ?? 'Signed in' : 'Sign in or create account'} caption={user ? (status === 'error' ? 'Sync problem · tap to see' : 'Synced across your phones') : 'Back up your logbook and sync it'} chevron onPress={() => router.push('/account')} divider={false} />

      <Section label="Your details" />
      <Row title="Age, height, weight, activity" caption="Used to suggest your calorie and fiber targets" chevron onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })} divider={false} />

      <Section label="Daily targets" />
      <Row title="Calories" value={`${comma(targets.kcal)}`} chevron onPress={() => show('kcal')} />
      <MacroRow />
      <Row title="Fiber" value={`${targets.fiber} g`} chevron onPress={() => show('fiber')} />
      <Row title="Exercise calories" caption={prefs.exerciseKcal ? (exercise.planned ? `Workouts beyond ${comma(exercise.planned)} kcal add to the day` : 'Workouts add to the day') : 'Not added to the day’s goal'} value={prefs.exerciseKcal ? 'On' : 'Off'} chevron onPress={() => show('exercise')} divider={false} />

      <Section label="Preferences" />
      {toggle('recs', 'Recommendations', 'Show on the home page')}
      {toggle('metric', 'Metric units', 'ml instead of oz', true)}

      <Section label="Connected" />
      <Row title="Apple Watch" caption={healthAvailable() ? 'Workouts, steps and active calories' : 'Needs the installed app; not available in Expo Go'} right={<Switch on={prefs.watch} onChange={async (v) => { set('watch', v); if (v) await connectHealth(); }} />} />
      {toggle('syncActivity', 'Add tracker activity', 'Workouts and steps go into your logbook automatically')}
      {extra.map((id) => <Row key={id} title={id} caption="Connected" right={<Switch on onChange={() => useApp.getState().toggleDevice(id)} />} />)}
      <Row title="Add a health tracker" chevron onPress={() => router.push('/trackers')} divider={false} />

      <Section label="About" />
      <Row title="Glossary" chevron onPress={() => router.push('/glossary')} />
      <Row title="How scores work" chevron onPress={() => router.push('/methods')} />
      <Row title="Privacy policy" chevron onPress={() => router.push('/privacy')} divider={false} />
      <Tx s="desc" style={{ paddingTop: 8, paddingBottom: 24 }}>{DISCLAIMER}</Tx>
    </Screen>
  );
}
