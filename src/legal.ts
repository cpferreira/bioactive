// Privacy policy and disclaimer: one source for the in-app screens and the web page (scripts/build_privacy_page.ts → docs/privacy.html).
// Not legal advice; have the final version reviewed before launch.

export const CONTACT_EMAIL = 'CONTACT_EMAIL'; // TODO: replace with the address you'll answer privacy questions at
export const EFFECTIVE = 'December 18, 2026';

export const DISCLAIMER =
  'Bioactive gives estimates for general wellness. It doesn’t diagnose, treat, cure or prevent any disease, and it isn’t a substitute for advice from a doctor or registered dietitian. Compound amounts are averages from published data, and real foods vary with variety, ripeness, storage and cooking. Talk to a health professional before changing your diet for a medical reason, if you’re pregnant or breastfeeding, or if you take medicine that food can affect.';

export type Section = { title: string; body: string[] };

export const PRIVACY: Section[] = [
  { title: 'The short version', body: [
    'Bioactive works without an account, and everything you log stays on your phone. If you create an account, your data is backed up to our database so it can sync between your devices.',
    'We don’t sell your data, show ads, or use tracking or analytics tools. Apple Health data is never used for advertising or shared with data brokers.',
  ] },
  { title: 'What stays on your phone', body: [
    'Your logbook (foods, amounts, meals, water, workouts), custom foods and recipes, favorites, shopping list, daily targets, settings, and the details you give during setup (name, sex, age, height, weight, activity level and goal).',
    'If you turn on Apple Health, the app reads workouts, step counts and active energy to show your activity and, if you choose, adjust your calorie target. It never writes to Apple Health.',
  ] },
  { title: 'If you create an account', body: [
    'We store your email address and a securely hashed password with Supabase, our database and sign-in provider.',
    'The data listed above, including workouts read from Apple Health, is copied to your account so it syncs across your devices. Only you can read it; our database rules block every other account.',
    'You can delete your account and everything synced to it at any time from Profile → Account → Delete account. Signing out keeps your data on the phone and stops syncing.',
  ] },
  { title: 'What leaves your phone to work', body: [
    'Food search and barcodes: your search words and scanned barcodes go to our server, which looks them up in USDA FoodData Central. Barcodes USDA doesn’t know, and some searches, go straight to Open Food Facts.',
    'Food analysis: to estimate compounds and ingredient safety, a food’s name, brand and ingredient list (never your identity or logbook) go to our server, which uses Anthropic’s Claude model and USDA data. Results are cached so other users looking up the same food get them too.',
    'Studies: the compound and health area you’re reading about go to our server, which searches PubMed (US National Library of Medicine) and uses Claude to summarize abstracts.',
    'Nearby stores: only when you open that screen and allow location, your location, rounded to about 1 km, goes to OpenStreetMap’s public Overpass servers to find stores within 4 km. We don’t store it.',
    'Reports: if you report a problem with a food, we receive the food, the issue you picked and your note, with no account or device information.',
  ] },
  { title: 'Who processes data for us', body: [
    'Supabase (database, sign-in and server functions), Anthropic (food analysis and study summaries; Anthropic’s commercial terms say API inputs aren’t used to train its models), USDA FoodData Central, Open Food Facts, PubMed, and OpenStreetMap. Each receives only what’s described above.',
  ] },
  { title: 'How long we keep it', body: [
    'Account data: until you delete your account. Cached food lookups and analyses: up to 30 days, or longer for analyses, which contain no personal data. Food reports: until they’re reviewed.',
  ] },
  { title: 'Children', body: [
    'Bioactive isn’t meant for children under 13, and we don’t knowingly collect data from them. If you think a child has created an account, contact us and we’ll delete it.',
  ] },
  { title: 'Your choices and rights', body: [
    'You can see and change everything you’ve logged in the app, export it by syncing to a new device, and delete it by deleting your account or the app. Depending on where you live, you may have rights to access, correct, delete or move your data; contact us to use them.',
  ] },
  { title: 'Changes and contact', body: [
    `We’ll update this policy when the app’s data use changes, and show the new date here. Questions: ${CONTACT_EMAIL}.`,
  ] },
];
