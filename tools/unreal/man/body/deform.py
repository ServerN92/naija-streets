import numpy as np, json, scipy.sparse as sp
from scipy.spatial import cKDTree
P=np.load('fP.npy'); I=np.load('fI.npy'); L=np.load('faceL.npy')
G=json.load(open('mb_groups.json')); d=np.load('mb_body_sub.npz'); F=d['F']
M=np.load('mb_fit.npy').copy(); N=len(M)
bodyset=np.load('body_sub_mask.npy')
# MPFB edges / adjacency (body only)
E=[]
for f in F:
    f=[x for x in f if x>=0]
    for k in range(len(f)): E.append((f[k],f[(k+1)%len(f)]))
E=np.array(E); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(N,N)); A=((A+A.T)>0).astype(np.float64).tocsr()
deg=np.asarray(A.sum(1)).ravel()+1e-9
def smooth_field(D,mask,it=10):
    for _ in range(it):
        Dn=(A@D)/deg[:,None]; D=np.where(mask[:,None],0.5*D+0.5*Dn,D)
    return D
# ---- scan samples
def samples(faces, dens=4e5):
    a,b,c=P[faces[:,0]],P[faces[:,1]],P[faces[:,2]]; ar=np.linalg.norm(np.cross(b-a,c-a),axis=1)/2
    n=np.maximum(1,(ar*dens).astype(int)); fi=np.repeat(np.arange(len(faces)),n)
    r1=np.random.rand(len(fi)); r2=np.random.rand(len(fi)); s=np.sqrt(r1)
    pts=(1-s)[:,None]*a[fi]+(s*(1-r2))[:,None]*b[fi]+(s*r2)[:,None]*c[fi]
    nr=np.cross(b-a,c-a); nr/=np.linalg.norm(nr,axis=1,keepdims=True)+1e-12
    return pts,nr[fi]
np.random.seed(1)
cloth_pts,cloth_n=samples(I[(L==1)|(L==2)]); shoe_pts,shoe_n=samples(I[L==3]); skin_pts,skin_n=samples(I[L==0])
ct=cKDTree(cloth_pts); st=cKDTree(shoe_pts); kt=cKDTree(skin_pts)
# ---- seams
def neck_f(X): return X[:,1]-(1.54-0.22*X[:,2])          # >0 head side
ARM={}
for s,S in ((1,'L'),(-1,'R')):
    a=np.array([0.182*s,1.474,-0.065]); fo=np.array([0.418*s,1.236,-0.057]) if s>0 else np.array([-0.414,1.257,-0.102])
    ax=(fo-a)/np.linalg.norm(fo-a); ARM[S]=(a+0.10*ax,ax)
def arm_f(X,S): c,ax=ARM[S]; return (X-c)@ax             # >0 arm side
THY=0.575; ANK={'L':0.175,'R':0.17}
def region(X):
    """0 torso keep, 1 head(discard), 2 arm(discard), 3 shin(discard), 4 foot keep"""
    r=np.zeros(len(X),int)
    r[neck_f(X)>0]=1
    for S,s in (('L',1),('R',-1)):
        m=(arm_f(X,S)>0)&(X[:,0]*s>0.12)&(X[:,1]>0.7); r[m]=2
        legm=(X[:,0]*s>0.0)&(X[:,1]<THY)
        r[legm&(X[:,1]>=ANK[S])]=3; r[legm&(X[:,1]<ANK[S])]=4
    return r
