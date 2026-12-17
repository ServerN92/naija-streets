import numpy as np, scipy.sparse as sp
d=np.load('mb_body_sub.npz'); F=d['F']; bm=np.load('body_sub_mask.npy')
M=np.load('mb_wrapf.npy'); A_=np.load('mb_wrapf_arm.npy'); N=len(M)
E=[]
for f in F:
    ff=f[f>=0]; E+=[(ff[i],ff[(i+1)%len(ff)]) for i in range(len(ff))]
E=np.array(E); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
D=A_-M; moved=np.linalg.norm(D,axis=1)>1e-6
reg=moved.astype(float)
for _ in range(4): reg=np.maximum(reg,(A@reg>0).astype(float))
reg=reg>0
for _ in range(60): D=np.where(reg[:,None],0.5*D+0.5*(A@D)/deg[:,None],D)
out=M+D
# then smooth the surface itself a little on the arm (removes shading bands) - Taubin to keep volume
X=out.copy(); armr=reg&(X[:,0]>0.2)
for _ in range(10):
    L=(A@X)/deg[:,None]-X; X=np.where(armr[:,None],X+0.5*L,X)
    L=(A@X)/deg[:,None]-X; X=np.where(armr[:,None],X-0.53*L,X)
np.save('mb_wrapf_arm.npy',X); print('ok')
