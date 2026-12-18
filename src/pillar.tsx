import React from 'react';
import { View, Pressable, ScrollView, Text } from 'react-native';

// Ingredient names arrive lowercase from labels; show them in sentence case
const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
import { router } from 'expo-router';
import { Flag, Level, PILLARS, PILLAR_NAME, PILLAR_SHORT, Pillar, getFood } from './data/foods';
import { getCompound } from './data/compounds';
import { Section, Tx, Ring, Chevron, Button } from './ui';
import { C } from './theme';

type Key = Pillar | 'Safety';
const LEVEL_W: Record<Level, number> = { High: 1, Moderate: 0.66, Low: 0.33, None: 0 };

export function PillarTabs({ active, onTab }: { active: Key; onTab: (k: Key) => void }) {
  const keys: Key[] = [...PILLARS, 'Safety'];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -24 }} contentContainerStyle={{ paddingHorizontal: 24, gap: 18 }}>
      {keys.map((k) => (
        <Pressable key={k} onPress={() => onTab(k)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: k === active ? C.ink : 'transparent' }}>
          <Tx s="label" style={{ color: k === active ? C.ink : C.muted }}>{PILLAR_SHORT[k]}</Tx>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export function ScoreHero({ value, label }: { value: number | null; label: string }) {
  return (
    <View style={{ alignItems: 'center', paddingTop: 24 }}>
      <Ring size={172} value={value ?? 0} stroke={2}>
        <Tx s="display">{value ?? '—'}</Tx>
        <Tx s="caption">Score / 100</Tx>
      </Ring>
      <Tx s="label" style={{ color: C.ink, marginTop: 14 }}>{label}</Tx>
    </View>
  );
}

export function CompoundRows({ rows, foodName, foodId, sources }: { rows: [string, Level][]; foodName: string; foodId?: string; sources?: Record<string, string> }) {
  return (
    <>
      <Section label="Composition" right="Level" />
      {rows.map(([name, lvl], i) => {
        const c = getCompound(name); const info = foodId ? getFood(foodId)?.compoundInfo?.[name] : undefined;
        return (
          <Pressable key={name} onPress={() => router.push({ pathname: '/compound/[name]', params: { name, food: foodId ?? '', level: lvl } })} style={{ paddingVertical: 18, borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Tx s="row">{name}</Tx>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx s="rowValue" style={{ color: lvl === 'None' ? C.muted : C.ink }}>{lvl}</Tx><Chevron /></View>
            </View>
            <View style={{ height: 2, marginTop: 10, backgroundColor: C.track }}><View style={{ height: 2, width: `${LEVEL_W[lvl] * 100}%`, backgroundColor: C.accent }} /></View>
            {info?.amount ? (
              <Tx s="caption" style={{ marginTop: 10 }}>Amount · <Text style={{ textTransform: 'none' }}>{info.amount}</Text> · USDA</Tx>
            ) : info?.source === 'AI' ? (
              <Tx s="caption" style={{ marginTop: 10 }}>Estimated level</Tx>
            ) : lvl !== 'None' && !(foodId && getFood(foodId)?.analyzedAt) ? (
              <Tx s="caption" style={{ marginTop: 10 }}>Est. amount · <Text style={{ textTransform: 'none' }}>[X–Y] {c?.unit ?? 'mg'}</Text></Tx>
            ) : null}
            {info?.from?.length && !sources?.[name] ? <Tx s="caption" style={{ marginTop: 4 }}>From {info.from.join(', ')}</Tx> : null}
            {sources?.[name] ? <Tx s="caption" style={{ marginTop: 4 }}>From {sources[name]}</Tx> : null}
            <Tx s="desc" style={{ marginTop: 8 }}>{lvl === 'None' ? `None in ${foodName.toLowerCase()}.` : c?.what}</Tx>
          </Pressable>
        );
      })}
    </>
  );
}

export function SafetyBody({ flags, ok }: { flags: Flag[]; ok: string[] }) {
  return (
    <>
      <Section label="What it is" />
      <Tx s="body" style={{ paddingTop: 16 }}>Each ingredient, additive and preservative is rated on its own evidence from FDA and EFSA reviews and human studies. Being processed doesn’t lower a score; only ingredients with evidence of harm do.</Tx>
      <Section label="Flagged" right={flags.length ? `${flags.length} ingredient${flags.length > 1 ? 's' : ''}` : 'None'} />
      {flags.length === 0 ? <Tx s="desc" style={{ paddingTop: 16 }}>Nothing in this food has evidence of concern or mixed evidence.</Tx> : flags.map((fl) => (
        <View key={fl.name + fl.where} style={{ paddingTop: 18 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: fl.status === 'Evidence of concern' ? C.accent : C.muted }} /><Tx s="caption">{fl.status}</Tx></View>
          <Tx s="rowValue" style={{ marginTop: 6 }}>{cap(fl.name)}</Tx>
          <Tx s="caption" style={{ marginTop: 4 }}>{fl.where}</Tx>
          <Tx s="desc" style={{ marginTop: 8 }}>{fl.note}</Tx>
        </View>
      ))}
      <Section label="No concern" right={`${ok.length} ingredient${ok.length === 1 ? '' : 's'}`} />
      {ok.map((o) => <View key={o} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 14 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.ink }} /><Tx s="row">{cap(o)}</Tx></View>)}
      <Section label="Rating scale" />
      <View style={{ flexDirection: 'row', gap: 16, paddingTop: 16 }}>{['No concern', 'Mixed evidence', 'Evidence of concern'].map((s) => <Tx key={s} s="caption">● {s}</Tx>)}</View>
      <Button label="How ratings work →" onPress={() => router.push('/methods')} />
    </>
  );
}

export const keyName = (k: Key) => PILLAR_NAME[k];
