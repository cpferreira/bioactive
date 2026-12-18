import 'react-native-url-polyfill/auto';
import React, { useEffect } from 'react';
import { View, AppState } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif';
import { Inter_300Light, Inter_400Regular } from '@expo-google-fonts/inter';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono';
import { useApp } from '../src/store';
import { Sheets } from '../src/sheets';
import { TabBar } from '../src/tabbar';
import { C } from '../src/theme';
import { syncDay, syncToday } from '../src/health';
import { startAutoAnalysis } from '../src/analysis';
import { startSync } from '../src/sync';

export default function Root() {
  const [loaded] = useFonts({ InstrumentSerif_400Regular, Inter_300Light, Inter_400Regular, IBMPlexMono_400Regular });
  useEffect(() => {
    let stop: (() => void) | undefined; let stopSync: (() => void) | undefined;
    const done = () => { if (stopSync) return; useApp.getState().seed(); stop = startAutoAnalysis(); stopSync = startSync(); if (!useApp.getState().onboarded) setTimeout(() => router.replace('/onboarding'), 0); };
    if (useApp.persist.hasHydrated()) done();
    const unsub = useApp.persist.onFinishHydration(done);
    return () => { unsub(); stop?.(); stopSync?.(); };
  }, []);
  // Pull Apple Health workouts and steps for today and for whichever day is open
  useEffect(() => {
    syncToday();
    const unsub = useApp.subscribe((s, p) => { if (s.day !== p.day) syncDay(s.day); });
    const app = AppState.addEventListener('change', (st) => { if (st === 'active') { syncToday(); syncDay(useApp.getState().day); } });
    return () => { unsub(); app.remove(); };
  }, []);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right', animationDuration: 450, gestureEnabled: true, freezeOnBlur: true }}>
          <Stack.Screen name="index" options={{ animation: 'none', gestureEnabled: false }} />
          <Stack.Screen name="log" options={{ animation: 'none', gestureEnabled: false }} />
          <Stack.Screen name="plan" options={{ animation: 'none', gestureEnabled: false }} />
          <Stack.Screen name="profile" options={{ animation: 'none', gestureEnabled: false }} />
        </Stack>
        <TabBar />
        <Sheets />
      </View>
    </SafeAreaProvider>
  );
}
