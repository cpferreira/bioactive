import React, { useMemo } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useApp, addDays, fmtDate } from '../src/store';
import { totals, MEALS, comma, fmtOz, WATER_GOAL_OZ, emptyDay } from '../src/engine';
import { getFood } from '../src/data/foods';
import { useSheets } from '../src/sheets';
import { Screen, Section, Tx, Chevron, Bar } from '../src/ui';
import { C, S } from '../src/theme';

function DayStrip() {
  const day = useApp((s) => s.day);
  const days = [addDays(day, -1), day, addDays(day, 1)];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 }}>
      <Pressable hitSlop={12} onPress={() => useApp.getState().setDay(addDays(day, -1))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron dir="left" /></Pressable>
      {days.map((k) => (
        <Pressable key={k} onPress={() => useApp.getState().setDay(k)} style={{ width: 64, height: 69, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: k === day ? C.ink : 'transparent' }}>
          <Tx s="caption" style={{ color: k === day ? C.ink : C.muted }}>{fmtDate(k, { weekday: 'short' })}</Tx>
          <Tx s="rowValue" style={{ color: k === day ? C.ink : C.muted }}>{fmtDate(k, { day: 'numeric' })}</Tx>
        </Pressable>
      ))}
      <Pressable hitSlop={12} onPress={() => useApp.getState().setDay(addDays(day, 1))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Chevron dir="right" /></Pressable>
    </View>
  );
}

export default function Log() {
  const day = useApp((s) => s.day);
  const log = useApp((s) => s.days[day]) ?? emptyDay();
  const prefs = useApp((s) => s.prefs);
  const t = useMemo(() => totals(log), [log]);
  const acts = log.activities.filter((a) => a.source === 'manual' || prefs.watch);
  return (
    <Screen>
      <View style={{ paddingTop: 8 }}><Tx s="title">Logbook</Tx></View>
      <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: -S.pad, marginTop: 24 }} />
      <DayStrip />
      {MEALS.map((meal) => {
        const es = log.entries.filter((e) => e.meal === meal);
        return (
          <View key={meal}>
            <Section label={meal} right={`${comma(t.meals[meal])} kcal`} />
            {es.map((e) => {
              const f = getFood(e.foodId)!;
              return (
                <Pressable key={e.id} onPress={() => router.push(`/food/${f.id}`)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, gap: 14 }}>
                  <Tx s="caption" style={{ width: 40 }}>{e.time}</Tx>
                  <Tx s="row" style={{ flex: 1 }} numberOfLines={1}>{f.log}</Tx>
                  <Tx s="rowValue">{comma(f.kcal * e.servings)}</Tx>
                  <Chevron />
                </Pressable>
              );
            })}
            <Pressable onPress={() => { useApp.getState().setMeal(meal); router.push('/search'); }} style={{ paddingVertical: 14 }}>
              <Tx s="label" style={{ color: C.ink }}>+ Add to {meal.toLowerCase()}</Tx>
            </Pressable>
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: 20 }}>
        <Tx s="label">Day total</Tx><Tx s="value">{comma(t.kcal)} kcal</Tx>
      </View>

      <Section label="Water" />
      <Pressable onPress={() => useSheets.getState().show('water')} style={{ paddingTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Tx s="rowValue">{fmtOz(log.waterOz, prefs.metric).replace(/ (oz|ml)$/, '')} / {fmtOz(WATER_GOAL_OZ, prefs.metric)}</Tx>
          <Tx s="desc">{log.waterOz >= WATER_GOAL_OZ ? 'Goal reached' : `${fmtOz(WATER_GOAL_OZ - log.waterOz, prefs.metric)} to go`}</Tx>
        </View>
        <Bar pct={log.waterOz / WATER_GOAL_OZ} />
      </Pressable>
      <Pressable onPress={() => useSheets.getState().show('water')} style={{ paddingVertical: 14 }}><Tx s="label" style={{ color: C.ink }}>+ Add water</Tx></Pressable>

      <Section label="Activity" />
      {acts.length === 0 ? (
        <View style={{ paddingVertical: 16 }}><Tx s="row">No workouts yet</Tx><Tx s="desc">Synced workouts from Apple Watch appear here</Tx></View>
      ) : acts.map((a) => (
        <View key={a.id} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
          <View><Tx s="row">{a.type} · {a.minutes >= 60 ? `${Math.floor(a.minutes / 60)} h ${a.minutes % 60} min` : `${a.minutes} min`}</Tx><Tx s="desc">{a.source === 'watch' ? `Apple Watch · ${a.time}${a.intensity ? ' · ' + a.intensity.toLowerCase() : ''}` : 'Added manually · Now'}</Tx></View>
          {a.kcal ? <Tx s="rowValue">{a.kcal} kcal</Tx> : null}
        </View>
      ))}
      <Pressable onPress={() => useSheets.getState().show('activity')} style={{ paddingTop: 14, paddingBottom: 24, borderBottomWidth: 1, borderColor: C.line }}>
        <Tx s="label" style={{ color: C.ink }}>+ Add activity</Tx>
      </Pressable>
    </Screen>
  );
}
