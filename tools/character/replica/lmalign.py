import numpy as np, sys
a=np.load('/mnt/user-data/uploads/Documents/naija_rooms/replica/wrap_in.npz'); V0=a['V']
d=np.load('af_aligned.npz'); S=d['V']
def front(P, x, z, tol=.004):
    m=(np.abs(P[:,0]-x)<tol)&(np.abs(P[:,2]-z)<tol)&(P[:,1]<0); return P[m][np.argmin(P[m][:,1])]
L_s={'eL':(-.03,1.468),'eR':(.03,1.468),'n':(0,1.445),'m':(0,1.412),'c':(0,1.386),'f':(0,1.53)}
L_c={'eL':(-.03,1.500),'eR':(.03,1.500),'n':(0,1.471),'m':(0,1.437),'c':(0,1.405),'f':(0,1.56)}
Ps=np.array([front(S,*L_s[k]) for k in L_s]); Pc=np.array([front(V0,*L_c[k]) for k in L_c])
print(np.c_[Ps,Pc].round(3))
ms,mc=Ps.mean(0),Pc.mean(0); U,Sg,Vt=np.linalg.svd((Pc-mc).T@(Ps-ms)); D=np.eye(3); D[2,2]=np.sign(np.linalg.det(U@Vt)); R=U@D@Vt
s=(Sg*np.diag(D)).sum()/((Ps-ms)**2).sum(); print('scale',s)
X=(S-ms)@R.T*s+mc; print('landmark err mm',(np.linalg.norm((Ps-ms)@R.T*s+mc-Pc,axis=1)*1000).round(1))
np.savez('af2_aligned.npz',V=X,N=d['N']@R.T,F=d['F'])
al=np.load('af_align.npz'); np.savez('af2_align.npz',s=al['s'],R=al['R'],t=al['t'],piv=al['piv'],s2=s,R2=R,ms=ms,mc=mc)
