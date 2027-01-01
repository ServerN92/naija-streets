"""Stamp one release id into the page and the game code before publishing.

The page (index.html) and the game code (src/*.js) must always come from the same
release. Run this after every change and before pushing:

    python3 tools/stamp.py

It hashes the current sources and writes the id into:
  index.html  <meta name="ns-build">  and  src/game.js?v=...
  src/game.js const BUILD and the ?v= of its own imports
"""
import hashlib, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = {'index.html': ROOT / 'index.html', 'game': ROOT / 'src' / 'game.js'}
FILES['footballjob'] = ROOT / 'src' / 'footballjob.js'
FILES['char2'] = ROOT / 'src' / 'char2.js'
PATTERNS = {
    'char2': [r"(\./coat\.js\?v=)([^']*)(')"],
    'footballjob': [r"(\./footballapp\.js\?v=)([^']*)(')"],
    'index.html': [r'(<meta name="ns-build" content=")([^"]*)(")', r'(src/game\.js\?v=)([^"]*)(")', r'(src/appui\.css\?v=)([^"]*)(")', r'(src/appui\.js\?v=)([^"]*)(")'],
    'game': [r"(const BUILD=')([^']*)(')", r"(\./joy\.js\?v=)([^']*)(')", r"(\./dancefix\.js\?v=)([^']*)(')", r"(\./clock\.js\?v=)([^']*)(')", r"(\./jewels\.js\?v=)([^']*)(')", r"(\./shoes\.js\?v=)([^']*)(')", r"(\./nails\.js\?v=)([^']*)(')", r"(\./looks\.js\?v=)([^']*)(')", r"(\./dress\.js\?v=)([^']*)(')", r"(\./mapview\.js\?v=)([^']*)(')", r"(\./placeicons\.js\?v=)([^']*)(')", r"(\./char2\.js\?v=)([^']*)(')", r"(\./skater\.js\?v=)([^']*)(')", r"(\./rentals\.js\?v=)([^']*)(')", r"(\./outside\.js\?v=)([^']*)(')", r"(\./faceme\.js\?v=)([^']*)(')", r"(\./phone\.js\?v=)([^']*)(')", r"(\./guide\.js\?v=)([^']*)(')", r"(\./farm\.js\?v=)([^']*)(')", r"(\./farmcrops\.js\?v=)([^']*)(')", r"(\./farmkit\.js\?v=)([^']*)(')", r"(\./farmbody\.js\?v=)([^']*)(')", r"(\./animals\.js\?v=)([^']*)(')", r"(\./nature\.js\?v=)([^']*)(')", r"(\./online\.js\?v=)([^']*)(')", r"(\./business\.js\?v=)([^']*)(')", r"(\./park\.js\?v=)([^']*)(')", r"(\./police\.js\?v=)([^']*)(')", r"(\./football\.js\?v=)([^']*)(')", r"(\./footballjob\.js\?v=)([^']*)(')", r"(\./football/netmatch\.js\?v=)([^']*)(')", r"(\./football/sim\.js\?v=)([^']*)(')", r"(\./home\.js\?v=)([^']*)(')", r"(\./interior\.js\?v=)([^']*)(')", r"(\./suiteshop\.js\?v=)([^']*)(')", r"(\./lets\.js\?v=)([^']*)(')", r"(\./hotel\.js\?v=)([^']*)(')", r"(\./work\.js\?v=)([^']*)(')", r"(\./classroom\.js\?v=)([^']*)(')", r"(\./teach\.js\?v=)([^']*)(')", r"(\./homes\.js\?v=)([^']*)(')", r"(\./club\.js\?v=)([^']*)(')", r"(\./lux\.js\?v=)([^']*)(')", r"(\./resto\.js\?v=)([^']*)(')", r"(\./restosale\.js\?v=)([^']*)(')", r"(\./chatroom\.js\?v=)([^']*)(')", r"(\./people\.js\?v=)([^']*)(')", r"(\./talk\.js\?v=)([^']*)(')", r"(\./livemap\.js\?v=)([^']*)(')", r"(\./news\.js\?v=)([^']*)(')", r"(\./skatesport\.js\?v=)([^']*)(')", r"(\./speedfx\.js\?v=)([^\']*)(\')", r"(\./bankjob\.js\?v=)([^']*)(')", r"(\./faces\.js\?v=)([^']*)(')", r"(\./hoteljob\.js\?v=)([^']*)(')", r"(\./storejob\.js\?v=)([^']*)(')", r"(\./hospital\.js\?v=)([^']*)(')", r"(\./hospjob\.js\?v=)([^']*)(')", r"(\./deskjob\.js\?v=)([^']*)(')", r"(\./deskrooms\.js\?v=)([^']*)(')", r"(\./shopart\.js\?v=)([^']*)(')", r"(\./civil\.js\?v=)([^']*)(')", r"(\./govbuild\.js\?v=)([^']*)(')", r"(\./govrooms\.js\?v=)([^']*)(')", r"(\./guardwear\.js\?v=)([^']*)(')", r"(\./twojobs\.js\?v=)([^']*)(')", r"(\./deskwork\.js\?v=)([^']*)(')", r"(\./coachroom\.js\?v=)([^']*)(')", r"(\./bouncer\.js\?v=)([^']*)(')", r"(\./guardjob\.js\?v=)([^']*)(')", r"(\./nanny\.js\?v=)([^']*)(')", r"(\./dresscode\.js\?v=)([^']*)(')", r"(\./liftui\.js\?v=)([^']*)(')", r"(\./starts\.js\?v=)([^']*)(')", r"(\./checkpoint\.js\?v=)([^']*)(')", r"(\./bankyard\.js\?v=)([^']*)(')", r"(\./school\.js\?v=)([^']*)(')", r"(\./swim\.js\?v=)([^']*)(')", r"(\./tailor\.js\?v=)([^']*)(')", r"(\./villa\.js\?v=)([^']*)(')", r"(\./bath\.js\?v=)([^']*)(')", r"(\./tidy\.js\?v=)([^']*)(')", r"(\./services\.js\?v=)([^']*)(')", r"(\./pets\.js\?v=)([^']*)(')", r"(\./petbody\.js\?v=)([^']*)(')", r"(\./petwear\.js\?v=)([^']*)(')", r"(\./craft\.js\?v=)([^']*)(')", r"(\./dealer\.js\?v=)([^']*)(')", r"(\./grad\.js\?v=)([^']*)(')", r"(\./mega\.js\?v=)([^']*)(')", r"(\./jets\.js\?v=)([^']*)(')", r"(\./fans\.js\?v=)([^']*)(')", r"(\./wet\.js\?v=)([^']*)(')", r"(\./homelife\.js\?v=)([^']*)(')", r"(\./shisha\.js\?v=)([^']*)(')", r"(\./secret\.js\?v=)([^']*)(')", r"(\./seller\.js\?v=)([^']*)(')", r"(\./bag\.js\?v=)([^']*)(')", r"(\./beach\.js\?v=)([^']*)(')", r"(\./ship\.js\?v=)([^']*)(')", r"(\./yacht\.js\?v=)([^']*)(')", r"(\./dancestreet\.js\?v=)([^']*)(')", r"(\./dance\.js\?v=)([^']*)(')", r"(\./lounge\.js\?v=)([^']*)(')", r"(\./hair\.js\?v=)([^']*)(')", r"(\./face\.js\?v=)([^']*)(')", r"(\./pins\.js\?v=)([^']*)(')", r"(\./wayline\.js\?v=)([^']*)(')", r"(\./taxilight\.js\?v=)([^']*)(')", r"(\./worship\.js\?v=)([^']*)(')", r"(\./slim\.js\?v=)([^']*)(')", r"(\./gowns\.js\?v=)([^']*)(')"],
}

