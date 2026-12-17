import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../src/store';
import { comma } from '../src/engine';
import { useSheets } from '../src/sheets';
import { Screen, Title, Section, Row, Switch, Tx } from '../src/ui';
import { C } from '../src/theme';

const TARGETS: [keyof ReturnType<typeof useApp.getState>['targets'], string, string][] = [
  ['kcal', 'Calories', 'kcal'], ['protein', 'Protein', 'g'], ['carbs', 'Carbs', 'g'], ['fat', 'Fat', 'g'], ['fiber', 'Fiber', 'g'],
];

export default function Profile() {
  const targets = useApp((s) => s.targets); const prefs = useApp((s) => s.prefs); const devices = useApp((s) => s.devices);
  const set = useApp.getState().setPref;
  const toggle = (k: keyof typeof prefs, label: string, caption: string, last = false) => (
    <Row title={label} caption={caption} right={<Switch on={prefs[k]} onChange={(v) => set(k, v)} />} divider={!last} />
  );
  const extra = Object.entries(devices).filter(([, on]) => on).map(([id]) => id);
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Tx s="smallValue">CF</Tx></View>
        <View><Tx s="value">Cate Ferreira</Tx><Tx s="label">On this device</Tx></View>
      </View>

      <Section label="Daily targets" right="Edit" />
      {TARGETS.map(([k, label, unit], i) => (
        <Row key={k} title={label} value={`${comma(targets[k])}${unit === 'kcal' ? '' : ' g'}`} chevron onPress={() => useSheets.getState().show('target', k)} divider={i < TARGETS.length - 1} />
      ))}

      <Section label="Preferences" />
      {toggle('recs', 'Recommendations', 'Show on the home page')}
      {toggle('reminders', 'Logging reminders', 'A nudge if a meal goes unlogged')}
      {toggle('metric', 'Metric units', 'ml instead of oz', true)}

      <Section label="Connected" />
      <Row title="Apple Watch" caption="Workouts and active calories" right={<Switch on={prefs.watch} onChange={(v) => set('watch', v)} />} />
      {extra.map((id) => <Row key={id} title={id} caption="Connected" right={<Switch on onChange={() => useApp.getState().toggleDevice(id)} />} />)}
      <Row title="Add a health tracker" chevron onPress={() => router.push('/trackers')} divider={false} />

      <Section label="About" />
      <Row title="Glossary" chevron onPress={() => router.push('/glossary')} />
      <Row title="How scores work" chevron onPress={() => router.push('/methods')} divider={false} />
    </Screen>
  );
}
