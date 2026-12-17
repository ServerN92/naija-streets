import numpy as np, scipy.sparse as sp
d=np.load('mb_body_sub.npz'); F=d['F']; bm=np.load('body_sub_mask.npy')
M=np.load('mb_wrapf_sym.npy'); N=len(M)
E=[]
for f in F:
    ff=f[f>=0]; E+=[(ff[i],ff[(i+1)%len(ff)]) for i in range(len(ff))]
E=np.array(E); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
ss=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
x,y,z=M[:,0],M[:,1],M[:,2]
torso=bm&(y>0.95)&(y<1.56)&(np.abs(x)<0.26)
dn=(y-(1.54-0.22*z))/np.linalg.norm([1,0.22]); torso&=dn<-0.015
lap=lambda X: (A@X)/deg[:,None]-X
X=M.copy()
L0=np.linalg.norm(lap(X),axis=1)
cre=torso&(L0>0.0012)
band=cre.astype(float)
for _ in range(3): band=np.maximum(band,(A@band>0).astype(float))
band=band*torso
w=band.copy()
for _ in range(3): w=0.5*w+0.5*(A@w)/deg
w=w*torso
for it in range(40): X=X+(0.6*w)[:,None]*lap(X)
wt=torso*ss((0.24-np.abs(x))/0.04)
for it in range(15):
    X=X+(0.5*wt)[:,None]*lap(X); X=X-(0.53*wt)[:,None]*lap(X)
def crease(Y): return np.percentile(np.linalg.norm(lap(Y),axis=1)[torso],[50,95,99.5])*1000
print('crease verts',cre.sum(),'torso laplacian mm before',crease(M).round(2),'after',crease(X).round(2),'max move mm',(np.linalg.norm(X-M,axis=1).max()*1000).round(1))
np.save('mb_wrapf_sym2.npy',X)
Vb=np.stack([X[:,0],-X[:,2],X[:,1]],1); np.save('/mnt/user-data/outputs/body/mb_wrap_blender.npy',Vb)
