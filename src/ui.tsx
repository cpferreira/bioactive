import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, ScrollView, Animated, Easing, StyleSheet, ViewStyle, TextStyle, Dimensions, PanResponder, Platform, Keyboard, TextInput } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { C, F, T, S } from './theme';
import { DURATION, EASE } from './motion';

// ---------- text ----------
export const Tx = ({ s, style, children, numberOfLines, fit }: { s: keyof typeof T; style?: TextStyle | TextStyle[]; children: React.ReactNode; numberOfLines?: number; fit?: boolean }) => (
  <Text style={[T[s] as TextStyle, style as any]} numberOfLines={fit ? 1 : numberOfLines} adjustsFontSizeToFit={fit} minimumFontScale={fit ? 0.6 : undefined}>{children}</Text>
);

// ---------- icons ----------
export const Chevron = ({ dir = 'right', color = C.muted, size = 8 }: { dir?: 'right' | 'left' | 'down' | 'up'; color?: string; size?: number }) => {
  const rot = { right: 0, down: 90, left: 180, up: 270 }[dir];
  return (
    <Svg width={size} height={size * 1.6} viewBox="0 0 5 8" style={{ transform: [{ rotate: `${rot}deg` }] }}>
      <Path d="M1 1 L4 4 L1 7" stroke={color} strokeWidth={1} fill="none" />
    </Svg>
  );
};

// ---------- layout ----------
export function Screen({ children, back, right, tabBar = true, scroll = true }: { children: React.ReactNode; back?: boolean | string; right?: React.ReactNode; tabBar?: boolean; scroll?: boolean }) {
  const ins = useSafeAreaInsets();
  const Body = scroll ? ScrollView : View;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: ins.top + 4, paddingHorizontal: S.pad, paddingBottom: back ? 12 : 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {back ? (
          <Pressable hitSlop={12} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <Tx s="label" style={{ color: C.ink }}>← Back</Tx>
          </Pressable>
        ) : <View />}
        {typeof right === 'string' ? <Tx s="label" style={{ color: C.ink }}>{right}</Tx> : right}
      </View>
      <Body contentContainerStyle={{ paddingHorizontal: S.pad, paddingBottom: tabBar ? 120 : 40 }} style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        {children}
      </Body>
    </View>
  );
}

export const Title = ({ children, sub }: { children: React.ReactNode; sub?: string }) => (
  <View style={{ paddingTop: 8 }}>
    <Tx s="title">{children}</Tx>
    {sub ? <Tx s="label" style={{ marginTop: 8 }}>{sub}</Tx> : null}
  </View>
);

// Full-bleed rule with a label row below it; 24px above the rule.
export const Section = ({ label, right, onRight, first }: { label: string; right?: string; onRight?: () => void; first?: boolean }) => (
  <View style={{ paddingTop: first ? 24 : S.sectionGap }}>
    <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: -S.pad }} />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 12 }}>
      <Tx s="label">{label}</Tx>
      {right ? (onRight ? <Pressable onPress={onRight}><Tx s="label" style={{ color: C.ink }}>{right}</Tx></Pressable> : <Tx s="label">{right}</Tx>) : null}
    </View>
  </View>
);

export function Row({ title, caption, value, onPress, chevron, right, divider = true, style }: { title: string; caption?: string; value?: string; onPress?: () => void; chevron?: boolean; right?: React.ReactNode; divider?: boolean; style?: ViewStyle }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={[{ flexDirection: 'row', alignItems: 'center', paddingVertical: S.rowPad, borderBottomWidth: divider ? 1 : 0, borderColor: C.line, gap: 12 }, style]}>
      <View style={{ flex: 1 }}>
        <Tx s="row">{title}</Tx>
        {caption ? <Tx s="desc" style={{ marginTop: 2 }}>{caption}</Tx> : null}
      </View>
      {value ? <Tx s="rowValue">{value}</Tx> : null}
      {right}
      {chevron ? <Chevron /> : null}
    </Pressable>
  );
}

// Dashed track with accent fill (percent 0..1+)
// Value that glides to its target with the prototype's motion
function useGlide(target: number) {
  const v = useRef(new Animated.Value(target)).current;
  useEffect(() => { Animated.timing(v, { toValue: target, duration: DURATION, easing: EASE, useNativeDriver: false }).start(); }, [target]);
  return v;
}

