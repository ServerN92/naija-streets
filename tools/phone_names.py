"""Make server/src/phonenames.tsv: the shop names of Android phones, from Google Play's public list.

    python tools/phone_names.py supported_devices.csv

The list: https://storage.googleapis.com/play_public/supported_devices.csv (a text file, about 5 MB).
Only the makers sold most in Nigeria and West Africa are kept. One line per phone: what the phone calls itself, a tab, its shop name.
"""
import csv, io, pathlib, re, sys

BRANDS = {'tecno': 'Tecno', 'infinix': 'Infinix', 'itel': 'itel', 'samsung': 'Samsung', 'xiaomi': 'Xiaomi', 'redmi': 'Redmi', 'poco': 'Poco', 'oppo': 'Oppo', 'realme': 'Realme', 'vivo': 'Vivo',
          'google': 'Google', 'huawei': 'Huawei', 'honor': 'Honor', 'nokia': 'Nokia', 'hmd': 'HMD', 'motorola': 'Motorola', 'oneplus': 'OnePlus', 'gionee': 'Gionee', 'nothing': 'Nothing', 'umidigi': 'Umidigi', 'oukitel': 'Oukitel', 'villaon': 'Villaon', 'freeyond': 'FreeYond'}
rows = list(csv.reader(io.StringIO(pathlib.Path(sys.argv[1]).read_bytes().decode('utf-16'))))[1:]
out = {}
for r in rows:
    if len(r) < 4 or r[0].strip().lower() not in BRANDS: continue
    key, brand, model = r[0].strip().lower(), BRANDS[r[0].strip().lower()], r[3].strip()
    name = re.sub(r'[^\w .+\-/()]', '', r[1]).strip()
    name = re.sub(rf'^({re.escape(key)}\s*)+', '', name, flags=re.I).strip(' -')
    name = ' '.join(w.capitalize() if w.isalpha() and w.isupper() and len(w) > 3 else w for w in name.split())   # SPARK Go 1 -> Spark Go 1
    if not model or not name or not model.isascii() or not name.isascii() or name.lower() == model.lower(): continue
    if key == 'samsung': model = re.sub(r'^(SM-[A-Z]\d{3})[A-Z0-9]*$', r'\1', model)   # SM-A155F, SM-A155M: the same phone
    L = out.setdefault(model.lower(), []); full = f'{brand} {name}'
    if full.lower() not in [x.lower() for x in L]: L.append(full)
def join(L):   # one code, several shop names: two at most
    L = [x for x in L if not any(y != x and y.lower().startswith(x.lower() + ' ') for y in L)] if len(L) > 2 else L
    a = L[0]; b = L[1] if len(L) > 1 else ''
    return a if not b else f'{a} or {b.split(" ", 1)[1] if b.split()[0] == a.split()[0] else b}'
f = pathlib.Path(__file__).resolve().parent.parent / 'server' / 'src' / 'phonenames.tsv'
f.write_text(''.join(f'{k}\t{join(v)}\n' for k, v in sorted(out.items())), encoding='utf-8', newline='\n')
print(len(out), 'phones,', f.stat().st_size // 1024, 'KB')
