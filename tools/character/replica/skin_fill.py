"""Fill bake holes and the scan's collar on a baked head diffuse (UV layout of the CC head)."""
import sys, cv2, numpy as np
src, dst = sys.argv[1], sys.argv[2]
im = cv2.imread(src); H, W = im.shape[:2]
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
valid = (im.sum(2) > 25).astype(np.uint8)
yy = np.arange(H)[:, None] * np.ones((1, W)); xx = np.arange(W)[None, :] * np.ones((H, 1))
corner = (yy < 0.14*H) & ((xx < 0.25*W) | (xx > 0.75*W))      # teeth / tongue islands
v2 = valid.copy(); v2[corner] = 0
close = cv2.erode(cv2.morphologyEx(v2, cv2.MORPH_CLOSE, np.ones((181, 181), np.uint8)), np.ones((15, 15), np.uint8))
holes = (close > 0) & (valid == 0) & ~corner
collar = (yy < 0.42*H) & (hsv[..., 1] < 115) & (hsv[..., 2] < 100) & (valid > 0) & ~corner
m = cv2.dilate((holes | collar).astype(np.uint8), np.ones((9, 9), np.uint8))
small = cv2.resize(im, (1024, 1024)); ms = cv2.resize(m, (1024, 1024), interpolation=cv2.INTER_NEAREST)
fill = cv2.GaussianBlur(cv2.inpaint(small, ms*255, 15, cv2.INPAINT_TELEA), (0, 0), 6)
big = cv2.resize(fill, (W, H)); mb = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 4)[..., None]
cv2.imwrite(dst, (im*(1-mb) + big*mb).astype(np.uint8))
