import React, { useEffect, useState } from 'react';
import { View, Pressable, Linking, ActivityIndicator } from 'react-native';
import * as Location from 'expo-location';
import { useApp } from '../src/store';
import { Screen, Title, Section, Tx, Chips, Chevron, Button } from '../src/ui';
import { C } from '../src/theme';

type Store = { id: number; name: string; kind: 'Grocery' | 'Asian grocery' | 'Health food'; lat: number; lon: number; dist: number };
type Filter = 'All' | 'Grocery' | 'Asian grocery' | 'Health food';
const ASIAN = /(h ?mart|99 ranch|asian|oriental|chinese|korean|japanese|vietnam|thai|filipino|seafood city|mitsuwa|hong kong|great wall|kam man|patel|india)/i;

const haversine = (a: number, b: number, c: number, d: number) => {
  const r = (x: number) => (x * Math.PI) / 180; const R = 3958.8;
  const h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

// Nearby food stores from OpenStreetMap (Overpass API, no key needed).
async function nearby(lat: number, lon: number): Promise<Store[]> {
  const q = `[out:json][timeout:20];(node(around:4000,${lat},${lon})[shop~"^(supermarket|greengrocer|health_food|grocery)$"];way(around:4000,${lat},${lon})[shop~"^(supermarket|greengrocer|health_food|grocery)$"];);out center 60;`;
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  const j = await r.json();
  return (j.elements || []).filter((e: any) => e.tags?.name).map((e: any) => {
    const la = e.lat ?? e.center?.lat; const lo = e.lon ?? e.center?.lon; const t = e.tags;
    const kind = t.shop === 'health_food' || t.organic === 'only' ? 'Health food' : ASIAN.test(t.name) || /asian|chinese|korean|japanese/i.test(t.cuisine || '') ? 'Asian grocery' : 'Grocery';
    return { id: e.id, name: t.name, kind, lat: la, lon: lo, dist: haversine(lat, lon, la, lo) } as Store;
  }).sort((a: Store, b: Store) => a.dist - b.dist);
}

export default function Stores() {
  const list = useApp((s) => s.list); const hasList = Object.values(list).some(Boolean);
  const [filter, setFilter] = useState<Filter>('All');
  const [stores, setStores] = useState<Store[] | null>(null);
  const [err, setErr] = useState('');
  const load = async () => {
    setErr(''); setStores(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { setErr('Location is off. Turn it on to see stores near you.'); return; }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setStores(await nearby(pos.coords.latitude, pos.coords.longitude));
    } catch { setErr('Couldn’t load stores right now.'); }
  };
  useEffect(() => { load(); }, []);
  const shown = (stores || []).filter((s) => filter === 'All' || s.kind === filter).slice(0, 15);
  return (
    <Screen back="Shopping list">
      <Title sub="Within 2.5 miles">Stores nearby</Title>
      <View style={{ marginTop: 24 }}><Chips items={['All', 'Grocery', 'Asian grocery', 'Health food'] as Filter[]} value={filter} onChange={setFilter} /></View>
      <Section label="Closest first" right="Distance" />
      {err ? <><Tx s="desc" style={{ paddingTop: 16 }}>{err}</Tx><Button label="Try again" onPress={load} /></> : null}
      {!err && !stores ? <ActivityIndicator color={C.muted} style={{ marginTop: 24 }} /> : null}
      {stores && !shown.length ? <Tx s="desc" style={{ paddingTop: 16 }}>No {filter === 'All' ? 'stores' : filter.toLowerCase() + ' stores'} found nearby.</Tx> : null}
      {shown.map((s, i) => (
        <Pressable key={s.id} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.name)}&query_place_id=&center=${s.lat},${s.lon}`)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderColor: C.line, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Tx s="row">{s.name}</Tx>
            <Tx s="desc">{s.kind}{hasList && s.kind !== 'Health food' ? ' · Likely has your list items' : ''}</Tx>
          </View>
          <Tx s="smallValue">{s.dist.toFixed(1)} mi</Tx>
          <Chevron />
        </Pressable>
      ))}
      <Tx s="caption" style={{ marginTop: 24, textTransform: 'none' }}>Store data © OpenStreetMap contributors</Tx>
    </Screen>
  );
}
