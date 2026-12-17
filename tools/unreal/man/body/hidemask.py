# body hide mask (MPFB UV): black where the tank/shorts/shoes cover the body (body faces hidden when those are worn)
import numpy as np, cv2, scipy.sparse as sp
from scipy.spatial import cKDTree
S=2048
P=np.load('fP.npy'); I=np.load('fI.npy'); L=np.load('faceL.npy')
d=np.load('mb_body_sub.npz'); F,UV,fstart=d['F'],d['UV'],d['fstart']; M=np.load('mb_wrapf.npy'); bm=np.load('body_sub_mask.npy'); N=len(M)
tri=[]
for f in F:
    ff=f[f>=0]
    if not bm[ff].all(): continue
    tri.append(ff[[0,1,2]])
    if len(ff)==4: tri.append(ff[[0,2,3]])
T=np.array(tri)
fn=np.cross(M[T[:,1]]-M[T[:,0]],M[T[:,2]]-M[T[:,0]]); vn=np.zeros_like(M)
for k in range(3): np.add.at(vn,T[:,k],fn)
vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12
def samples(lab):
    Fc=I[L==lab]; a,b,c=P[Fc[:,0]],P[Fc[:,1]],P[Fc[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
    cnt=np.maximum(1,(ar*4e5).astype(int)); fi=np.repeat(np.arange(len(Fc)),cnt); r1=np.sqrt(np.random.rand(len(fi))); r2=np.random.rand(len(fi))
    return (1-r1)[:,None]*a[fi]+(r1*(1-r2))[:,None]*b[fi]+(r1*r2)[:,None]*c[fi]
# a body point is covered when the closest scan surface to it is the tank or the shorts (either side of the fabric)
allS=[];allL=[]
for lab in (0,1,2,3):
    Sm=samples(lab); allS.append(Sm); allL.append(np.full(len(Sm),lab))
allS=np.vstack(allS); allL=np.concatenate(allL); t=cKDTree(allS)
dd,ii=t.query(M,k=8); labs=allL[ii]
clothfrac=((labs==1)|(labs==2)).mean(1)
hide=((clothfrac>=0.5)&(dd[:,0]<0.07)).astype(float)
ANK={'L':0.175,'R':0.17}
feet=((M[:,0]>0)&(M[:,1]<ANK['L']+0.005))|((M[:,0]<=0)&(M[:,1]<ANK['R']+0.005))
hide=np.maximum(hide,feet.astype(float))
hide[~bm]=0
# clean: close small holes, then shrink 1 ring so the garment edges still overlap visible skin
E=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
h=hide.copy()
for _ in range(3): h=0.5*h+0.5*(A@h)/deg
h=(h>0.5).astype(float)
for _ in range(2):   # erode
    nb=(A@(1-h))>0; h[nb&(h>0)]=0
h=np.maximum(h,feet)
print('hidden verts',int(h.sum()),'of',int(bm.sum()))
img=np.full((S,S),255,np.uint8)
for i,f in enumerate(F):
    ff=f[f>=0]
    if not bm[ff].all() or h[ff].mean()<0.99: continue
    uv=UV[fstart[i]:fstart[i]+len(ff)]; pts=np.stack([uv[:,0]*S,(1-uv[:,1])*S],1).astype(np.int32)
    cv2.fillConvexPoly(img,pts,0)
cv2.imwrite('T_ManBody_HideMask.png',img)
