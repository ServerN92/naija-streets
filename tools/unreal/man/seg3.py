import numpy as np, cv2, scipy.sparse as sp
P=np.load('fP.npy'); I=np.load('fI.npy'); UV=np.load('fUV.npy'); lab=np.load('texlab.npy'); th,tw=lab.shape
C=P[I].mean(1); y=C[:,1]; ax_=np.abs(C[:,0])
votes=np.zeros((len(I),4))
pts=[UV[I].mean(1)]+[UV[I[:,k]]*0.5+UV[I].mean(1)*0.5 for k in range(3)]+[UV[I[:,k]] for k in range(3)]
for q in pts:
    xi=np.clip((q[:,0]*(tw-1)).astype(int),0,tw-1); yi=np.clip((q[:,1]*(th-1)).astype(int),0,th-1)
    votes[np.arange(len(I)),lab[yi,xi]]+=1
# spatial priors
votes[y>0.20,3]=-9; votes[y<0.045,:3]-=5
votes[(y<0.38)|(y>0.94)|((y>0.915)&(C[:,2]>0.0)),2]=-9
torso=(y>0.85)&(y<1.60)&(ax_<np.where(y>1.38,0.20,0.19))
votes[~torso,1]=-9
L=votes.argmax(1)
# face adjacency via shared edges
e=np.vstack([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); e.sort(1); fid=np.tile(np.arange(len(I)),3)
key=e[:,0].astype(np.int64)*10**7+e[:,1]; o=np.argsort(key); ks=key[o]; fs=fid[o]
same=ks[1:]==ks[:-1]; a=fs[:-1][same]; b=fs[1:][same]
# also connect faces sharing vertices with same position (unwelded seams): weld by position
pk=np.round(P*1e4).astype(np.int64); _,wid=np.unique(pk,axis=0,return_inverse=True); wid=wid.ravel()
Iw=wid[I]; e2=np.vstack([Iw[:,[0,1]],Iw[:,[1,2]],Iw[:,[2,0]]]); e2.sort(1)
key2=e2[:,0].astype(np.int64)*10**7+e2[:,1]; o2=np.argsort(key2); k2=key2[o2]; f2=fid[o2]; s2=k2[1:]==k2[:-1]
a=np.concatenate([a,f2[:-1][s2]]); b=np.concatenate([b,f2[1:][s2]])
A=sp.coo_matrix((np.ones(len(a)),(a,b)),shape=(len(I),)*2); A=((A+A.T)>0).astype(np.float32).tocsr()
for it in range(6):
    oh=np.eye(4)[L]; nb=A@oh+oh*1.5
    nb[y>0.20,3]=-1; nb[(y<0.38)|(y>0.94)|((y>0.915)&(C[:,2]>0.0)),2]=-1; nb[~torso,1]=-1
    L=nb.argmax(1)
np.save('faceL.npy',L); np.save('weld_id.npy',wid)
print('counts skin/tank/shorts/shoes',np.bincount(L,minlength=4))
# render
def render(view,S=700):
    X=P[:,0] if view!='side' else P[:,2]; D=P[:,2] if view=='front' else (-P[:,2] if view=='back' else -P[:,0])
    if view=='back': X=-X
    sc=(S-20)/1.9; px=np.stack([S/2+X*sc,S-10-P[:,1]*sc],1)
    out=np.full((S,S,3),40,np.uint8); col=np.array([[70,110,160],[200,60,200],[255,200,80],[40,40,255]])
    fn=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    Lv=np.array([0.3,0.5,0.8]) if view!='back' else np.array([0.3,0.5,-0.8]); sh=np.clip(0.4+0.6*(fn@Lv),0.3,1)
    for t in np.argsort(D[I].mean(1)): cv2.fillConvexPoly(out,px[I[t]].astype(np.int32),(col[L[t]]*sh[t]).tolist())
    return out
cv2.imwrite('seg_view.jpg',np.hstack([render(v)[:,100:600] for v in ('front','side','back')]))
from scipy.sparse.csgraph import connected_components
for rnd in range(3):
    changed=0
    for lb in range(4):
        m=np.where(L==lb)[0]
        if len(m)==0: continue
        sub=A[m][:,m]; nc,cl=connected_components(sub,directed=False)
        sizes=np.bincount(cl)
        for c in np.where(sizes<350)[0]:
            fs=m[cl==c]
            nbr=A[fs].nonzero()[1]; nl=L[nbr]; nl=nl[nl!=lb]
            if len(nl)==0: continue
            L[fs]=np.bincount(nl,minlength=4).argmax(); changed+=len(fs)
    print('round',rnd,'relabelled',changed)
np.save('faceL.npy',L)
print('counts',np.bincount(L,minlength=4))
cv2.imwrite('seg_view2.jpg',np.hstack([render(v)[:,100:600] for v in ('front','side','back')]))
