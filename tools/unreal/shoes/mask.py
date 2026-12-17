import numpy as np, pickle, cv2, sys
sys.path.insert(0,'/tmp/shoe')
from glb import *
TOL=float(sys.argv[1])
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/p_carla_root.glb')
prims,out=pickle.load(open('/tmp/shoe/fit2.pkl','rb'))
S=np.vstack([np.vstack([r[0] for r in out[s]['res']]) for s in 'LR'])
g=0.004; top={}
for a,b,y in zip(np.floor(S[:,0]/g).astype(int),np.floor(S[:,2]/g).astype(int),S[:,1]):
    top[(a,b)]=max(top.get((a,b),-1),y)
body=[m for m in j['meshes'] if m['name']=='body'][0]
M=np.full((2048,2048),255,np.uint8); hid=0
for p in body['primitives']:
    P=acc(j,B,p['attributes']['POSITION']); UV=acc(j,B,p['attributes']['TEXCOORD_0']); I=acc(j,B,p['indices']).reshape(-1,3)
    h=np.zeros(len(P),bool)
    for v,(x,y,z) in enumerate(P):
        if y>0.09: continue
        a,b=int(np.floor(x/g)),int(np.floor(z/g))
        ts=[top.get((a+da,b+db),-1) for da in (-1,0,1) for db in (-1,0,1)]
        if min(ts)<0: 
            t=max(ts)
            if t>0 and y<t+0.004: h[v]=True
            continue
        t=max(ts)
        if (t<0.045 and y<t+TOL) or (t>=0.045 and y<t-0.006): h[v]=True
    hid+=h.sum()
    for t in I[h[I].sum(1)>=1]:
        cv2.fillConvexPoly(M,(UV[t]*2048).astype(np.int32),0)
print('hidden verts',hid)
band=M[:480].copy(); inv=cv2.morphologyEx(255-band,cv2.MORPH_CLOSE,np.ones((21,21),np.uint8)); M[:480]=255-inv
cv2.imwrite('/mnt/user-data/outputs/ue/T_Carla_FootMask_Leopard.png',M)
cv2.imwrite('/tmp/shoe/mask_prev.jpg',cv2.resize(M[:480],(1024,240)))
