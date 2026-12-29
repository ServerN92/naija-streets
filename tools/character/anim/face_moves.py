"""blink and smile as a movement of space around each face, so the head, lashes and beard all follow the same way"""
import numpy as np
R=.00012   # raster 0.12 mm
def raster(P,I,x0,y0,w,h):
    zb=np.full((h,w),-9.); T=I.reshape(-1,3).astype(int); X=(P[:,0]-x0)/R; Y=(P[:,1]-y0)/R; Z=P[:,2]
    for t in T:
        a,b,c=t; xs=X[t]; ys=Y[t]
        i0,i1=max(int(xs.min()),0),min(int(xs.max())+1,w-1); j0,j1=max(int(ys.min()),0),min(int(ys.max())+1,h-1)
        if i0>i1 or j0>j1: continue
        d=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
        if abs(d)<1e-9: continue
        gx,gy=np.meshgrid(np.arange(i0,i1+1)+.5,np.arange(j0,j1+1)+.5)
        l0=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/d; l1=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/d; l2=1-l0-l1
        m=(l0>=-1e-6)&(l1>=-1e-6)&(l2>=-1e-6); s=zb[j0:j1+1,i0:i1+1]; z=l0*Z[a]+l1*Z[b]+l2*Z[c]; k=m&(z>s); s[k]=z[k]
    return zb
