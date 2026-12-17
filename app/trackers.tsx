import React from 'react';
import { View, Pressable } from 'react-native';
import { useApp } from '../src/store';
import { Screen, Title, Section, Tx, PlusCheck } from '../src/ui';
import { C } from '../src/theme';

const TRACKERS: [string, string][] = [
  ['Fitbit', 'Workouts, steps, heart rate'], ['Garmin', 'Workouts, heart rate, sleep'], ['Oura Ring', 'Sleep, readiness, activity'],
  ['Whoop', 'Strain, recovery, sleep'], ['Google Fit', 'Steps and workouts'], ['Strava', 'Runs and rides'],
];

export default function Trackers() {
  const devices = useApp((s) => s.devices);
  return (
    <Screen back="Profile">
      <Title sub="Workouts sync into your logbook">Add a health tracker</Title>
      <Section label="Available" />
      {TRACKERS.map(([name, cap], i) => (
        <View key={name} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: i < TRACKERS.length - 1 ? 1 : 0, borderColor: C.line }}>
          <View style={{ flex: 1 }}><Tx s="row">{name}</Tx><Tx s="desc">{cap}</Tx></View>
          <Pressable hitSlop={8} onPress={() => useApp.getState().toggleDevice(name)}><PlusCheck checked={!!devices[name]} size={32} /></Pressable>
        </View>
      ))}
      <Tx s="desc" style={{ marginTop: 24 }}>Syncing needs each service’s sign-in, which arrives with accounts. For now this marks the tracker as connected on this device.</Tx>
    </Screen>
  );
}
