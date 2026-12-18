"""Build src/data/usda-flavonoids.json from the USDA Database for the Flavonoid Content of
Selected Foods, Release 3.3 (Flav_R03-3.accdb, https://www.ars.usda.gov, Methods and Application
of Food Composition Laboratory). US government data: public domain.

Usage: pip install access-parser; python3 scripts/import_usda_flavonoids.py Flav_R03-3.accdb
Values are mg per 100 g edible portion. Food keys are USDA NDB numbers (same as FoodData Central SR Legacy).
"""
import json, sys, collections
from access_parser import AccessParser

db = AccessParser(sys.argv[1])
out = sys.argv[2] if len(sys.argv) > 2 else 'src/data/usda-flavonoids.json'
T = lambda name: db.parse_table(name)
des, dat, nd = T('FOOD_DES'), T('FLAV_DAT'), T('NUTR_DEF')
nutr = {nd['Nutr_no'][i]: (nd['Nutrient name'][i], nd['Flav_Class'][i]) for i in range(len(nd['Nutr_no']))}
foods = {des['NDB_No'][i]: {'name': des['Long_Desc'][i], 'classes': collections.defaultdict(lambda: [0.0, 0.0, 0.0]), 'compounds': []} for i in range(len(des['NDB_No']))}
r3 = lambda v: None if v is None else round(float(v), 3)
for i in range(len(dat['NDB_No'])):
    f = foods.get(dat['NDB_No'][i]); val = dat['Flav_Val'][i]
    if f is None or val is None: continue
    name, cls = nutr.get(dat['Nutr_no'][i], (dat['Nutr_no'][i], 'Other'))
    mn = dat['Min'][i] if dat['Min'][i] is not None else val; mx = dat['Max'][i] if dat['Max'][i] is not None else val
    c = f['classes'][cls]; c[0] += val; c[1] += mn; c[2] += mx
    f['compounds'].append([name, cls, r3(val), r3(mn), r3(mx), int(dat['n'][i] or 0)])
res = {}
for k, f in foods.items():
    if not f['compounds']: continue
    f['compounds'].sort(key=lambda c: -c[2])
    res[k] = {'name': f['name'], 'classes': {c: [round(v[0], 3), round(v[1], 3), round(v[2], 3)] for c, v in sorted(f['classes'].items(), key=lambda kv: -kv[1][0])}, 'compounds': f['compounds']}
json.dump({'source': 'USDA Flavonoid Database, Release 3.3', 'foods': res}, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(res), 'foods ->', out)
