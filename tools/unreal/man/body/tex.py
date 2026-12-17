import numpy as np, cv2, scipy.sparse as sp, time
from scipy.spatial import cKDTree
from glb import *
t0=time.time(); S=2048
d=np.load('mb_body_sub.npz'); F,UV,loopv,fstart=d['F'],d['UV'],d['loopv'],d['fstart']
M=np.load('mb_wrapf.npy'); bm=np.load('body_sub_mask.npy'); vid=np.where(bm)[0]
okv=np.zeros(len(M)); okv[vid]=np.load('mb_wrap_skinfit.npy')
b2g=lambda p: np.array([p[0],p[2],-p[1]],float)
HAND={'L':(b2g((0.418,0.057,1.236)),b2g((0.576,0.054,1.08))),'R':(b2g((-0.414,0.102,1.257)),b2g((-0.56,0.09,1.09)))}
def wrist_f(X,S_):
    fo,h=HAND[S_]; ax=(h-fo)/np.linalg.norm(h-fo); return (X-(h-0.02*ax))@ax
def keepside(X):
    k=(X[:,1]-(1.54-0.22*X[:,2]))<=0
    for S_,s in (('L',1),('R',-1)): k&=~((wrist_f(X,S_)>0)&(X[:,0]*s>0.3))
    return k
# vertex skin weight: smoothed skin-fit mask; anything beyond seams (head/hand side) = 1
E=[]; 
for f in F:
    ff=f[f>=0]; E+= [(ff[i],ff[(i+1)%len(ff)]) for i in range(len(ff))]
