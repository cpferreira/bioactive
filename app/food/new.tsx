import React, { useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useApp } from '../../src/store';
import { getFood, Food, MICROS, MICRO_UNIT, PILLARS, amt } from '../../src/data/foods';
import { uid } from '../../src/engine';
import { BUNDLED_COMPONENTS } from '../../src/data/concentrations';
import { Screen, Section, Tx, Button, Chevron } from '../../src/ui';
import { C, F } from '../../src/theme';

// Create a custom food, edit one, or make an editable copy of any food (to fix outdated data)
function Field({ label, value, onChange, unit, numeric, multiline, placeholder }: { label: string; value: string; onChange: (s: string) => void; unit?: string; numeric?: boolean; multiline?: boolean; placeholder?: string }) {
  return (
    <View style={{ flexDirection: multiline ? 'column' : 'row', justifyContent: 'space-between', alignItems: multiline ? 'stretch' : 'center', paddingVertical: 12, borderBottomWidth: 1, borderColor: C.line, gap: multiline ? 8 : 12 }}>
      <Tx s="row">{label}</Tx>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: multiline ? undefined : 1, justifyContent: 'flex-end' }}>
        <TextInput value={value} onChangeText={(t) => onChange(numeric ? t.replace(/[^0-9.]/g, '') : t)} keyboardType={numeric ? 'decimal-pad' : 'default'} multiline={multiline}
          placeholder={placeholder ?? (numeric ? '0' : '')} placeholderTextColor={C.muted}
          style={{ color: C.ink, fontFamily: F.sansLight, fontSize: 15, textAlign: multiline ? 'left' : 'right', flex: 1, paddingVertical: 4, minHeight: multiline ? 72 : undefined, textAlignVertical: multiline ? 'top' : 'center' }} />
        {unit ? <Tx s="label" style={{ width: 36 }}>{unit === 'µg' ? 'mcg' : unit}</Tx> : null}
      </View>
    </View>
  );
}
const num = (s: string) => (s ? Number(s) || 0 : 0);
const str = (v: number | undefined) => (v ? String(v) : '');

