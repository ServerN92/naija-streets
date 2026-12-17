import numpy as np, scipy.sparse as sp
d=np.load('mb_body_sub.npz'); F=d['F']; bm=np.load('body_sub_mask.npy')
M=np.load('mb_wrapf_sym2.npy'); N=len(M)
E=[]
for f in F:
    ff=f[f>=0]; E+=[(ff[i],ff[(i+1)%len(ff)]) for i in range(len(ff))]
E=np.array(E); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
ss=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
x,y,z=M[:,0],M[:,1],M[:,2]
w=ss((z-0.03)/0.04)*ss((np.abs(x)-0.01)/0.03)*ss((0.23-np.abs(x))/0.04)*ss((y-1.20)/0.05)*ss((1.40-y)/0.04)*bm
lap=lambda X:(A@X)/deg[:,None]-X
X=M.copy()
for it in range(60):
    X=X+(0.5*w)[:,None]*lap(X); X=X-(0.52*w)[:,None]*lap(X)
def cr(Y): return np.percentile(np.linalg.norm(lap(Y),axis=1)[w>0.5],[50,95,99.5])*1000
print('pec region laplacian mm',cr(M).round(2),'->',cr(X).round(2),'max move mm',round(np.linalg.norm(X-M,axis=1).max()*1000,1))
np.save('mb_wrapf_sym3.npy',X)
Vb=np.stack([X[:,0],-X[:,2],X[:,1]],1); np.save('/mnt/user-data/outputs/body/mb_wrap_blender.npy',Vb)