# ---- ring matching
def ring_match(M,sel_mb,sel_scan,center,axis,band_d,falloff_len,nb=12):
    ax=axis/np.linalg.norm(axis); ref=np.cross(ax,[0,0,1.0]) if abs(ax[2])<0.9 else np.cross(ax,[1.0,0,0]); ref/=np.linalg.norm(ref); ref2=np.cross(ax,ref)
    def polar(X):
        q=X-center; t=q@ax; pr=q-np.outer(t,ax); ang=np.arctan2(pr@ref2,pr@ref); return t,np.linalg.norm(pr,axis=1),ang
    _,rs,as_=polar(sel_scan); _,rm,am=polar(M[sel_mb])
    bins=np.linspace(-np.pi,np.pi,nb+1); ratio=np.ones(nb)
    for k in range(nb):
        a=(as_>=bins[k])&(as_<bins[k+1]); b=(am>=bins[k])&(am<bins[k+1])
        if a.sum()>=2 and b.sum()>=2: ratio[k]=np.median(rs[a])/np.median(rm[b])
    ratio=np.clip(ratio,0.85,1.2)
    # circular smoothing
    rr=np.concatenate([ratio[-3:],ratio,ratio[:3]]); ratio=np.convolve(rr,np.ones(5)/5,'same')[3:-3]
    return ratio,polar,bins
def apply_ring(M,ratio,polar,bins,idx,dist):
    t,r,ang=polar(M[idx]); k=np.clip(np.digitize(ang,bins)-1,0,len(ratio)-1)
    w=np.clip(1-dist/falloff,0,1); w=w*w*(3-2*w)
    return k,w
R=region(M)
report=[]
def do_seam(name,center,axis,mb_band,scan_band,dist_mb,falloff,rmax=0.1):
    global M
    axn=axis/np.linalg.norm(axis)
    def rad(X):
        q=X-center; return np.linalg.norm(q-np.outer(q@axn,axn),axis=1)
    mb_band=mb_band&(rad(M)<rmax); scan_band=scan_band[rad(scan_band)<rmax]
    # 1) translate: MPFB ring centre -> scan ring centre (perpendicular to axis), smooth falloff
    def perp(v): return v-(v@axn)*axn
    sh=perp(scan_band.mean(0)-M[mb_band].mean(0))
    idx=np.where((dist_mb>=0)&(dist_mb<falloff*1.5)&bodyset&(rad(M)<rmax*1.6))[0]
    wt=np.clip(1-dist_mb[idx]/(falloff*1.5),0,1); wt=wt*wt*(3-2*wt)
    rr_=rad(M[idx]); wr=np.clip((rmax*1.6-rr_)/(rmax*0.6),0,1); wr=wr*wr*(3-2*wr)
    M[idx]+=np.outer(wt*wr,sh)
    mb_band=mb_band&(rad(M)<rmax)
    center=center+perp(scan_band.mean(0)-center)
    ratio,polar,bins=ring_match(M,mb_band,scan_band,center,axis,None,falloff)
    idx=np.where((dist_mb>=0)&(dist_mb<falloff)&bodyset&(rad(M)<rmax*1.5))[0]
    t,r,ang=polar(M[idx]); k=np.clip(np.digitize(ang,bins)-1,0,len(ratio)-1)
    w=np.clip(1-dist_mb[idx]/falloff,0,1); w=w*w*(3-2*w)
    rr_=rad(M[idx]); wr=np.clip((rmax*1.5-rr_)/(rmax*0.5),0,1); w=w*wr*wr*(3-2*wr)   # soft radial edge: no crease at rmax
    ax=axis/np.linalg.norm(axis); q=M[idx]-center; tt=q@ax; pr=q-np.outer(tt,ax)
    scale=1+(ratio[k]-1)*w
    M[idx]=center+np.outer(tt,ax)+pr*scale[:,None]
    report.append((name,'shift mm',np.round(np.linalg.norm(sh)*1000,1),np.round(ratio.min(),3),np.round(ratio.max(),3),len(idx)))
