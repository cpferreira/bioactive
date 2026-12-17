import React from 'react';
import { Screen, Title, Section, Tx } from '../src/ui';

const P = ({ children }: { children: string }) => <Tx s="body" style={{ paddingTop: 16 }}>{children}</Tx>;

export default function Methods() {
  return (
    <Screen back>
      <Title>How scores work</Title>
      <Section label="Health scores" />
      <P>Each food earns points toward six areas: gut, heart and metabolism, inflammation and defense, brain and energy, cellular repair, and eyes and skin. Points come from the compounds a food contains, weighted by amount and by how strong the evidence is. A day’s score is the sum of its foods, capped at 100.</P>
      <Section label="Ingredient safety" />
      <P>Each ingredient and additive is rated on its own evidence from FDA and EFSA reviews and human studies. A day’s safety score is the calorie-weighted average of the foods you logged. Foods without ingredient data are left out.</P>
      <Section label="Evidence levels" />
      <P>Strong means repeated human trials. Moderate means some human trials or consistent observational data. Early means animal or cell studies only.</P>
      <Section label="Nutrients" />
      <P>Calories, macros and micronutrients come from USDA FoodData Central or the product’s label. Daily values follow FDA reference amounts for adults.</P>
    </Screen>
  );
}
