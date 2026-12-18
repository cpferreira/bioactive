import React from 'react';
import { View, Pressable } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getFood, PILLARS, PILLAR_NAME, microNum, MICROS } from '../../../src/data/foods';
import { microPct } from '../../../src/engine';
import { Screen, Section, Tx, Chevron, Bar, Row, Star } from '../../../src/ui';
import { useSheets } from '../../../src/sheets';
import { AddToggle } from '../../search';
import { useApp } from '../../../src/store';
import { useAnalysis, analyzeFood, needsAnalysis } from '../../../src/analysis';
import { ActivityIndicator } from 'react-native';
import { C } from '../../../src/theme';

export function MicroRow({ name, amount, pct, divider = true }: { name: string; amount: string; pct: number; divider?: boolean }) {
  return (
    <View style={{ paddingVertical: 14, borderBottomWidth: divider ? 1 : 0, borderColor: C.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Tx s="row">{name}</Tx>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}><Tx s="caption" style={{ textTransform: 'none' }}>{amount}</Tx><Tx s="smallValue" style={{ minWidth: 44, textAlign: 'right' }}>{pct}%</Tx></View>
      </View>
      <Bar pct={pct / 100} />
    </View>
  );
}

export default function FoodPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f = getFood(id!);
  const dayK = useApp((s) => s.logDay ?? s.day);
  useApp((s) => s.customFoods[id!]); // re-render when the analysis lands
  const status = useAnalysis((s) => s.status[id!]);
  const fav = useApp((s) => s.favorites[id!]);
  if (!f) return <Screen back><Tx s="row">Food not found.</Tx></Screen>;
  const nums = microNum(f);
  const pcts = nums.map((v, i) => microPct(i, v));
  const key = MICROS.map((n, i) => ({ n, i, p: pcts[i] })).sort((a, b) => b.p - a.p).slice(0, 3);
  const estimated = !!f.analyzedAt || PILLARS.some((p) => f.pts[p] > 0);
  const rows = PILLARS.map((p) => ({ p, v: f.pts[p] })).sort((a, b) => b.v - a.v);
  return (
    <Screen back right={
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Pressable hitSlop={10} onPress={() => useApp.getState().toggleFavorite(f.id)}><Star on={!!fav} /></Pressable>
        <AddToggle foodId={f.id} dayK={dayK} />
      </View>
    }>
      <View style={{ paddingTop: 4 }}><Tx s="title">{f.title}</Tx></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 }}>
        <Tx s="label">{f.brand}</Tx>
        <View style={{ borderWidth: 1, borderColor: C.ink, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', gap: 8, alignItems: 'center' }}><Tx s="label" style={{ color: C.ink }}>{f.serving}</Tx><Chevron dir="down" color={C.ink} /></View>
      </View>
      {f.source ? <Tx s="desc" style={{ marginTop: 16 }}>{f.source}</Tx> : null}

      <Section label="Nutrition" right="Per serving" />
      <View style={{ flexDirection: 'row', marginTop: 16, borderWidth: 1, borderColor: C.line }}>
        {[[f.kcal, 'kcal'], [f.protein, 'Pro g'], [f.carbs, 'Carb g'], [f.fat, 'Fat g'], [f.fiber, 'Fib g']].map(([v, l], i) => (
          <View key={String(l)} style={{ flex: 1, alignItems: 'center', paddingVertical: 16, borderLeftWidth: i ? 1 : 0, borderColor: C.line }}>
            <Tx s="rowValue">{v}</Tx><Tx s="caption" style={{ marginTop: 6 }}>{l}</Tx>
          </View>
        ))}
      </View>

      <Section label="Health Scores" />
      {estimated ? rows.concat([{ p: 'Safety' as any, v: f.safety }]).map(({ p, v }) => (
        <Pressable key={p} onPress={() => router.push(`/food/${f.id}/pillar/${p}`)} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Tx s="row">{PILLAR_NAME[p as keyof typeof PILLAR_NAME]}</Tx>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx s="rowValue">{v}</Tx><Chevron /></View>
          </View>
          <Bar pct={v / 100} />
        </Pressable>
      )) : status?.state === 'running' || (needsAnalysis(f) && !status) ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 16 }}><ActivityIndicator color={C.muted} /><Tx s="desc">Analyzing ingredients and matching them to USDA data…</Tx></View>
      ) : status?.state === 'error' ? (
        <View style={{ paddingTop: 16 }}>
          <Tx s="desc">{status.message}</Tx>
          <Pressable onPress={() => { useAnalysis.setState((st) => { const n = { ...st.status }; delete n[f.id]; return { status: n }; }); analyzeFood(f.id); }} style={{ paddingTop: 12 }}><Tx s="label" style={{ color: C.ink }}>Try again →</Tx></Pressable>
        </View>
      ) : <Tx s="desc" style={{ paddingTop: 16 }}>Health scores aren’t estimated for this food yet. Its nutrients still count toward your day.</Tx>}
      {f.analyzedAt && estimated ? <Tx s="desc" style={{ paddingTop: 16 }}>Estimated from its ingredients. Compound amounts come from USDA where measured; the rest are estimated levels.</Tx> : null}

      {f.components?.length ? (
        <>
          <Section label="What’s in it" right="Per serving" />
          {f.components.map((c, i) => (
            <View key={c.name + i} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: i < f.components!.length - 1 ? 1 : 0, borderColor: C.line, gap: 12 }}>
              <View style={{ flex: 1 }}><Tx s="row">{c.name}</Tx><Tx s="caption" style={{ marginTop: 2 }}>{c.match ? `USDA · ${c.match}` : 'No USDA match'}</Tx></View>
              <Tx s="smallValue">~{c.grams} g</Tx>
            </View>
          ))}
        </>
      ) : null}

      <Section label="Key micros" right="% DV" />
      {key.map((k, j) => <MicroRow key={k.n} name={k.n} amount={f.micros[k.i] + (f.microsEstimated?.[k.i] ? ' · est.' : '')} pct={k.p} divider={j < 2} />)}
      <Pressable onPress={() => router.push(`/food/${f.id}/micros`)} style={{ alignItems: 'flex-end', paddingTop: 16 }}><Tx s="label" style={{ color: C.ink }}>View all →</Tx></Pressable>

      <Section label="Food data" />
      {f.origin === 'custom' ? (
        <>
          <Row title="Edit" caption={f.copiedFrom ? `Your copy of ${getFood(f.copiedFrom)?.title ?? 'a food'}` : 'Your custom food'} chevron onPress={() => router.push({ pathname: '/food/new', params: { edit: f.id } })} />
          {f.copiedFrom ? <Row title="Report an issue with the original" caption="So it gets fixed for everyone" chevron onPress={() => useSheets.getState().show('report', { foodId: f.copiedFrom })} /> : null}
          <Row title="Delete custom food" onPress={() => { useApp.getState().deleteCustomFood(f.id); router.back(); }} divider={false} />
        </>
      ) : (
        <>
          <Row title="Edit a copy" caption="Fix outdated or wrong data in your own version" chevron onPress={() => router.push({ pathname: '/food/new', params: { from: f.id } })} />
          <Row title="Report an issue" caption="Tell us what’s wrong with this food’s data" chevron onPress={() => useSheets.getState().show('report', { foodId: f.id })} divider={false} />
        </>
      )}
    </Screen>
  );
}
