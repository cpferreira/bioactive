import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { getCompound } from '../../src/data/compounds';
import { getFood, Level } from '../../src/data/foods';
import { Screen, Section, Tx, Button } from '../../src/ui';
import { C } from '../../src/theme';

const W: Record<Level, number> = { High: 1, Moderate: 0.66, Low: 0.33, None: 0 };

export default function CompoundPage() {
  const { name, food, level } = useLocalSearchParams<{ name: string; food?: string; level?: Level }>();
  const c = getCompound(name!); const f = food ? getFood(food) : undefined; const info = f?.compoundInfo?.[name!]; const lvl = (level || '') as Level;
  return (
    <Screen back right={f ? f.title.split(',')[0] : 'Glossary'}>
      <View style={{ paddingTop: 4 }}><Tx s="title">{name}</Tx></View>
      <Section label="What it is" />
      <Tx s="body" style={{ paddingTop: 16 }}>{c?.what ?? 'Description coming soon.'}</Tx>
      {lvl ? (
        <>
          <Section label="Level" />
          <Tx s="value" style={{ paddingTop: 12 }}>{lvl}</Tx>
          <View style={{ height: 2, marginTop: 10, backgroundColor: C.track }}><View style={{ height: 2, width: `${W[lvl] * 100}%`, backgroundColor: C.accent }} /></View>
          <Tx s="desc" style={{ marginTop: 10 }}>Ranked against other foods, per serving</Tx>
          <Section label="Amount in this serving" />
          <Tx s="rowValue" style={{ paddingTop: 12 }}>{info?.amount ?? (info?.source === 'AI' ? 'Not measured' : lvl === 'None' ? `0 ${c?.unit ?? 'mg'}` : `[X–Y] ${c?.unit ?? 'mg'}`)}</Tx>
          {info?.from?.length ? <Tx s="desc" style={{ marginTop: 6 }}>From {info.from.join(', ')}</Tx> : null}
          <Section label="Data confidence" />
          <Tx s="desc" style={{ paddingTop: 12 }}>{info?.source === 'USDA' ? 'Summed from USDA FoodData Central values for this food’s ingredients, scaled to one serving. Not measured in this exact product.' : info?.source === 'AI' ? 'USDA doesn’t measure this compound. The level is an AI estimate from the food’s ingredients and typical published values.' : 'Estimated from published values for similar foods, not measured in this product.'}</Tx>
        </>
      ) : null}
      <Section label="Reference amount" />
      <Tx s="rowValue" style={{ paddingTop: 12 }}>{c?.reference ?? 'None yet'}</Tx>
      <Section label="Evidence" />
      <Tx s="value" style={{ paddingTop: 12 }}>{c?.strength ?? 'Early'}</Tx>
      <Tx s="caption" style={{ marginTop: 6 }}>Best study type · {c?.study ?? 'Cell'}</Tx>
      <Button label="View studies →" onPress={() => router.push({ pathname: '/studies/[name]', params: { name: name! } })} />
    </Screen>
  );
}
