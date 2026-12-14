import numpy as np
U='/mnt/user-data/uploads/Documents/naija_rooms/replica/'
f=np.load(U+'fineboy_rest.npz', allow_pickle=True); c=np.load(U+'carla_posed_bodies.npz')
names=list(f['names']); H=f['H']; par=f['par']; V=f['V'].astype(float); W=f['W'].astype(float)
JN=list(c['JN']); JP=c['JP']; J={n:JP[i] for i,n in enumerate(JN)}
PAR={n:(names[p] if p>=0 else None) for n,p in zip(names,par)}
kids={}
for n,p in PAR.items():
    if p: kids.setdefault(p,[]).append(n)
pref={'Hips':'Spine','Spine2':'Neck','LeftHand':'LeftHandMiddle1','RightHand':'RightHandMiddle1'}
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); s=np.linalg.norm(v); cth=a@b
    if s<1e-9: return np.eye(3) if cth>0 else -np.eye(3)
    K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]])/s; th=np.arctan2(s,cth)
    return np.eye(3)+np.sin(th)*K+(1-np.cos(th))*K@K
order=[]
def walk(n):
    order.append(n); [walk(k) for k in kids.get(n,[])]
walk('Hips')
H={n:f['H'][i] for i,n in enumerate(names)}
# recompute with dict H (first pass used array path); redo cleanly
Q={}; P={}
for n in order:
    p=PAR[n]; Qp=Q[p] if p else np.eye(3)
    P[n]=H[n] if not p else P[p]+Qp@(H[n]-H[p])
    ch=pref.get(n) or (kids.get(n) or [None])[0]
    Q[n]=rot(Qp@(H[ch]-H[n]), J[ch]-J[n])@Qp if (ch and n in J and ch in J) else Qp
Vp=np.zeros_like(V)
for i,n in enumerate(names):
    w=W[:,i]; 
    if w.max()<=0: continue
    Vp+=w[:,None]*((V-H[n])@Q[n].T+P[n])
Vp/=np.maximum(W.sum(1),1e-9)[:,None]
# place: hips over Carla's hips in x,y; feet on the ground
off=np.array([J['Hips'][0]-P['Hips'][0], J['Hips'][1]-P['Hips'][1], -Vp[:,2].min()]); Vp+=off
PJ={n:P[n]+off for n in names}
np.savez('fb_posed.npz',V=Vp,F=f['F'],names=np.array(names),PJ=np.array([PJ[n] for n in names]))
for n in ('Hips','Neck','LeftArm','LeftForeArm','LeftHand','LeftUpLeg','LeftLeg','LeftFoot'):
    print(n, PJ[n].round(3), J[n].round(3))
print('height-ish', Vp[:,2].max().round(3))
