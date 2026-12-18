"""Build src/data/phenol-explorer.json from the Phenol-Explorer 3.6 composition data.

Usage: python3 scripts/import_phenol_explorer.py path/to/composition-data.xlsx
Source: http://phenol-explorer.eu/downloads (Neveu et al., Database 2010; Rothwell et al., Database 2013).
Commercial use of the data requires the authors' explicit permission.

Per food it stores, per 100 g (or 100 ml):
  total        total polyphenols (Folin assay) if measured, else the sum of individual compounds
  classes      sums by class (Anthocyanins, Flavanols, Flavonols, Phenolic acids, Lignans, ...)
  compounds    every individual compound: mean, min, max, number of samples, PubMed IDs
"""
import json, sys, collections, openpyxl

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else 'src/data/phenol-explorer.json'
ws = openpyxl.load_workbook(src, read_only=True).worksheets[0]
rows = list(ws.iter_rows(values_only=True))
H = {k: i for i, k in enumerate(rows[0])}
r3 = lambda v: None if v is None else round(float(v), 3)

foods = collections.OrderedDict()
for r in rows[1:]:
    name = r[H['food']]
    if not name or r[H['mean']] is None: continue
    unit = (r[H['units']] or '').lower()
    if 'dry weight' in unit: continue  # 2 rows; not comparable to fresh weight
    f = foods.setdefault(name, {'group': r[H['food_group']], 'sub': r[H['food_sub_group']], 'unit': 'ml' if 'ml' in unit else 'g', 'rows': []})
    f['rows'].append(r)

def class_of(r):
    g, s = r[H['compound_group']], r[H['compound_sub_group']]
    if g == 'Flavonoids': return s or 'Flavonoids'
    return g

result = {}
for name, f in foods.items():
    rows_ = f['rows']
    chrom = [r for r in rows_ if r[H['experimental_method_group']] == 'Chromatography']
    hyd = [r for r in rows_ if r[H['experimental_method_group']] == 'Chromatography after hydrolysis']
    proanth = [r for r in rows_ if 'proanthocyanidins' in (r[H['experimental_method_group']] or '')]
    folin = [r for r in rows_ if r[H['experimental_method_group']] == 'Folin assay']
    ph = [r for r in rows_ if 'pH differential' in (r[H['experimental_method_group']] or '')]
    # Individual compounds: direct chromatography first; compounds only measured after hydrolysis fill in
    seen = {r[H['compound']] for r in chrom}
    indiv = chrom + [r for r in hyd if r[H['compound']] not in seen] + proanth
    compounds, classes = [], collections.defaultdict(lambda: [0.0, 0.0, 0.0])
    for r in indiv:
        mean, mn, mx = r3(r[H['mean']]), r3(r[H['min']]), r3(r[H['max']])
        mn = mean if mn is None else mn; mx = mean if mx is None else mx
        cl = class_of(r)
        if cl == 'Polyphenols, total': continue
        c = classes[cl]; c[0] += mean; c[1] += mn; c[2] += mx
        pm = str(r[H['pubmed_ids']] or '').replace(' ', '').split(';')
        compounds.append([r[H['compound']], cl, mean, mn, mx, int(r[H['n']] or 0), [p for p in pm if p][:3]])
    if ph:  # total anthocyanins by pH differential, when measured
        r = ph[0]; classes['Anthocyanins'] = [r3(r[H['mean']]), r3(r[H['min']] or r[H['mean']]), r3(r[H['max']] or r[H['mean']])]
    if folin:
        r = folin[0]; total = {'mean': r3(r[H['mean']]), 'min': r3(r[H['min']] if r[H['min']] is not None else r[H['mean']]), 'max': r3(r[H['max']] if r[H['max']] is not None else r[H['mean']]), 'n': int(r[H['n']] or 0), 'method': 'folin'}
    elif classes:
        s = [sum(v[i] for v in classes.values()) for i in range(3)]
        total = {'mean': round(s[0], 3), 'min': round(s[1], 3), 'max': round(s[2], 3), 'n': sum(c[5] for c in compounds), 'method': 'sum'}
    else:
        total = None
    compounds.sort(key=lambda c: -c[2])
    result[name] = {'group': f['group'], 'sub': f['sub'], 'unit': f['unit'], 'total': total,
                    'classes': {k: [round(v[0], 3), round(v[1], 3), round(v[2], 3)] for k, v in sorted(classes.items(), key=lambda kv: -kv[1][0])},
                    'compounds': compounds}

json.dump({'source': 'Phenol-Explorer 3.6', 'foods': result}, open(out, 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(result), 'foods ->', out)
