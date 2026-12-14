"""Paint the lips on our face picture where the clean CC head has them (same UV layout as our head): the old scan
lips are first painted out with the skin around them, then the CC lip shape is filled with a natural lip tone,
keeping the CC lip lines.  args: our.png cc.png out.png"""
import sys, cv2, numpy as np
ours, cc, dst = sys.argv[1:4]
A = cv2.imread(ours).astype(np.float32); C = cv2.imread(cc).astype(np.float32); H, W = A.shape[:2]
cy, cx = 960, 1026; box = np.zeros((H, W), bool); box[cy-160:cy+160, cx-260:cx+260] = True
B_, G_ = C[..., 0], C[..., 1]
lip = (box & (B_ > G_ - 4)).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(lip)
k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]); lip = (lab == k).astype(np.uint8)
lip = cv2.morphologyEx(lip, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
cs, _ = cv2.findContours(lip, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
lip = np.zeros_like(lip); cv2.drawContours(lip, [cv2.convexHull(max(cs, key=cv2.contourArea))], -1, 1, -1)   # one clean lip outline
lip = cv2.erode(lip, np.ones((3, 3), np.uint8))
# 1. paint out the old lips (anything pink/lavender near the mouth) with the surrounding skin
oldB, oldG = A[..., 0], A[..., 1]
lumA = A.mean(2); near = cv2.dilate(lip, np.ones((61, 61), np.uint8)) > 0
dark = near & (lumA < .82*np.median(lumA[near & ~(lip > 0)]))
old = (box & ((oldB > oldG - 6) | dark)).astype(np.uint8)
ring = cv2.dilate(np.maximum(old, lip), np.ones((15, 15), np.uint8))
small = cv2.resize(A, (W//2, H//2)); rs = cv2.resize(ring, (W//2, H//2), interpolation=cv2.INTER_NEAREST)
skin = cv2.resize(cv2.inpaint(small.astype(np.uint8), rs*255, 12, cv2.INPAINT_TELEA), (W, H)).astype(np.float32)
skin = cv2.GaussianBlur(skin, (0, 0), 3)
r = cv2.GaussianBlur(ring.astype(np.float32), (0, 0), 4)[..., None]
A = A*(1-r) + skin*r
# 2. the lips: tone x CC grain; upper lip a touch deeper, soft edge
lum = C.mean(2); lb = cv2.GaussianBlur(lum, (0, 0), 8)
grain = np.clip(lum/np.maximum(lb, 1), .8, 1.2)[..., None]
ys, xs = np.where(lip > 0); mid = (ys.min()+ys.max())/2
yy = np.arange(H)[:, None]*np.ones((1, W))
tone_lo = np.array([56, 62, 112], np.float32); tone_up = np.array([54, 58, 104], np.float32)   # BGR
if len(sys.argv) > 4: tone_lo = np.array([float(v) for v in sys.argv[4].split(',')], np.float32); tone_up = tone_lo * .92
t = np.clip((yy-mid)/12+.5, 0, 1)[..., None]          # image rows: lower lip is above (chin side) in this layout
tone = tone_up*t + tone_lo*(1-t)
L = tone*grain
m = cv2.GaussianBlur(lip.astype(np.float32), (0, 0), 1.6)[..., None]*.92
out = A*(1-m) + L*m
# the teeth / mouth islands: dark, so nothing pale shows at the mouth corners
yy2, xx2 = np.mgrid[0:H, 0:W]
isl = (yy2 < .14*H) & ((xx2 < .25*W) | (xx2 > .75*W)) & (out.mean(2) > 25)
out[isl] = np.array([34, 30, 58], np.float32)
cv2.imwrite(dst, np.clip(out, 0, 255).astype(np.uint8))
cv2.imwrite(dst.replace('.png', '_crop.png'), np.hstack([C[cy-120:cy+120, cx-200:cx+200], out[cy-120:cy+120, cx-200:cx+200]]))
print('lip px', int(lip.sum()), 'rows', ys.min(), ys.max())
