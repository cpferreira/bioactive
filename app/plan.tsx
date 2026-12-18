import React, { useMemo, useState } from 'react';
import { View, Pressable } from 'react-native';
import { smart } from '../src/motion';
import { router } from 'expo-router';
import { useApp, relLabel, fmtDate } from '../src/store';
import { gaps, fmtGap, foodsFor, Gap } from '../src/engine';
import { planBasis } from '../src/basis';
import { DayStrip } from './log';
import { getFood, microNum, PRODUCT_IDS } from '../src/data/foods';
import { Screen, Title, Section, Tx, Chevron, Bar, PlusCheck, Row, DaySwap, Info } from '../src/ui';
import { useSheets } from '../src/sheets';
import { S } from '../src/theme';
import { C } from '../src/theme';

// "Closes" only when one serving covers what's left; otherwise "Contains".
function verb(g: Gap, foodId: string) {
  const f = getFood(foodId)!; const left = Math.max(0, g.target - g.have);
  const v = g.kind === 'micro' ? microNum(f)[g.index!] : g.kind === 'fiber' ? f.fiber : f.pts[g.key as keyof typeof f.pts];
  return v >= left ? 'Closes' : 'Contains';
}

function GapRow({ g, last }: { g: Gap; last: boolean }) {
  const [open, setOpen] = useState(false);
  const { sub, go } = fmtGap(g);
  const foods = open ? foodsFor(g) : [];
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderColor: C.line }}>
      <Pressable onPress={() => { smart(); setOpen(!open); }} style={{ paddingVertical: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}><Tx s="row">{g.label}</Tx><Tx s="caption" style={{ marginTop: 4, textTransform: 'none' }}>{sub}</Tx></View>
          <View style={{ alignItems: 'flex-end', marginRight: 12 }}><Tx s="smallValue">{go}</Tx><Tx s="caption" style={{ marginTop: 2 }}>to go</Tx></View>
          <Chevron dir={open ? 'up' : 'down'} />
        </View>
        <Bar pct={g.pct} style={{ marginTop: 12 }} />
      </Pressable>
      {open ? (
        <View style={{ paddingTop: 8, paddingBottom: 12 }}>
          <Tx s="caption">High in {g.label.toLowerCase()}</Tx>
          {foods.map(({ food, caption }, i) => (
            <Pressable key={food.id} onPress={() => router.push(`/product/${food.id}`)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: i < foods.length - 1 ? 1 : 0, borderColor: C.line }}>
              <View style={{ flex: 1 }}><Tx s="row">{food.title}</Tx><Tx s="desc">{verb(g, food.id)} {caption.replace(/^\+/, '')}</Tx></View>
              <Chevron />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export default function Plan() {
  const day = useApp((s) => s.day); const days = useApp((s) => s.days);
  const targets = useApp((s) => s.targets); const list = useApp((s) => s.list);
  const basis = useMemo(() => planBasis(days, day, targets.kcal), [days, day, targets.kcal]);
  const gs = useMemo(() => gaps(basis.t, targets, 5), [basis, targets]);
  const listCount = Object.values(list).filter(Boolean).length;
  return (
    <Screen>
      <View style={{ paddingTop: 8 }}><Tx s="title">Plan</Tx></View>
      <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: -S.pad, marginTop: 24 }} />
      <DayStrip />
      <DaySwap day={day}>
      <View style={{ paddingTop: S.sectionGap }}>
        <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: -S.pad }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 12, paddingBottom: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Tx s="label">Gaps</Tx><Info onPress={() => useSheets.getState().show('gapsInfo')} /></View>
          <Tx s="label">To go</Tx>
        </View>
      </View>
      {gs.length ? gs.map((g, i) => <GapRow key={g.key} g={g} last={i === gs.length - 1} />) : <Tx s="desc" style={{ paddingTop: 16 }}>No gaps. Everything is at target.</Tx>}

      <Section label="Foods to eat" right="Add to list" />
      {PRODUCT_IDS.map((id, i) => {
        const f = getFood(id)!;
        return (
          <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: i < PRODUCT_IDS.length - 1 ? 1 : 0, borderColor: C.line }}>
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/product/${id}`)}><Tx s="row">{f.title}</Tx><Tx s="desc">{f.serving}</Tx></Pressable>
            <Pressable hitSlop={8} onPress={() => useApp.getState().toggleList(id)}><PlusCheck checked={!!list[id]} size={32} /></Pressable>
          </View>
        );
      })}

      <Section label="Meal ideas" />
      <Row title="Teriyaki salmon with broccoli" caption="Heart · Inflammation · Eyes" chevron onPress={() => router.push('/meal/teriyaki-salmon')} divider={false} />

      <Section label="Shopping list" />
      <Row title="Your list" caption={listCount ? `${listCount} item${listCount > 1 ? 's' : ''}` : 'Empty'} chevron onPress={() => router.push('/shop')} divider={false} />
      </DaySwap>
    </Screen>
  );
}
