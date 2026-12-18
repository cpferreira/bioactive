import React, { useEffect, useState } from 'react';
import { View, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../src/store';
import { getFood, Food, FOODS, MICROS, MICRO_UNIT, PILLARS, microNum, Level } from '../../src/data/foods';
import { uid, comma } from '../../src/engine';
import { componentsOf } from '../../src/estimate';
import { scoreCompounds } from '../../src/scoring';
import { servingGrams, fmtAmount } from '../../src/units';
import { searchFoods, getFoodDetail, SearchHit } from '../../src/usda';
import { Screen, Section, Tx, Button, Stepper } from '../../src/ui';
import { C, F } from '../../src/theme';

type Item = { foodId: string; servings: number };
const ORDER: Record<Level, number> = { High: 3, Moderate: 2, Low: 1, None: 0 };
const r1 = (v: number) => Math.round(v * 10) / 10;

// One serving of a recipe = the sum of its ingredients ÷ the number of servings it makes.
// Ingredient amounts carry through to compound estimates, since the recipe keeps each ingredient's components.
export function buildRecipe(id: string, name: string, yields: number, items: Item[]): Food {
  const foods = items.map((it) => ({ f: getFood(it.foodId)!, k: it.servings / yields })).filter((x) => x.f);
  const sum = (fn: (f: Food) => number) => foods.reduce((a, { f, k }) => a + fn(f) * k, 0);
  const micros = MICROS.map((_, i) => `${r1(sum((f) => microNum(f)[i]))} ${MICRO_UNIT[i]}`);
  const components = foods.flatMap(({ f, k }) => componentsOf(f).map((c) => ({ ...c, grams: Math.round(c.grams * k * 10) / 10 })));
  const grams = Math.round(sum((f) => servingGrams(f)));
  // Fallback levels for compounds no amount covers: the best level among the ingredients
  const levelHints: Record<string, Level> = {};
  for (const { f } of foods) for (const [n, c] of Object.entries(scoreCompounds(f))) if (!c.fromAmount && ORDER[c.level] > ORDER[levelHints[n] ?? 'None']) levelHints[n] = c.level;
  const safe = foods.filter(({ f }) => f.safety >= 0); const w = safe.reduce((a, { f, k }) => a + f.kcal * k, 0);
  return {
    id, title: name, log: name, brand: 'Recipe', serving: `1 serving (${grams} g)`, servingGrams: grams, source: `Your recipe · ${foods.length} ingredients`,
    kcal: Math.round(sum((f) => f.kcal)), protein: r1(sum((f) => f.protein)), carbs: r1(sum((f) => f.carbs)), fat: r1(sum((f) => f.fat)), fiber: r1(sum((f) => f.fiber)),
    micros, components, levelHints, ingredients: foods.map(({ f }) => f.title).join(', '), origin: 'custom', recipe: { items, yields },
    pts: Object.fromEntries(PILLARS.map((p) => [p, 0])) as any, compounds: {} as any, analyzedAt: new Date().toISOString(),
    safety: w > 0 ? Math.round(safe.reduce((a, { f, k }) => a + f.safety * f.kcal * k, 0) / w) : -1,
    flags: [...new Set(foods.flatMap(({ f }) => f.flags || []))], ok: [...new Set(foods.flatMap(({ f }) => f.ok || []))],
  } as Food;
}

export default function NewRecipe() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const src = edit ? getFood(edit) : undefined;
  const [name, setName] = useState(src?.title ?? '');
  const [yields, setYields] = useState(src?.recipe?.yields ?? 2);
  const [items, setItems] = useState<Item[]>(src?.recipe?.items ?? []);
  const [q, setQ] = useState(''); const [remote, setRemote] = useState<SearchHit[]>([]); const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const custom = useApp((s) => s.customFoods);
  const ql = q.trim().toLowerCase();
  const local = ql.length >= 2 ? [...FOODS, ...Object.values(custom).filter((f) => !f.quick && f.id !== edit)].filter((f) => f.title.toLowerCase().includes(ql)).slice(0, 6) : [];
  useEffect(() => {
    if (ql.length < 3) { setRemote([]); return; }
    const t = setTimeout(async () => { setBusy(true); try { setRemote((await searchFoods(ql, 'Foundation,SR Legacy')).slice(0, 8)); } catch { setRemote([]); } setBusy(false); }, 400);
    return () => clearTimeout(t);
  }, [ql]);
  const add = (foodId: string) => { setItems((xs) => [...xs, { foodId, servings: 1 }]); setQ(''); setRemote([]); };
  const addRemote = async (h: SearchHit) => { const id = `fdc-${h.fdcId}`; if (!getFood(id)) useApp.getState().saveCustomFood(await getFoodDetail(h.fdcId)); add(id); };
  const preview = items.length ? buildRecipe('preview', name || 'Recipe', yields, items) : null;
  const save = () => {
    if (!name.trim()) { setErr('Give the recipe a name.'); return; }
    if (!items.length) { setErr('Add at least one ingredient.'); return; }
    const id = edit ?? `recipe-${uid()}`;
    useApp.getState().saveCustomFood(buildRecipe(id, name.trim(), yields, items));
    router.replace(`/food/${id}`);
  };
  return (
    <Screen back>
      <View style={{ paddingTop: 4 }}><Tx s="title">{edit ? 'Edit recipe' : 'New recipe'}</Tx></View>
      <Section label="Recipe" />
      <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8 }}>
        <TextInput value={name} onChangeText={setName} placeholder="Name, e.g. Lentil curry" placeholderTextColor={C.muted} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, paddingVertical: 6 }} />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 }}>
        <Tx s="row">Makes</Tx>
        <Stepper label={`${yields} serving${yields === 1 ? '' : 's'}`} onMinus={() => setYields(Math.max(1, yields - 1))} onPlus={() => setYields(yields + 1)} />
      </View>
      <Section label="Ingredients" right="Whole recipe" />
      {items.map((it, i) => {
        const f = getFood(it.foodId); if (!f) return null;
        return (
          <View key={`${it.foodId}-${i}`} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Tx s="row" numberOfLines={1} style={{ flex: 1 }}>{f.title}</Tx>
              <Pressable hitSlop={8} onPress={() => setItems(items.filter((_, j) => j !== i))}><Tx s="label">Remove</Tx></Pressable>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
              <Tx s="caption">{Math.round(servingGrams(f) * it.servings)} g · {comma(f.kcal * it.servings)} kcal</Tx>
              <Stepper label={`${fmtAmount(it.servings)} × ${f.serving}`} onMinus={() => setItems(items.map((x, j) => (j === i ? { ...x, servings: Math.max(0.25, x.servings - 0.25) } : x)))} onPlus={() => setItems(items.map((x, j) => (j === i ? { ...x, servings: x.servings + 0.25 } : x)))} />
            </View>
          </View>
        );
      })}
      <View style={{ borderBottomWidth: 1, borderColor: C.line, paddingVertical: 8, marginTop: 8 }}>
        <TextInput value={q} onChangeText={setQ} placeholder="+ Add an ingredient" placeholderTextColor={C.ink} style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, paddingVertical: 6 }} />
      </View>
      {local.map((f) => (
        <Pressable key={f.id} onPress={() => add(f.id)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <Tx s="row" numberOfLines={1}>{f.title}</Tx><Tx s="desc">{f.serving} · {f.kcal} kcal</Tx>
        </Pressable>
      ))}
      {remote.map((h) => (
        <Pressable key={h.fdcId} onPress={() => addRemote(h)} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line }}>
          <Tx s="row" numberOfLines={1}>{h.title}</Tx><Tx s="desc">USDA · {h.serving || '100 g'} · {h.kcal} kcal</Tx>
        </Pressable>
      ))}
      {busy ? <ActivityIndicator color={C.muted} style={{ marginTop: 12 }} /> : null}
      {preview ? (
        <>
          <Section label="Per serving" />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 16 }}>
            {[['kcal', comma(preview.kcal)], ['protein', `${preview.protein} g`], ['carbs', `${preview.carbs} g`], ['fat', `${preview.fat} g`], ['fiber', `${preview.fiber} g`]].map(([l, v]) => (
              <View key={l}><Tx s="rowValue">{v}</Tx><Tx s="caption">{l}</Tx></View>
            ))}
          </View>
          <Tx s="desc" style={{ marginTop: 12 }}>Compounds and health points are worked out from each ingredient once you save.</Tx>
        </>
      ) : null}
      {err ? <Tx s="desc" style={{ marginTop: 12, color: C.accent }}>{err}</Tx> : null}
      <Button label={edit ? 'Save recipe' : 'Create recipe'} onPress={save} />
    </Screen>
  );
}