export default function NewFood() {
  const { from, edit } = useLocalSearchParams<{ from?: string; edit?: string }>();
  const src = getFood((edit || from) ?? '');
  const [name, setName] = useState(src ? (edit ? src.title : `${src.title}`) : '');
  const [brand, setBrand] = useState(src && src.brand !== 'Typical product' ? src.brand : '');
  const [serving, setServing] = useState(src?.serving ?? '');
  const [grams, setGrams] = useState(str(src?.servingGrams ?? (src ? Number(src.serving.match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/)?.[1]) || undefined : undefined)));
  const [kcal, setKcal] = useState(str(src?.kcal)); const [protein, setProtein] = useState(str(src?.protein)); const [carbs, setCarbs] = useState(str(src?.carbs));
  const [fat, setFat] = useState(str(src?.fat)); const [fiber, setFiber] = useState(str(src?.fiber));
  const [ingredients, setIngredients] = useState(src?.ingredients ?? '');
  const [micros, setMicros] = useState<string[]>(MICROS.map((_, i) => (src ? str(amt(src.micros[i])) : '')));
  const [showMicros, setShowMicros] = useState(false);
  const [err, setErr] = useState('');

  const save = () => {
    if (!name.trim()) { setErr('Give the food a name.'); return; }
    if (!serving.trim()) { setErr('Add a serving size, e.g. “1 cup” or “40 g”.'); return; }
    const id = edit ?? `custom-${uid()}`;
    const ingredientsChanged = (src?.ingredients ?? '') !== ingredients || (src?.title ?? '') !== name.trim();
    const keepAnalysis = src && !ingredientsChanged; // copied food keeps its compound analysis unless its ingredients change
    // Ingredient grams follow the serving weight if it was changed
    const scaled = (o: Food) => {
      const comps = o.components ?? BUNDLED_COMPONENTS[o.id]; if (!comps) return undefined;
      const oldG = o.servingGrams ?? Number(o.serving.match(/(\d+(?:\.\d+)?)\s*(g|ml)\b/)?.[1]) ?? 0; const k = num(grams) && oldG ? num(grams) / oldG : 1;
      return comps.map((c) => ({ ...c, grams: Math.round(c.grams * k) }));
    };
    const f: Food = {
      ...(keepAnalysis ? src : {}),
      id, title: name.trim(), log: `${name.trim()} · ${serving.trim()}`, brand: brand.trim() || 'Custom', serving: serving.trim(), servingGrams: num(grams) || undefined,
      source: edit ? src?.source ?? 'Custom food' : src ? `Your copy of ${src.title}` : 'Custom food',
      kcal: Math.round(num(kcal)), protein: num(protein), carbs: num(carbs), fat: num(fat), fiber: num(fiber),
      micros: micros.map((m, i) => `${m || '0'} ${MICRO_UNIT[i]}`), microsEstimated: undefined,
      ingredients: ingredients.trim() || undefined, origin: 'custom', copiedFrom: edit ? src?.copiedFrom : src?.id,
      pts: keepAnalysis ? src!.pts : (Object.fromEntries(PILLARS.map((p) => [p, 0])) as any), compounds: keepAnalysis ? src!.compounds : ({} as any),
      safety: keepAnalysis ? src!.safety : -1, flags: keepAnalysis ? src!.flags : [], ok: keepAnalysis ? src!.ok : ingredients.split(/,\s*/).filter(Boolean),
      analyzedAt: keepAnalysis ? src!.analyzedAt ?? new Date().toISOString() : undefined, levelHints: keepAnalysis ? src!.levelHints : undefined,
      components: keepAnalysis ? scaled(src!) : undefined, compoundInfo: keepAnalysis ? src!.compoundInfo : undefined,
    };
    useApp.getState().saveCustomFood(f);
    router.replace(`/food/${id}`);
  };

  return (
    <Screen back>
      <View style={{ paddingTop: 4 }}><Tx s="title">{edit ? 'Edit food' : src ? 'Edit a copy' : 'Create food'}</Tx>
        <Tx s="label" style={{ marginTop: 12 }}>{src && !edit ? `From ${src.title}` : 'Saved on this device'}</Tx></View>
      <Section label="Food" />
      <Field label="Name" value={name} onChange={setName} placeholder="Required" />
      <Field label="Brand" value={brand} onChange={setBrand} placeholder="Optional" />
      <Field label="Serving" value={serving} onChange={setServing} placeholder="e.g. 1 cup" />
      <Field label="Serving weight" value={grams} onChange={setGrams} unit="g" numeric />
      <Section label="Nutrition" right="Per serving" />
      <Field label="Calories" value={kcal} onChange={setKcal} unit="kcal" numeric />
      <Field label="Protein" value={protein} onChange={setProtein} unit="g" numeric />
      <Field label="Carbs" value={carbs} onChange={setCarbs} unit="g" numeric />
      <Field label="Fat" value={fat} onChange={setFat} unit="g" numeric />
      <Field label="Fiber" value={fiber} onChange={setFiber} unit="g" numeric />
      <Pressable onPress={() => setShowMicros(!showMicros)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderColor: C.line }}>
        <Tx s="row">Micronutrients</Tx><Chevron dir={showMicros ? 'up' : 'down'} />
      </Pressable>
      {showMicros ? MICROS.map((m, i) => <Field key={m} label={m} value={micros[i]} onChange={(v) => setMicros(micros.map((x, j) => (j === i ? v : x)))} unit={MICRO_UNIT[i]} numeric />) : null}
      <Section label="Ingredients" />
      <Field label="Ingredient list" value={ingredients} onChange={setIngredients} multiline placeholder="As written on the label, separated by commas" />
      <Tx s="desc" style={{ marginTop: 12 }}>The ingredient list is used to estimate health scores and compound amounts. {src && !edit ? 'If you leave it unchanged, the copy keeps the original’s analysis.' : ''}</Tx>
      {err ? <Tx s="desc" style={{ marginTop: 12, color: C.accent }}>{err}</Tx> : null}
      <Button label={edit ? 'Save changes' : 'Save food'} onPress={save} />
    </Screen>
  );
}
