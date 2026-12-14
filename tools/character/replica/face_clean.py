"""Clean a real-scan head bake (CC head UV): the scan's eye whites that land on our eyelids become lid skin, the scan's
clothes at the neck (collar / vest) become neck skin, rays that hit nothing are filled.
python3 face_clean.py bake.png head_uvxyz.npy out.png"""
import sys, cv2, numpy as np
bake, uvxyz, dst = sys.argv[1:4]
A = cv2.imread(bake); H, W = A.shape[:2]
T = np.load(uvxyz); P = np.zeros((H, W, 3), np.float32); ok = np.zeros((H, W), np.uint8)
def tris():
    for tri in T:
        uv = tri[:, :2] % 1.0; pts = np.stack([uv[:, 0] * W, (1 - uv[:, 1]) * H], 1)
        if np.ptp(pts[:, 1]) > H / 2: continue
        if np.ptp(pts[:, 0]) > W / 2:              # a triangle across the u seam: draw it on both sides
            p2 = pts.copy(); p2[p2[:, 0] < W / 2, 0] += W; yield tri, p2
            p3 = pts.copy(); p3[p3[:, 0] > W / 2, 0] -= W; yield tri, p3
        else: yield tri, pts
for tri, pts in tris():
    x0, y0 = np.maximum(np.floor(pts.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(pts.max(0)).astype(int) + 1, [W, H])
    if x1 <= x0 or y1 <= y0: continue
    yy, xx = np.mgrid[y0:y1, x0:x1] + .5; a, b, c = pts
    den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
    if abs(den) < 1e-9: continue
    l1 = ((b[1] - c[1]) * (xx - c[0]) + (c[0] - b[0]) * (yy - c[1])) / den; l2 = ((c[1] - a[1]) * (xx - c[0]) + (a[0] - c[0]) * (yy - c[1])) / den; l3 = 1 - l1 - l2
    ins = (l1 >= -.02) & (l2 >= -.02) & (l3 >= -.02)
    pos = l1[..., None] * tri[0, 2:] + l2[..., None] * tri[1, 2:] + l3[..., None] * tri[2, 2:]
    P[y0:y1, x0:x1][ins] = pos[ins]; ok[y0:y1, x0:x1][ins] = 1
x, y, z = P[..., 0], P[..., 1], P[..., 2]; ok = ok.astype(bool)
hsv = cv2.cvtColor(A, cv2.COLOR_BGR2HSV).astype(np.float32); S, V = hsv[..., 1] / 255, hsv[..., 2] / 255
lum = A.mean(2).astype(np.float32)
cheek = ok & (y < -.04) & (z > 1.45) & (z < 1.49) & (np.abs(x) > .025) & (np.abs(x) < .05); ref = np.median(lum[cheek])
# 1. eye zone: anything much lighter than the skin, or grey/white (low saturation), is not lid skin
eye = ok & (y < -.025) & (np.hypot(np.abs(x) - .029, (z - 1.50) * 1.3) < .024)
bad_eye = eye & ((lum > 1.35 * ref) | ((S < .25) & (V > .35)))
bad_eye = cv2.dilate(bad_eye.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & eye
# 2. clothes at the neck: low saturation or far from skin hue, low on the neck
neck = ok & (z < 1.40)
skin_h = np.median(hsv[..., 0][cheek])
bad_neck = neck & ((S < .22) | (np.abs(hsv[..., 0] - skin_h) > 18) | (A.sum(2) < 30))
bad_neck = cv2.morphologyEx(bad_neck.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(bool)
nohit = ok & (A.sum(2) < 20)
yy2, xx2 = np.mgrid[0:H, 0:W]
islands = (yy2 < .14 * H) & ((xx2 < .25 * W) | (xx2 > .75 * W))      # teeth, tongue, eye corners: not skin
nohit &= ~islands; bad_neck &= ~islands
bad_neck |= ok & (z < 1.365) & ~islands                               # the whole collar band
shine = ok & (z > 1.52) & (lum > 1.45 * ref) & ~islands                # bright specks at the hairline
# the whole lid area round each eye opening: the scan's lids do not line up with ours, so it becomes even lid skin
ring = ok & (y < -.02) & (np.hypot(np.abs(x) - .029, (z - 1.50) * 1.25) < .026)
# holes on the back of the head and neck (very dark where the scan saw nothing)
hairref = np.median(lum[ok & (z > 1.56)]); back = ok & (y > -.01) & ~islands
holes = back & (((z > 1.50) & (lum < .45 * hairref)) | ((z < 1.47) & (lum < .55 * ref)))
holes = cv2.morphologyEx(holes.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)).astype(bool)
bad = (bad_eye | bad_neck | nohit | shine | ring | holes).astype(np.uint8) * 255
# fill = the nearby good skin, averaged (normalised blur at two scales), never the light eye whites or the vest
good = (ok & ~(bad > 0) & ~islands & (lum > .35 * ref) & (lum < 1.3 * ref) | (ok & (z > 1.53) & ~(bad > 0))).astype(np.float32)
Af = A.astype(np.float32)
def nblur(sig): return cv2.GaussianBlur(Af * good[..., None], (0, 0), sig) / np.maximum(cv2.GaussianBlur(good, (0, 0), sig), 1e-4)[..., None]
f1, f2 = nblur(8), nblur(30); wgt = np.clip(cv2.GaussianBlur(good, (0, 0), 8) * 3, 0, 1)[..., None]
fill = f1 * wgt + f2 * (1 - wgt)
far = cv2.GaussianBlur(good, (0, 0), 30)
skin_med = np.median(Af[cheek], 0); fill = np.where((far < .02)[..., None], skin_med * .92, fill)   # nothing good nearby: plain skin
# a little of the original grain over the fill so it does not look painted
grain = cv2.GaussianBlur(A.astype(np.float32), (0, 0), 1) - cv2.GaussianBlur(A.astype(np.float32), (0, 0), 6)
m = cv2.GaussianBlur((bad > 0).astype(np.float32), (0, 0), 2)[..., None]
out = A * (1 - m) + (fill.astype(np.float32) + .3 * grain * (1 - (bad > 0)[..., None])) * m
# the lower neck (under any collar): the neck's own tone just above, with a little grain, blended in softly
band = ok & (z > 1.378) & (z < 1.395) & ~(bad > 0) & (np.abs(hsv[..., 0] - skin_h) < 12) & (S > .2)
if band.sum() > 100:
    nc = np.median(A[cheek].astype(np.float32), 0) * .93
    rng = np.random.default_rng(2); gn = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), 1.2)[..., None] * 3
    wn = (1 - np.clip((z - 1.360) / .016, 0, 1))[..., None] * ok[..., None]
    out = out * (1 - wn) + (nc + gn) * wn