export const Bar = ({ pct, style }: { pct: number; style?: ViewStyle }) => {
  const target = Math.max(0, Math.min(1, pct));
  const w = useRef(new Animated.Value(target)).current;
  useEffect(() => { Animated.timing(w, { toValue: target, duration: DURATION, easing: EASE, useNativeDriver: true }).start(); }, [target]);
  return (
    <View style={[{ height: 2, marginTop: 10, overflow: 'hidden' }, style]}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0.5, borderTopWidth: 1, borderColor: C.muted, borderStyle: 'dashed', opacity: 0.6 }} />
      <Animated.View style={{ height: 2, width: '100%', backgroundColor: C.accent, transformOrigin: 'left', transform: [{ scaleX: w }] }} />
    </View>
  );
};

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
export const Ring = ({ size, value, stroke = 2, children }: { size: number; value: number; stroke?: number; children?: React.ReactNode }) => {
  const r = (size - stroke) / 2; const c = 2 * Math.PI * r;
  const v = useGlide(Math.max(0, Math.min(100, value)));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={C.track} strokeWidth={stroke} fill={C.bg} />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={C.accent} strokeWidth={stroke} fill="none" strokeDasharray={`${c} ${c}`}
          strokeDashoffset={v.interpolate({ inputRange: [0, 100], outputRange: [c, 0] })} rotation={-90} originX={size / 2} originY={size / 2} />
      </Svg>
      {children}
    </View>
  );
};

export const Button = ({ label, onPress, style }: { label: string; onPress?: () => void; style?: ViewStyle }) => (
  <Pressable onPress={onPress} style={[{ borderWidth: 1, borderColor: C.ink, paddingVertical: 18, alignItems: 'center', marginTop: 24 }, style]}>
    <Tx s="button">[ {label} ]</Tx>
  </Pressable>
);

export const Chips = <K extends string>({ items, value, onChange }: { items: K[]; value: K; onChange: (k: K) => void }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 16 }}>
    {items.map((k) => (
      <Pressable key={k} onPress={() => onChange(k)} style={{ borderWidth: 1, borderColor: k === value ? C.ink : C.line, paddingHorizontal: 12, paddingVertical: 8 }}>
        <Tx s="label" style={{ color: k === value ? C.ink : C.muted }}>{k}</Tx>
      </Pressable>
    ))}
  </View>
);

export function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const a = useRef(new Animated.Value(on ? 1 : 0)).current;
  useEffect(() => { Animated.timing(a, { toValue: on ? 1 : 0, duration: 200, useNativeDriver: false }).start(); }, [on]);
  return (
    <Pressable onPress={() => onChange(!on)} style={{ width: 40, height: 22, borderRadius: 11, borderWidth: 1, borderColor: on ? C.accent : C.line, backgroundColor: on ? C.accent : 'transparent', justifyContent: 'center' }}>
      <Animated.View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: on ? C.bg : C.muted, marginLeft: a.interpolate({ inputRange: [0, 1], outputRange: [2, 20] }) }} />
    </Pressable>
  );
}

// ---------- the plus → check morph (two strokes rotate and reshape) ----------
export function PlusCheck({ checked, size = 32, filledWhenChecked = true, progress }: { checked: boolean; size?: number; filledWhenChecked?: boolean; progress?: Animated.Value }) {
  const own = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const p = progress ?? own;
  useEffect(() => { if (!progress) Animated.spring(own, { toValue: checked ? 1 : 0, useNativeDriver: false, friction: 7, tension: 90 }).start(); }, [checked]);
  const k = size / 40;
  const bar = (w0: number, h0: number, x0: number, y0: number, w1: number, h1: number, x1: number, y1: number) => ({
    position: 'absolute' as const,
    width: p.interpolate({ inputRange: [0, 1], outputRange: [w0 * k, w1 * k] }),
    height: p.interpolate({ inputRange: [0, 1], outputRange: [h0 * k, h1 * k] }),
    left: p.interpolate({ inputRange: [0, 1], outputRange: [(x0 - w0 / 2) * k, (x1 - w1 / 2) * k] }),
    top: p.interpolate({ inputRange: [0, 1], outputRange: [(y0 - h0 / 2) * k, (y1 - h1 / 2) * k] }),
    transform: [{ rotate: p.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) }],
    borderRadius: 1,
    backgroundColor: filledWhenChecked ? (p.interpolate({ inputRange: [0, 0.5, 1], outputRange: [C.ink, C.ink, C.bg] }) as any) : C.ink,
  });
  return (
    <Animated.View style={{ width: size, height: size, borderWidth: 1, borderColor: filledWhenChecked ? (p.interpolate({ inputRange: [0, 1], outputRange: [C.line, C.ink] }) as any) : C.ink, backgroundColor: filledWhenChecked ? (p.interpolate({ inputRange: [0, 1], outputRange: ['rgba(242,239,233,0)', C.ink] }) as any) : 'transparent' }}>
      {/* long leg (was vertical) and short leg (was horizontal) */}
      <Animated.View style={bar(1, 14, 20, 20, 1.6, 12.4, 22.3, 20.2)} />
      <Animated.View style={bar(14, 1, 20, 20, 6, 1.6, 16, 22.6)} />
    </Animated.View>
  );
}

