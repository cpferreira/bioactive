import React, { useMemo, useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import Svg, { Line, Path } from 'react-native-svg';
import { useApp, relLabel, fmtDate, addDays } from '../src/store';
import { totals, recommendations, comma, fmtMicro, microPct, fmtOz, WATER_GOAL_OZ, emptyDay, dayTargets } from '../src/engine';
import { HOME_MICROS, MICROS, PILLARS, PILLAR_SHORT, getFood, Pillar } from '../src/data/foods';
import { goToDay, smart } from '../src/motion';
import { useSheets } from '../src/sheets';
import { Screen, Section, Tx, Ring, Bar, Chevron, Row, DaySwap } from '../src/ui';
import { C, S } from '../src/theme';

const POS: Record<Pillar, [number, number]> = { Inflammation: [0, 150], Gut: [36, 78], Heart: [104, 22], Brain: [186, 22], Repair: [254, 78], Eyes: [290, 150] };
const LABEL: Record<Pillar, string> = { Inflammation: 'Inflammation', Gut: 'Gut', Heart: 'Heart', Brain: 'Brain', Repair: 'Repair', Eyes: 'Eyes & Skin' };

export function DayHeader() {
  const day = useApp((s) => s.day);
  const label = relLabel(day) || fmtDate(day, { weekday: 'long' });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 }}>
      <View style={{ width: 36 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Pressable hitSlop={14} onPress={() => goToDay(addDays(day, -1))}><Chevron dir="left" color={C.muted} size={9} /></Pressable>
        <Pressable onPress={() => useSheets.getState().show('calendar')}>
          <DaySwap day={day}>
            <View style={{ alignItems: 'center', maxWidth: 216 }}>
              <Tx s="title" fit>{label}</Tx>
              <Tx s="label" style={{ marginTop: 2 }}>{fmtDate(day)}</Tx>
            </View>
          </DaySwap>
        </Pressable>
        <Pressable hitSlop={14} onPress={() => goToDay(addDays(day, 1))}><Chevron dir="right" color={C.muted} size={9} /></Pressable>
      </View>
      <Pressable onPress={() => router.dismissTo('/profile')} style={{ width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.accent, alignItems: 'center', justifyContent: 'center' }}><Tx s="caption" style={{ color: C.ink }}>{(useApp((s) => s.profile.name) || 'You').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</Tx></Pressable>
    </View>
  );
}

export default function Home() {
  const day = useApp((s) => s.day);
  const log = useApp((s) => s.days[day]) ?? emptyDay();
  const base = useApp((s) => s.targets); const split = useApp((s) => s.split);
  const prefs = useApp((s) => s.prefs);
  const exercise = useApp((s) => s.exercise);
  const targets = useMemo(() => dayTargets(base, split, log, prefs.exerciseKcal ? exercise : null), [base, split, log, prefs.exerciseKcal, exercise]);
  const t = useMemo(() => totals(log), [log]);
  const [mode, setMode] = useState<'Consumed' | 'Remaining'>('Consumed');
  const recs = useMemo(() => recommendations(log, t, prefs.metric), [log, t, prefs.metric]);
  const macros: [string, number, number][] = [['kcal', t.kcal, targets.kcal], ['Pro g', t.protein, targets.protein], ['Carb g', t.carbs, targets.carbs], ['Fat g', t.fat, targets.fat], ['Fib g', t.fiber, targets.fiber]];

  return (
    <Screen>
      <DayHeader />
      <DaySwap day={day}>
      <Section label="Health scores" right="/ 100" />
      {/* Pillar arc with the Ingredient Safety dial in the middle */}
      <View style={{ height: 268, marginTop: 12 }}>
        <Svg width={342} height={252} style={{ position: 'absolute' }}>
          <Path d="M26 176 Q 40 110 62 104 Q 100 50 130 48 L 212 48 Q 250 50 280 104 Q 302 110 316 176" stroke={C.line} fill="none" />
          {Array.from({ length: 40 }).map((_, i) => { const a = Math.PI * (0.85 + (1.3 * i) / 39); const r1 = 74, r2 = i % 5 ? 79 : 83; return <Line key={i} x1={171 + r1 * Math.cos(a)} y1={176 + r1 * Math.sin(a)} x2={171 + r2 * Math.cos(a)} y2={176 + r2 * Math.sin(a)} stroke={C.muted} strokeWidth={1} opacity={0.6} />; })}
        </Svg>
        {PILLARS.map((p) => (
          <Pressable key={p} onPress={() => router.push(`/day/${p}`)} style={{ position: 'absolute', left: POS[p][0], top: POS[p][1], alignItems: 'center', width: 52 }}>
            <Ring size={52} value={t.scores[p]}><Tx s="smallValue">{t.scores[p]}</Tx></Ring>
            <Tx s="caption" style={{ marginTop: 6, width: 90, textAlign: 'center' }}>{LABEL[p]}</Tx>
          </Pressable>
        ))}
        <Pressable onPress={() => router.push('/day/Safety')} style={{ position: 'absolute', left: 111, top: 112, width: 120, alignItems: 'center' }}>
          <Tx s="caption" style={{ textAlign: 'center' }}>Ingredient{'\n'}Safety</Tx>
          <Tx s="display" style={{ marginTop: -2 }}>{t.safety ?? '—'}</Tx>
        </Pressable>
      </View>

      <Section label="Macronutrients" right={mode === 'Consumed' ? 'Consumed ⇄' : 'Remaining ⇄'} onRight={() => { smart(); setMode(mode === 'Consumed' ? 'Remaining' : 'Consumed'); }} />
      <View style={{ flexDirection: 'row', marginTop: 16, borderWidth: 1, borderColor: C.line }}>
        {macros.map(([lab, have, tgt], i) => {
          const rem = tgt - have; const show = mode === 'Consumed' ? have : Math.abs(rem);
          return (
            <View key={lab} style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 8, borderLeftWidth: i ? 1 : 0, borderColor: C.line }}>
              <DaySwap day={mode}>
                <Tx s="smallValue">{comma(show)}</Tx>
                <Tx s="caption" style={{ marginTop: 2 }}>{mode === 'Consumed' ? `/ ${comma(tgt)}` : rem >= 0 ? 'left' : 'over'}</Tx>
              </DaySwap>
              <Bar pct={have / tgt} style={{ marginTop: 8 }} />
              <Tx s="caption" style={{ marginTop: 8 }}>{lab}</Tx>
            </View>
          );
        })}
      </View>
      {targets.bonus ? <Tx s="desc" style={{ marginTop: 10 }}>Goal includes {comma(targets.bonus)} kcal from exercise beyond your plan</Tx> : null}

      <Section label="Micronutrients" right="% Daily value" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
        {HOME_MICROS.map((name) => {
          const i = MICROS.indexOf(name as any); const v = t.micros[i];
          return (
            <View key={name} style={{ width: 159, paddingTop: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Tx s="row">{name}</Tx><Tx s="smallValue">{microPct(i, v)}%</Tx>
              </View>
              <Tx s="caption" style={{ marginTop: 2, textTransform: 'none' }}>{fmtMicro(i, v)}</Tx>
              <Bar pct={microPct(i, v) / 100} />
            </View>
          );
        })}
      </View>
      <Pressable onPress={() => router.push('/micros')} style={{ alignItems: 'flex-end', paddingTop: 16 }}><Tx s="label" style={{ color: C.ink }}>View all →</Tx></Pressable>

      <Section label="Logbook" right={`${comma(t.kcal)} kcal`} />
      <Pressable onPress={() => router.dismissTo('/log')}>
        <View style={{ paddingTop: 16, gap: 10 }}>
          {log.entries.length === 0 ? <Tx s="desc">Nothing logged yet</Tx> : log.entries.map((e) => {
            const f = getFood(e.foodId)!;
            return (
              <View key={e.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
                <Tx s="row" numberOfLines={1} style={{ flex: 1 }}>{f.log}</Tx><Tx s="desc">{comma(f.kcal * e.servings)} kcal</Tx>
              </View>
            );
          })}
        </View>
        <View style={{ paddingTop: 16 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Tx s="desc">Water</Tx><Tx s="desc">{fmtOz(log.waterOz, prefs.metric).replace(/ (oz|ml)$/, '')} / {fmtOz(WATER_GOAL_OZ, prefs.metric)}</Tx>
          </View>
          <View style={{ height: 2, backgroundColor: C.track, marginTop: 6 }}><View style={{ height: 2, width: `${Math.min(100, (log.waterOz / WATER_GOAL_OZ) * 100)}%`, backgroundColor: C.accent }} /></View>
        </View>
        <View style={{ alignItems: 'flex-end', paddingTop: 16 }}><Tx s="label" style={{ color: C.ink }}>Open logbook →</Tx></View>
      </Pressable>

      {prefs.recs ? (
        <>
          <Section label="Recommendations" right={relLabel(day) ? `For ${relLabel(day).toLowerCase()}` : ''} />
          {recs.map((r, i) => <Row key={r.title} title={r.title} caption={r.body} chevron={!!r.target} onPress={r.target ? () => router.push(`/food/${r.target}`) : undefined} divider={i < recs.length - 1} />)}
        </>
      ) : null}
      </DaySwap>
    </Screen>
  );
}
