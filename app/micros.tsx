import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useApp, relLabel, fmtDate } from '../src/store';
import { totals, fmtMicro, microPct, emptyDay } from '../src/engine';
import { MICROS } from '../src/data/foods';
import { Screen, Section, Tx } from '../src/ui';
import { MicroRow } from './food/[id]/index';

export default function DayMicros() {
  const day = useApp((s) => s.day); const log = useApp((s) => s.days[day]) ?? emptyDay();
  const t = useMemo(() => totals(log), [log]);
  const row = (i: number, last: boolean) => <MicroRow key={i} name={MICROS[i]} amount={fmtMicro(i, t.micros[i])} pct={microPct(i, t.micros[i])} divider={!last} />;
  return (
    <Screen back right={relLabel(day) || fmtDate(day)}>
      <View style={{ paddingTop: 4 }}><Tx s="title">Micronutrients</Tx><Tx s="label" style={{ marginTop: 8 }}>{relLabel(day) || fmtDate(day)} · {t.count} foods logged</Tx></View>
      <Section label="Vitamins" right="% Daily value" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => row(i, i === 10))}
      <Section label="Minerals" right="% Daily value" />
      {[11, 12, 13, 14, 15, 16, 17, 18, 19].map((i) => row(i, i === 19))}
    </Screen>
  );
}
