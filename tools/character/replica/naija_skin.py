"""Turn a scan head bake (CC head UV layout) into a Nigerian man's face picture: deep brown skin that keeps the scan's
pores and shading, a low-cut black fade on the scalp, a short black beard and brows where the scan has hair, the scan's
shirt collar painted out with skin.
python3 naija_skin.py bake.png head_uvxyz.npy out.png [tone=r,g,b] [fade=1]"""
import sys, cv2, numpy as np
bake, uvxyz, dst = sys.argv[1:4]
opt = dict(tone='84,54,40', beard='1', fade='1')
for kv in sys.argv[4:]: k, v = kv.split('='); opt[k] = v
A = cv2.imread(bake).astype(np.float32) / 255.; H, W = A.shape[:2]
def sm(v, a, b): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# where each pixel is on the head (x, y, z; Blender axes, front = -y)
T = np.load(uvxyz); P = np.zeros((H, W, 3), np.float32); ok = np.zeros((H, W), np.uint8)
for tri in T:
    uv = tri[:, :2] % 1.0; pts = np.stack([uv[:, 0] * W, (1 - uv[:, 1]) * H], 1)
    if np.ptp(pts[:, 0]) > W / 2 or np.ptp(pts[:, 1]) > H / 2: continue
    x0, y0 = np.floor(pts.min(0)).astype(int); x1, y1 = np.ceil(pts.max(0)).astype(int) + 1
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
    if x1 <= x0 or y1 <= y0: continue
    yy, xx = np.mgrid[y0:y1, x0:x1] + .5
    a, b, c = pts; den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-9: continue
    l1 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / den
    l2 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / den; l3 = 1 - l1 - l2
    ins = (l1 >= -.02) & (l2 >= -.02) & (l3 >= -.02)
    if not ins.any(): continue
    pos = l1[..., None] * tri[0, 2:] + l2[..., None] * tri[1, 2:] + l3[..., None] * tri[2, 2:]
    sub = P[y0:y1, x0:x1]; sub[ins] = pos[ins]; ok[y0:y1, x0:x1][ins] = 1
x, y, z = P[..., 0], P[..., 1], P[..., 2]; ok = ok.astype(bool)

