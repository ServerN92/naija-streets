import numpy as np, sys
from scipy.spatial import ConvexHull
M=np.load(sys.argv[1]); bm=np.load('body_sub_mask.npy')
sh=np.array([.182,1.474,-.065]); el=np.array([.426,1.245,-.039]); wr=np.array([.576,1.08,-.054])
if len(sys.argv)>2: el=np.array(eval(sys.argv[2])); wr=np.array(eval(sys.argv[3]))
L1=np.linalg.norm(el-sh); L2=np.linalg.norm(wr-el)
def frame(s):
    if s<=L1: a,b,t=sh,el,s/L1
    else: a,b,t=el,wr,(s-L1)/L2
    return a+(b-a)*t,(b-a)/np.linalg.norm(b-a)
arm=bm&(M[:,0]>0.15)
rows=[]
for s in np.linspace(0.05,L1+L2-0.005,24):
    c,ax=frame(s); P=M[arm]; d=(P-c)@ax; sl=P[np.abs(d)<0.005]; q=sl-c; q=q-np.outer(q@ax,ax); r=np.linalg.norm(q,axis=1); q=q[r<0.075]; sl=sl[r<0.075]
    if len(q)<8: continue
    cen=q.mean(0); u=np.cross(ax,[0,0,1]); u/=np.linalg.norm(u); v=np.cross(ax,u)
    per=ConvexHull(np.stack([(q-cen)@u,(q-cen)@v],1)).area
    rows.append((s,np.linalg.norm(cen)*100,per*100,c+cen))
for s,off,per,_ in rows: print('s %5.1fcm  centreline off bone %4.1fcm  girth %4.1fcm'%(s*100,off,per))
C=np.array([r[3] for r in rows])
# straightness: max distance of centreline from straight line shoulder->wrist chord of each segment
print('upper arm %.1fcm  forearm %.1fcm  ratio %.2f (anatomy 0.79)'%(L1*100,L2*100,L2/L1))
