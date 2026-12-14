import numpy as np
U='/mnt/user-data/uploads/Documents/naija_rooms/replica/'
f=np.load(U+'fineboy_rest.npz',allow_pickle=True); names=list(f['names']); par=f['par']; V=f['V']; W=f['W']; H=f['H']
Jm={}
for i,n in enumerate(names):
    p=par[i]
    if p<0: continue
    sel=(W[:,i]>.25)&(W[:,p]>.25)
    if sel.sum()>=4: Jm[n]=V[sel].mean(0)
for n in ('LeftUpLeg','RightUpLeg','Spine','LeftArm','LeftForeArm','LeftHand','LeftLeg','LeftFoot','Neck','Head','LeftShoulder'):
    print(n, H[names.index(n)].round(3), Jm.get(n, np.array([np.nan]*3)).round(3))
np.save('fb_joints.npy', np.array([Jm.get(n, H[i]) for i,n in enumerate(names)]))
print('found', len(Jm), 'of', len(names))