# under the eyes: the filled lid skin comes out lighter than the cheeks, which reads as bags; match it to the cheeks
und = ok & (y < -.02) & (np.hypot(np.abs(x) - .029, (z - 1.488) * 1.6) < .03)
cheek_l = np.median(out[cheek].mean(1)); und_l = np.median(out[und].mean(1)) if und.any() else cheek_l
k = cheek_l / max(und_l, 1)
if k < 1:
    wu = cv2.GaussianBlur(und.astype(np.float32), (0, 0), 10)[..., None]
    out = out * (1 - wu * (1 - k))
print('under-eye tone', round(float(k), 3))
# ears (the clean base ears): keep the shading, take the colour from the cheeks
ear = ok & (np.abs(x) > .058) & (z > 1.425) & (z < 1.535) & (y > -.04) & (y < .045)
if ear.any():
    cm = np.median(out[cheek].reshape(-1, 3), 0); lum_o = out.mean(2, keepdims=True); lum_c = cm.mean()
    rec = cm[None, None] * np.clip(lum_o / max(lum_c, 1) , .55, 1.25)
    we = cv2.GaussianBlur(ear.astype(np.float32), (0, 0), 6)[..., None]
    out = out * (1 - we) + rec * we
# bleed the picture into the empty space between islands, so seams never sample black
okf = (ok | islands & (A.sum(2) > 20)).astype(np.float32)
for sig in (4, 16, 48):
    nb = cv2.GaussianBlur(out * okf[..., None], (0, 0), sig) / np.maximum(cv2.GaussianBlur(okf, (0, 0), sig), 1e-4)[..., None]
    hit = cv2.GaussianBlur(okf, (0, 0), sig) > 1e-3
    emp = (okf < .5) & hit; out[emp] = nb[emp]; okf = np.maximum(okf, emp.astype(np.float32))
cv2.imwrite(dst, np.clip(out, 0, 255).astype(np.uint8))
print('ring', int(ring.sum()), 'holes', int(holes.sum()), 'eye px', int(bad_eye.sum()), 'neck px', int(bad_neck.sum()), 'nohit', int(nohit.sum()))
