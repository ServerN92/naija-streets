# Rebuild the left arm to anatomical proportions and a straight, clean shape (right arm is mirrored from it later).
import numpy as np, json
d=np.load('mb_body_sub.npz'); d0=np.load('mb_body.npz'); G=json.load(open('mb_groups.json')); bm=np.load('body_sub_mask.npy')
b2g=lambda p: np.stack([p[...,0],p[...,2],-p[...,1]],-1)
G0=b2g(d['V']); B0=b2g(d0['V']); J={k:B0[G[k]].mean(0) for k in G if k.startswith('joint-')}
M=np.load('mb_wrapf.npy').copy()
ss=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
# ---- target skeleton (glb coords). Anatomy for a 1.80 m man: upper arm 0.186H, forearm 0.146H
H=1.80
sh=np.array([.182,1.474,-.065]); el_old=np.array([.426,1.245,-.039]); wr_old=np.array([.576,1.08,-.054])
du=(el_old-sh)/np.linalg.norm(el_old-sh); df=(wr_old-el_old)/np.linalg.norm(wr_old-el_old)
LU,LF=0.186*H,0.146*H
el=sh+du*LU; wr=el+df*LF; DELTA=wr-wr_old
print('upper arm %.1f -> %.1f cm, forearm %.1f -> %.1f cm, hand moves %s cm'%(np.linalg.norm(el_old-sh)*100,LU*100,np.linalg.norm(wr_old-el_old)*100,LF*100,np.round(DELTA*100,1)))
# ---- MPFB rest arm -> new skeleton (per-segment similarity, blended across the elbow)
s0,e0,w0=J['joint-l-shoulder'],J['joint-l-elbow'],J['joint-l-hand']
def rot(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b
    if np.linalg.norm(v)<1e-9: return np.eye(3)
    vx=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+vx+vx@vx/(1+c)
RU,RF=rot(e0-s0,el-sh),rot(w0-e0,wr-el)
kU=LU/np.linalg.norm(e0-s0); kF=LF/np.linalg.norm(w0-e0)
def segpar(P,a,b):
    ab=b-a; return (P-a)@ab/(ab@ab)
tU=segpar(G0,s0,e0); tF=segpar(G0,e0,w0)
# position along each segment scales with length, girth keeps MPFB rest girth (fixed later by profile)
def mapU(P):
    ax0=(e0-s0)/np.linalg.norm(e0-s0); q=P-s0; along=q@ax0; perp=q-np.outer(along,ax0)
    return sh+(np.outer(along*kU,ax0)+perp)@RU.T
def mapF(P):
    ax0=(w0-e0)/np.linalg.norm(w0-e0); q=P-e0; along=q@ax0; perp=q-np.outer(along,ax0)
    return el+(np.outer(along*kF,ax0)+perp)@RF.T
side=G0[:,0]>0.05
# elbow blend weight from the rest elbow plane (bisector)
ne=((e0-s0)/np.linalg.norm(e0-s0)+(w0-e0)/np.linalg.norm(w0-e0)); ne/=np.linalg.norm(ne)
wf=ss(((G0-e0)@ne+0.03)/0.06)
N=(1-wf)[:,None]*mapU(G0)+wf[:,None]*mapF(G0)
# arm membership in rest pose (distance to arm segments vs torso)
def segd(P,a,b):
    ab=b-a; t=np.clip((P-a)@ab/(ab@ab),0,1); return np.linalg.norm(P-(a+np.outer(t,ab)),axis=1)
d_arm=np.minimum(segd(G0,s0,e0),segd(G0,e0,w0))
d_tor=np.minimum.reduce([segd(G0,J['joint-pelvis'],J['joint-spine-3']),segd(G0,J['joint-spine-3'],J['joint-neck']),segd(G0,J['joint-l-clavicle'],s0)])
armw=1/(1+np.exp(-(d_tor-d_arm)/0.008))*side
# ---- girth profile (circumference, m) for an athletic 1.80 m man; stations along the new arm (fraction of segment)
profU=[(0.10,0.315),(0.30,0.322),(0.50,0.325),(0.72,0.300),(1.00,0.272)]
profF=[(0.00,0.272),(0.18,0.290),(0.45,0.262),(0.75,0.205),(1.00,0.175)]
def stations():
    out=[]
    for t,c in profU: out.append((t*LU,c))
    for t,c in profF[1:]: out.append((LU+t*LF,c))
    return np.array(out)
ST=stations()
def param_new(P):
    a=np.clip(segpar(P,sh,el),0,1); b=np.clip(segpar(P,el,wr),0,1)
    pa=sh+np.outer(a,el-sh); pb=el+np.outer(b,wr-el)
    da=np.linalg.norm(P-pa,axis=1); db=np.linalg.norm(P-pb,axis=1)
    s=np.where(da<db,a*LU,LU+b*LF); return s
def frame(s):
    if s<=LU: return sh+(el-sh)*s/LU,(el-sh)/LU
    return el+(wr-el)*(s-LU)/LF,(wr-el)/LF
sN=param_new(N); arm=(armw>0.5)&bm
cur=[]; cens=[]
for s_,c_ in ST:
    c,ax=frame(s_); P=N[arm]; dd=(P-c)@ax; sl=P[np.abs(dd)<0.006]; q=sl-c; q=q-np.outer(q@ax,ax); r=np.linalg.norm(q,axis=1); q=q[r<0.09]
    cen=q.mean(0); rr=np.linalg.norm(q-cen,axis=1).mean(); cur.append(2*np.pi*rr); cens.append(cen)
cur=np.array(cur); k=ST[:,1]/cur; cens=np.array(cens)
print('MPFB mapped girth cm',np.round(cur*100,1)); print('target cm',np.round(ST[:,1]*100,1))
ks=np.interp(sN,ST[:,0],k)
off=np.stack([np.interp(sN,ST[:,0],cens[:,j]) for j in range(3)],1)
N2=N.copy()
for i in np.where(armw>0.01)[0]:
    c,ax=frame(min(max(sN[i],0),LU+LF)); o=off[i]-(off[i]@ax)*ax
    q=N[i]-c; al=q@ax; pe=q-al*ax-o
    N2[i]=c+al*ax+pe*ks[i]            # centreline put exactly on the bone (straight), girth to the profile
# ---- wrapped arm stretched to the new skeleton (used near the shoulder and at the wrist join)
tf=np.clip(segpar(M,el_old,wr_old),0,1); tu=np.clip(segpar(M,sh,el_old),0,1)
Mstr=M+np.outer(tu*(1-tf),el-el_old)+np.outer(tf,DELTA)+np.outer((tf>0)*(1-tf)*0,el-el_old)
Mstr=M+np.outer(np.where(segpar(M,el_old,wr_old)>0,(1-tf),tu),el-el_old)*1.0
Mstr=Mstr+np.outer(tf,DELTA-(el-el_old))*(segpar(M,el_old,wr_old)>0)[:,None]
# blend weights: shoulder (keep body for first 5 cm), wrist (wrapped/stretched in last 3 cm so it meets the scan hand)
sM=param_new(Mstr)
wsh=ss((sN-0.035)/0.07)
wwr=1-ss((sN-(LU+LF-0.045))/0.03)
w=armw*wsh*wwr
# the arm mesh near the wrist: use the stretched wrapped arm
OUT=M.copy()
blendA=np.where(armw>0.01)[0]
OUT[blendA]=Mstr[blendA]*(1-w[blendA,None])+N2[blendA]*w[blendA,None]
# vertices beyond the new wrist follow the hand (they are deleted later; keep them consistent)
np.save('mb_wrapf_arm.npy',OUT)
json.dump({'el':el.tolist(),'wr':wr.tolist(),'delta':DELTA.tolist()},open('newarm.json','w'))
print('saved; joints glb el',np.round(el,4),'wr',np.round(wr,4))
