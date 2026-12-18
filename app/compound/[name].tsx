import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { getCompound } from '../../src/data/compounds';
import { getFood, Level } from '../../src/data/foods';
import { estimateAmount, Confidence } from '../../src/estimate';
import { scoreCompounds, HIGH, REF } from '../../src/scoring';
import { Screen, Section, Tx, Button, Bar } from '../../src/ui';
import { C } from '../../src/theme';

const W: Record<Level, number> = { High: 1, Moderate: 0.66, Low: 0.33, None: 0 };
const CONF: Record<Confidence, string> = { Measured: 'Measured', Estimated: 'Estimated', None: 'Not a source', Unknown: 'Level only' };

export default function CompoundPage() {
  const { name, food, level, pillar } = useLocalSearchParams<{ name: string; food?: string; level?: Level; pillar?: string }>();
  const c = getCompound(name!); const f = food ? getFood(food) : undefined; const lvl = (level || '') as Level;
  const e = f && lvl ? estimateAmount(f, name!, lvl) : null;
  const sc = f ? scoreCompounds(f)[name!] : undefined;
  return (
    <Screen back right={f ? f.title.split(',')[0] : 'Glossary'}>
      <View style={{ paddingTop: 4 }}><Tx s="title">{name}</Tx></View>
      <Section label="What it is" />
      <Tx s="body" style={{ paddingTop: 16 }}>{c?.what ?? 'Description coming soon.'}</Tx>
      {lvl ? (
        <>
          <Section label="Level" />
          <Tx s="value" style={{ paddingTop: 12 }}>{lvl}</Tx>
          <Bar pct={W[lvl]} style={{ marginTop: 14 }} />
          <Tx s="desc" style={{ marginTop: 14 }}>{sc?.fromAmount && REF[name!] ? `Based on the amount in one serving compared with ${REF[name!].label} a day. High is ${HIGH[name!].label} or more per serving, Moderate is at least half of that, and Low is anything less.` : 'Based on the food’s ingredients, since there isn’t amount data for this compound.'}</Tx>
        </>
      ) : null}
      {e ? (
        <>
          <Section label="Amount in this serving" />
          <Tx s="value" style={{ paddingTop: 12 }}>{e.amount}</Tx>
          {f?.serving ? <Tx s="desc" style={{ marginTop: 6 }}>Per serving · {f.serving}</Tx> : null}
          <Section label="Data confidence" />
          <Tx s="value" style={{ paddingTop: 12 }}>{CONF[e.confidence]}</Tx>
          <Tx s="desc" style={{ marginTop: 10 }}>{e.method}</Tx>
          {e.parts.length ? (
            <View style={{ marginTop: 16 }}>
              {e.parts.map((p) => <Tx key={p} s="caption" style={{ marginTop: 6, color: C.ink }}>{p.replace(/µg/g, 'mcg')}</Tx>)}
            </View>
          ) : null}
        </>
      ) : null}
      <Section label="Evidence" />
      <Tx s="value" style={{ paddingTop: 12 }}>{c?.strength ?? 'Early'}</Tx>
      <Tx s="caption" style={{ marginTop: 6 }}>Best study type · {c?.study ?? 'Cell'}</Tx>
      <Button label="View studies →" onPress={() => router.push({ pathname: '/studies/[name]', params: { name: name!, pillar: pillar ?? '' } })} />
    </Screen>
  );
}
