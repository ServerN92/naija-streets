# Non-rigid wrap of the clean MPFB body onto the scan:
#  - where the scan shows skin: MPFB conforms to the real skin (exact shape, so seams coincide)
#  - where the scan is clothed/shod: MPFB keeps its anatomy, only kept >= 8-10 mm inside the fabric
#  - hands excluded (scan fists are kept), smooth membrane regularisation with annealed stiffness
import numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sla, json, sys, time
from scipy.spatial import cKDTree
t0=time.time()
P=np.load('fP.npy'); I=np.load('fI.npy'); L=np.load('faceL.npy')
d=np.load('mb_body_sub.npz'); F=d['F']; X0=np.load('mb_fit.npy'); N=len(X0)
bm=np.load('body_sub_mask.npy'); vid=np.where(bm)[0]; n=len(vid); mp=-np.ones(N,int); mp[vid]=np.arange(n)
tri=[]
for f in F:
    ff=f[f>=0]
    if not bm[ff].all(): continue
    tri.append(ff[[0,1,2]])
    if len(ff)==4: tri.append(ff[[0,2,3]])
T=mp[np.array(tri)]
E=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])
A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(n,n)); A=((A+A.T)>0).astype(float).tocsr()
Lap=(sp.diags(np.asarray(A.sum(1)).ravel())-A).tocsr()
def vn(X):
    fn=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]); nn=np.zeros_like(X)
    for k in range(3): np.add.at(nn,T[:,k],fn)
    return nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-12)
b2g=lambda p: np.array([p[0],p[2],-p[1]],float)
HAND={'L':(b2g((0.418,0.057,1.236)),b2g((0.576,0.054,1.08))),'R':(b2g((-0.414,0.102,1.257)),b2g((-0.56,0.09,1.09)))}
def wrist_f(X,S):
    fo,h=HAND[S]; ax=(h-fo)/np.linalg.norm(h-fo); return (X-(h-0.02*ax))@ax      # >0 = hand side of the wrist cut
X=X0[vid].copy()
handv=np.zeros(n,bool)
neck_f=lambda X: X[:,1]-(1.54-0.22*X[:,2])
ANK={'L':0.175,'R':0.17}
footv=((X[:,0]>0)&(X[:,1]<ANK['L']+0.01))|((X[:,0]<=0)&(X[:,1]<ANK['R']+0.01))
seamw=np.ones(n)
seamw[np.abs(neck_f(X))<0.03]=8
for S,s in (('L',1),('R',-1)):
    handv|=(wrist_f(X,S)>0.006)&(X[:,0]*s>0.3)
    seamw[(np.abs(wrist_f(X,S))<0.03)&(X[:,0]*s>0.3)]=8
# scan samples
np.random.seed(3)
a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
cnt=np.maximum(1,(ar*5e5).astype(int)); fi=np.repeat(np.arange(len(I)),cnt); r1=np.random.rand(len(fi)); r2=np.random.rand(len(fi)); s_=np.sqrt(r1)
SP=(1-s_)[:,None]*a[fi]+(s_*(1-r2))[:,None]*b[fi]+(s_*r2)[:,None]*c[fi]
SN=np.cross(b-a,c-a); SN/=np.linalg.norm(SN,axis=1,keepdims=True)+1e-12; SN=SN[fi]; SL=L[fi]
sk=SL==0; cl=~sk
tS=cKDTree(SP[sk]); tC=cKDTree(SP[cl]); SKP,SKN,CP,CN,CL=SP[sk],SN[sk],SP[cl],SN[cl],SL[cl]
print('samples',len(SP),'verts',n,'hand verts',handv.sum(),round(time.time()-t0),'s')
D=X-X0[vid]
sched=[(60,0.06,3),(25,0.05,3),(10,0.04,3),(4,0.03,3),(1.5,0.025,3),(1.0,0.02,4)]
for alpha,dmax,its in sched:
    for it in range(its):
        X=X0[vid]+D; Nv=vn(X)
        dS,iS=tS.query(X); dC,iC=tC.query(X)
        ok=(dS<dmax)&(np.einsum('ij,ij->i',Nv,SKN[iS])>0.4)&~handv&~footv&(dS<dC+0.004)
        tgt=X.copy(); w=np.zeros(n)
        tgt[ok]=SKP[iS[ok]]+SKN[iS[ok]]*np.einsum('ij,ij->i',X[ok]-SKP[iS[ok]],SKN[iS[ok]])[:,None]*0.0  # closest point
        # point-to-plane flavour: project onto the tangent plane of the scan sample
        q=X[ok]-SKP[iS[ok]]; tgt[ok]=X[ok]-SKN[iS[ok]]*np.einsum('ij,ij->i',q,SKN[iS[ok]])[:,None]
        w[ok]=seamw[ok]*np.clip((dC[ok]-0.004)/0.03,0.05,1)
        # clothed / shod: stay inside the fabric
        off=np.where(CL[iC]==3,0.006,0.009)
        sd=np.einsum('ij,ij->i',X-CP[iC],CN[iC])
        inn=(~ok)&(dC<0.06)&(sd>-off)&~handv&~footv
        tgt[inn]=X[inn]-Nv[inn]*(sd[inn]+off[inn])[:,None]; w[inn]=0.6
        Wd=sp.diags(w); Amat=(Wd+alpha*Lap).tocsr()
        Mi=sp.diags(1/(Amat.diagonal()+1e-9))
        rhs=Wd@(tgt-X0[vid])
        Dn=np.zeros_like(D)
        for k in range(3):
            Dn[:,k],info=sla.cg(Amat,rhs[:,k],x0=D[:,k],M=Mi,maxiter=400,rtol=1e-6)
        D=Dn
    X=X0[vid]+D
    dS,iS=tS.query(X); sdS=np.einsum('ij,ij->i',X-SKP[iS],SKN[iS])
    print('alpha',alpha,'skin-fit verts',ok.sum(),'|gap| mm median %.1f p95 %.1f'%(np.median(np.abs(sdS[ok]))*1000,np.percentile(np.abs(sdS[ok]),95)*1000),'inside-fix',inn.sum(),round(time.time()-t0),'s')
out=X0.copy(); out[vid]=X
np.save('mb_wrap.npy',out); np.save('mb_wrap_skinfit.npy',ok); np.save('mb_wrap_hand.npy',handv)
