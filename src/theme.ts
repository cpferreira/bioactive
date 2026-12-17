// Design tokens exported from the Figma file "Bioactive Nutrition App — Prototype"
export const C = {
  bg: '#0b0b0c',
  surface: '#161617',
  ink: '#f2efe9',
  muted: '#9e9b94',
  line: '#2c2c2e',
  track: '#1c1c1e',
  accent: '#c8856a',
  scrim: 'rgba(0,0,0,0.72)',
};

export const F = {
  serif: 'InstrumentSerif_400Regular',
  sansLight: 'Inter_300Light',
  sans: 'Inter_400Regular',
  mono: 'IBMPlexMono_400Regular',
};

// Text styles (Figma: Serif/Display 64 … Mono/Caption 9)
export const T = {
  display: { fontFamily: F.serif, fontSize: 64, lineHeight: 76, letterSpacing: -1.28, color: C.ink },
  title: { fontFamily: F.serif, fontSize: 48, lineHeight: 58, letterSpacing: -0.48, color: C.ink },
  value: { fontFamily: F.serif, fontSize: 32, lineHeight: 40, letterSpacing: -0.32, color: C.ink },
  rowValue: { fontFamily: F.serif, fontSize: 24, letterSpacing: -0.24, color: C.ink },
  smallValue: { fontFamily: F.serif, fontSize: 20, letterSpacing: -0.2, color: C.ink },
  row: { fontFamily: F.sansLight, fontSize: 15, color: C.ink },
  body: { fontFamily: F.sansLight, fontSize: 14, lineHeight: 21, color: C.ink },
  desc: { fontFamily: F.sansLight, fontSize: 13, lineHeight: 20, color: C.muted },
  small: { fontFamily: F.sans, fontSize: 12, lineHeight: 20, color: C.muted },
  button: { fontFamily: F.mono, fontSize: 11.5, letterSpacing: 2.5, textTransform: 'uppercase' as const, color: C.ink },
  label: { fontFamily: F.mono, fontSize: 10.5, letterSpacing: 1.6, textTransform: 'uppercase' as const, color: C.muted },
  caption: { fontFamily: F.mono, fontSize: 9, letterSpacing: 1.2, textTransform: 'uppercase' as const, color: C.muted },
};

export const S = {
  pad: 24, // screen side padding
  sectionGap: 24, // visual gap above every full-width section rule
  rowPad: 16,
  width: 390,
};

export const ease = { sheet: [0.32, 0.72, 0, 1] as const, duration: 450 };
