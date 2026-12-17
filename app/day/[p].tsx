import React, { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp, relLabel, fmtDate } from '../../src/store';
import { totals, emptyDay } from '../../src/engine';
import { getFood, Level, Pillar, Flag } from '../../src/data/foods';
import { Screen, Section, Row, Tx } from '../../src/ui';
import { PillarTabs, ScoreHero, CompoundRows, SafetyBody, keyName } from '../../src/pillar';

const RANK: Record<Level, number> = { High: 3, Moderate: 2, Low: 1, None: 0 };

export default function DayPillar() {
  const { p } = useLocalSearchParams<{ p: string }>(); const k = p as Pillar | 'Safety';
  const day = useApp((s) => s.day); const log = useApp((s) => s.days[day]) ?? emptyDay();
  const t = useMemo(() => totals(log), [log]);
  const foods = log.entries.map((e) => getFood(e.foodId)!).filter(Boolean);
  const label = relLabel(day) || fmtDate(day);
  let body: React.ReactNode;
  if (k === 'Safety') {
    const flags: Flag[] = []; const ok = new Set<string>();
    foods.forEach((f) => { f.flags.forEach((fl) => { if (!flags.some((x) => x.name === fl.name && x.where === fl.where)) flags.push(fl); }); f.ok.forEach((o) => ok.add(o)); });
    body = <SafetyBody flags={flags} ok={[...ok]} />;
  } else {
    const best: Record<string, Level> = {}; const src: Record<string, string[]> = {};
    foods.forEach((f) => (f.compounds[k] || []).forEach(([n, l]) => { if (RANK[l] > RANK[best[n] ?? 'None'] || !best[n]) best[n] = RANK[l] > RANK[best[n] ?? 'None'] ? l : (best[n] ?? l); if (l !== 'None') (src[n] = src[n] || []).push(f.title.split(',')[0]); }));
    const rows = Object.entries(best).sort((a, b) => RANK[b[1]] - RANK[a[1]]).slice(0, 4) as [string, Level][];
    const contrib = foods.map((f) => ({ f, v: f.pts[k] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
    body = (
      <>
        {rows.length ? <CompoundRows rows={rows} foodName="your foods" sources={Object.fromEntries(Object.entries(src).map(([n, l]) => [n, [...new Set(l)].join(', ')]))} /> : <Tx s="desc" style={{ paddingTop: 24 }}>Nothing logged for {label.toLowerCase()} yet. Pre-log a meal to see its effect here.</Tx>}
        {contrib.length ? <Section label="From your foods" right="Points" /> : null}
        {contrib.map(({ f, v }, i) => <Row key={f.id + i} title={f.log} value={String(v)} chevron onPress={() => router.push(`/food/${f.id}`)} divider={i < contrib.length - 1} />)}
      </>
    );
  }
  return (
    <Screen back right={label}>
      <PillarTabs active={k} onTab={(n) => router.setParams({ p: n })} />
      <ScoreHero value={k === 'Safety' ? t.safety : t.scores[k]} label={keyName(k)} />
      {body}
    </Screen>
  );
}
