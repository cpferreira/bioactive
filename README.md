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

Health scores and compound levels are bundled for the 17 foods in `src/data/foods.ts`. Every food found by search or barcode is sent to the analysis server (below), which estimates its scores.

## Food analysis (AI + USDA)

`supabase/functions/analyze` runs on the server so the AI key never ships in the app:

1. Claude breaks the product into its whole-food ingredients with gram amounts per serving (from the name and ingredient list), rates each ingredient for safety, and gives levels for compound classes USDA doesn't measure (polyphenols, anthocyanins, live cultures, sulforaphane…).
2. Each ingredient is matched to a USDA FoodData Central food (SR Legacy / Foundation).
3. Measured compounds — lutein + zeaxanthin, beta-carotene, lycopene, EPA + DHA, ALA, choline, plant sterols, caffeine, fiber — and micronutrients are summed from USDA values, calibrated to the label's calories.
4. Compounds are weighted by evidence strength into the six pillar scores. Results are cached per product in the `analyses` table, so each product is analyzed once for everyone.

The app labels every number by where it came from: USDA amount, AI-estimated level, or "est." for micros the label doesn't list.

### Set up the server (one time)

1. Create a free project at supabase.com.
2. Get an Anthropic API key at console.anthropic.com (add a few dollars of credit) and a free USDA key at fdc.nal.usda.gov/api-key-signup.
3. In this folder:
   ```
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-... USDA_API_KEY=...
   npx supabase functions deploy analyze
   ```
4. Copy `.env.example` to `.env` and fill in the USDA key plus the project URL and anon key (Supabase → Settings → API). Restart `npx expo start`.

Optional: `npx supabase secrets set ANALYSIS_MODEL=claude-sonnet-5-5` for a stronger (pricier) model; the default is `claude-haiku-5-5`.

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

## Accounts, sync and server food lookups (v0.7)

Deploy once:

```
npx supabase db push --remote
npx supabase functions deploy food --use-api
npx supabase functions deploy delete-account --use-api
```

After that, food search, food details and barcodes go through the `food` function (USDA key stays a Supabase secret),
so `EXPO_PUBLIC_USDA_KEY` can be removed from `.env`. Sign in from Profile → Account; sync covers the logbook,
custom foods, favorites, targets and preferences (newest change per day wins).
