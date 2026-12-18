"""Build src/data/retention.json from the USDA Table of Nutrient Retention Factors, Release 6 (2007),
retn06.txt from https://www.ars.usda.gov (public domain).

Usage: python3 scripts/import_usda_retention.py retn06.txt
Output: { "<cooking method description>": { "<nutrient number>": retention % } }
Only the methods the app's preparation choices map to are kept.
"""
import json, sys
KEEP = {
    'VEG,GREENS,BOILD,LITTLE WATER DRAIN', 'VEG,GREENS,BOILED,WATER COVER DRAIN', 'VEG,GREENS,STIR FRY', 'VEG,GREENS,BAKED',
    'VEG,OTHER,STEAMED', 'VEG,OTHER,BAKED', 'VEG,OTHER,STIR FRY', 'VEG,OTHER,BLD,WATER COVER,DRAINED', 'VEG,OTHER,FRIED',
    'VEG,ROOTS,ETC,STEAMED', 'VEG,ROOTS,ETC,BAKED', 'VEG,ROOTS,ETC,SAUTEED', 'VEG,ROOTS,ETC,BLD,DRAIND,WTR COVER',
    'NUTS,ROASTED', 'FINFISH,>5%FAT,BAKED,WO/DRIPPINGS', 'FINFISH,>5%FAT,BROILED,WO/DRIPPNG', 'FINFISH,>5%FAT,FRIED,WO/COATING',
    'FRUITS,FROZEN', 'FRUITS,FRESH(NOT CITRUS),BAKED',
}
out = {}
for line in open(sys.argv[1], encoding='latin-1'):
    p = [x.strip('~') for x in line.rstrip('\n').split('^')]
    if len(p) < 6 or p[2] not in KEEP: continue
    out.setdefault(p[2], {})[p[3]] = int(p[5])
json.dump({'source': 'USDA Table of Nutrient Retention Factors, Release 6', 'methods': out}, open(sys.argv[2] if len(sys.argv) > 2 else 'src/data/retention.json', 'w'), separators=(',', ':'))
print(len(out), 'methods')
