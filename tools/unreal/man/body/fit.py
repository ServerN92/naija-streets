import numpy as np, json
from glb import *
d0=np.load('mb_body.npz'); d=np.load('mb_body_sub.npz'); Vb=d['V']; G=json.load(open('mb_groups.json'))
b2g=lambda p: np.stack([p[...,0],p[...,2],-p[...,1]],-1)
V=b2g(Vb)
V0=b2g(d0['V'])
J={k:V0[G[k]].mean(0) for k in G if k.startswith('joint-')}
# our skeleton (blender coords from logs) -> glb
OB={'Hips':(0,0.059,0.984),'Spine1':(0,0.058,1.222),'Neck':(0,0.058,1.532),'Head':(0,0.048,1.614),'HeadTop':(0,0.048,1.80),
 'LClav':(0.039,0.056,1.458),'LArm':(0.182,0.065,1.474),'LFore':(0.418,0.057,1.236),'LHand':(0.576,0.054,1.08),
 'RClav':(-0.039,0.056,1.458),'RArm':(-0.182,0.065,1.474),'RFore':(-0.414,0.102,1.257),'RHand':(-0.56,0.09,1.09),
 'LUp':(0.089,0.053,0.926),'LKnee':(0.117,0.052,0.529),'LAnk':(0.124,0.06,0.15),'LToe':(0.124,-0.088,0.081),'LTip':(0.124,-0.17,0.06),
 'RUp':(-0.089,0.053,0.926),'RKnee':(-0.117,0.052,0.529),'RAnk':(-0.124,0.06,0.15),'RToe':(-0.124,-0.088,0.081),'RTip':(-0.124,-0.17,0.06)}
O={k:b2g(np.array(v,float)) for k,v in OB.items()}
SEG=[('joint-pelvis','joint-spine-3','Hips','Spine1','Mid'),('joint-spine-3','joint-neck','Spine1','Neck','Mid'),('joint-neck','joint-head-2','Neck','HeadTop','Mid')]
for s,S in (('l','L'),('r','R')):
    side='Left' if s=='l' else 'Right'
    SEG+= [(f'joint-{s}-clavicle',f'joint-{s}-shoulder',S+'Clav',S+'Arm',side),(f'joint-{s}-shoulder',f'joint-{s}-elbow',S+'Arm',S+'Fore',side),
           (f'joint-{s}-elbow',f'joint-{s}-hand',S+'Fore',S+'Hand',side),
           (f'joint-{s}-upper-leg',f'joint-{s}-knee',S+'Up',S+'Knee',side),(f'joint-{s}-knee',f'joint-{s}-ankle',S+'Knee',S+'Ank',side),
           (f'joint-{s}-ankle',f'joint-{s}-foot-1',S+'Ank',S+'Toe',side),(f'joint-{s}-foot-1',f'joint-{s}-foot-2',S+'Toe',S+'Tip',side)]
def rot(u,v):
    u=u/np.linalg.norm(u); v=v/np.linalg.norm(v); c=np.cross(u,v); s=np.linalg.norm(c); d=u@v
    if s<1e-8: return np.eye(3)
    K=np.array([[0,-c[2],c[1]],[c[2],0,-c[0]],[-c[1],c[0],0]])/s; a=np.arctan2(s,d)
    return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
sideV={n:set(G[n]) for n in ('Left','Right','Mid')}
GIRTH=json.load(open('girth.json')) if __import__('os').path.exists('girth.json') else {}
def seg_xform(i,P):
    a,b,A,B,_=SEG[i]; a=J[a]; b=J[b]; A=O[A]; B=O[B]
    ax=(b-a); L=np.linalg.norm(ax); ax/=L; R=rot(b-a,B-A); sl=np.linalg.norm(B-A)/L
    g=GIRTH.get(str(i),0.915)
    q=P-a; t=q@ax; perp=q-np.outer(t,ax)
    return A+(np.outer(t*sl,ax)+perp*g)@R.T, t/L
def segdist(i,P):
    a,b=J[SEG[i][0]],J[SEG[i][1]]; ab=b-a; t=np.clip((P-a)@ab/(ab@ab),0,1); return np.linalg.norm(P-(a+np.outer(t,ab)),axis=1)
N=len(V); idx=np.arange(N)
Dm=np.stack([segdist(i,V) for i in range(len(SEG))],1)
# side restriction
for i,s in enumerate(SEG):
    if s[4] in ('Left','Right'):
        other='Right' if s[4]=='Left' else 'Left'
        sx=V[:,0] if s[4]=='Left' else -V[:,0]
        Dm[:,i]+=np.clip(-sx,0,None)*4.0          # soft: penalise crossing the midline, no hard cut
W=1/(Dm+1e-3)**6; W/=W.sum(1,keepdims=True)
# smooth the weights over the surface so segment transitions are gradual (no creases at joints/midline)
import scipy.sparse as sp
F=d['F']; tri=[]
for f in F:
    ff=f[f>=0]; tri.append(ff[[0,1,2]])
    if len(ff)==4: tri.append(ff[[0,2,3]])
T=np.array(tri); E=np.vstack([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]); NN=len(V)
A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),shape=(NN,NN)); A=((A+A.T)>0).astype(float).tocsr(); deg=np.asarray(A.sum(1)).ravel()+1e-9
import os; IT=int(os.environ.get('WSMOOTH','40'))
for _ in range(IT): W=0.5*W+0.5*(A@W)/deg[:,None]
W/=W.sum(1,keepdims=True)
out=np.zeros_like(V)
for i in range(len(SEG)):
    X,_=seg_xform(i,V); out+=W[:,i:i+1]*X
np.save('mb_fit.npy',out); np.save('mb_glbV.npy',V)
print('fit bbox',out.min(0).round(3),out.max(0).round(3))