// ---------- bottom sheet ----------
// Drawn as an overlay inside the app (not a native Modal), so closing a sheet and
// navigating at the same moment can never leave an invisible layer that freezes taps.
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: React.ReactNode }) {
  const a = useRef(new Animated.Value(0)).current;
  const ins = useSafeAreaInsets();
  const [mounted, setMounted] = React.useState(visible);
  const last = useRef<React.ReactNode>(children);
  if (visible) last.current = children; // keep the content on screen while it slides away
  const kb = useKeyboardHeight();
  useEffect(() => {
    a.stopAnimation();
    if (visible) { setMounted(true); Animated.timing(a, { toValue: 1, duration: 450, easing: Easing.bezier(0.32, 0.72, 0, 1), useNativeDriver: true }).start(); }
    else Animated.timing(a, { toValue: 0, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(({ finished }) => finished && setMounted(false));
  }, [visible]);
  if (!mounted) return null;
  const H = Dimensions.get('window').height;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={visible ? 'auto' : 'none'}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: C.scrim, opacity: a }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: kb }} pointerEvents="box-none">
        <Animated.View style={{ maxHeight: H - ins.top - 24 - kb, backgroundColor: C.bg, borderTopWidth: 1, borderColor: C.line, paddingHorizontal: S.pad, paddingTop: 20, paddingBottom: kb ? 16 : ins.bottom + 24, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [H, 0] }) }] }}>
          {last.current}
        </Animated.View>
      </View>
    </View>
  );
}

// ---------- keyboard ----------
// iOS: the sheet rests on the keyboard and shrinks to the space above it (the window itself
// doesn't resize). Android resizes the window, so nothing extra is needed there.
function useKeyboardHeight() {
  const [h, setH] = React.useState(0);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const show = Keyboard.addListener('keyboardWillShow', (e) => { Keyboard.scheduleLayoutAnimation(e); setH(e.endCoordinates.height); setTimeout(revealFocused, (e.duration || 250) + 40); });
    const hide = Keyboard.addListener('keyboardWillHide', (e) => { Keyboard.scheduleLayoutAnimation(e); setH(0); });
    return () => { show.remove(); hide.remove(); };
  }, []);
  return h;
}

// Scroll area for sheets. When the keyboard opens, the field being typed in is scrolled
// just into view (to the bottom of the visible area), never up to the top of the screen.
const sheetScroll: { ref: any; y: number; h: number } = { ref: null, y: 0, h: 0 };
function revealFocused() {
  const sv = sheetScroll.ref; const input: any = (TextInput as any).State?.currentlyFocusedInput?.();
  if (!sv || !input?.measureLayout) return;
  try {
    input.measureLayout((sv as any).getInnerViewRef?.() ?? sv, (_x: number, y: number, _w: number, h: number) => {
      const bottom = sheetScroll.y + sheetScroll.h - 16;
      if (y + h > bottom) sv.scrollTo({ y: y + h - sheetScroll.h + 16, animated: true });
      else if (y < sheetScroll.y) sv.scrollTo({ y: Math.max(0, y - 16), animated: true });
    }, () => {});
  } catch {}
}
export function SheetScroll({ children }: { children: React.ReactNode }) {
  const ref = useRef<any>(null);
  useEffect(() => { sheetScroll.ref = ref.current; sheetScroll.y = 0; return () => { if (sheetScroll.ref === ref.current) sheetScroll.ref = null; }; }, []);
  return (
    <ScrollView ref={ref} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" scrollEventThrottle={32}
      onLayout={(e) => (sheetScroll.h = e.nativeEvent.layout.height)} onScroll={(e) => (sheetScroll.y = e.nativeEvent.contentOffset.y)}>
      {children}
    </ScrollView>
  );
}

