import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif';
import { Inter_300Light, Inter_400Regular } from '@expo-google-fonts/inter';
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono';
import { useApp } from '../src/store';
import { Sheets } from '../src/sheets';
import { TabBar } from '../src/tabbar';
import { C } from '../src/theme';

export default function Root() {
  const [loaded] = useFonts({ InstrumentSerif_400Regular, Inter_300Light, Inter_400Regular, IBMPlexMono_400Regular });
  useEffect(() => {
    const done = () => useApp.getState().seed();
    if (useApp.persist.hasHydrated()) done();
    else return useApp.persist.onFinishHydration(done);
  }, []);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right', animationDuration: 450, gestureEnabled: true }}>
          <Stack.Screen name="index" options={{ animation: 'none' }} />
          <Stack.Screen name="log" options={{ animation: 'none' }} />
          <Stack.Screen name="plan" options={{ animation: 'none' }} />
          <Stack.Screen name="profile" options={{ animation: 'none' }} />
        </Stack>
        <TabBar />
        <Sheets />
      </View>
    </SafeAreaProvider>
  );
}