E=np.array(E); N=len(M)
A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
ks=keepside(M); w=np.where(ks,okv,1.0)
for _ in range(6): w=0.5*w+0.5*(A@w)/deg
w=np.clip((w-0.25)/0.6,0,1)
# scan samples with UV
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/african_man_rigged.glb')
n=[n for n in j['nodes'] if 'mesh' in n][0]; p=j['meshes'][n['mesh']]['primitives'][0]
SP=acc(j,B,p['attributes']['POSITION']).astype(float); SI=acc(j,B,p['indices']).reshape(-1,3); SUV=acc(j,B,p['attributes']['TEXCOORD_0']).astype(float)
img=j['images'][1]; bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0)
stex=cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1); H2=stex.shape[0]
L=np.load('faceL.npy'); sk=np.where(L==0)[0]
a,b,c=SP[SI[sk,0]],SP[SI[sk,1]],SP[SI[sk,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
cnt=np.maximum(2,(ar*1.5e6).astype(int)); fi=np.repeat(np.arange(len(sk)),cnt); np.random.seed(1)
r1=np.sqrt(np.random.rand(len(fi))); r2=np.random.rand(len(fi)); b0,b1,b2=1-r1,r1*(1-r2),r1*r2
Q=b0[:,None]*a[fi]+b1[:,None]*b[fi]+b2[:,None]*c[fi]
f3=SI[sk[fi]]; QUV=b0[:,None]*SUV[f3[:,0]]+b1[:,None]*SUV[f3[:,1]]+b2[:,None]*SUV[f3[:,2]]
tree=cKDTree(Q); print('scan samples',len(Q),round(time.time()-t0),'s')
# rasterize MPFB UV of kept faces
pos=np.zeros((S,S,3),np.float32); wt=np.zeros((S,S),np.float32); cov=np.zeros((S,S),np.uint8)
yy,xx=np.mgrid[0:S,0:S]
for fidx,f in enumerate(F):
    ff=f[f>=0]
    if not (bm[ff].all() and ks[ff].any()): continue
    ls=fstart[fidx]+np.arange(len(ff)); uv=UV[ls]
    for tri in ([0,1,2],[0,2,3]) if len(ff)==4 else ([0,1,2],):
        t=uv[tri]*[S,S]; t[:,1]=S-t[:,1]; vv=ff[tri]
        x0,y0=np.floor(t.min(0)).astype(int)-1; x1,y1=np.ceil(t.max(0)).astype(int)+1
        x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,S-1),min(y1,S-1)
        if x1<x0 or y1<y0: continue
        px=xx[y0:y1+1,x0:x1+1]+0.5; py=yy[y0:y1+1,x0:x1+1]+0.5
        T=np.array([[t[1,0]-t[0,0],t[2,0]-t[0,0]],[t[1,1]-t[0,1],t[2,1]-t[0,1]]]); det=np.linalg.det(T)
        if abs(det)<1e-12: continue
        Ti=np.linalg.inv(T); dx=px-t[0,0]; dy=py-t[0,1]
        l1=Ti[0,0]*dx+Ti[0,1]*dy; l2=Ti[1,0]*dx+Ti[1,1]*dy; l0=1-l1-l2
        m=(l0>=-0.02)&(l1>=-0.02)&(l2>=-0.02)
        if not m.any(): continue
        P3=l0[...,None]*M[vv[0]]+l1[...,None]*M[vv[1]]+l2[...,None]*M[vv[2]]
        W3=l0*w[vv[0]]+l1*w[vv[1]]+l2*w[vv[2]]
        sub=pos[y0:y1+1,x0:x1+1]; sub[m]=P3[m]; wsub=wt[y0:y1+1,x0:x1+1]; wsub[m]=W3[m]; cov[y0:y1+1,x0:x1+1][m]=1
print('raster done',cov.sum(),round(time.time()-t0),'s')
idx=np.where(cov.ravel()>0)[0]; PP=pos.reshape(-1,3)[idx]
dd,ii=tree.query(PP); uvq=QUV[ii]
sx=np.clip((uvq[:,0]*H2).astype(int),0,H2-1); sy=np.clip((uvq[:,1]*H2).astype(int),0,H2-1)
scol=stex[sy,sx].astype(np.float32)
ww=wt.ravel()[idx]*np.clip(1-(dd-0.006)/0.01,0,1)
# colour gate: scan texels that are not skin (tank print, white hem, shadows of fabric) never get copied
def lab0(x): return cv2.cvtColor(x.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
Lsc=lab0(scol); core=ww>0.95
mu=np.median(Lsc[core],0); sdl=np.std(Lsc[core][:,0])
dist=np.sqrt(((Lsc[:,0]-mu[0])/(2.2*sdl))**2+((Lsc[:,1]-mu[1])/7)**2+((Lsc[:,2]-mu[2])/7)**2)
g=np.zeros(S*S,np.float32); g[idx]=np.clip(1.6-dist,0,1); g=g.reshape(S,S)
g=cv2.erode(g,np.ones((11,11),np.uint8)); g=cv2.GaussianBlur(g,(0,0),4)
ww=ww*g.ravel()[idx]
print('colour gate removed',int(((ww<0.5)&(wt.ravel()[idx]>0.5)).sum()),'texels')
mf=cv2.imread('/mnt/user-data/uploads/Documents/naija_rooms/men/tex_mindfront/skin_male_african_middleage.png',-1)[:,:,:3]
mf=cv2.resize(mf,(S,S)); mcol=mf.reshape(-1,3)[idx].astype(np.float32)
# tone match Mindfront -> this man's real skin (Lab mean/std over texels that show real skin)
def lab(x): return cv2.cvtColor(x.reshape(-1,1,3).astype(np.uint8),cv2.COLOR_BGR2LAB).reshape(-1,3).astype(np.float32)
ref=ww>0.95
Ls,Lm=lab(scol[ref]),lab(mcol[ref])
mu_s,sd_s,mu_m,sd_m=Ls.mean(0),Ls.std(0),Lm.mean(0),Lm.std(0)
k=np.clip(sd_s/(sd_m+1e-6),0.6,1.3)
Lall=lab(mcol); Lall=(Lall-mu_m)*k+mu_s
mcm=cv2.cvtColor(np.clip(Lall,0,255).astype(np.uint8).reshape(-1,1,3),cv2.COLOR_LAB2BGR).reshape(-1,3).astype(np.float32)
print('tone match scan Lab',mu_s.round(1),sd_s.round(1),'mindfront',mu_m.round(1),sd_m.round(1))
out=np.zeros((S*S,3),np.float32); out[idx]=ww[:,None]*scol+(1-ww[:,None])*mcm
out=out.reshape(S,S,3).astype(np.uint8)
# soften the blend boundary: blur weight-transition zone only
wimg=np.zeros(S*S,np.float32); wimg[idx]=ww; wimg=wimg.reshape(S,S)
blur=cv2.GaussianBlur(out,(0,0),2.0); edge=((wimg>0.05)&(wimg<0.95)).astype(np.float32); edge=cv2.GaussianBlur(edge,(0,0),3)[...,None]
out=(out*(1-edge)+blur*edge).astype(np.uint8)
# pad islands
msk=(cov==0).astype(np.uint8)
small=cv2.resize(out,(512,512),interpolation=cv2.INTER_AREA); smm=cv2.resize(msk,(512,512),interpolation=cv2.INTER_NEAREST)
fill=cv2.resize(cv2.inpaint(small,smm,5,cv2.INPAINT_TELEA),(S,S))
out[msk>0]=fill[msk>0]
d3=cv2.dilate(cov,np.ones((3,3)))
cv2.imwrite('T_ManBody_D.jpg',out,[cv2.IMWRITE_JPEG_QUALITY,94]); cv2.imwrite('wmask.jpg',(wimg*255).astype(np.uint8))
print('done',round(time.time()-t0),'s')
