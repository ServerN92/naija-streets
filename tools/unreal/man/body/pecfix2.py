import numpy as np, scipy.sparse as sp
d=np.load('mb_body_sub.npz'); F=d['F']; bm=np.load('body_sub_mask.npy')
M=np.load('mb_wrapf_sym3.npy'); N=len(M)
E=[]
for f in F:
    ff=f[f>=0]; E+=[(ff[i],ff[(i+1)%len(ff)]) for i in range(len(ff))]
E=np.array(E); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
ss=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
x,y,z=M[:,0],M[:,1],M[:,2]
w=np.exp(-((y-1.31)/0.035)**2)*ss((z-0.0)/0.03)*ss((np.abs(x)-0.02)/0.03)*ss((0.22-np.abs(x))/0.04)*bm
lap=lambda X:(A@X)/deg[:,None]-X
X=M.copy()
for it in range(120): X=X+(0.5*w)[:,None]*lap(X)
np.save('mb_wrapf_sym4.npy',X)
for xc in (0.06,0.10,0.14):
    sel=bm&(np.abs(X[:,0]-xc)<0.006)&(X[:,2]>0)&(X[:,1]>1.05)&(X[:,1]<1.45)
    P=X[sel]; prof=[]
    for yy in np.arange(1.06,1.44,0.02):
        q=P[np.abs(P[:,1]-yy)<0.008]; prof.append(q[:,2].max()*100 if len(q) else np.nan)
    print('x=%.2f'%xc,' '.join('%.1f'%v for v in prof))
Vb=np.stack([X[:,0],-X[:,2],X[:,1]],1); np.save('/mnt/user-data/outputs/body/mb_wrap_blender.npy',Vb)