class Eye:
    def __init__(E,head,hI,eye,eI,side,canthi,H=.011,low=.12,over=.0008,extra=None):
        """canthi: ((x,y) near the nose, (x,y) outside) for the +x eye, mirrored for the other"""
        E.side=side; k=eye[:,0]*side>0; e=eye[k]; E.c=np.array([e[:,0].mean(),0,0.])
        # the ball itself
        A=np.c_[2*e,np.ones(len(e))]; s=np.linalg.lstsq(A,(e**2).sum(1),rcond=None)[0]; E.c=s[:3]; E.r=float(np.sqrt(s[3]+(s[:3]**2).sum()))
        E.x0,E.y0=e[:,0].min()-.012,e[:,1].min()-.012; E.w=int((e[:,0].max()+.012-E.x0)/R); E.h=int((e[:,1].max()+.012-E.y0)/R)
        T=eI.reshape(-1,3); E.eT=T[k[T].all(1)]; E.eye=eye
        E.ze=raster(eye,E.eT.ravel(),E.x0,E.y0,E.w,E.h); E.hI=hI; zh=raster(head,hI,E.x0,E.y0,E.w,E.h); vis=(E.ze>zh)&(E.ze>-1)
        cols=np.where(vis.sum(0)>4)[0]; a,b=cols.min(),cols.max(); keep=[i for i in cols if a+.08*(b-a)<=i<=b-.08*(b-a)]
        xs=np.array([E.x0+(i+.5)*R for i in keep]); up=np.array([E.y0+(np.where(vis[:,i])[0].max()+1)*R for i in keep]); lo=np.array([E.y0+np.where(vis[:,i])[0].min()*R for i in keep])
        pu=np.polyfit(xs-E.c[0],up,5); pl=np.polyfit(xs-E.c[0],lo,5); up,lo=np.polyval(pu,xs-E.c[0]),np.polyval(pl,xs-E.c[0])
        ca=sorted([(side*x,y) for x,y in canthi]); st=max(1,len(xs)//14)
        gx=np.r_[ca[0][0],xs[::st],ca[1][0]]; E.gx=np.linspace(ca[0][0],ca[1][0],200)
        from numpy import interp
        E.U=interp(E.gx,gx,np.r_[ca[0][1],up[::st],ca[1][1]]); E.L=interp(E.gx,gx,np.r_[ca[0][1],lo[::st],ca[1][1]])
        k=np.ones(9)/9; f=lambda v:np.convolve(np.pad(v,4,mode='edge'),k,'valid'); E.U,E.L=f(E.U),f(E.L); E.H,E.low,E.over=H,low,over
        E.open=float((E.U-E.L).max()); E.vis0=int(vis.sum())
    def zeye(E,x,y):
        i=np.clip(((x-E.x0)/R).astype(int),0,E.w-1); j=np.clip(((y-E.y0)/R).astype(int),0,E.h-1); return E.ze[j,i]
    def blink(E,P,clear=.0006):
        D=np.zeros_like(P); x,y,z=P.T; near=(np.abs(x-E.c[0])<.03)&(np.abs(y-E.c[1])<.03)&(z>E.c[2]-.004)
        U=np.interp(x,E.gx,E.U); L=np.interp(x,E.gx,E.L); g=np.maximum(U-L,0); inx=(x>E.gx[0])&(x<E.gx[-1])
        edge=np.clip(np.minimum(x-E.gx[0],E.gx[-1]-x)/.002,0,1); ov=E.over*edge
        M=L+E.low*g; mid=(U+L)/2; upper=y>mid
        t=np.clip((y-U)/E.H,0,1); fu=np.where(y<U,1,(1-t)**2*(1+t*.6)); du=-(U-M+ov)*fu
        t=np.clip((L-y)/(E.H*.8),0,1); fl=np.where(y>L,1,(1-t)**2); dl=(M-L)*fl
        dy=np.where(near&inx,np.where(upper,du,dl),0.)
        # over the ball: the same distance from its middle, seen from the side
        r=np.hypot(y-E.c[1],z-E.c[2]); y2=y+dy; far=np.clip((r-E.r*1.15)/(E.r*.6),0,1); z2=E.c[2]+np.sqrt(np.maximum(r*r-(y2-E.c[1])**2,1e-9)); z2=np.where(np.abs(y2-E.c[1])<r*.95,z2,z); dz=(z2-z)*(1-far)
        front=(z>=E.zeye(x,y)-.0008)&(np.abs(dy)>1e-5); ze=E.zeye(x,y2); need=ze+clear*np.minimum(1,np.abs(dy)/.001)
        dz=np.where(front&(ze>-1)&(z+dz<need),need-z,dz); D[:,1]=dy; D[:,2]=np.where(np.abs(dy)>1e-6,dz,0); return D
    def seen(E,head):
        zh=raster(head,E.hI,E.x0,E.y0,E.w,E.h); return int(((E.ze>zh)&(E.ze>-1)).sum())
def smile(P,corner,k=1.):
    """corner=(x,y,z) of the mouth on the +x side"""
    D=np.zeros_like(P); cx,cy,cz=corner; ax=np.abs(P[:,0]); s=np.sign(P[:,0]); y,z=P[:,1],P[:,2]; front=np.clip((z-(cz-.045))/.03,0,1)
    def g(x0,y0,z0,rx,ry): return np.exp(-((ax-x0)/rx)**2-((y-y0)/ry)**2)*front
    a=g(cx,cy,cz,.017,.016); D[:,0]+=s*.0045*a; D[:,1]+=.0068*a; D[:,2]-=.0022*a
    b=g(cx+.016,cy+.032,cz,.02,.018); D[:,1]+=.0032*b; D[:,2]+=.0022*b; D[:,0]+=s*.0008*b      # the cheeks
    m=np.exp(-(ax/.013)**2-((y-cy)/.011)**2)*front; D[:,1]-=.0009*m; D[:,2]-=.0008*m      # the middle of the lips goes a little flat
    D[:,0]*=np.clip(ax/.006,0,1); return D*k
def lash(E,P,c,swing=62):
    """lashes ride on the edge of their lid, stiff, and swing down with it. c: which hair each point belongs to"""
    D=np.zeros_like(P); sw=np.radians(swing)
    for k in np.unique(c):
        m=c==k; q=P[m]
        if q[:,0].mean()*E.side<0: continue
        wide=np.ptp(q[:,0])>.01; x=q[:,0] if wide else np.full(len(q),q[q[:,2].argmin(),0]); xx=np.clip(x,E.gx[0]+.0012,E.gx[-1]-.0012)
        U=np.interp(xx,E.gx,E.U); L=np.interp(xx,E.gx,E.L); g=np.maximum(U-L,0); y0=q[q[:,2].argmin(),1] if not wide else None
        up=(q[:,1].mean()>np.mean((U+L)/2)) if wide else y0>np.mean((U+L)/2); root=np.c_[xx,U if up else L,np.zeros(len(q))]
        if wide:      # a strip of lashes: its own back edge, all along
            for i in range(len(q)):
                near=np.where(np.abs(q[:,0]-q[i,0])<.0028)[0]; j=near[q[near,2].argmin()]; root[i,1:]=q[j,1:]
        else: j=q[:,2].argmin(); root[:,1:]=q[j,1:]
        ed=np.c_[xx,U if up else L,np.zeros(len(q))]; ed[:,2]=np.maximum(E.zeye(xx,ed[:,1]),E.c[2]); r2=root+E.blink(ed); rel=q-root; a=((sw if not wide else sw*.35) if up else 0)*np.clip(g/E.open,0,1)*1.; cy,cz=rel[:,1],rel[:,2]
        ny=cy*np.cos(a)-cz*np.sin(a); nz=cy*np.sin(a)+cz*np.cos(a); D[m]=np.c_[r2[:,0]-root[:,0],r2[:,1]+ny-q[:,1],r2[:,2]+np.maximum(nz,0)-q[:,2]]
    return D
def lips(P,I,corner):
    """which points belong to the upper and which to the lower lip: walking on the skin from the middle of each"""
    import heapq
    _,iv=np.unique(np.round(P/1e-5).astype(np.int64),axis=0,return_inverse=True); iv=iv.ravel(); n=iv.max()+1; Q=np.zeros((n,3)); Q[iv]=P; nb=[set() for _ in range(n)]
    for a,b,c in iv[I.reshape(-1,3).astype(int)]: nb[a]|={b,c}; nb[b]|={a,c}; nb[c]|={a,b}
    cx,cy,cz=corner; near=(np.abs(Q[:,0])<cx+.02)&(np.abs(Q[:,1]-cy)<.05)&(Q[:,2]>cz-.04); D=[]
    for y in (cy+.006,cy-.006):
        k=np.where(near&(np.abs(Q[:,0])<.02)&(Q[:,2]>cz-.004))[0]; seeds=[]      # a row of points on the front of the lip
        for x in np.linspace(-.6,.6,7)*cx: d=np.hypot(Q[k,0]-x,Q[k,1]-y)-Q[k,2]*2; seeds.append(k[d.argmin()])
        d=np.full(n,9.); h=[(0.,s) for s in seeds]; d[seeds]=0
        while h:
            a,i=heapq.heappop(h)
            if a>d[i]: continue
            for q in nb[i]:
                e=a+np.linalg.norm(Q[i]-Q[q])
                if near[q] and e<d[q]: d[q]=e; heapq.heappush(h,(e,q))
        D.append(d[iv])
    return D[1]<D[0]
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def jaw(P,corner,low):
    cx,cy,cz=corner; ax=np.abs(P[:,0]); y,z=P[:,1],P[:,2]; d=np.maximum(cy-.001-y,0); lw=np.sqrt(np.maximum(0,1-(ax/cx)**2)); fr=sm(cz-.065,cz-.01,z)*sm(cy-.066,cy-.044,y)
    w=(lw+(1-lw)*sm(0,.024,d))*fr; w=np.where(low,w,0); D=np.zeros_like(P); D[:,1]=-.0062*w; D[:,2]=-.0016*w
    u=np.where(low,0,lw*(1-sm(0,.012,y-cy))*fr); D[:,1]+=.0007*u; return D
def inside(P,I,corner):
    """how dark: 0 outside, 1 in the space behind the lips"""
    cx,cy,cz=corner; x0,y0=-cx-.004,cy-.02; w,h=int((2*cx+.008)/R),int(.04/R); zb=raster(P,I,x0,y0,w,h); k=(np.abs(P[:,0])<cx+.001)&(np.abs(P[:,1]-cy)<.0185)&(P[:,2]>cz-.03); o=np.zeros(len(P))
    i=np.clip(((P[:,0]-x0)/R).astype(int),1,w-2); j=np.clip(((P[:,1]-y0)/R).astype(int),1,h-2); o[k]=sm(.0008,.0035,zb[j,i]-P[:,2])[k]; return o
_inside1=inside
def inside(P,I,corner):
    """the whole lining of the mouth, walked from behind the lips; stops at the lips"""
    cx,cy,cz=corner; k0=_inside1(P,I,corner); x0,y0=-.09,cy-.12; w,h=int(.18/R),int(.24/R); zb=raster(P,I,x0,y0,w,h); i=np.clip(((P[:,0]-x0)/R).astype(int),0,w-1); j=np.clip(((P[:,1]-y0)/R).astype(int),0,h-1); hid=(zb[j,i]-P[:,2])>.0025
    _,iv=np.unique(np.round(P/1e-5).astype(np.int64),axis=0,return_inverse=True); iv=iv.ravel(); n=iv.max()+1; nb=[set() for _ in range(n)]
    for a,b,c in iv[I.reshape(-1,3).astype(int)]: nb[a]|={b,c}; nb[b]|={a,c}; nb[c]|={a,b}
    ax=np.abs(P[:,0]); hid|=(ax<.032)&(np.abs(P[:,1]-cy)<.03)&(P[:,2]<cz-.012); ok=np.zeros(n,bool); ok[iv[hid]]=1; seed=set(iv[(k0>.9)&(ax<.012)].tolist()); st=list(seed)
    while st:
        a=st.pop()
        for b in nb[a]:
            if ok[b] and b not in seed: seed.add(b); st.append(b)
    m=np.isin(iv,list(seed)); print('lining',m.sum(),np.round((P[m].min(0)-[0,cy,cz])*1000),np.round((P[m].max(0)-[0,cy,cz])*1000)); k1=np.where((ax<cx-.001)&(np.abs(P[:,1]-cy)<.012),k0,0); return np.where(m,1,k1)
