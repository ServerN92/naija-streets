"""Even out the lips on the head picture: the scan's pale pink inner lower lip reads as an open mouth in game.
Pixels in the lip region lighter than the lip's own tone are pulled down to it. args: in.png out.png head_uvxyz.npy"""
import sys, cv2, numpy as np
src, dst, polys = sys.argv[1:4]
im = cv2.imread(src).astype(np.float32)/255; H, W = im.shape[:2]
P = np.load(polys); XYZ = np.full((H, W, 3), np.nan, np.float32)
for t in P:
    t = t[~np.isnan(t[:, 0])]
    if len(t) < 3: continue
    xs = t[:, 0]*W; ys = (1-t[:, 1])*H; q = t[:, 2:5]
    if not ((np.abs(q[:, 0]) < .04).any() and (np.abs(q[:, 2]-1.444) < .03).any()): continue
    x0, x1 = int(max(0, xs.min())), int(min(W-1, np.ceil(xs.max()))); y0, y1 = int(max(0, ys.min())), int(min(H-1, np.ceil(ys.max())))
    yy, xx = np.mgrid[y0:y1+1, x0:x1+1] + .5
    d = (ys[1]-ys[2])*(xs[0]-xs[2]) + (xs[2]-xs[1])*(ys[0]-ys[2])
    if abs(d) < 1e-9: continue
    a = ((ys[1]-ys[2])*(xx-xs[2]) + (xs[2]-xs[1])*(yy-ys[2]))/d; b = ((ys[2]-ys[0])*(xx-xs[2]) + (xs[0]-xs[2])*(yy-ys[2]))/d; c = 1-a-b
    m = (a >= -.02) & (b >= -.02) & (c >= -.02)
    v = a[..., None]*q[0] + b[..., None]*q[1] + c[..., None]*q[2]
    XYZ[y0:y1+1, x0:x1+1][m] = v[m]
x, y, z = XYZ[..., 0], XYZ[..., 1], XYZ[..., 2]
def sm(v, lo, hi): t = np.clip((v-lo)/(hi-lo), 0, 1); return t*t*(3-2*t)
zc = 1.4445
lip = np.nan_to_num((1-sm(np.abs(x), .017, .023)) * (1-sm(np.abs(z-zc+.003), .010, .014)) * sm(-y, .052, .058))
lum = im.mean(2)
upper = (lip > .8) & (z > zc+.001); lower = (lip > .8) & (z < zc-.001)
ys_, xs_ = np.where(lip > .3); box = cv2.dilate((lip > .3).astype(np.uint8), np.ones((61, 61), np.uint8)) > 0
B_, G_, R_ = im[..., 0], im[..., 1], im[..., 2]
pink = box & (B_ > G_ - .015) & (lum > .25)          # lips (pink / lavender, bluer than skin)
pink = cv2.dilate(pink.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
tone = np.array([70, 84, 146], np.float32)/255                         # BGR soft rose-brown
grain = np.clip(cv2.GaussianBlur(lum, (0, 0), 1.0)/np.maximum(cv2.GaussianBlur(lum, (0, 0), 6), 1e-3), .88, 1.12)
tgt = tone[None, None, :]*grain[..., None]
k = (cv2.GaussianBlur(pink, (0, 0), 2.0)*.85)[..., None]
ref = tone
out = im*(1-k) + tgt*k
cv2.imwrite(dst, np.clip(out*255, 0, 255).astype(np.uint8))
print('lip px', int((lip > .5).sum()), 'upper ref', (ref[::-1]*255).round(), 'lower median before', (np.median(im[lower], 0)[::-1]*255).round(), 'after', (np.median(out[lower], 0)[::-1]*255).round())
cy, cx = 960, 1026; cv2.imwrite(dst.replace('.png', '_crop.png'), np.hstack([im[cy-90:cy+90, cx-170:cx+170], out[cy-90:cy+90, cx-170:cx+170]])*255)
