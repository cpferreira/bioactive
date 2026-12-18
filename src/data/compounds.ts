// Compound glossary. "What it is" text mirrors the Figma Glossary pages.
export type Compound = { name: string; what: string; strength: 'Strong' | 'Moderate' | 'Mixed' | 'Early'; study: string; reference: string; unit: string };

export const COMPOUNDS: Compound[] = [
  { name: 'Flavanols', what: 'Catechins and their chains (proanthocyanidins) in cocoa, tea, apples, berries and grapes. They help blood vessels relax.', strength: 'Moderate', study: 'Human trials', reference: '200 mg / day (cocoa flavanols)', unit: 'mg' },
  { name: 'Isoflavones', what: 'Plant compounds in soy foods like tofu, edamame and soy milk that act weakly like estrogen.', strength: 'Moderate', study: 'Human trials', reference: 'None yet', unit: 'mg' },
  { name: 'Lycopene', what: 'The red carotenoid in tomatoes, watermelon and pink grapefruit. Cooking with a little fat makes it easier to absorb.', strength: 'Moderate', study: 'Observational', reference: 'None yet', unit: 'µg' },
  { name: 'Dietary fiber', what: 'Plant carbohydrates you can’t digest. They slow digestion, feed gut bacteria and help lower LDL cholesterol.', strength: 'Strong', study: 'Human trials', reference: '25–38 g / day', unit: 'g' },
  { name: 'Live cultures', what: 'Live bacteria added during fermentation. Some survive digestion and interact with your gut bacteria for a short time.', strength: 'Moderate', study: 'Human trials', reference: '≥1 billion CFU / serving', unit: 'billion CFU' },
  { name: 'Postbiotics', what: 'Lactic acid and peptides formed during fermentation.', strength: 'Early', study: 'Animal', reference: 'None yet', unit: 'mg' },
  { name: 'Prebiotic fiber', what: 'Fibers like inulin and resistant starch that you can’t digest. They feed the bacteria that live in your gut.', strength: 'Strong', study: 'Human trials', reference: '~5 g / day', unit: 'g' },
  { name: 'Polyphenols', what: 'Plant compounds in berries, tea, cocoa and olive oil.', strength: 'Moderate', study: 'Observational', reference: '~500 mg / day', unit: 'mg' },
  { name: 'Soluble fiber & plant sterols', what: 'Soluble fiber (oats, beans) forms a gel that traps bile acids, and plant sterols (nuts, seeds) block cholesterol absorption in the gut.', strength: 'Strong', study: 'Human trials', reference: '~3 g / day beta-glucan', unit: 'g' },
  { name: 'Omega-3 fats', what: 'Essential fats (ALA from plants, EPA and DHA from fish) that become part of your cell membranes.', strength: 'Moderate', study: 'Human trials', reference: '~250–500 mg / day EPA + DHA', unit: 'mg' },
  { name: 'Fermentation peptides', what: 'Peptides formed when milk ferments, studied for effects on blood pressure.', strength: 'Early', study: 'Human trials', reference: 'None yet', unit: 'mg' },
  { name: 'Dairy fats (CLA)', what: 'Conjugated linoleic acid, a natural fat in whole milk. Human results are mixed.', strength: 'Mixed', study: 'Human trials', reference: 'None yet', unit: 'mg' },
  { name: 'Fermentation compounds', what: 'Compounds made by cultures during fermentation, being studied for effects on inflammation markers.', strength: 'Early', study: 'Animal', reference: 'None yet', unit: 'mg' },
  { name: 'Choline', what: 'A nutrient your body uses to build cell membranes and make acetylcholine, a messenger for memory and muscle control.', strength: 'Moderate', study: 'Observational', reference: '425–550 mg / day (Official)', unit: 'mg' },
  { name: 'Milk peptides', what: 'Peptides from fermented milk, studied for effects on stress and sleep.', strength: 'Early', study: 'Human trials', reference: 'None yet', unit: 'mg' },
  { name: 'Caffeine & L-theanine', what: 'Stimulant and calming amino acid found together in tea.', strength: 'Moderate', study: 'Human trials', reference: '~100 mg / ~200 mg', unit: 'mg' },
  { name: 'Anthocyanins', what: 'Blue-purple pigments in berries, studied for memory and blood vessel function.', strength: 'Moderate', study: 'Human trials', reference: '~300 mg / day', unit: 'mg' },
  { name: 'Spermidine', what: 'A compound in fermented and aged foods, studied for its role in cellular cleanup, mostly in animals.', strength: 'Early', study: 'Animal', reference: 'None yet', unit: 'mg' },
  { name: 'Glutathione precursors', what: 'Proteins rich in cysteine, an amino acid the body uses to make glutathione, its main internal antioxidant.', strength: 'Early', study: 'Cell', reference: 'None yet', unit: 'mg' },
  { name: 'Sulforaphane', what: 'Formed when broccoli, kale and other cruciferous vegetables are chopped or chewed.', strength: 'Early', study: 'Human trials', reference: '~20–40 mg / day', unit: 'mg' },
  { name: 'Lutein & zeaxanthin', what: 'Yellow carotenoids that collect in the macula of the retina.', strength: 'Moderate', study: 'Human trials', reference: '~10 mg / day lutein', unit: 'µg' },
  { name: 'Beta-carotene', what: 'An orange pigment the body converts to vitamin A as needed, which supports vision in low light, skin renewal and immune function.', strength: 'Moderate', study: 'Observational', reference: '3–6 mg / day', unit: 'µg' },
  { name: 'Astaxanthin', what: 'A red carotenoid found in salmon, shrimp and algae.', strength: 'Early', study: 'Human trials', reference: '~4–12 mg / day', unit: 'mg' },
];
export const getCompound = (n: string) => COMPOUNDS.find((c) => c.name === n);
