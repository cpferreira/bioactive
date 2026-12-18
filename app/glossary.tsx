import React, { useState } from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { COMPOUNDS, Compound } from '../src/data/compounds';
import { LINKS } from '../src/scoring';
import { PILLARS, Pillar } from '../src/data/foods';
import { smart } from '../src/motion';
import { Screen, Title, Section, Tx } from '../src/ui';
import { C, S } from '../src/theme';

type Strength = Compound['strength'];
const ORDER: Strength[] = ['Strong', 'Moderate', 'Mixed', 'Early'];
const HEAD: Record<Strength, string> = { Strong: 'Strong evidence', Moderate: 'Moderate evidence', Mixed: 'Mixed evidence', Early: 'Early evidence' };
const AREA: Record<Pillar, string> = { Inflammation: 'Inflam.', Gut: 'Gut', Heart: 'Heart', Brain: 'Brain', Repair: 'Repair', Eyes: 'Eyes' };

// Evidence drawn as rings around the circle: three for strong, two for moderate,
// two dashed for mixed, one for early.
function Rings({ size, strength, color = C.accent }: { size: number; strength: Strength; color?: string }) {
  const n = strength === 'Strong' ? 3 : strength === 'Early' ? 1 : 2;
  const c = size / 2;
  return (
    <Svg width={size} height={size} style={{ position: 'absolute' }}>
      {Array.from({ length: n }).map((_, i) => (
        <Circle key={i} cx={c} cy={c} r={c - 1 - i * 5} stroke={i === 0 ? color : C.line} strokeWidth={1} fill="none"
          strokeDasharray={strength === 'Mixed' ? '3 4' : undefined} />
      ))}
    </Svg>
  );
}

function Bubble({ name, strength, size }: { name: string; strength: Strength; size: number }) {
  return (
    <Pressable onPress={() => router.push({ pathname: '/compound/[name]', params: { name } })}
      style={({ pressed }) => ({ width: size, height: size, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
      <Rings size={size} strength={strength} />
      <Tx s="body" style={{ fontSize: 12, lineHeight: 15, textAlign: 'center', paddingHorizontal: 13 }} numberOfLines={3}>{name}</Tx>
    </Pressable>
  );
}

export default function Glossary() {
  const [area, setArea] = useState<Pillar | null>(null);
  // Within an area, group by the evidence for that area; otherwise by each compound's overall evidence
  const items: { name: string; strength: Strength }[] = area
    ? LINKS[area].map(([name, tier]) => ({ name, strength: tier as Strength }))
    : COMPOUNDS.map((c) => ({ name: c.name, strength: c.strength }));
  const groups = ORDER.map((st) => [st, items.filter((i) => i.strength === st).sort((a, b) => a.name.localeCompare(b.name))] as const).filter(([, l]) => l.length);
  const W = 390 - S.pad * 2; const size = Math.floor(W / 3);
  const pick = (p: Pillar | null) => { smart(280); setArea(p); };
  return (
    <Screen back="Profile">
      <Title sub={area ? `${items.length} compounds for ${area === 'Eyes' ? 'eyes & skin' : area.toLowerCase()}` : `${COMPOUNDS.length} compounds`}>Glossary</Title>

      <Section label="Health area" right={area ? 'All →' : undefined} onRight={area ? () => pick(null) : undefined} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16 }}>
        {PILLARS.map((p) => {
          const on = p === area;
          return (
            <Pressable key={p} onPress={() => pick(on ? null : p)} hitSlop={4} style={{ alignItems: 'center', width: 50 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: on ? C.accent : C.line, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: on ? C.accent : C.line }} />
              </View>
              <Tx s="caption" style={{ marginTop: 6, color: on ? C.ink : C.muted }} numberOfLines={1}>{AREA[p]}</Tx>
            </Pressable>
          );
        })}
      </View>

      {groups.map(([st, list]) => (
        <View key={st}>
          <Section label={HEAD[st]} right={String(list.length)} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingTop: 16, rowGap: 4 }}>
            {list.map((c) => <Bubble key={c.name} name={c.name} strength={c.strength} size={size} />)}
          </View>
        </View>
      ))}

      <Section label="Reading the rings" />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16, paddingBottom: 24 }}>
        {ORDER.map((st) => (
          <View key={st} style={{ alignItems: 'center', width: 72 }}>
            <View style={{ width: 40, height: 40 }}><Rings size={40} strength={st} /></View>
            <Tx s="caption" style={{ marginTop: 6 }}>{st}</Tx>
          </View>
        ))}
      </View>
    </Screen>
  );
}
