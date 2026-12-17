import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getFood, MICROS, microNum } from '../../../src/data/foods';
import { microPct } from '../../../src/engine';
import { Screen, Section, Tx } from '../../../src/ui';
import { MicroRow } from './index';

export default function FoodMicros() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f = getFood(id!)!;
  const nums = microNum(f);
  const row = (i: number, last: boolean) => <MicroRow key={i} name={MICROS[i]} amount={f.micros[i] + (f.microsEstimated?.[i] ? ' · est.' : '')} pct={microPct(i, nums[i])} divider={!last} />;
  return (
    <Screen back right={f.title.split(',')[0]}>
      <View style={{ paddingTop: 4 }}><Tx s="title">Micronutrients</Tx><Tx s="label" style={{ marginTop: 8 }}>{f.title} · {f.serving}</Tx></View>
      <Section label="Vitamins" right="% Daily value" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => row(i, i === 10))}
      <Section label="Minerals" right="% Daily value" />
      {[11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => row(i, i === 19))}
      {f.microsEstimated?.some(Boolean) ? <Tx s="desc" style={{ marginTop: 24 }}>“est.” means the label doesn’t list it, so it’s estimated from the food’s ingredients using USDA data.</Tx> : null}
    </Screen>
  );
}
