import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { router } from 'expo-router';
import { useApp, addDays, fmtDate, todayKey } from '../src/store';
import { goToDay, smart, DURATION, EASE } from '../src/motion';
import { totals, MEALS, comma, fmtOz, WATER_GOAL_OZ, emptyDay } from '../src/engine';
import { getFood } from '../src/data/foods';
import { unitsFor, fmtAmount } from '../src/units';
import { useSheets } from '../src/sheets';
import { Screen, Section, Tx, Chevron, Bar, DaySwap, SwipeRow, Collapser } from '../src/ui';
import { C, S } from '../src/theme';

// Three-day pages (yesterday · today · tomorrow, then the next three…). Picking a day on the
// same page glides the square to it; arrows step one day and turn the page when needed.
export function DayStrip() {
  const day = useApp((s) => s.day);
  const anchor = addDays(todayKey(), -1);
  const diff = Math.round((Date.parse(day) - Date.parse(anchor)) / 864e5);
  const start = addDays(anchor, Math.floor(diff / 3) * 3);
  const days = [start, addDays(start, 1), addDays(start, 2)];
  const idx = days.indexOf(day);
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(idx)).current;
  const pageRef = useRef(start);
  useEffect(() => {
    if (pageRef.current !== start) { pageRef.current = start; x.setValue(idx); return; } // new page: square jumps with the page
    Animated.timing(x, { toValue: idx, duration: DURATION, easing: EASE, useNativeDriver: true }).start();
  }, [idx, start]);
  const slot = w / 3;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 16 }}>
      <Pressable hitSlop={12} onPress={() => goToDay(addDays(day, -1))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron dir="left" /></Pressable>
      <View style={{ flex: 1, flexDirection: 'row' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w ? <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: (slot - 64) / 2, width: 64, height: 69, borderWidth: 1, borderColor: C.ink, transform: [{ translateX: Animated.multiply(x, slot) }] }} /> : null}
        {days.map((k) => (
          <Pressable key={k} onPress={() => (k === day ? useSheets.getState().show('calendar') : goToDay(k))} style={{ flex: 1, height: 69, alignItems: 'center', justifyContent: 'center' }}>
            <Tx s="caption" style={{ color: k === day ? C.ink : C.muted }}>{fmtDate(k, { weekday: 'short' })}</Tx>
            <Tx s="rowValue" style={{ color: k === day ? C.ink : C.muted }}>{fmtDate(k, { day: 'numeric' })}</Tx>
          </Pressable>
        ))}
      </View>
      <Pressable hitSlop={12} onPress={() => goToDay(addDays(day, 1))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron dir="right" /></Pressable>
    </View>
  );
}