scan_skin_v=P[np.unique(I[L==0])]
# neck
nf_s=neck_f(scan_skin_v); nf_m=neck_f(M)
do_seam('neck',np.array([0,1.55,-0.035]),np.array([0,1,0.]),(nf_m<0)&(nf_m>-0.03)&bodyset,scan_skin_v[(nf_s>0)&(nf_s<0.015)],-nf_m,0.07,rmax=0.085)
for S,s in (('L',1),('R',-1)):
    c,ax=ARM[S]; fs=arm_f(scan_skin_v,S); fm=arm_f(M,S)
    q=scan_skin_v-c; rr=np.linalg.norm(q-np.outer(q@ax,ax),axis=1)
    do_seam(S+'arm',c,ax,(fm<0)&(fm>-0.03)&(M[:,0]*s>0.1)&bodyset,scan_skin_v[(fs>0)&(fs<0.015)],-fm,0.08,rmax=0.08)
    ctr=np.array([0.117*s,THY,-0.05]); leg=(M[:,0]*s>0)
    sl=scan_skin_v[(scan_skin_v[:,0]*s>0)&(scan_skin_v[:,1]<THY)&(scan_skin_v[:,1]>THY-0.015)]
    sc=sl.mean(0); ctr=np.array([sc[0],THY,sc[2]])
    do_seam(S+'thigh',ctr,np.array([0,1,0.]),leg&(M[:,1]>=THY)&(M[:,1]<THY+0.03)&bodyset,sl,np.where(leg,M[:,1]-THY,-1),0.08,rmax=0.11)
    sl=scan_skin_v[(scan_skin_v[:,0]*s>0)&(scan_skin_v[:,1]>ANK[S])&(scan_skin_v[:,1]<ANK[S]+0.015)]
    sc=sl.mean(0); ctr=np.array([sc[0],ANK[S],sc[2]])
    # also shift MPFB foot so its ankle ring centre matches scan's
    mm=leg&(M[:,1]<ANK[S])&(M[:,1]>ANK[S]-0.015)&bodyset; shift=ctr-np.array([M[mm][:,0].mean(),ANK[S],M[mm][:,2].mean()]); shift[1]=0
    footm=leg&(M[:,1]<ANK[S]+0.08)
    wsh=np.clip((ANK[S]+0.08-M[:,1])/0.08,0,1); M[footm]+=shift*wsh[footm,None]
    do_seam(S+'ankle',ctr,np.array([0,1,0.]),leg&(M[:,1]<ANK[S])&(M[:,1]>ANK[S]-0.03)&bodyset,sl,np.where(leg,ANK[S]-M[:,1],-1),0.06,rmax=0.08)
# ---- torso: smooth low-frequency shrink so the body sits inside the clothes (never grows, never copies fabric detail)
import os
R=region(M); tor=(R==0)&bodyset
if os.environ.get('NOSHRINK'): tor=tor&False
Pcl=P[np.unique(I[(L==1)|(L==2)])]
ys=np.arange(0.60,1.56,0.03); nsec=16
def polar_t(X,cx,cz): ang=np.arctan2(X[:,0]-cx,X[:,2]-cz); r=np.hypot(X[:,0]-cx,X[:,2]-cz); return ang,r
cen={}
scale=np.ones((len(ys),nsec))
for i,y in enumerate(ys):
    sl=tor&(np.abs(M[:,1]-y)<0.02)
    # exclude arm-ish verts far out
    if sl.sum()<20: continue
    mm=M[sl]; cx,cz=np.median(mm[:,0]),np.median(mm[:,2]); cen[i]=(cx,cz)
    cl=Pcl[np.abs(Pcl[:,1]-y)<0.02]
    if len(cl)<20: continue
    am,rm=polar_t(mm,cx,cz); ac,rc=polar_t(cl,cx,cz)
    bins=np.linspace(-np.pi,np.pi,nsec+1)
    for k in range(nsec):
        a1=(am>=bins[k])&(am<bins[k+1]); c1=(ac>=bins[k])&(ac<bins[k+1])
        if a1.sum()<3 or c1.sum()<3: continue
        rmax=np.percentile(rm[a1],90); callow=np.percentile(rc[c1],10)-0.012
        if rmax>callow: scale[i,k]=max(0.75,callow/rmax)