def neutral(text, key):
    for p in PATTERNS[key]:
        text = re.sub(p, lambda m: m.group(1) + 'X' + m.group(3), text)
    return text

h = hashlib.sha1()
for key, f in FILES.items():
    h.update(neutral(f.read_text(), key).encode())
for extra in ['src/appui.css', 'src/appui.js', 'src/clock.js', 'src/mapview.js', 'src/placeicons.js', 'src/coat.js', 'src/skater.js', 'src/rentals.js', 'src/outside.js', 'src/faceme.js', 'src/phone.js', 'src/guide.js', 'src/pins.js', 'src/wayline.js', 'src/taxilight.js', 'src/worship.js', 'src/slim.js', 'src/farm.js', 'src/farmcrops.js', 'src/farmkit.js', 'src/farmbody.js', 'src/animals.js', 'src/nature.js', 'src/online.js', 'src/business.js', 'src/park.js', 'src/police.js', 'src/football.js', 'src/footballapp.js', 'src/football/netmatch.js', 'src/football/sim.js', 'src/home.js', 'src/interior.js', 'src/suiteshop.js', 'src/suites.js', 'src/lets.js', 'src/hotel.js', 'src/work.js', 'src/classroom.js', 'src/teach.js', 'src/homes.js', 'src/club.js', 'src/lux.js', 'src/resto.js', 'src/restosale.js', 'src/chatroom.js', 'src/people.js', 'src/talk.js', 'src/livemap.js', 'src/chatlook.js', 'src/news.js', 'src/joy.js', 'src/dancefix.js', 'src/skatesport.js', 'src/speedfx.js', 'src/bankjob.js', 'src/hoteljob.js', 'src/storejob.js', 'src/hospital.js', 'src/hospjob.js', 'src/deskjob.js', 'src/deskrooms.js', 'src/shopart.js', 'src/civil.js', 'src/govbuild.js', 'src/govrooms.js', 'src/guardwear.js', 'src/twojobs.js', 'src/deskwork.js', 'src/coachroom.js', 'src/faces.js', 'src/bouncer.js', 'src/guardjob.js', 'src/nanny.js', 'src/dresscode.js', 'src/liftui.js', 'src/starts.js', 'src/checkpoint.js', 'src/bankyard.js', 'src/school.js', 'src/swim.js', 'src/gowns.js', 'src/jewels.js', 'src/nails.js', 'src/shoes.js', 'src/looks.js', 'src/dress.js', 'src/couture/jewels.js', 'src/couture/couture.js', 'src/couture/fabrics.js', 'src/couture/designs.js', 'src/couture/kit.js', 'src/couture/mens.js', 'src/couture/tailor.js', 'src/tailor.js', 'src/villa.js', 'src/bath.js', 'src/tidy.js', 'src/services.js', 'src/pets.js', 'src/petbody.js', 'src/petwear.js', 'src/craft.js', 'src/dealer.js', 'src/grad.js', 'src/mega.js', 'src/jets.js', 'src/fans.js', 'src/lounge.js', 'src/wet.js', 'src/homelife.js', 'src/shisha.js', 'src/secret.js', 'src/seller.js', 'src/bag.js', 'src/beach.js', 'src/ship.js', 'src/yacht.js', 'src/dancestreet.js', 'src/dance.js', 'src/hair.js', 'src/face.js', 'src/food.js']:
    h.update((ROOT / extra).read_bytes())
build = h.hexdigest()[:10]

for key, f in FILES.items():
    t = f.read_text(); n = 0
    for p in PATTERNS[key]:
        t, k = re.subn(p, lambda m: m.group(1) + build + m.group(3), t); n += k
    assert n == len(PATTERNS[key]), f'{f.name}: expected {len(PATTERNS[key])} stamps, found {n}'
    f.write_text(t)
# the iPhone edition's page: this same page, one folder down, with a flag the game reads (window.NS_IPHONE)
page = FILES['index.html'].read_text(encoding='utf-8')
HEAD = '<meta charset="utf-8">\n'
assert page.count(HEAD) == 1
page = page.replace(HEAD, HEAD + '<base href="/">\n<script>window.NS_IPHONE=1;</script>\n<link rel="canonical" href="https://naijastreet.app/">\n')
(ROOT / 'iphone').mkdir(exist_ok=True)
(ROOT / 'iphone' / 'index.html').write_text(page, encoding='utf-8', newline='\n')
print('release', build)
