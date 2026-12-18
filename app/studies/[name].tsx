import React, { useEffect, useState } from 'react';
import { View, Pressable, Linking, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Screen, Section, Tx, Button } from '../../src/ui';
import { C } from '../../src/theme';
import { searchPubMed, sortStudies, Study } from '../../supabase/functions/_shared/studies';

const URL_ = process.env.EXPO_PUBLIC_SUPABASE_URL; const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const cache: Record<string, Study[]> = {};

export function Dots({ n }: { n: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[0, 1, 2, 3].map((i) => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, borderWidth: 1, borderColor: C.accent, backgroundColor: i < n ? C.accent : 'transparent' }} />)}
    </View>
  );
}
const LEGEND: [number, string][] = [[4, 'Human trials'], [3, 'Observational'], [2, 'Animal studies'], [1, 'Cell studies']];

async function load(compound: string, pillar?: string): Promise<Study[]> {
  if (URL_ && ANON) {
    try {
      const r = await fetch(`${URL_}/functions/v1/studies`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ANON}`, apikey: ANON }, body: JSON.stringify({ compound, pillar }) });
      const j = await r.json();
      if (r.ok && Array.isArray(j.studies)) return j.studies;
    } catch { /* fall back to PubMed directly */ }
  }
  return sortStudies(await searchPubMed(compound, pillar, fetch as any));
}

export default function Studies() {
  const { name, pillar } = useLocalSearchParams<{ name: string; pillar?: string }>();
  const key = `${name}:${pillar ?? ''}`;
  const [studies, setStudies] = useState<Study[] | null>(cache[key] ?? null);
  const [err, setErr] = useState(false);
  const run = () => { setErr(false); setStudies(null); load(name!, pillar || undefined).then((s) => { cache[key] = s; setStudies(s); }).catch(() => setErr(true)); };
  useEffect(() => { if (!cache[key]) run(); }, [key]);
  return (
    <Screen back>
      <View style={{ paddingTop: 4 }}><Tx s="title">Studies</Tx><Tx s="label" style={{ marginTop: 12 }}>Research behind this score</Tx></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 24, rowGap: 8 }}>
        {LEGEND.map(([n, l]) => (
          <View key={l} style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 10 }}><Dots n={n} /><Tx s="caption">{l}</Tx></View>
        ))}
      </View>
      <Section label="Sorted by strength" right="Type" />
      {err ? (<><Tx s="desc" style={{ paddingTop: 16 }}>Couldn’t reach PubMed. Check your connection and try again.</Tx><Button label="Try again" onPress={run} /></>) : null}
      {!err && !studies ? <ActivityIndicator color={C.muted} style={{ marginTop: 24 }} /> : null}
      {studies && !studies.length ? <Tx s="desc" style={{ paddingTop: 16 }}>No studies found for {name?.toLowerCase()} yet.</Tx> : null}
      {studies?.map((s, i) => (
        <Pressable key={s.pmid} onPress={() => Linking.openURL(s.url)} style={{ paddingVertical: 20, borderBottomWidth: i < studies.length - 1 ? 1 : 0, borderColor: C.line }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Dots n={s.strength} /><Tx s="caption" style={{ color: C.ink }}>{s.type}</Tx></View>
          <Tx s="row" style={{ fontSize: 19, lineHeight: 26, marginTop: 10 }}>{s.title}</Tx>
          <Tx s="caption" style={{ marginTop: 8 }}>{[s.authors, s.journal, s.year, s.n ? `n = ${s.n.toLocaleString('en-US')}` : ''].filter(Boolean).join(' · ')}</Tx>
          {s.summary ? <Tx s="desc" style={{ marginTop: 10 }}>{s.summary}</Tx> : null}
        </Pressable>
      ))}
      {studies?.length ? <Tx s="desc" style={{ marginTop: 24 }}>From PubMed. Tap a study to read it.</Tx> : null}
    </Screen>
  );
}
