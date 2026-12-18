import React, { useEffect, useRef } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { router, usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from './store';
import { useSheets } from './sheets';
import { Tx, PlusCheck } from './ui';
import { C } from './theme';

type Tab = 'Today' | 'Log' | 'Plan' | 'Profile';
const ROUTES: Record<Tab, string> = { Today: '/', Log: '/log', Plan: '/plan', Profile: '/profile' };

export function activeTab(path: string): Tab {
  if (/^\/(log|search|scan)/.test(path)) return 'Log';
  if (/^\/(plan|shop|stores|meal|product)/.test(path)) return 'Plan';
  if (/^\/(profile|glossary|trackers|compound|studies|methods)/.test(path)) return 'Profile';
  return 'Today';
}

// The big + morphs into a check after logging, holds for 2 s, fades, and the + fades back in.
function LogMark() {
  const pulse = useApp((s) => s.logPulse);
  const p = useRef(new Animated.Value(0)).current;
  const op = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    p.setValue(0); op.setValue(1);
    Animated.sequence([
      Animated.spring(p, { toValue: 1, useNativeDriver: false, friction: 6, tension: 80 }),
      Animated.delay(2000),
      Animated.timing(op, { toValue: 0, duration: 350, useNativeDriver: false }),
    ]).start(() => { p.setValue(0); Animated.timing(op, { toValue: 1, duration: 300, useNativeDriver: false }).start(); });
  }, [pulse]);
  return <Animated.View style={{ opacity: op }}><PlusCheck checked={false} progress={p} size={40} /></Animated.View>;
}

export function TabBar() {
  const path = usePathname();
  const ins = useSafeAreaInsets();
  if (/^\/scan/.test(path)) return null;
  const active = activeTab(path);
  const item = (t: Tab) => (
    <Pressable key={t} hitSlop={10} onPress={() => { if (activeTab(path) !== t || path !== ROUTES[t]) router.dismissTo(ROUTES[t] as any); }} style={{ flex: 1, alignItems: 'center' }}>
      <Tx s="caption" style={{ color: active === t ? C.ink : C.muted }}>{t}</Tx>
    </Pressable>
  );
  return (
    // a solid bar: taps here never reach the screen underneath
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopWidth: 1, borderColor: C.line, paddingTop: 16, paddingBottom: Math.max(ins.bottom, 16) + 12, flexDirection: 'row', alignItems: 'center' }} onStartShouldSetResponder={() => true}>
      {item('Today')}{item('Log')}
      <Pressable onPress={() => useSheets.getState().show('quick')} style={{ flex: 1, alignItems: 'center' }}><LogMark /></Pressable>
      {item('Plan')}{item('Profile')}
    </View>
  );
}
