import React from 'react';
import { View, Pressable, Linking } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getCompound } from '../../src/data/compounds';
import { Screen, Section, Tx, Chevron } from '../../src/ui';
import { C } from '../../src/theme';

const LEVELS: [string, string][] = [
  ['Strong', 'Repeated randomized trials in people'],
  ['Moderate', 'Some human trials, or consistent observational studies'],
  ['Early', 'Animal or cell studies only so far'],
];

export default function Studies() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const c = getCompound(name!);
  const q = encodeURIComponent(`${name} health`);
  const links: [string, string, string][] = [
    ['Human trials on PubMed', 'Randomized controlled trials', `https://pubmed.ncbi.nlm.nih.gov/?term=${q}&filter=pubt.randomizedcontrolledtrial`],
    ['Reviews on PubMed', 'Systematic reviews and meta-analyses', `https://pubmed.ncbi.nlm.nih.gov/?term=${q}&filter=pubt.systematicreview&filter=pubt.meta-analysis`],
    ['Google Scholar', 'All research', `https://scholar.google.com/scholar?q=${q}`],
  ];
  return (
    <Screen back right={name}>
      <View style={{ paddingTop: 4 }}><Tx s="title">Studies</Tx><Tx s="label" style={{ marginTop: 8 }}>{name}</Tx></View>
      <Section label="Evidence" />
      <Tx s="value" style={{ paddingTop: 12 }}>{c?.strength ?? 'Early'}</Tx>
      <Tx s="caption" style={{ marginTop: 6 }}>Best study type · {c?.study ?? 'Cell'}</Tx>
      <Section label="What the levels mean" />
      {LEVELS.map(([l, d], i) => (
        <View key={l} style={{ paddingVertical: 14, borderBottomWidth: i < LEVELS.length - 1 ? 1 : 0, borderColor: C.line, flexDirection: 'row', gap: 12 }}>
          <Tx s="row" style={{ width: 90, color: l === c?.strength ? C.ink : C.muted }}>{l}</Tx>
          <Tx s="desc" style={{ flex: 1 }}>{d}</Tx>
        </View>
      ))}
      <Section label="Read the research" />
      {links.map(([t, cap, url], i) => (
        <Pressable key={t} onPress={() => Linking.openURL(url)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: i < links.length - 1 ? 1 : 0, borderColor: C.line }}>
          <View style={{ flex: 1 }}><Tx s="row">{t}</Tx><Tx s="desc">{cap}</Tx></View><Chevron />
        </Pressable>
      ))}
    </Screen>
  );
}
