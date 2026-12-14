import numpy as np
from scipy.spatial import cKDTree
U='/mnt/user-data/uploads/Documents/naija_rooms/replica/'
a=np.load(U+'wrap_in.npz'); V0=a['V']; import sys; c=np.load(U+sys.argv[1]); S=c['V']; SN=c['N']
top=S[:,2].max(); H=S[S[:,2]>top-.32]
# skull ring at forehead height for centring
def ctr(P,z0): r=P[np.abs(P[:,2]-z0)<.01]; return np.array([(r[:,0].min()+r[:,0].max())/2,(r[:,1].min()+r[:,1].max())/2])
vt=V0[:,2].max(); cv=ctr(V0,vt-.06); cs=ctr(H,top-.06)
s=1.0; t=np.array([cv[0]-cs[0],cv[1]-cs[1],vt-top])
src=V0[(V0[:,2]>1.42)]   # skull and face, no neck
def apply(P,s,R,t,piv): return (P-piv)@R.T*s+piv+t
piv=np.r_[cs, top]; R=np.eye(3)
for it in range(40):
    X=apply(H,s,R,t,piv); tr=cKDTree(X); d,i=tr.query(src); keep=d<np.percentile(d,85)
    A=X[i[keep]]; B=src[keep]
    ma,mb=A.mean(0),B.mean(0); A0,B0=A-ma,B-mb
    U_,Sg,Vt=np.linalg.svd(B0.T@A0); D=np.eye(3); D[2,2]=np.sign(np.linalg.det(U_@Vt)); Rn=U_@D@Vt
    sn=(Sg*np.diag(D)).sum()/ (A0**2).sum()
    # compose: new X' = sn*Rn*(X-ma)+mb
    R=Rn@R; s=s*sn; 
    t=sn*(Rn@(piv+t-ma))+mb-piv  # piv stays; adjust t so that apply matches
    # recompute properly: X'= sn Rn (s0 R0 (H-piv)+piv+t0 - ma)+mb
    if it%10==0: print(it, d[keep].mean().round(5), s)
np.savez(sys.argv[2]+'_align.npz',s=s,R=R,t=t,piv=piv)
X=apply(S,s,R,t,piv); np.savez(sys.argv[2]+'_aligned.npz',V=X,N=SN@R.T,F=c['F'])
d,i=cKDTree(X).query(src); print('final mean',d.mean().round(4),'scale',round(s,4))