export default function Log() {
  const day = useApp((s) => s.day);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const log = useApp((s) => s.days[day]) ?? emptyDay();
  const prefs = useApp((s) => s.prefs);
  const t = useMemo(() => totals(log), [log]);
  const acts = log.activities.filter((a) => a.source === 'manual' || (prefs.watch && prefs.syncActivity));
  return (
    <Screen>
      <View style={{ paddingTop: 8 }}><Tx s="title">Logbook</Tx></View>
      <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: -S.pad, marginTop: 24 }} />
      <DayStrip />
      <DaySwap day={day}>
      {MEALS.map((meal) => {
        const open = !collapsed[meal];
        const es = log.entries.filter((e) => e.meal === meal).sort((a, b) => (/\d/.test(a.time) ? a.time : '99') .localeCompare(/\d/.test(b.time) ? b.time : '99'));
        return (
          <View key={meal}>
            <Collapser label={meal} right={`${comma(t.meals[meal])} kcal`} open={open} onToggle={() => { smart(); setCollapsed({ ...collapsed, [meal]: open }); }} />
            {open ? (<>
            {es.map((e) => {
              const f = getFood(e.foodId); if (!f) return null;
              const u = unitsFor(f).find((x) => x.key === e.unit);
              const qty = [u && e.amount != null ? (u.key === 'serving' ? (e.amount !== 1 ? `${fmtAmount(e.amount)} servings` : '') : `${fmtAmount(e.amount)} ${u.label}`) : e.servings !== 1 ? `${fmtAmount(Math.round(e.servings * 100) / 100)}×` : '', e.prep ?? ''].filter(Boolean).join(' · ');
              return (
                <SwipeRow key={e.id} onDelete={() => useApp.getState().removeEntry(e.id, day)} onPress={() => useSheets.getState().show('food', { foodId: f.id, day, entryId: e.id })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 14 }}>
                    <Tx s="caption" style={{ width: 44 }}>{e.time}</Tx>
                    <View style={{ flex: 1 }}>
                      <Tx s="row" numberOfLines={1}>{f.log}</Tx>
                      {qty ? <Tx s="caption" style={{ marginTop: 2 }}>{qty}</Tx> : null}
                    </View>
                    <Tx s="rowValue">{comma(f.kcal * e.servings)}</Tx>
                    <Chevron />
                  </View>
                </SwipeRow>
              );
            })}
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Pressable onPress={() => { useApp.getState().setMeal(meal); useApp.getState().setLogDay(day); router.push('/search'); }} style={{ paddingVertical: 14, flex: 1 }}>
                <Tx s="label" style={{ color: C.ink }}>+ Add to {meal.toLowerCase()}</Tx>
              </Pressable>
              <Pressable hitSlop={8} onPress={() => { useApp.getState().setMeal(meal); useSheets.getState().show('quickAdd', { day }); }} style={{ paddingVertical: 14, paddingLeft: 16 }}>
                <Tx s="label">Quick add</Tx>
              </Pressable>
              {es.length ? (
                <Pressable hitSlop={8} onPress={() => useSheets.getState().show('copy', { day, meal })} style={{ paddingVertical: 14, paddingLeft: 16 }}>
                  <Tx s="label">Copy</Tx>
                </Pressable>
              ) : null}
            </View>
            </>) : null}
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 20 }}>
        <Tx s="label">Day total</Tx><Tx s="value">{comma(t.kcal)} kcal</Tx>
      </View>
      {log.entries.length ? (
        <Pressable onPress={() => useSheets.getState().show('copy', { day })} style={{ paddingTop: 12 }}><Tx s="label" style={{ color: C.ink }}>Copy this day →</Tx></Pressable>
      ) : (useApp.getState().days[addDays(day, -1)]?.entries.length ?? 0) > 0 ? (
        <Pressable onPress={() => useApp.getState().copyEntries(addDays(day, -1), day)} style={{ paddingTop: 12 }}><Tx s="label" style={{ color: C.ink }}>Copy the day before →</Tx></Pressable>
      ) : null}

      <Section label="Water" />
      <Pressable onPress={() => useSheets.getState().show('water', { day })} style={{ paddingTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Tx s="rowValue">{fmtOz(log.waterOz, prefs.metric).replace(/ (oz|ml)$/, '')} / {fmtOz(WATER_GOAL_OZ, prefs.metric)}</Tx>
          <Tx s="desc">{log.waterOz >= WATER_GOAL_OZ ? 'Goal reached' : `${fmtOz(WATER_GOAL_OZ - log.waterOz, prefs.metric)} to go`}</Tx>
        </View>
        <Bar pct={log.waterOz / WATER_GOAL_OZ} />
      </Pressable>
      <Pressable onPress={() => useSheets.getState().show('water', { day })} style={{ paddingVertical: 14 }}><Tx s="label" style={{ color: C.ink }}>+ Add water</Tx></Pressable>

      <Section label="Activity" />
      {prefs.watch && prefs.syncActivity && log.steps ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
          <View><Tx s="row">Steps</Tx><Tx s="desc">Apple Watch · synced</Tx></View>
          <Tx s="rowValue">{comma(log.steps)}</Tx>
        </View>
      ) : null}
      {acts.length === 0 ? (
        <View style={{ paddingVertical: 16 }}><Tx s="row">No workouts yet</Tx><Tx s="desc">{prefs.watch && prefs.syncActivity ? 'Workouts from Apple Watch appear here automatically' : 'Add one below'}</Tx></View>
      ) : acts.map((a) => (
        <SwipeRow key={a.id} onDelete={() => useApp.getState().removeActivity(a.id, day)}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
            <View><Tx s="row">{a.type} · {a.minutes >= 60 ? `${Math.floor(a.minutes / 60)} h ${a.minutes % 60} min` : `${a.minutes} min`}</Tx><Tx s="desc">{a.source === 'watch' ? `Apple Watch · ${a.time}${a.intensity ? ' · ' + a.intensity.toLowerCase() : ''}` : `Added manually · ${a.time}`}</Tx></View>
            {a.kcal ? <Tx s="rowValue">{a.kcal} kcal</Tx> : null}
          </View>
        </SwipeRow>
      ))}
      <Pressable onPress={() => useSheets.getState().show('activity', { day })} style={{ paddingTop: 14, paddingBottom: 24, borderBottomWidth: 1, borderColor: C.line }}>
        <Tx s="label" style={{ color: C.ink }}>+ Add activity</Tx>
      </Pressable>
      </DaySwap>
    </Screen>
  );
}
