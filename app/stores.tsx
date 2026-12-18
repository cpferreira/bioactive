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

// Nearby food stores from OpenStreetMap (Overpass API, no key). Public servers are often busy,
// so try several mirrors with a timeout each.
// Only the main OpenStreetMap-run server and a long-standing community mirror; your location is rounded to about 1 km before it's sent.
const MIRRORS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function fetchTimeout(url: string, init: RequestInit, ms: number) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...init, signal: c.signal }); } finally { clearTimeout(t); }
}
async function nearby(lat0: number, lon0: number): Promise<Store[]> {
  const lat = Math.round(lat0 * 100) / 100, lon = Math.round(lon0 * 100) / 100; // ~1 km precision is enough for a 4 km search
  const sel = `[shop~"^(supermarket|greengrocer|health_food|grocery|convenience)$"]`;
  const q = `[out:json][timeout:15];(node(around:4000,${lat},${lon})${sel};way(around:4000,${lat},${lon})${sel};);out center 80;`;
  let j: any = null;
  for (const m of MIRRORS) {
    try {
      const r = await fetchTimeout(`${m}?data=${encodeURIComponent(q)}`, { headers: { Accept: 'application/json', 'User-Agent': 'Bioactive/1.0 (nutrition app)' } }, 12000);
      if (!r.ok) continue;
      j = await r.json(); break;
    } catch { /* next mirror */ }
  }
  if (!j) throw new Error('overpass');
  return (j.elements || []).filter((e: any) => e.tags?.name && e.tags.shop !== 'convenience').map((e: any) => {
    const la = e.lat ?? e.center?.lat; const lo = e.lon ?? e.center?.lon; const t = e.tags;
    const kind = t.shop === 'health_food' || t.organic === 'only' ? 'Health food' : ASIAN.test(t.name) || /asian|chinese|korean|japanese/i.test(t.cuisine || '') ? 'Asian grocery' : 'Grocery';
    return { id: e.id, name: t.name, kind, lat: la, lon: lo, dist: haversine(lat0, lon0, la, lo) } as Store;
  }).sort((a: Store, b: Store) => a.dist - b.dist);
}
async function position() {
  const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
  if (last) return last.coords;
  const cur = await Promise.race([
    Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }),
    new Promise<null>((r) => setTimeout(() => r(null), 10000)),
  ]);
  if (!cur) throw new Error('location');
  return cur.coords;
}

export default function Stores() {
  const list = useApp((s) => s.list); const hasList = Object.values(list).some(Boolean);
  const [filter, setFilter] = useState<Filter>('All');
  const [stores, setStores] = useState<Store[] | null>(null);
  const [err, setErr] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const load = async () => {
    setErr(''); setStores(null);
    const { status } = await Location.requestForegroundPermissionsAsync().catch(() => ({ status: 'denied' as const }));
    if (status !== 'granted') { setErr('Location is off. Turn it on in Settings to see stores near you.'); return; }
    let c;
    try { c = await position(); setCoords(c); } catch { setErr('Couldn’t get your location. Check that Location Services is on, then try again.'); return; }
    try { setStores(await nearby(c.latitude, c.longitude)); }
    catch { setErr('The store map service is busy right now. You can search in Maps instead, or try again in a minute.'); }
  };
  useEffect(() => { load(); }, []);
  const shown = (stores || []).filter((s) => filter === 'All' || s.kind === filter).slice(0, 15);
  return (
    <Screen back="Shopping list">
      <Title sub="Within 2.5 miles">Stores nearby</Title>
      <View style={{ marginTop: 24 }}><Chips items={['All', 'Grocery', 'Asian grocery', 'Health food'] as Filter[]} value={filter} onChange={setFilter} /></View>
      <Section label="Closest first" right="Distance" />
      {err ? (
        <>
          <Tx s="desc" style={{ paddingTop: 16 }}>{err}</Tx>
          <Button label="Try again" onPress={load} />
          {coords ? <Button label="Search in Maps" onPress={() => Linking.openURL(`https://www.google.com/maps/search/${encodeURIComponent(filter === 'Asian grocery' ? 'asian grocery store' : filter === 'Health food' ? 'health food store' : 'grocery store')}/@${coords.latitude},${coords.longitude},14z`)} /> : null}
        </>
      ) : null}
      {!err && !stores ? <ActivityIndicator color={C.muted} style={{ marginTop: 24 }} /> : null}
      {stores && !shown.length ? <Tx s="desc" style={{ paddingTop: 16 }}>No {filter === 'All' ? 'stores' : filter.toLowerCase() + ' stores'} found nearby.</Tx> : null}
      {shown.map((s, i) => (
        <Pressable key={s.id} onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.lat},${s.lon}`)}`)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: i < shown.length - 1 ? 1 : 0, borderColor: C.line, gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Tx s="row">{s.name}</Tx>
            <Tx s="desc">{s.kind}{hasList && s.kind !== 'Health food' ? ' · Likely has your list items' : ''}</Tx>
          </View>
          <Tx s="smallValue">{s.dist.toFixed(1)} mi</Tx>
          <Chevron />
        </Pressable>
      ))}
      <Tx s="caption" style={{ marginTop: 24 }}>Store data © OpenStreetMap contributors</Tx>
    </Screen>
  );
}
