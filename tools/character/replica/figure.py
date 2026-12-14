"""The women's figure change (applied to the CC body in Blender, and to garments here so they follow it)."""
import numpy as np
def sm(v, a, b): t = np.clip((v-a)/(b-a), 0, 1); return t*t*(3-2*t)
def g(d, s): return np.exp(-(d/s)**2)
def figure(P, bust=0.017, waist=0.075, hips=0.085, bum=0.018, thigh=0.0):
    x, y, z = P[:, 0], P[:, 1], P[:, 2]; D = np.zeros_like(P); ax = np.abs(x)
    for s in (1, -1):
        n = np.array([0.068*s, -0.111, 1.193]); c = n + np.array([0.0, 0.065, 0.012])
        w = g(np.linalg.norm(P-n, axis=1), 0.055)*sm(-(y+0.03), 0, 0.03)
        dv = P-c; dv /= np.linalg.norm(dv, axis=1, keepdims=True)+1e-9
        D += (bust*w)[:, None]*dv; D[:, 2] += 0.005*w*bust/0.017
    wz = g(z-1.045, 0.065)*(1-sm(ax, 0.16, 0.22)); D[:, 0] += -waist*x*wz; D[:, 1] += -0.67*waist*y*wz
    hz = g(z-0.885, 0.075)*(1-sm(ax, 0.21, 0.26)); D[:, 0] += hips*x*hz
    for s in (1, -1):
        b = np.array([0.058*s, 0.132, 0.86]); c = b + np.array([-0.01*s, -0.075, 0.01])
        w = g(np.linalg.norm(P-b, axis=1), 0.075)*sm(y-0.02, 0, 0.04)
        dv = P-c; dv /= np.linalg.norm(dv, axis=1, keepdims=True)+1e-9
        D += (bum*w)[:, None]*dv; D[:, 2] += 0.006*w*sm(z-0.83, 0, 0.04)*bum/0.022
    # upper thighs: a little fuller at the side and back, so the hips run down into the legs in one line (no shelf under the bum)
    tz = g(z-0.76, 0.075)*(1-sm(ax, 0.17, 0.23))*sm(ax, 0.0, 0.04)
    D[:, 0] += thigh*np.sign(x)*tz*0.6; D[:, 1] += thigh*tz*0.5*sm(y, -0.02, 0.05)
    return P + D
