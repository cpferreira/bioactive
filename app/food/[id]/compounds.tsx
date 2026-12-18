import React, { useMemo, useState } from 'react';
import { View, Pressable, Linking, TextInput } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { getFood } from '../../../src/data/foods';
import { allCompounds, CompoundLine } from '../../../src/compounddb';
import { componentsOf, fmtNum } from '../../../src/estimate';
import { Screen, Section, Tx, Collapser } from '../../../src/ui';
import { smart } from '../../../src/motion';
import { C, F } from '../../../src/theme';

// Every compound measured in this food's ingredients, per serving, grouped by class
const amt = (mg: number) => (mg >= 1 ? `${fmtNum(mg, 'mg').replace(/\B(?=(\d{3})+(?!\d))/g, ',')} mg` : `${fmtNum(mg * 1000, 'µg')} mcg`);

export default function AllCompounds() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const f = getFood(id!)!;
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const { groups, sources, total } = useMemo(() => {
    const merged: Record<string, CompoundLine & { from: string[] }> = {};
    const src = new Set<string>();
    for (const c of componentsOf(f)) {
      for (const l of allCompounds(c.name, c.grams)) {
        src.add(`${l.source}: ${l.food}`);
        const k = l.name.toLowerCase();
        if (merged[k]) { merged[k].mg += l.mg; merged[k].min += l.min; merged[k].max += l.max; merged[k].n += l.n; merged[k].from.push(c.name); }
        else merged[k] = { ...l, from: [c.name] };
      }
    }
    // Carotenoids, omega-3s etc. measured by USDA for this food
    for (const [name, i] of Object.entries(f.compoundInfo ?? {})) if (i.source === 'USDA' && i.amount) merged[name.toLowerCase()] = { name, cls: 'Measured by USDA', mg: 0, min: 0, max: 0, n: 0, source: 'USDA FoodData Central', food: (i.from ?? []).join(', '), from: i.from ?? [], label: i.amount } as any;
    const g: Record<string, (CompoundLine & { from: string[]; label?: string })[]> = {};
    Object.values(merged).forEach((l) => (g[l.cls] = g[l.cls] || []).push(l));
    Object.values(g).forEach((arr) => arr.sort((a, b) => b.mg - a.mg));
    return { groups: Object.entries(g).sort((a, b) => b[1].reduce((s, x) => s + x.mg, 0) - a[1].reduce((s, x) => s + x.mg, 0)), sources: [...src], total: Object.keys(merged).length };
  }, [f.id]);
  const ql = q.trim().toLowerCase();
  return (
    <Screen back right={f.title.split(',')[0]}>
      <View style={{ paddingTop: 4 }}><Tx s="title">Compounds</Tx><Tx s="label" style={{ marginTop: 8 }}>{total} measured · per serving · {f.serving}</Tx></View>
      {total ? (
        <View style={{ marginTop: 24, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, height: 44, justifyContent: 'center' }}>
          <TextInput value={q} onChangeText={setQ} placeholder="Search compounds" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15 }} autoCorrect={false} />
        </View>
      ) : <Tx s="desc" style={{ marginTop: 24 }}>No measured compound data for this food’s ingredients yet. Phenol-Explorer and USDA cover plant foods; animal foods, sugars and drinks like water have little to list.</Tx>}
      {groups.map(([cls, rows]) => {
        const shown = rows.filter((r) => !ql || r.name.toLowerCase().includes(ql)); if (!shown.length) return null;
        const open = ql ? true : !closed[cls];
        const sum = rows.reduce((s, r) => s + r.mg, 0);
        return (
          <View key={cls}>
            <Collapser label={`${cls} · ${rows.length}`} right={sum ? amt(sum) : undefined} open={open} onToggle={() => { smart(); setClosed({ ...closed, [cls]: open }); }} />
            {open ? shown.map((r, i) => (
              <Pressable key={r.name} disabled={!r.pubmed?.length} onPress={() => Linking.openURL(`https://pubmed.ncbi.nlm.nih.gov/${r.pubmed![0]}/`)} style={{ paddingVertical: 14, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderColor: C.line }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                  <Tx s="row" style={{ flex: 1 }}>{r.name}</Tx>
                  <Tx s="smallValue">{(r as any).label ?? amt(r.mg)}</Tx>
                </View>
                <Tx s="caption" style={{ marginTop: 6 }}>
                  {[(r as any).label ? 'USDA' : r.max > r.min ? `Range ${amt(r.min)}–${amt(r.max)}` : '', r.n ? `${r.n} sample${r.n === 1 ? '' : 's'}` : '', r.from.length > 1 || componentsOf(f).length > 1 ? `From ${r.from.join(', ').toLowerCase()}` : ''].filter(Boolean).join(' · ').replace(/µg/g, 'mcg')}
                </Tx>
              </Pressable>
            )) : null}
          </View>
        );
      })}
      {sources.length ? (
        <>
          <Section label="Sources" />
          {sources.map((s) => <Tx key={s} s="desc" style={{ marginTop: 8 }}>{s}</Tx>)}
          <Tx s="desc" style={{ marginTop: 12 }}>Averages of published lab measurements, scaled to one serving. Tap a compound to open a study that measured it.</Tx>
        </>
      ) : null}
    </Screen>
  );
}
