"""Put the hair job's new output (hair/out after the second make of the people) into the game: hair.json fits/people/caps,
the style and cap glbs, the thumbnail atlas. Keeps every style's name, category, sex, price and atlas index as they are."""
import json, os, shutil
from PIL import Image
OUT = '/mnt/user-data/uploads/Documents/naija_rooms/hair/out'
G = '/home/claude/naija-streets/assets/models/hair'
J = json.load(open(os.path.join(G, 'hair.json')))
new = {}
for sex in ('women', 'men'):
    p = os.path.join(OUT, f'hair_{sex}.json')
    if os.path.exists(p): new[sex] = json.load(open(p))
people = {}
for sex in ('women', 'men'):
    if sex in new: people.update(new[sex]['people'])
J['people'].update(people)
fits = {}
for sex in ('women', 'men'):
    for st in new.get(sex, {}).get('styles', []): fits.setdefault(st['id'], {}).update(st['fits'])
n = 0
for st in J['styles']:
    if st['id'] in fits and isinstance(st.get('fits'), dict): st['fits'].update(fits[st['id']]); n += 1
for sex in ('women', 'men'):
    for cid, who in new.get(sex, {}).get('caps', {}).items(): J['caps'].setdefault(cid, {}).update(who)
copied = 0
for f in os.listdir(OUT):
    if f.endswith('.glb'): shutil.copy(os.path.join(OUT, f), os.path.join(G, f)); copied += 1
# the atlas: each style's thumb at its ti (the women's picture of a shared style, else the men's)
A = J['atlas']; cols, rows, px = A['cols'], A['rows'], 128
old = Image.open(os.path.join(G, A['file'])).convert('RGB'); ow = old.width // cols
atlas = old.resize((cols * px, rows * px))
TH = os.path.join(OUT, 'thumbs'); put = 0
for st in J['styles']:
    if st.get('ti') is None: continue
    order = (st['id'] + '.png', st['id'] + '_m.png') if 'f' in st.get('sex', 'fm') else (st['id'] + '_m.png', st['id'] + '.png')
    for cand in order:
        q = os.path.join(TH, cand)
        if os.path.exists(q):
            im = Image.open(q).convert('RGB'); s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2)).resize((px, px))
            atlas.paste(im, ((st['ti'] % cols) * px, (st['ti'] // cols) * px)); put += 1; break
atlas.save(os.path.join(G, A['file']), 'WEBP', quality=82)
json.dump(J, open(os.path.join(G, 'hair.json'), 'w'), separators=(',', ':'))
print('people', len(J['people']), 'styles refit', n, 'glbs', copied, 'thumbs', put)
