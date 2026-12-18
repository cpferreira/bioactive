import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getFood, Pillar } from '../../../../src/data/foods';
import { Screen, Tx, Button } from '../../../../src/ui';
import { PillarTabs, ScoreHero, CompoundRows, SafetyBody, keyName } from '../../../../src/pillar';

export default function FoodPillar() {
  const { id, p } = useLocalSearchParams<{ id: string; p: string }>();
  const f = getFood(id!)!; const k = p as Pillar | 'Safety';
  const name = f.title.split(',')[0].split(' (')[0];
  return (
    <Screen back right={name}>
      <PillarTabs active={k} onTab={(n) => router.setParams({ p: n })} />
      <ScoreHero value={k === 'Safety' ? (f.safety >= 0 ? f.safety : null) : f.pts[k]} label={keyName(k)} />
      {k === 'Safety' ? <SafetyBody flags={f.flags} ok={f.ok} /> : (
        <>
          {f.compounds[k] ? <CompoundRows rows={f.compounds[k]} foodName={name} foodId={f.id} pillar={k} /> : <Tx s="desc" style={{ paddingTop: 24 }}>Compounds aren’t estimated for this food yet.</Tx>}
          <Button label="How scores work →" onPress={() => router.push('/methods')} />
        </>
      )}
    </Screen>
  );
}
