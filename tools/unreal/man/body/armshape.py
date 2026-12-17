# athletic arm profile on the left arm (right arm is mirrored from it afterwards)
import numpy as np
from scipy.spatial import ConvexHull, cKDTree
M=np.load('mb_wrapf.npy'); bm=np.load('body_sub_mask.npy')
sh=np.array([.182,1.474,-.065]); el=np.array([.418,1.236,-.057]); wr=np.array([.576,1.08,-.054])
L1=np.linalg.norm(el-sh); L2=np.linalg.norm(wr-el)
def frame(s):
    if s<=L1: a,b,t=sh,el,s/L1
    else: a,b,t=el,wr,(s-L1)/L2
    ax=(b-a)/np.linalg.norm(b-a); return a+(b-a)*t,ax
def param(P):
    # closest point on the polyline sh-el-wr
    out=np.zeros(len(P)); dist=np.full(len(P),9.0)
    for a,b,off in ((sh,el,0),(el,wr,L1)):
        ab=b-a; t=np.clip((P-a)@ab/(ab@ab),0,1); d=np.linalg.norm(P-(a+np.outer(t,ab)),axis=1)
        m=d<dist; out[m]=off+t[m]*np.linalg.norm(ab); dist[m]=d[m]
    return out,dist
arm=bm&(M[:,0]>0.12)
s,dist=param(M); arm&=(dist<0.09)&(s>0.0)
def circ_at(sv):
    c,ax=frame(sv); P=M[arm]; d=(P-c)@ax; sl=P[np.abs(d)<0.005]
    q=sl-c; q=q-np.outer(q@ax,ax); r=np.linalg.norm(q,axis=1); sl=sl[r<0.08]
    u=np.cross(ax,[0,0,1]); u/=np.linalg.norm(u); v=np.cross(ax,u)
    return ConvexHull(np.stack([(sl-c)@u,(sl-c)@v],1)).area
# desired circumference profile (m) at stations along the arm (s in m)
st=np.array([0.06*L1,0.25*L1,0.45*L1,0.7*L1,0.95*L1, L1+0.25*L2, L1+0.5*L2, L1+0.85*L2])
want=np.array([None,None,0.325,0.300,0.272,0.288,0.258,None],dtype=object)
cur=np.array([circ_at(x) for x in st])
def centoff(sv):
    c,ax=frame(sv); P=M[arm]; d=(P-c)@ax; sl=P[np.abs(d)<0.006]; q=sl-c; q=q-np.outer(q@ax,ax); r=np.linalg.norm(q,axis=1); return q[r<0.08].mean(0)
sts=np.linspace(0.02,L1+L2-0.01,40); offs=np.array([centoff(x) for x in sts])
k=np.ones(len(st))
for i,wv in enumerate(want):
    if wv is not None: k[i]=wv/cur[i]
print('current cm',np.round(cur*100,1)); print('scale',np.round(k,3))
ks=np.interp(s,st,k)
new=M.copy(); idx=np.where(arm)[0]
for i in idx:
    c,ax=frame(s[i]); o=np.array([np.interp(s[i],sts,offs[:,j]) for j in range(3)]); o=o-(o@ax)*ax
    q=M[i]-c; along=q@ax; perp=q-along*ax-o
    new[i]=c+along*ax+o+perp*ks[i]
# keep the shoulder blend (no change in the first 6 cm) and the wrist seam exact (k->1 near the wrist) - handled by k=1 stations
np.save('mb_wrapf_arm.npy',new)
M=new; arm2=arm
print('after cm',np.round(np.array([circ_at(x) for x in st])*100,1))
M0=np.load('mb_wrapf.npy')
c,ax=frame(st[3]); 
for name,X in (('before',M0),('after',new)):
    P=X[arm]; d=(P-c)@ax; sl=P[np.abs(d)<0.005]; q=sl-c; q=q-np.outer(q@ax,ax); r=np.linalg.norm(q,axis=1)
    print(name,len(sl),np.round(np.percentile(r,[10,50,90])*100,2))
print('ks at arm', np.round(np.percentile(ks[arm],[5,50,95]),3), 'moved', np.round(np.abs(new-M0).max()*100,2))