// ---------- day change: values crossfade in place (positions and heights glide via smart()) ----------
export function DaySwap({ day, children }: { day: string; children: React.ReactNode }) {
  const op = useRef(new Animated.Value(1)).current;
  const prev = useRef(day);
  useEffect(() => {
    if (prev.current === day) return;
    prev.current = day;
    op.setValue(0.5);
    Animated.timing(op, { toValue: 1, duration: 260, easing: EASE, useNativeDriver: true }).start();
  }, [day]);
  return <Animated.View style={{ opacity: op }}>{children}</Animated.View>;
}

// ---------- collapsible section header ----------
export function Collapser({ label, right, open, onToggle }: { label: string; right?: string; open: boolean; onToggle: () => void }) {
  const r = useRef(new Animated.Value(open ? 1 : 0)).current;
  useEffect(() => { Animated.timing(r, { toValue: open ? 1 : 0, duration: DURATION, easing: EASE, useNativeDriver: true }).start(); }, [open]);
  return (
    <View style={{ paddingTop: S.sectionGap }}>
      <View style={{ height: 1, backgroundColor: C.line, marginHorizontal: -S.pad }} />
      <Pressable onPress={onToggle} hitSlop={6} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12 }}>
        <Tx s="label">{label}</Tx>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {right ? <Tx s="label">{right}</Tx> : null}
          <Animated.View style={{ transform: [{ rotate: r.interpolate({ inputRange: [0, 1], outputRange: ['-90deg', '0deg'] }) }] }}><Chevron dir="down" /></Animated.View>
        </View>
      </Pressable>
    </View>
  );
}

// ---------- swipe left to delete ----------
export function SwipeRow({ children, onDelete, onPress }: { children: React.ReactNode; onDelete: () => void; onPress?: () => void }) {
  const x = useRef(new Animated.Value(0)).current; const h = useRef(new Animated.Value(1)).current;
  const W = 88; const open = useRef(false); const moved = useRef(false);
  const [armed, setArmed] = React.useState(false); const armedRef = useRef(false);
  const arm = (v: boolean) => { if (armedRef.current !== v) { armedRef.current = v; setArmed(v); } };
  const close = () => { open.current = false; Animated.spring(x, { toValue: 0, useNativeDriver: false, friction: 8 }).start(({ finished }) => finished && arm(false)); };
  const remove = () => Animated.parallel([
    Animated.timing(x, { toValue: -Dimensions.get('window').width, duration: 220, useNativeDriver: false }),
    Animated.timing(h, { toValue: 0, duration: 260, useNativeDriver: false }),
  ]).start(() => onDelete());
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
    onPanResponderTerminationRequest: () => false,
    onPanResponderMove: (_, g) => { moved.current = true; arm(true); x.setValue(Math.min(0, g.dx + (open.current ? -W : 0))); },
    onPanResponderRelease: (_, g) => {
      setTimeout(() => (moved.current = false), 80);
      const d = g.dx + (open.current ? -W : 0);
      if (d < -220) remove();
      else if (d < -W / 2) { open.current = true; Animated.spring(x, { toValue: -W, useNativeDriver: false, friction: 8 }).start(); }
      else close();
    },
    onPanResponderTerminate: () => close(),
  })).current;
  return (
    <Animated.View style={{ overflow: 'hidden', maxHeight: h.interpolate({ inputRange: [0, 1], outputRange: [0, 200] }), opacity: h }}>
      {armed ? (
        <Animated.View style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: W, opacity: x.interpolate({ inputRange: [-2, 0], outputRange: [1, 0], extrapolate: 'clamp' }) }}>
          <Pressable onPress={remove} style={{ flex: 1, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Tx s="label" style={{ color: C.bg }}>Delete</Tx>
          </Pressable>
        </Animated.View>
      ) : null}
      <Animated.View style={{ backgroundColor: C.bg, transform: [{ translateX: x }] }} {...pan.panHandlers}>
        <Pressable disabled={!onPress} onPress={() => { if (moved.current) return; if (open.current) return close(); onPress?.(); }}>{children}</Pressable>
      </Animated.View>
    </Animated.View>
  );
}