hsv = cv2.cvtColor((A * 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32) / [180, 255, 255]
S, V = hsv[..., 1], hsv[..., 2]; lum = A.mean(2)
# classes from the scan's colours, kept to where they can be
shirt = ok & (S < .30) & (V > .50) & (z < 1.40) & (A[..., 0] > A[..., 2] - .02)
nohit = ok & (A.sum(2) < .03)                                           # rays that found nothing (inside the collar)
cheek = ok & (y < -.04) & (z > 1.45) & (z < 1.49) & (np.abs(x) > .025) & (np.abs(x) < .05)
ref = np.median(lum[cheek & ~nohit])
hairy = ok & ~shirt & ~nohit & (lum < .78 * ref)
face_front = (y < -.035)
blob = cv2.GaussianBlur((hairy & (z > 1.47)).astype(np.float32), (0, 0), 22)
scalp = ok & ~face_front & ((blob > .33) | (z > 1.57)) | (ok & (blob > .5) & (z > 1.53))
brows = hairy & face_front & (z > 1.49) & (z < 1.525) & (np.abs(x) > .008) & (np.abs(x) < .055)
bb = cv2.GaussianBlur((hairy & (z < 1.48) & (y < .02)).astype(np.float32), (0, 0), 9)
beard = ok & (bb > .30) & (z < 1.48) & ~scalp
# a groomed short beard drawn on the head (the scan's own beard is patchy): moustache, chin, and the jaw up to the
# sideburns along a clean cheek line
c4 = ok & (np.abs(x) < .004) & (z > 1.43) & (z < 1.50); tip = P[c4][np.argmin(P[c4][:, 1])]
mz = tip[2] - .030; ax_ = np.abs(x)
cheek_line = np.where(ax_ < .028, mz - .004, mz - .004 + (ax_ - .028) * .8)
zneck = 1.38 + np.maximum(0, y + .045) * 1.2                          # from under the chin back up to below the ear
beard_f = ok & (z < cheek_line) & (z > zneck) & (y < .0) & ~scalp
must = ok & (ax_ < .030) & (z > mz + .004) & (z < tip[2] - .014) & (y < -.05)          # moustache
beard = beard_f | must
# sideburns: a soft strip in front of the ear that runs the beard up into the fade (no hard box)
burn_w = (ok * sm(ax_, .052, .064) * sm(z, mz + .0, mz + .02) * (1 - sm(z, 1.485, 1.505)) * np.exp(-((y + .012) / .011) ** 2)).astype(np.float32)
eyez = np.zeros((H, W), bool)
for ex in (-.029, .029): eyez |= (np.hypot(x - ex, z - 1.50) < .021) & (y < -.02)
brows &= ~eyez; beard &= ~eyez
def clean(m):
    v = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    return cv2.morphologyEx(v, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(bool) & ok
scalp, brows, beard = clean(scalp), clean(brows), clean(beard)

# skin: the scan's own detail (pores, shading) on a deep brown
skin_px = ok & ~shirt & ~scalp & ~beard & ~brows & ~nohit
L = lum.copy(); holes = ((~skin_px) & ok).astype(np.uint8) * 255
fill = cv2.resize(cv2.inpaint(cv2.resize((L * 255).astype(np.uint8), (W // 2, H // 2)), cv2.resize(holes, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA), (W, H)).astype(np.float32) / 255
fill = np.where(skin_px, L, fill)
fine = cv2.GaussianBlur(fill, (0, 0), 6); broad = cv2.GaussianBlur(fill, (0, 0), 60)
detail = np.clip(fill / np.maximum(fine, 1e-3), .7, 1.35); shade = np.clip(fine / np.maximum(np.median(fill[skin_px]), 1e-3), .6, 1.3) ** .55
tone = np.array([float(c) for c in opt['tone'].split(',')])[::-1] / 255.   # BGR
warm = np.array([.96, .98, 1.05])                                                         # a little more red where blood shows (cheeks, ears, nose)
wz = (np.exp(-((z - 1.47) / .03) ** 2) * face_front * np.exp(-((np.abs(x) - .04) / .03) ** 2))[..., None]
base = tone * (1 + (warm - 1) * wz)
dark = (1 - .12 * sm(z, 1.52, 1.58) - .10 * (1 - sm(z, 1.40, 1.44)))[..., None]            # a touch deeper at the hairline and the neck
nk = (1 - sm(z, 1.37, 1.40))[..., None]
shade = shade * (1 - nk[..., 0]) + np.median(shade[skin_px]) * nk[..., 0]; detail = detail * (1 - nk[..., 0]) + 1 * nk[..., 0]
skin = base * dark * shade[..., None] * detail[..., None] ** 1.15

out = skin.copy()
# hair: near-black, with the scan's strand grain; the low cut lets the scalp read through a little, the fade more on the sides
grain = np.clip(detail, .8, 1.25)[..., None]
noise = cv2.GaussianBlur(np.random.default_rng(3).random((H, W)).astype(np.float32), (0, 0), .7); noise = (noise - noise.mean()) / noise.std()
hairc = np.array([.055, .062, .07])[None, None] * grain * (1 + .12 * noise[..., None])
cover = scalp.astype(np.float32)
if opt['fade'] == '1':
    side = sm(np.abs(x), .045, .075) * (1 - sm(z, 1.53, 1.57))                           # sides and back low
    cover *= (1 - .45 * side) * (1 - .35 * (1 - sm(z, 1.47, 1.50)))
cover = cv2.GaussianBlur(cover, (0, 0), 2.2) * .9
dots = cv2.GaussianBlur(np.random.default_rng(5).random((H, W)).astype(np.float32), (0, 0), .9); dots = (dots - dots.min()) / np.ptp(dots)
cover = cover * (.78 + .22 * dots)
out = out * (1 - cover[..., None]) + hairc * cover[..., None]
if opt['beard'] == '1':
    bc = np.maximum(cv2.GaussianBlur(beard.astype(np.float32), (0, 0), 5.0), cv2.GaussianBlur(burn_w, (0, 0), 4.0)) * (.8 + .2 * dots) * float(opt.get('beard_a', .62))
    out = out * (1 - bc[..., None]) + hairc * .9 * bc[..., None]
bw = cv2.GaussianBlur(brows.astype(np.float32), (0, 0), 1.5) * .85
out = out * (1 - bw[..., None]) + hairc * .8 * bw[..., None]
lid = ok & face_front & (np.hypot(np.abs(x) - .029, z - 1.50) < .024) & (lum > 1.25 * ref)
out[lid] = skin[lid]
# keep what is not head skin (eyes, teeth, mouth islands) as baked
keep = ~ok
out[keep] = A[keep]
cv2.imwrite(dst, np.clip(out * 255, 0, 255).astype(np.uint8))
print('px: shirt', int(shirt.sum()), 'scalp', int(scalp.sum()), 'beard', int(beard.sum()), 'brows', int(brows.sum()), 'skin', int(skin_px.sum()))
