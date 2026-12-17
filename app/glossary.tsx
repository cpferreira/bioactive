import React from 'react';
import { router } from 'expo-router';
import { COMPOUNDS } from '../src/data/compounds';
import { Screen, Title, Section, Row } from '../src/ui';

export default function Glossary() {
  const list = [...COMPOUNDS].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <Screen back="Profile">
      <Title sub={`${list.length} compounds`}>Glossary</Title>
      <Section label="Compounds" right="Evidence" />
      {list.map((c, i) => <Row key={c.name} title={c.name} value={c.strength} chevron onPress={() => router.push({ pathname: '/compound/[name]', params: { name: c.name } })} divider={i < list.length - 1} />)}
    </Screen>
  );
}
