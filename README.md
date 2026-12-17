# Bioactive

Nutrition tracker that goes past macros: health scores from bioactive compounds, ingredient safety and micronutrient gaps. Built with Expo (React Native) to match the Figma prototype.

## Run it

```
npm install
npx expo start
```

Scan the QR code with Expo Go (iOS/Android), or press `w` for web.

## Live data

- **Food search:** USDA FoodData Central. Get a free key at https://fdc.nal.usda.gov/api-key-signup and put it in `.env` as `EXPO_PUBLIC_USDA_KEY=...` (without one, the rate-limited `DEMO_KEY` is used).
- **Barcodes:** USDA Branded Foods by UPC, then Open Food Facts.
- **Stores nearby:** OpenStreetMap (Overpass API), no key.

Health scores and compound levels are bundled for the 17 foods in `src/data/foods.ts`. Foods from USDA or barcodes count toward calories, macros and micros, but not toward scores until they're added to that table.

## Layout

- `app/`: screens (expo-router; the file path is the route)
- `src/engine.ts`: day totals, scores, gaps, recommendations
- `src/store.ts`: on-device state (zustand + AsyncStorage)
- `src/ui.tsx`, `src/sheets.tsx`, `src/tabbar.tsx`: shared components, bottom sheets, tab bar
- `src/usda.ts`: USDA and Open Food Facts lookups

## Install it as a real app (iPhone)

Apple Health only works in an installed build, not in Expo Go.

1. Join the Apple Developer Program ($99/year).
2. `npx eas-cli@latest login` (your Expo account).
3. `npx eas-cli@latest build -p ios --profile preview`. EAS asks to sign in to your Apple account and sets up certificates. When the build finishes, open the link on your iPhone to install it.
4. For TestFlight or the App Store: `npx eas-cli@latest build -p ios --profile production`, then `npx eas-cli@latest submit -p ios`.