// ---------- scroll wheel (Cronometer-style picker) ----------
export function Wheel({ values, value, onChange, format, width = 96 }: { values: number[]; value: number; onChange: (v: number) => void; format: (v: number) => string; width?: number }) {
  const IH = 40; const ref = useRef<any>(null);
  const idx = Math.max(0, values.indexOf(value));
  useEffect(() => { setTimeout(() => ref.current?.scrollTo({ y: idx * IH, animated: false }), 0); }, []);
  const settle = (y: number) => { const i = Math.max(0, Math.min(values.length - 1, Math.round(y / IH))); if (values[i] !== value) onChange(values[i]); };
  return (
    <View style={{ width, height: IH * 5 }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: IH * 2, left: 0, right: 0, height: IH, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.ink }} />
      <ScrollView ref={ref} showsVerticalScrollIndicator={false} snapToInterval={IH} decelerationRate="fast" nestedScrollEnabled
        contentContainerStyle={{ paddingVertical: IH * 2 }}
        onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => { if (Platform.OS === 'web') settle(e.nativeEvent.contentOffset.y); }}
        onScroll={Platform.OS === 'web' ? (e) => settle(e.nativeEvent.contentOffset.y) : undefined} scrollEventThrottle={64}>
        {values.map((v) => (
          <View key={v} style={{ height: IH, alignItems: 'center', justifyContent: 'center' }}>
            <Tx s={v === value ? 'smallValue' : 'row'} style={{ color: v === value ? C.ink : C.muted }}>{format(v)}</Tx>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

// ---------- −  value  + ----------
export function Stepper({ label, onMinus, onPlus }: { label: string; onMinus: () => void; onPlus: () => void }) {
  const btn = { width: 48, height: 48, borderWidth: 1, borderColor: C.line, alignItems: 'center' as const, justifyContent: 'center' as const };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable onPress={onMinus} style={btn}><Tx s="smallValue">−</Tx></Pressable>
      <Tx s="value" style={{ flex: 1, textAlign: 'center' }}>{label}</Tx>
      <Pressable onPress={onPlus} style={btn}><Tx s="smallValue">+</Tx></Pressable>
    </View>
  );
}

export const SheetTop = ({ label, onClose, closeLabel = 'Close' }: { label: string; onClose: () => void; closeLabel?: string }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
    <Tx s="label">{label}</Tx>
    <Pressable hitSlop={12} onPress={onClose}><Tx s="label" style={{ color: C.ink }}>{closeLabel}</Tx></Pressable>
  </View>
);

export const Divider = () => <View style={{ height: 1, backgroundColor: C.line }} />;
export const Dashed = () => <Svg height={1} width="100%"><Line x1="0" y1="0.5" x2="100%" y2="0.5" stroke={C.muted} strokeDasharray="2 3" /></Svg>;

// ---------- favorite star ----------
export function Star({ on, size = 22 }: { on: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 3.2l2.6 5.6 6.1.7-4.5 4.2 1.2 6.1L12 16.8l-5.4 3 1.2-6.1-4.5-4.2 6.1-.7z" fill={on ? C.ink : 'none'} stroke={C.ink} strokeWidth={1.2} strokeLinejoin="round" />
    </Svg>
  );
}

// ---------- ⋯ more button ----------
export function More({ onPress }: { onPress: () => void }) {
  return (
    <Pressable hitSlop={10} onPress={onPress} style={{ width: 28, height: 32, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={20} height={4} viewBox="0 0 20 4">{[2, 10, 18].map((x) => <Circle key={x} cx={x} cy={2} r={1.6} fill={C.ink} />)}</Svg>
    </Pressable>
  );
}

// ---------- (i) info button ----------
export function Info({ onPress }: { onPress: () => void }) {
  return (
    <Pressable hitSlop={10} onPress={onPress} style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: C.muted, alignItems: 'center', justifyContent: 'center' }}>
      <Tx s="caption" style={{ fontSize: 10, lineHeight: 12, letterSpacing: 0, textTransform: 'none', fontFamily: F.serif }}>i</Tx>
    </Pressable>
  );
}
