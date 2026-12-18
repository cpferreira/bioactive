import React from 'react';
import { View, Pressable, Linking } from 'react-native';
import { Screen, Title, Section, Tx } from '../src/ui';
import { REF, LINKS, TIER } from '../src/scoring';
import { PILLARS } from '../src/data/foods';
import { pillarLabel } from '../src/engine';
import { C } from '../src/theme';

const P = ({ children }: { children: string }) => <Tx s="body" style={{ paddingTop: 16 }}>{children}</Tx>;
const Link = ({ label, url }: { label: string; url: string }) => (
  <Pressable onPress={() => Linking.openURL(url)}><Tx s="caption" style={{ marginTop: 6, color: C.ink, textDecorationLine: 'underline' }}>{label}</Tx></Pressable>
);

export default function Methods() {
  return (
    <Screen back>
      <Title>How scores work</Title>
      <Section label="Amounts" />
      <P>For each compound, the app estimates the amount in one serving: lab values from USDA FoodData Central, measured averages from Phenol-Explorer and the USDA Flavonoid Database, or an estimate built from the food’s ingredients.</P>
      <Section label="Levels" />
      <P>Each amount is compared with a daily reference amount, listed below with its source. Following the FDA’s rule for nutrition labels, a serving with 20% or more of the daily amount is High, 10–19% is Moderate, 2–9% is Low, and less is None. Caffeine and live cultures use the per-serving amounts set by EFSA and Health Canada instead.</P>
      <Section label="Health scores" />
      <P>Each area’s score is the share of its daily targets you reached, weighted by how strong the evidence is for each compound in that area (Strong 25, Moderate 15, Early 6). Once you reach a compound’s daily amount, more of it doesn’t add points. A food’s points are what one serving adds to an empty day.</P>
      <P>These are estimates for general wellness, not a diagnosis or medical advice.</P>
      <Section label="Daily reference amounts" />
      {Object.entries(REF).map(([name, r]) => (
        <View key={name} style={{ paddingTop: 16 }}>
          <Tx s="body">{name} · {r.label}</Tx>
          <Tx s="desc" style={{ marginTop: 4 }}>{r.basis}.</Tx>
          <Link label={r.source} url={r.url} />
        </View>
      ))}
      <Section label="Evidence weights" />
      {PILLARS.map((p) => (
        <View key={p} style={{ paddingTop: 16 }}>
          <Tx s="body">{pillarLabel(p)}</Tx>
          {LINKS[p].map(([n, t, why]) => <Tx key={n} s="desc" style={{ marginTop: 4 }}>{n} · {t} ({TIER[t]}) · {why}</Tx>)}
        </View>
      ))}
      <Section label="Ingredient safety" />
      <P>Each ingredient and additive is rated on its own evidence from FDA and EFSA reviews and human studies. A day’s safety score is the calorie-weighted average of the foods you logged. Foods without ingredient data are left out.</P>
      <Section label="Data sources" />
      <P>Nutrients: USDA FoodData Central and Open Food Facts. Polyphenols: Phenol-Explorer (Neveu et al., Database 2010; Rothwell et al., Database 2013) and the USDA Database for the Flavonoid Content of Selected Foods, Release 3.3. Glucoraphanin: USDA and ODS-NIH Database for the Glucosinolate Content of Foods, Release 1.0. Spermidine: Ali et al., Food & Nutrition Research 2011. Prebiotic fiber: Van Loo et al. 1995 (inulin), Johnson et al. and Njoumi et al. 2019 (legume oligosaccharides). Live cultures: Rezac et al., Frontiers in Microbiology 2018, and the IDFA Live & Active Cultures seal. Cooking losses: USDA Table of Nutrient Retention Factors, Release 6.</P>
    </Screen>
  );
}
