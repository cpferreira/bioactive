"""Import glucoraphanin from the USDA and ODS-NIH Database for the Glucosinolate Content of Foods, Release 1.0 (May 2026).
Download: https://www.ars.usda.gov/ARSUserFiles/80400535/Data/Glucosinolates/GLUCOSINOLATE_DATABASE_RELEASE_1.xlsx
Usage: python3 scripts/import_usda_glucosinolates.py GLUCOSINOLATE_DATABASE_RELEASE_1.xlsx src/data/usda-glucosinolates.json
Output: food description -> glucoraphanin mg/100 g fresh weight {mean (N-weighted across cultivars), min, max, n, cultivars}.
"""
import json, sys, openpyxl

def num(v):
    try: return float(v)
    except (TypeError, ValueError): return None

wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
acc = {}
for ws in wb.worksheets[:4]:
    rows = list(ws.iter_rows(values_only=True))
    names = rows[1]
    col = next((i for i, v in enumerate(names) if isinstance(v, str) and v.strip().lower() == 'glucoraphanin'), None)
    if col is None: continue
    for r in rows[5:]:
        desc = r[0]
        if not isinstance(desc, str) or not desc.strip(): continue
        mean = num(r[col])
        if mean is None and str(r[col]).strip().upper() in ('ND', 'TRACE'): mean = 0.0
        if mean is None: continue
        n = int(num(r[3]) or 1)
        lo, hi = num(r[col + 2]), num(r[col + 3])
        a = acc.setdefault(desc.strip(), {'sum': 0.0, 'n': 0, 'min': None, 'max': None, 'cultivars': 0})
        a['sum'] += mean * n; a['n'] += n; a['cultivars'] += 1
        for v in (lo if lo is not None else mean,):
            a['min'] = v if a['min'] is None else min(a['min'], v)
        for v in (hi if hi is not None else mean,):
            a['max'] = v if a['max'] is None else max(a['max'], v)
out = {k: {'mean': round(a['sum'] / a['n'], 2), 'min': round(a['min'], 2), 'max': round(a['max'], 2), 'n': a['n'], 'cultivars': a['cultivars']} for k, a in sorted(acc.items()) if a['n']}
json.dump(out, open(sys.argv[2], 'w'), indent=0, ensure_ascii=False)
print(len(out), 'foods')

# Groups the app matches ingredient names against (raw vs cooked kept apart; microgreens left out)
import re
GROUPS = [('broccoli sprout', r'^broccoli sprouts'), ('red cabbage', r'^cabbage, red'), ('broccoli', r'^broccoli,'), ('brussels', r'^brussels sprouts'),
          ('cabbage', r'^cabbage'), ('cauliflower', r'^cauliflower'), ('kale', r'^kale'), ('collard', r'^collards'), ('kohlrabi', r'^kohlrabi'),
          ('mustard green', r'^mustard greens'), ('radish', r'^radish'), ('rutabaga', r'^rutabaga')]
COOKED = re.compile(r'cooked|boiled|steamed|blanched|microwaved')
groups = []
for key, pat in GROUPS:
    for cooked in (False, True):
        rows = [(k, a) for k, a in acc.items() if re.search(pat, k.lower()) and 'microgreen' not in k.lower() and bool(COOKED.search(k.lower())) == cooked
                and not (key == 'cabbage' and k.lower().startswith('cabbage, red')) and not (key == 'broccoli' and 'sprout' in k.lower())]
        if not rows: continue
        n = sum(a['n'] for _, a in rows)
        groups.append({'key': key, 'cooked': cooked, 'mean': round(sum(a['sum'] for _, a in rows) / n, 2),
                       'min': round(min(a['min'] for _, a in rows), 2), 'max': round(max(a['max'] for _, a in rows), 2), 'n': n, 'foods': len(rows)})
json.dump({'foods': out, 'groups': groups}, open(sys.argv[2], 'w'), indent=0, ensure_ascii=False)
for g in groups: print(g)
