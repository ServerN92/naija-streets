import sys, numpy as np, cv2
from glb import *
def render(P,I,N=None,view='side',S=600):
    if view=='side': X,Y,Z=P[:,0],P[:,1],P[:,2]
    elif view=='top': X,Y,Z=P[:,0],-P[:,2],P[:,1]
    else: X,Y,Z=-P[:,2],P[:,1],P[:,0]
    mn=np.array([X.min(),Y.min()]); sc=(S-20)/max(X.max()-X.min(),Y.max()-Y.min())
    px=np.stack([(X-mn[0])*sc+10,(S-10)-(Y-mn[1])*sc],1)
    img=np.zeros((S,S),np.float32); zb=np.full((S,S),-1e9,np.float32)
    a,b,c=P[I[:,0]],P[I[:,1]],P[I[:,2]]; fn=np.cross(b-a,c-a); fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12
    L=np.array([0.3,0.5,0.8]) if view=='side' else np.array([0.3,0.8,0.5]); L/=np.linalg.norm(L)
    sh=np.abs(fn@L)
    zc=Z[I].mean(1); order=np.argsort(zc)
    for t in order:
        pts=px[I[t]].astype(np.int32)
        cv2.fillConvexPoly(img,pts,float(sh[t]))
    return (img*255).astype(np.uint8)
if __name__=='__main__':
    j,B=load(sys.argv[1])
    for p in j['meshes'][0]['primitives']:
        P=acc(j,B,p['attributes']['POSITION']); I=acc(j,B,p['indices']).reshape(-1,3)
        if len(sys.argv)>3: P=P[:]
        ims=[render(P,I,view=v) for v in ('side','top')]
        cv2.imwrite(sys.argv[2],np.hstack(ims))
