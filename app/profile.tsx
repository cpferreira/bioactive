import React from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../src/store';
import { comma } from '../src/engine';
import { useSheets } from '../src/sheets';
import { Screen, Title, Section, Row, Switch, Tx } from '../src/ui';
import { C } from '../src/theme';
import { healthAvailable, connectHealth } from '../src/health';
import { useAuth } from '../src/sync';
import { DISCLAIMER } from '../src/legal';

export default function Profile() {
  const targets = useApp((s) => s.targets); const split = useApp((s) => s.split); const prefs = useApp((s) => s.prefs); const devices = useApp((s) => s.devices);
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
        <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}><Tx s="smallValue">{initials}</Tx></View>
        <View><Tx s="value">{profileName || 'You'}</Tx><Tx s="label">{user ? 'Synced' : 'On this device'}</Tx></View>
      </View>

      <Section label="Account" />
      <Row title={user ? user.email ?? 'Signed in' : 'Sign in or create account'} caption={user ? (status === 'error' ? 'Sync problem · tap to see' : 'Synced across your phones') : 'Back up your logbook and sync it'} chevron onPress={() => router.push('/account')} divider={false} />

      <Section label="Your details" />
      <Row title="Age, height, weight, activity" caption="Used to suggest your calorie and fiber targets" chevron onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })} divider={false} />

      <Section label="Daily targets" />
      <Row title="Calories" value={`${comma(targets.kcal)}`} caption={prefs.exerciseKcal ? 'Plus calories burned in workouts' : undefined} chevron onPress={() => show('kcal')} />
      <Row title="Macro split" caption="Protein · Carbs · Fat" value={`${split.protein} / ${split.carbs} / ${split.fat}%`} chevron onPress={() => show('split')} />
      <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderColor: C.line }}>
        {([['Protein', targets.protein], ['Carbs', targets.carbs], ['Fat', targets.fat]] as [string, number][]).map(([l, g], i) => (
          <View key={l} style={{ flex: 1, paddingVertical: 14, borderLeftWidth: i ? 1 : 0, borderColor: C.line, alignItems: 'center' }}>
            <Tx s="smallValue">{g} g</Tx><Tx s="caption" style={{ marginTop: 4 }}>{l}</Tx>
          </View>
        ))}
      </View>
      <Row title="Fiber" value={`${targets.fiber} g`} chevron onPress={() => show('fiber')} />
      {toggle('exerciseKcal', 'Add exercise calories', 'Raise the day’s calorie goal by what workouts burn', true)}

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
