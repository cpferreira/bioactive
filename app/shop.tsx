import React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useApp } from '../src/store';
import { getFood } from '../src/data/foods';
import { Screen, Title, Section, Tx, PlusCheck, Row } from '../src/ui';
import { C } from '../src/theme';

export default function Shop() {
  const list = useApp((s) => s.list);
  const ids = Object.keys(list).filter((k) => list[k]);
  return (
    <Screen back="Plan">
      <Title sub={ids.length ? `${ids.length} item${ids.length > 1 ? 's' : ''}` : 'Add foods from Plan'}>Shopping list</Title>
      <Section label="Items" />
      {ids.length ? ids.map((id, i) => {
        const f = getFood(id); if (!f) return null;
        return (
          <View key={id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: i < ids.length - 1 ? 1 : 0, borderColor: C.line }}>
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/product/${id}`)}><Tx s="row">{f.title}</Tx><Tx s="desc">{f.serving}</Tx></Pressable>
            <Pressable hitSlop={8} onPress={() => useApp.getState().toggleList(id)}><PlusCheck checked size={32} /></Pressable>
          </View>
        );
      }) : <Tx s="desc" style={{ paddingTop: 16 }}>Your list is empty. Tap + next to a food on Plan to add it.</Tx>}
      <Section label="Stores" />
      <Row title="Find stores near you" chevron onPress={() => router.push('/stores')} divider={false} />
    </Screen>
  );
}
