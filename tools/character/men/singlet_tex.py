"""Real ribbed-cotton singlet fabric (Dec 2026), tileable, ribs running up the body (uv u goes round the body, in metres):
  singlet_cotton.png + singlet_rib_h.png    the clean white singlet (tile .2 m: 56 ribs = 3.6 mm each, a 2x1 rib knit)
  rag_white.png      + rag_rib_h.png         the rags: the same singlet old and worn (yellowed, washed grey, pilled, a few
                                             faint marks, ribs stretched out of line) - no more camouflage blotches
Writes to the folder given (the women's tex_cloth, which the men share)."""
import os, sys, numpy as np
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
N = 1024; RIBS = 56
k = np.fft.fftfreq(N) * N; KX, KY = np.meshgrid(k, k); R = np.hypot(KX, KY)
def fbm(seed, octaves, gains, aniso=1.):
    r = np.random.default_rng(seed); out = np.zeros((N, N)); RR = np.hypot(KX, KY * aniso)
    for f, g in zip(octaves, gains):
        band = np.exp(-((RR - f) / (f * .5)) ** 2)
        x = np.real(np.fft.ifft2(band * np.exp(2j * np.pi * r.random((N, N))))); out += g * x / (np.abs(x).max() + 1e-9)
    return out / (np.abs(out).max() + 1e-9)
y, x = np.mgrid[0:N, 0:N] / N
def rib(phase=0.):
    u = (x * RIBS + phase) % 1.
    wale = np.clip(1 - np.abs(u - .38) / .36, 0, 1) ** .6                # a rounded raised wale (2 parts) ...
    groove = np.exp(-((u - .88) / .07) ** 2)                               # ... and a narrow sunk groove (1 part)
    loops = .5 + .5 * np.cos(2 * np.pi * (y * RIBS * 2.6 + (np.floor(x * RIBS + phase) % 2) * .5))   # knit loops up each wale
    return np.clip(wale * (.86 + .14 * loops) - .35 * groove, 0, 1)
def save(name, a, mode='RGB'):
    a = np.clip(a, 0, 1); Image.fromarray((a * 255 + .5).astype(np.uint8), mode).save(os.path.join(OUT, name)); print('wrote', name)
fibre = fbm(5, (220, 380), (1, .7), aniso=.35)                             # cotton fibres, a little streaky along the ribs

# ---- clean singlet: bright soft white, ribs catching light
h = rib()
lum = .955 + .035 * (h - .5) + .012 * fibre + .008 * fbm(6, (6, 12), (1, .5))
base = np.array([241, 239, 233]) / 255.
save('singlet_cotton.png', base[None, None] * lum[..., None] / .955)
save('singlet_rib_h.png', np.stack([h * .9 + .1 * (fibre * .5 + .5)] * 3, -1))

# ---- the rags: the same singlet after a year of hard work
drift = fbm(11, (2, 3), (1, .5)) * .35                                     # ribs pulled out of line where it stretched
hr = rib(drift)
pill = np.clip(fbm(12, (300, 420), (1, .8)) - .55, 0, 1) * 2.2           # little bobbles of pilled cotton
hr = np.clip(hr * .85 + pill * .35 + .08 * fibre, 0, 1)
yellow = np.clip(fbm(13, (3, 5), (1, .6)) * .5 + .5, 0, 1)                 # uneven yellowing from sweat and washing
grey = np.clip(fbm(14, (4, 7), (1, .5)) * .5 + .5, 0, 1)                   # washed with dark clothes
c_new = np.array([226, 218, 198]) / 255.; c_yel = np.array([214, 196, 150]) / 255.; c_grey = np.array([178, 174, 166]) / 255.
col = c_new[None, None] * (1 - .55 * yellow[..., None]) + c_yel[None, None] * .55 * yellow[..., None]
col = col * (1 - .3 * grey[..., None]) + c_grey[None, None] * .3 * grey[..., None]
marks = np.clip((fbm(15, (3, 6), (1, .5)) - .5) * 3., 0, 1)            # a few faint dirt marks, soft edged, not camouflage
col *= (1 - .16 * marks[..., None] * np.array([.8, 1., 1.25])[None, None])
rs = np.random.default_rng(16).random((N, N)); specks = np.where(rs > .99993, rs * 0 + np.random.default_rng(17).random((N, N)), 0)   # ~70 tiny grains of dirt
specks = np.clip(np.real(np.fft.ifft2(np.fft.fft2(specks) * np.exp(-(R / 420.) ** 2))) * 9, 0, 1)
col *= (1 - .3 * specks[..., None])
col *= (.94 + .07 * (hr - .5) + .03 * fibre)[..., None]
save('rag_white.png', col)
save('rag_rib_h.png', np.stack([hr] * 3, -1))
