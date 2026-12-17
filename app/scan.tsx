import React, { useRef, useState } from 'react';
import { View, Pressable, ActivityIndicator, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lookupBarcode } from '../src/usda';
import { useApp } from '../src/store';
import { getFood } from '../src/data/foods';
import { Tx, Chevron, Button } from '../src/ui';
import { C } from '../src/theme';

export default function Scan() {
  const ins = useSafeAreaInsets();
  const [perm, request] = useCameraPermissions();
  const [state, setState] = useState<'scanning' | 'looking' | 'missing'>('scanning');
  const busy = useRef(false);
  const onScan = async ({ data }: { data: string }) => {
    if (busy.current) return; busy.current = true; setState('looking');
    const id = `off-${data}`;
    const f = getFood(id) ?? getFood(`fdc-${data}`) ?? (await lookupBarcode(data));
    if (!f) { setState('missing'); return; }
    if (!getFood(f.id)) useApp.getState().saveCustomFood(f);
    router.replace(`/food/${f.id}`);
  };
  const reset = () => { busy.current = false; setState('scanning'); };
  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {perm?.granted ? (
        <CameraView style={StyleSheet.absoluteFill} facing="back" barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={state === 'scanning' ? onScan : undefined} />
      ) : null}
      <View style={{ paddingTop: ins.top + 4, paddingHorizontal: 24, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pressable hitSlop={12} onPress={() => { useApp.getState().finishLogging(); router.back(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Chevron dir="left" color={C.ink} /><Tx s="label" style={{ color: C.ink }}>Back</Tx></Pressable>
        <Tx s="label" style={{ color: C.ink }}>Scan barcode</Tx>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        {!perm ? null : !perm.granted ? (
          <View style={{ paddingHorizontal: 32, alignItems: 'center' }}>
            <Tx s="body" style={{ textAlign: 'center' }}>Camera access is needed to scan barcodes.</Tx>
            <Button label="Allow camera" onPress={request} />
          </View>
        ) : (
          <View style={{ width: 260, height: 160, borderWidth: 1, borderColor: C.ink }} />
        )}
      </View>
      <View style={{ paddingBottom: ins.bottom + 32, alignItems: 'center', paddingHorizontal: 32 }}>
        {state === 'looking' ? <ActivityIndicator color={C.ink} /> : null}
        {state === 'scanning' && perm?.granted ? <Tx s="label" style={{ color: C.ink }}>Line up the barcode inside the frame</Tx> : null}
        {state === 'missing' ? (
          <>
            <Tx s="body" style={{ textAlign: 'center' }}>This product isn’t in USDA or Open Food Facts yet.</Tx>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <Button label="Scan again" onPress={reset} />
              <Button label="Search" onPress={() => router.replace('/search')} />
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}
