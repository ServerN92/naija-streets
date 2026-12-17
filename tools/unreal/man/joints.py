import numpy as np, scipy.sparse as sp
from scipy.sparse.csgraph import connected_components
P=np.load('P.npy'); I=np.load('I.npy')
def comps(mask):
    idx=np.where(mask)[0]; m=-np.ones(len(P),int); m[idx]=np.arange(len(idx))
    t=I[mask[I].all(1)]; e=np.vstack([t[:,[0,1]],t[:,[1,2]]]); e=m[e]
    A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(idx),)*2)
    n,lab=connected_components(A,directed=False)
    sizes=np.bincount(lab); order=np.argsort(-sizes)
    return [idx[lab==k] for k in order[:4]], sizes[order[:4]]
legs,sz=comps(P[:,1]<0.55); print('leg comps',sz)
J={}
for L in legs[:2]:
    Q=P[L]; side='L' if Q[:,0].mean()>0 else 'R'
    sl=lambda y0,y1: Q[(Q[:,1]>y0)&(Q[:,1]<y1)].mean(0)
    J[side+'Knee']=sl(0.46,0.50); J[side+'Ankle']=sl(0.08,0.11)
    f=Q[Q[:,1]<0.06]; heel=f[np.argmin(f[:,2])]; toe=f[np.argmax(f[:,2])]
    J[side+'ToeBase']=np.array([f[:,0].mean(), 0.03, heel[2]+0.72*(toe[2]-heel[2])]); J[side+'ToeEnd']=np.array([f[:,0].mean(),0.02,toe[2]])
    print(side,'foot z',heel[2].round(3),toe[2].round(3),'foot y range',f[:,1].min().round(3))
for k in list(J): print(k,J[k].round(3))
# arms
def stat(m): Q=P[m]; return Q.mean(0).round(3), len(Q)
print('R arm slices (x<-0.19)')
for y in np.arange(1.45,0.78,-0.05):
    m=(P[:,0]<-0.19)&(abs(P[:,1]-y)<0.015); 
    if m.sum(): print(round(y,2), stat(m))
print('L arm slices (x>0.17)')
for y in np.arange(1.45,0.95,-0.05):
    m=(P[:,0]>0.17)&(abs(P[:,1]-y)<0.015)
    if m.sum(): print(round(y,2), stat(m), 'xmax',P[m][:,0].max().round(3))
print('forearm forward (z>0.12, y 1.0-1.35)')
for z in np.arange(0.12,0.4,0.04):
    m=(abs(P[:,2]-z)<0.015)&(P[:,1]>1.0)&(P[:,1]<1.35)&(P[:,0]>-0.05)
    if m.sum(): print(round(z,2),stat(m))
print('torso slices center')
for y in [0.9,1.0,1.1,1.2,1.3,1.4,1.45,1.5,1.55,1.6]:
    m=(abs(P[:,1]-y)<0.01)&(abs(P[:,0])<0.15)&(P[:,2]<0.12)
    Q=P[m]; print(y, Q.mean(0).round(3), 'z range',Q[:,2].min().round(3),Q[:,2].max().round(3),'x range',Q[:,0].min().round(3),Q[:,0].max().round(3))
np.save('Jlegs.npy',J,allow_pickle=True)