# smooth the scale field (slices x circular sectors)
from scipy.ndimage import gaussian_filter
sc=gaussian_filter(np.concatenate([scale[:,-4:],scale,scale[:,:4]],1),sigma=(1.5,1.2))[:,4:-4]
sc=np.minimum(sc,1.0)
idx=np.where(tor)[0]; X=M[idx]
if len(idx)==0: sc=np.ones((len(ys),nsec))
yi=np.clip((X[:,1]-ys[0])/(ys[1]-ys[0]),0,len(ys)-1)
i0=np.floor(yi).astype(int); i1=np.minimum(i0+1,len(ys)-1); fy=yi-i0
cxs=np.array([cen.get(i,(0,-0.03))[0] for i in range(len(ys))]); czs=np.array([cen.get(i,(0,-0.03))[1] for i in range(len(ys))])
cx=cxs[i0]*(1-fy)+cxs[i1]*fy; cz=czs[i0]*(1-fy)+czs[i1]*fy
ang=np.arctan2(X[:,0]-cx,X[:,2]-cz); ka=(ang+np.pi)/(2*np.pi)*nsec-0.5; k0=np.floor(ka).astype(int)%nsec; k1=(k0+1)%nsec; fk=ka-np.floor(ka)
sv=(sc[i0,k0]*(1-fk)+sc[i0,k1]*fk)*(1-fy)+(sc[i1,k0]*(1-fk)+sc[i1,k1]*fk)*fy
# protect seam bands
nd=-neck_f(X); prot=np.clip(nd/0.06,0,1)
for S in ('L','R'): prot=np.minimum(prot,np.clip(-arm_f(X,S)/0.06,0,1)+(np.abs(X[:,0])<0.12))
prot=np.minimum(prot,np.clip((X[:,1]-THY)/0.06,0,1)+(X[:,1]>0.75)); prot=np.clip(prot,0,1)
sv=1-(1-sv)*prot
X[:,0]=cx+(X[:,0]-cx)*sv; X[:,2]=cz+(X[:,2]-cz)*sv
M[idx]=X
report.append(('torso shrink min scale',round(float(sc.min()),3),'sectors shrunk',int((scale<0.999).sum())))
# measure remaining pokes
dd,ii=ct.query(M); c=cloth_pts[ii]; n=cloth_n[ii]; sd=np.einsum('ij,ij->i',M-c,n)
report.append(('remaining pokes (>-3mm)',int((tor&(sd>-0.003)).sum()),'of torso',int(tor.sum())))
# ---- feet: scale each foot (below the ankle ring) to fit inside its shoe
Pshoe=P[np.unique(I[L==3])]
for S,s_ in (('L',1),('R',-1)):
    sh=Pshoe[Pshoe[:,0]*s_>0]; lo,hi=sh.min(0),sh.max(0)
    tlo=np.array([lo[0]+0.013, lo[1]+0.022, lo[2]+0.018]); thi=np.array([hi[0]-0.013, ANK[S], hi[2]-0.03])
    fm=(M[:,0]*s_>0)&(M[:,1]<ANK[S])&bodyset
    f=M[fm]; flo,fhi=f.min(0),f.max(0)
    sc=(thi-tlo)/(fhi-flo); sc[1]=min(sc[1],1.0)
    cen_f=(flo+fhi)/2; cen_t=(tlo+thi)/2
    newf=cen_t+(f-cen_f)*sc
    # keep the ankle ring: blend by height (top 2cm keep)
    w=np.clip((ANK[S]-f[:,1])/0.03,0,1)[:,None]
    M[fm]=f*(1-w)+newf*w
    report.append((S+' foot scale',np.round(sc,3).tolist()))
np.save('mb_deformed.npy',M); np.save('mb_region.npy',region(M))
for r in report: print(r)
