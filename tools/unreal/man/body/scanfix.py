# blend the scan's own texture into the body texture over a band above the neck / beyond the wrists
import numpy as np, cv2
from scipy.spatial import cKDTree
from glb import *
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/african_man_rigged.glb')
n=[n for n in j['nodes'] if 'mesh' in n][0]; p=j['meshes'][n['mesh']]['primitives'][0]
SP=acc(j,B,p['attributes']['POSITION']).astype(float); SI=acc(j,B,p['indices']).reshape(-1,3); SUV=acc(j,B,p['attributes']['TEXCOORD_0']).astype(float)
img=j['images'][1]; bv=j['bufferViews'][img['bufferView']]; o=bv.get('byteOffset',0)
stex=cv2.imdecode(np.frombuffer(B[o:o+bv['byteLength']],np.uint8),1); H=stex.shape[0]
b2g=lambda q: np.array([q[0],q[2],-q[1]],float)
HAND={'L':(b2g((0.418,0.057,1.236)),b2g((0.576,0.054,1.08))),'R':(b2g((-0.414,0.102,1.257)),b2g((-0.56,0.09,1.09)))}
def wrist_f(X,S_):
    fo,h=HAND[S_]; ax=(h-fo)/np.linalg.norm(h-fo); return (X-(h-0.02*ax))@ax
nn=np.array([0,1,0.22]); nlen=np.linalg.norm(nn)
def band_w(X):   # 1 at the seam -> 0 at 3 cm (neck) / 2.5 cm (wrists), only on the scan side
    dn=(X[:,1]-(1.54-0.22*X[:,2]))/nlen
    w=np.where((dn>=-0.002)&(np.hypot(X[:,0],X[:,2]+0.05)<0.14),np.clip(1-dn/0.03,0,1),0)
    for S_,s in (('L',1),('R',-1)):
        dw=wrist_f(X,S_); w=np.maximum(w,np.where((dw>=-0.002)&(X[:,0]*s>0.3),np.clip(1-dw/0.025,0,1),0))
    return w*w*(3-2*w)
# body surface samples with body-texture colour
d=np.load('mb_body_sub.npz'); F,UV,fstart=d['F'],d['UV'],d['fstart']; M=np.load('mb_wrapf.npy'); bm=np.load('body_sub_mask.npy')
BT=cv2.imread('T_ManBody_D.jpg'); BS=BT.shape[0]
pts=[];cols=[]
rng=np.random.default_rng(0)
for fi_,f in enumerate(F):
    ff=f[f>=0]
    if not bm[ff].all(): continue
    c=M[ff].mean(0)
    if band_w(c[None])[0]==0 and not (abs((c[1]-(1.54-0.22*c[2]))/nlen)<0.03 or min(abs(wrist_f(c[None],'L')[0]),abs(wrist_f(c[None],'R')[0]))<0.03): continue
    uv=UV[fstart[fi_]:fstart[fi_]+len(ff)]
    for _ in range(12):
        wts=rng.dirichlet(np.ones(len(ff))); P3=wts@M[ff]; u=wts@uv
        pts.append(P3); cols.append(BT[int(np.clip(1-u[1],0,1)*(BS-1)),int(np.clip(u[0],0,1)*(BS-1))])
pts=np.array(pts); cols=np.array(cols,np.float32); tree=cKDTree(pts); print('body samples near seams',len(pts))
out=stex.astype(np.float32); hit=0
ni=j['images'][0]; nbv=j['bufferViews'][ni['bufferView']]; no_=nbv.get('byteOffset',0)
ntex=cv2.imdecode(np.frombuffer(B[no_:no_+nbv['byteLength']],np.uint8),1)
ntex=cv2.resize(ntex,(H,H)).astype(np.float32); flat=np.array([255,128,128],np.float32)
yy,xx=np.mgrid[0:H,0:H]
fw=band_w(SP[SI].mean(1)); cand=np.where((fw>0)|(band_w(SP[SI[:,0]])>0)|(band_w(SP[SI[:,1]])>0)|(band_w(SP[SI[:,2]])>0))[0]
for t in cand:
    uvt=SUV[SI[t]]*H; P=SP[SI[t]]
    x0,y0=np.floor(uvt.min(0)).astype(int)-1; x1,y1=np.ceil(uvt.max(0)).astype(int)+1
    x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,H-1),min(y1,H-1)
    px=xx[y0:y1+1,x0:x1+1]+0.5; py=yy[y0:y1+1,x0:x1+1]+0.5
    T=np.array([[uvt[1,0]-uvt[0,0],uvt[2,0]-uvt[0,0]],[uvt[1,1]-uvt[0,1],uvt[2,1]-uvt[0,1]]])
    if abs(np.linalg.det(T))<1e-9: continue
    Ti=np.linalg.inv(T); dx=px-uvt[0,0]; dy=py-uvt[0,1]
    l1=Ti[0,0]*dx+Ti[0,1]*dy; l2=Ti[1,0]*dx+Ti[1,1]*dy; l0=1-l1-l2; m=(l0>=-0.01)&(l1>=-0.01)&(l2>=-0.01)
    if not m.any(): continue
    X=(l0[m][:,None]*P[0]+l1[m][:,None]*P[1]+l2[m][:,None]*P[2]); w=band_w(X)
    dd,ii=tree.query(X,k=6); c=cols[ii].mean(1)
    sub=out[y0:y1+1,x0:x1+1]; cur=sub[m]; sub[m]=cur*(1-w[:,None])+c*w[:,None]; hit+=m.sum()
    ns=ntex[y0:y1+1,x0:x1+1]; nc=ns[m]; ns[m]=nc*(1-w[:,None])+flat*w[:,None]
print('scan texels blended',hit)
cv2.imwrite('T_ManScan_N.png',np.clip(ntex,0,255).astype(np.uint8))
cv2.imwrite('T_ManScan_D.jpg',np.clip(out,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,93])
