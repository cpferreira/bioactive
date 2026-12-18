import React, { useMemo } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp, relLabel, fmtDate } from '../../src/store';
import { totals, emptyDay } from '../../src/engine';
import { getFood, Level, Pillar, Flag } from '../../src/data/foods';
import { Screen, Section, Row, Tx } from '../../src/ui';
import { PillarTabs, ScoreHero, CompoundRows, SafetyBody, keyName } from '../../src/pillar';
import { RULES, dayLevel } from '../../src/scoring';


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
    const items = log.entries.map((e) => ({ food: getFood(e.foodId)!, servings: e.servings })).filter((d) => d.food);
    const order: Record<Level, number> = { High: 3, Moderate: 2, Low: 1, None: 0 };
    const rows = items.length ? RULES[k].map(([n]) => ({ n, ...dayLevel(items, n) })).sort((a, b) => order[b.level] - order[a.level] || b.frac - a.frac).slice(0, 4).map((r) => [r.n, r.level] as [string, Level]) : [];
    const contrib = foods.map((f) => ({ f, v: f.pts[k] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
    body = (
      <>
        {rows.length ? <CompoundRows rows={rows} foodName="your foods" pillar={k} day={items} /> : <Tx s="desc" style={{ paddingTop: 24 }}>Nothing logged for {label.toLowerCase()} yet. Pre-log a meal to see its effect here.</Tx>}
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
