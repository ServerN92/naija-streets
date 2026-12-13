"""new bake + previous filled skin for the misses, then skin_fill; nostril misses painted dark."""
import sys, cv2, numpy as np, subprocess, os
new, prev, dst = sys.argv[1:4]
a = cv2.imread(new); b = cv2.imread(prev); H, W = a.shape[:2]
miss = (a.sum(2) < 60).astype(np.uint8)
yy, xx = np.mgrid[0:H, 0:W]
nost = miss.astype(bool) & (xx > .44*W) & (xx < .57*W) & (yy > .52*H) & (yy < .58*H)
m = cv2.dilate(miss & ~nost, np.ones((21, 21), np.uint8))
fz = np.maximum(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 8), m)[..., None]
o = (a*(1-fz) + b*fz).astype(np.uint8)
dark = np.array([28, 36, 58], np.uint8)                      # BGR deep brown for the nostril interior
nz = cv2.GaussianBlur(cv2.dilate(nost.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 2)[..., None]
o = (o*(1-nz) + dark*nz).astype(np.uint8)
# scan eye-whites / teeth that landed on the inner lid and lip margins -> inpaint from the surroundings
hsv = cv2.cvtColor(o, cv2.COLOR_BGR2HSV)
box = lambda x0, x1, y0, y1: (xx > x0*W) & (xx < x1*W) & (yy > y0*H) & (yy < y1*H)
zone = box(.37, .47, .61, .67) | box(.53, .63, .61, .67) | box(.43, .57, .465, .515)
wh = zone & (hsv[..., 2] > 150) & (hsv[..., 1] < 90)
wm = cv2.dilate(wh.astype(np.uint8), np.ones((7, 7), np.uint8))
o = cv2.inpaint(o, wm*255, 6, cv2.INPAINT_TELEA)
tmp = dst + '.tmp.png'; cv2.imwrite(tmp, o)
subprocess.check_call([sys.executable, os.path.join(os.path.dirname(__file__), 'skin_fill.py'), tmp, dst]); os.remove(tmp)
# last: anything still black inside the UV islands gets inpainted (needs the head's UV polygons)
if len(sys.argv) > 4:
    P = np.load(sys.argv[4]); o = cv2.imread(dst); H, W = o.shape[:2]
    isl = np.zeros((H, W), np.uint8)
    for p in P:
        p = p[~np.isnan(p[:, 0])]; pts = np.stack([p[:, 0]*W, (1-p[:, 1])*H], 1).round().astype(np.int32)
        cv2.fillPoly(isl, [pts], 1)
    isl = cv2.dilate(isl, np.ones((9, 9), np.uint8))
    blk = ((o.sum(2) < 40) & (isl > 0)).astype(np.uint8)
    blk[(yy > .52*H) & (yy < .58*H) & (xx > .44*W) & (xx < .57*W)] = 0      # keep the dark nostrils
    blk[(yy < .14*H) & ((xx < .25*W) | (xx > .75*W))] = 0                 # teeth/tongue islands
    sm_ = cv2.resize(o, (512, 512)); mk = cv2.resize(blk, (512, 512), interpolation=cv2.INTER_NEAREST)
    f = cv2.resize(cv2.GaussianBlur(cv2.inpaint(sm_, mk*255, 9, cv2.INPAINT_TELEA), (0, 0), 3), (W, H))
    mb = cv2.GaussianBlur(cv2.dilate(blk, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 2)[..., None]
    cv2.imwrite(dst, (o*(1-mb) + f*mb).astype(np.uint8)); print('island fill px', int(blk.sum()))
