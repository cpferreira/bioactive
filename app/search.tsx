import React, { useEffect, useState } from 'react';
import { View, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp, relLabel, fmtDate } from '../src/store';
import { useSheets } from '../src/sheets';
import { MEALS, Meal } from '../src/engine';
import { RECENT_IDS, getFood } from '../src/data/foods';
import { searchFoods, getFoodDetail, SearchHit } from '../src/usda';
import { Section, Tx, Chips, PlusCheck, Chevron } from '../src/ui';
import { C, F, S } from '../src/theme';
import { ScrollView } from 'react-native';

// + opens the amount / preparation sheet for that day; once added it shows a check (tap again to undo)
export function AddToggle({ foodId, dayK, onBeforeAdd }: { foodId: string; dayK?: string; onBeforeAdd?: () => Promise<void> }) {
  const day = useApp((s) => dayK ?? s.day);
  const entry = useApp((s) => (s.days[day]?.entries ?? []).find((e) => e.foodId === foodId && e.isNew));
  return (
    <Pressable hitSlop={8} onPress={async () => {
      if (entry) { useApp.getState().removeEntry(entry.id, day); return; }
      if (onBeforeAdd) await onBeforeAdd();
      useSheets.getState().show('food', { foodId, day });
    }}>
      <PlusCheck checked={!!entry} size={32} />
    </Pressable>
  );
}

export default function Search() {
  const ins = useSafeAreaInsets();
  const meal = useApp((s) => s.mealSel);
  const logDay = useApp((s) => s.logDay ?? s.day);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => useApp.getState().setLogDay(null), []);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (q.trim().length < 2) { setHits([]); return; }
    const id = setTimeout(async () => { setBusy(true); setErr(''); try { setHits(await searchFoods(q)); } catch (e: any) { setErr('Search is unavailable right now.'); } setBusy(false); }, 350);
    return () => clearTimeout(id);
  }, [q]);
  const done = () => { useApp.getState().finishLogging(); useApp.getState().setLogDay(null); router.canGoBack() ? router.back() : router.replace('/log'); };
  const recents = RECENT_IDS.map((id) => getFood(id)!).filter((f) => !q || f.title.toLowerCase().includes(q.toLowerCase()));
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
        <Section label="Add to" />
        <Chips items={MEALS} value={meal} onChange={(m: Meal) => useApp.getState().setMeal(m)} />
        {recents.length ? <Section label="Recent" right="kcal" /> : null}
        {recents.map((f) => (
          <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line, gap: 14 }}>
            <Pressable style={{ flex: 1 }} onPress={() => router.push(`/food/${f.id}`)}><Tx s="row" numberOfLines={1}>{f.log}</Tx></Pressable>
            <Tx s="rowValue">{f.kcal}</Tx>
            <AddToggle foodId={f.id} dayK={logDay} />
          </View>
        ))}
        {hits.length ? <Section label="USDA FoodData Central" right="kcal" /> : null}
        {err ? <Tx s="desc" style={{ paddingTop: 16 }}>{err}</Tx> : null}
        {hits.map((h) => {
          const id = `fdc-${h.fdcId}`;
          const ensure = async () => { if (!getFood(id)) useApp.getState().saveCustomFood(await getFoodDetail(h.fdcId)); };
          return (
            <View key={id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderColor: C.line, gap: 14 }}>
              <Pressable style={{ flex: 1 }} onPress={async () => { await ensure(); router.push(`/food/${id}`); }}>
                <Tx s="row" numberOfLines={1}>{h.title}</Tx>
                <Tx s="desc" numberOfLines={1}>{[h.brand, h.serving].filter(Boolean).join(' · ')}</Tx>
              </Pressable>
              <Tx s="rowValue">{h.kcal}</Tx>
              <AddToggle foodId={id} dayK={logDay} onBeforeAdd={ensure} />
            </View>
          );
        })}
        <Section label="Other ways" />
        <Pressable onPress={() => router.push('/scan')} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16 }}>
          <Tx s="row">Scan a barcode</Tx><Chevron />
        </Pressable>
      </ScrollView>
    </View>
  );
}
