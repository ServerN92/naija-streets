"""Blend the head texture's lower neck into the body skin tone (so the seam with the body disappears).
args: in.png out.png head_uvz_polys.npy  [r g b sRGB 0-1] [z_hi z_lo]"""
import sys, cv2, numpy as np
src, dst, polys = sys.argv[1:4]
tone = np.array([float(x) for x in sys.argv[4:7]]) if len(sys.argv) > 6 else np.array([.64, .385, .275])
zhi, zlo = (float(sys.argv[7]), float(sys.argv[8])) if len(sys.argv) > 8 else (1.385, 1.345)
zhi_b, zlo_b = (float(sys.argv[9]), float(sys.argv[10])) if len(sys.argv) > 10 else (1.44, 1.405)
im = cv2.imread(src).astype(np.float32)/255; H, W = im.shape[:2]
P = np.load(polys); Z = np.full((H, W), np.nan, np.float32); Yw = np.full((H, W), np.nan, np.float32)
hasy = P.shape[2] > 3
for t in P:
    t = t[~np.isnan(t[:, 0])]
    if len(t) < 3: continue
    x = t[:, 0]*W; y = (1-t[:, 1])*H; z = t[:, 2]; yw = t[:, 3] if hasy else z*0
    x0, x1 = int(max(0, np.floor(x.min()))), int(min(W-1, np.ceil(x.max()))); y0, y1 = int(max(0, np.floor(y.min()))), int(min(H-1, np.ceil(y.max())))
    if x1 < x0 or y1 < y0: continue
    yy, xx = np.mgrid[y0:y1+1, x0:x1+1] + .5
    d = (y[1]-y[2])*(x[0]-x[2]) + (x[2]-x[1])*(y[0]-y[2])
    if abs(d) < 1e-9: continue
    a = ((y[1]-y[2])*(xx-x[2]) + (x[2]-x[1])*(yy-y[2]))/d; b = ((y[2]-y[0])*(xx-x[2]) + (x[0]-x[2])*(yy-y[2]))/d; c = 1-a-b
    m = (a >= -.02) & (b >= -.02) & (c >= -.02)
    Z[y0:y1+1, x0:x1+1][m] = (a*z[0] + b*z[1] + c*z[2])[m]; Yw[y0:y1+1, x0:x1+1][m] = (a*yw[0] + b*yw[1] + c*yw[2])[m]
known = ~np.isnan(Z)
# grow z into the bake margin
Zf = np.where(known, Z, 0); Yf = np.where(known, Yw, 0); Wf = known.astype(np.float32)
for _ in range(4):
    Zb = cv2.blur(Zf, (9, 9)); Yb = cv2.blur(Yf, (9, 9)); Wb = cv2.blur(Wf, (9, 9)); fill = (Wf == 0) & (Wb > 0)
    Zf[fill] = Zb[fill]/Wb[fill]; Yf[fill] = Yb[fill]/Wb[fill]; Wf[fill] = 1
Z = np.where(Wf > 0, Zf, 9); Yv = np.where(Wf > 0, Yf, 0)
def sm(v, lo, hi): q = np.clip((v-lo)/(hi-lo), 0, 1); return q*q*(3-2*q)
back = sm(Yv, 0.0, 0.05)                      # 0 front .. 1 back of the neck (face looks toward -y)
zh = zhi + (zhi_b - zhi)*back; zl = zlo + (zlo_b - zlo)*back
t = np.clip((zh - Z)/(zh - zl), 0, 1); t = t*t*(3-2*t)
lum = im.mean(2, keepdims=True); base_l = tone.mean()
ok = (lum[..., 0] > .2).astype(np.float32)
lb = cv2.GaussianBlur(lum[..., 0]*ok, (0, 0), 25)/np.maximum(cv2.GaussianBlur(ok, (0, 0), 25), 1e-3)   # local mean, ignoring misses
hf = np.where(ok > 0, lum[..., 0]/np.maximum(lb, 1e-3), 1)                                              # fine skin grain only
detail = np.clip(cv2.GaussianBlur(hf.astype(np.float32), (0, 0), .8), .95, 1.05)[..., None]
target = (tone[::-1][None, None, :]*detail).astype(np.float32)
out = im*(1-t[..., None]) + target*t[..., None]
cv2.imwrite(dst, np.clip(out*255, 0, 255).astype(np.uint8)); print('neck px', int((t > .5).sum()))
