import React, { useEffect, useMemo, useState } from 'react';
import { View, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, relLabel, fmtDate } from '../src/store';
import { useSheets } from '../src/sheets';
import { MEALS, Meal } from '../src/engine';
import { RECENT_IDS, FOODS, Food, getFood } from '../src/data/foods';

const BUNDLED_MEALS = ['salmon-bowl', 'overnight-oats', 'lentil-soup', 'tofu-stirfry'];
import { searchFoods, getFoodDetail, SearchHit, searchOFF, lookupOFF, OffHit } from '../src/usda';
import { Section, Tx, Chips, PlusCheck, Chevron } from '../src/ui';
import { C, F, S } from '../src/theme';
import { ScrollView } from 'react-native';

// + opens the amount / preparation sheet for that day; once added it shows a check (tap again to undo)
export function AddToggle({ foodId, dayK, onBeforeAdd, size = 32 }: { foodId: string; dayK?: string; onBeforeAdd?: () => Promise<void>; size?: number }) {
  const day = useApp((s) => dayK ?? s.day);
  const entry = useApp((s) => (s.days[day]?.entries ?? []).find((e) => e.foodId === foodId && e.isNew));
  return (
    <Pressable hitSlop={8} onPress={async () => {
      if (entry) { useApp.getState().removeEntry(entry.id, day); return; }
      if (onBeforeAdd) await onBeforeAdd();
      useSheets.getState().show('food', { foodId, day });
    }}>
      <PlusCheck checked={!!entry} size={size} />
    </Pressable>
  );
}

type Filter = 'All' | 'Recents' | 'Favorites' | 'Common' | 'Brands' | 'Custom';
const FILTERS: Filter[] = ['All', 'Recents', 'Favorites', 'Common', 'Brands', 'Custom'];
type Hit = { id: string; title: string; sub: string; kcal: number; ensure?: () => Promise<void> };

function Row({ h, logDay }: { h: Hit; logDay: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line, gap: 14 }}>
      <Pressable style={{ flex: 1 }} onPress={async () => { await h.ensure?.(); router.push(`/food/${h.id}`); }}>
        <Tx s="row" numberOfLines={1}>{h.title}</Tx>
        {h.sub ? <Tx s="desc" numberOfLines={1}>{h.sub}</Tx> : null}
      </Pressable>
      <Tx s="rowValue">{h.kcal}</Tx>
      <AddToggle foodId={h.id} dayK={logDay} onBeforeAdd={h.ensure} />
    </View>
  );
}
const localHit = (f: Food): Hit => ({ id: f.id, title: f.title, sub: [f.recipe ? 'Recipe' : f.origin === 'custom' ? 'Custom' : f.brand !== 'Typical product' ? f.brand : '', f.serving].filter(Boolean).join(' · '), kcal: f.kcal });

