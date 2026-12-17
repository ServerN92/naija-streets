import numpy as np, sys
P=np.load('fP.npy'); I=np.load('fI.npy'); L=np.load('faceL.npy'); M=np.load(sys.argv[1]).copy(); bm=np.load('body_sub_mask.npy')
ANK={'L':0.175,'R':0.17}; Pshoe=P[np.unique(I[L==3])]
for S,s in (('L',1),('R',-1)):
    leg=bm&(M[:,0]*s>0)&(M[:,1]<0.40)
    fm=leg&(M[:,1]<ANK[S])
    sh=Pshoe[Pshoe[:,0]*s>0]; lo,hi=np.percentile(sh,1,0),np.percentile(sh,99,0)
    tlo=np.array([lo[0]+0.012,lo[1]+0.02,lo[2]+0.016]); thi=np.array([hi[0]-0.012,ANK[S],hi[2]-0.028])
    f=M[fm]; flo,fhi=f.min(0),f.max(0); scl=(thi-tlo)/(fhi-flo); scl[1]=min(scl[1],1.0)
    newf=(tlo+thi)/2+(f-(flo+fhi)/2)*scl; newf[:,1]=thi[1]-(fhi[1]-f[:,1])*scl[1]
    wv=np.clip((ANK[S]-f[:,1])/0.035,0,1); wv=(wv*wv*(3-2*wv))[:,None]
    M[fm]=f*(1-wv)+newf*wv
    print(S,'foot scale',scl.round(3),'shoe box',lo.round(3),hi.round(3))
np.save(sys.argv[2],M)