export default function Search() {
  const ins = useSafeAreaInsets();
  const meal = useApp((s) => s.mealSel);
  const logDay = useApp((s) => s.logDay ?? s.day);
  const days = useApp((s) => s.days); const favorites = useApp((s) => s.favorites); const custom = useApp((s) => s.customFoods);
  const [filter, setFilter] = useState<Filter>('All');
  const [q, setQ] = useState('');
  const [remote, setRemote] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => () => useApp.getState().setLogDay(null), []);
  const ql = q.trim().toLowerCase();
  const matches = (f?: Food) => !!f && (!ql || `${f.title} ${f.brand}`.toLowerCase().includes(ql));

  // Live search: USDA whole foods for Common, USDA branded + Open Food Facts for Brands, everything for All
  useEffect(() => {
    setRemote([]); setErr('');
    if (ql.length < 2 || !['All', 'Common', 'Brands'].includes(filter)) return;
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const types = filter === 'Common' ? 'Foundation,SR Legacy' : filter === 'Brands' ? 'Branded' : 'Foundation,SR Legacy,Branded';
        const [usda, off] = await Promise.all([
          searchFoods(q, types).catch(() => [] as SearchHit[]),
          filter === 'Brands' ? searchOFF(q).catch(() => [] as OffHit[]) : Promise.resolve([] as OffHit[]),
        ]);
        const a: Hit[] = usda.map((h) => { const id = `fdc-${h.fdcId}`; return { id, title: h.title, sub: [h.brand, h.serving].filter(Boolean).join(' · '), kcal: h.kcal, ensure: async () => { if (!getFood(id)) useApp.getState().saveCustomFood(await getFoodDetail(h.fdcId)); } }; });
        const b: Hit[] = off.map((h) => { const id = `off-${h.code}`; return { id, title: h.title, sub: [h.brand, h.serving].filter(Boolean).join(' · '), kcal: h.kcal, ensure: async () => { if (!getFood(id)) { const f = await lookupOFF(h.code); if (f) useApp.getState().saveCustomFood(f); } } }; });
        setRemote([...a, ...b]);
        if (!a.length && !b.length) setErr('No matches in the food databases.');
      } catch { setErr('Search is unavailable right now.'); }
      setBusy(false);
    }, 350);
    return () => clearTimeout(id);
  }, [ql, filter]);

  // Everything you've logged, newest first, no repeats
  const recentIds = useMemo(() => {
    const seen = new Set<string>(); const out: string[] = [];
    Object.keys(days).sort().reverse().forEach((k) => [...days[k].entries].reverse().forEach((e) => { if (!seen.has(e.foodId)) { seen.add(e.foodId); out.push(e.foodId); } }));
    RECENT_IDS.forEach((id) => { if (!seen.has(id)) out.push(id); });
    return out;
  }, [days]);
  const commonLocal = FOODS.filter((f) => !BUNDLED_MEALS.includes(f.id));
  const customList = Object.values(custom).filter((f) => f.origin === 'custom' && !f.quick);

  let local: Food[] = [];
  if (filter === 'Recents') local = recentIds.map(getFood).filter(matches) as Food[];
  else if (filter === 'Favorites') local = Object.keys(favorites).map(getFood).filter(matches) as Food[];
  else if (filter === 'Custom') local = customList.filter(matches);
  else if (filter === 'Common') local = commonLocal.filter(matches);
  else if (filter === 'All') local = (ql ? [...new Set([...recentIds, ...Object.keys(favorites), ...customList.map((f) => f.id), ...commonLocal.map((f) => f.id)])].map(getFood).filter(matches) as Food[] : recentIds.slice(0, 8).map(getFood).filter(Boolean) as Food[]);
  const remoteFiltered = remote.filter((h) => !local.some((f) => f.id === h.id));

  const done = () => { useApp.getState().finishLogging(); useApp.getState().setLogDay(null); router.canGoBack() ? router.back() : router.replace('/log'); };
  const empty = !local.length && !remoteFiltered.length && !busy;
  const emptyText = filter === 'Favorites' ? 'No favorites yet. Tap the star on a food’s page to add it here.'
    : filter === 'Custom' ? 'No custom foods yet.' : filter === 'Brands' && ql.length < 2 ? 'Search for a brand or product.'
    : ql.length >= 2 ? (err || 'No matches.') : 'Nothing here yet.';
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 4, paddingHorizontal: S.pad, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Tx s="label">Add food · {relLabel(logDay) || fmtDate(logDay)}</Tx>
        <Pressable hitSlop={12} onPress={done}><Tx s="label" style={{ color: C.ink }}>Done</Tx></Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: S.pad, paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        <View style={{ marginTop: 16, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 48 }}>
          <TextInput value={q} onChangeText={setQ} placeholder="Search foods or brands" placeholderTextColor={C.muted} style={{ flex: 1, color: C.ink, fontFamily: F.sansLight, fontSize: 15 }} autoCorrect={false} />
          {busy ? <ActivityIndicator color={C.muted} /> : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.pad, marginTop: 16 }} contentContainerStyle={{ paddingHorizontal: S.pad, gap: 18 }}>
          {FILTERS.map((k) => (
            <Pressable key={k} onPress={() => setFilter(k)} style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: k === filter ? C.ink : 'transparent' }}>
              <Tx s="label" style={{ color: k === filter ? C.ink : C.muted }}>{k}</Tx>
            </Pressable>
          ))}
        </ScrollView>
        <Section label="Add to" />
        <Chips items={MEALS} value={meal} onChange={(m: Meal) => useApp.getState().setMeal(m)} />
        {filter === 'Custom' ? (
          <Pressable onPress={() => router.push('/food/new')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, marginTop: 8, borderBottomWidth: 1, borderColor: C.line }}>
            <Tx s="label" style={{ color: C.ink }}>+ Create food</Tx><Chevron />
          </Pressable>
        ) : null}
        {filter === 'Custom' ? (
          <Pressable onPress={() => router.push('/recipe/new')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}>
            <Tx s="label" style={{ color: C.ink }}>+ Create recipe</Tx><Chevron />
          </Pressable>
        ) : null}
        <Section label={filter === 'All' && !ql ? 'Recent' : filter} right="kcal" />
        {local.map((f) => <Row key={f.id} h={localHit(f)} logDay={logDay} />)}
        {remoteFiltered.map((h) => <Row key={h.id} h={h} logDay={logDay} />)}
        {empty ? <Tx s="desc" style={{ paddingTop: 16 }}>{emptyText}</Tx> : null}
        <Section label="Other ways" />
        <Pressable onPress={() => router.push('/scan')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}>
          <Tx s="row">Scan a barcode</Tx><Chevron />
        </Pressable>
        <Pressable onPress={() => router.push('/food/new')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
          <Tx s="row">Create a custom food</Tx><Chevron />
        </Pressable>
        <Pressable onPress={() => router.push('/recipe/new')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderTopWidth: 1, borderColor: C.line }}>
          <Tx s="row">Create a recipe</Tx><Chevron />
        </Pressable>
      </ScrollView>
    </View>
  );
}
