import cv2, numpy as np
src=cv2.imread('/mnt/user-data/uploads/Documents/naija_rooms/replica/export/Carla/hair.png').astype(np.float32)/255
S=2048
im=cv2.resize(src,(S,S),interpolation=cv2.INTER_CUBIC)
lum=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
m=(cv2.resize(src.max(2),(S,S))>0.03).astype(np.float32); m=cv2.erode(m,np.ones((5,5)))
def fillpp(x,m):
    res=x*m; acc=m.copy()
    for s in [2,4,8,16,32,64,128]:
        f=cv2.GaussianBlur(x*m,(0,0),s)/(cv2.GaussianBlur(m,(0,0),s)+1e-6)
        res=np.where(acc>0.5,res,f); acc=np.maximum(acc,(cv2.GaussianBlur(m,(0,0),s)>0.02).astype(np.float32))
    return res
lf=fillpp(lum,m)
gx=cv2.Sobel(lf,cv2.CV_32F,1,0,ksize=5); gy=cv2.Sobel(lf,cv2.CV_32F,0,1,ksize=5)
sig=22
Jxx=cv2.GaussianBlur(gx*gx,(0,0),sig); Jyy=cv2.GaussianBlur(gy*gy,(0,0),sig); Jxy=cv2.GaussianBlur(gx*gy,(0,0),sig)
th=0.5*np.arctan2(2*Jxy,Jxx-Jyy)  # gradient dir
tx=-np.sin(th); ty=np.cos(th)      # strand dir (perp)
coh=np.sqrt((Jxx-Jyy)**2+4*Jxy**2)/(Jxx+Jyy+1e-9)
rng=np.random.default_rng(3)
noise=rng.random((S,S)).astype(np.float32)
noise=cv2.GaussianBlur(noise,(0,0),0.6)
yy,xx=np.mgrid[0:S,0:S].astype(np.float32)
acc=np.zeros_like(noise); wsum=0
L=44
for sgn in (1,-1):
    px,py=xx.copy(),yy.copy(); dx,dy=tx*sgn,ty*sgn
    for i in range(L):
        w=np.exp(-(i/L)**2*2)
        acc+=w*cv2.remap(noise,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT); wsum+=w
        ddx=cv2.remap(tx,px,py,cv2.INTER_LINEAR); ddy=cv2.remap(ty,px,py,cv2.INTER_LINEAR)
        # keep orientation consistent
        s=np.sign(ddx*dx+ddy*dy); s[s==0]=1
        dx,dy=ddx*s,ddy*s
        px+=dx; py+=dy
lic=acc/wsum
lic=(lic-lic.mean())/lic.std()
# strand height = LIC (fine) ; clumps from a coarser LIC-ish (blur along) skip
h=(lic*0.5).astype(np.float32)
mm=cv2.GaussianBlur(m,(0,0),3)
h=(h*mm).astype(np.float32)
hx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3); hy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)
k=0.26
n=np.dstack([-hx*k,-hy*k,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
out=((n*0.5+0.5)*255+0.5).astype(np.uint8)
cv2.imwrite('T_Carla_Hair_N.png',cv2.cvtColor(out,cv2.COLOR_RGB2BGR))
ao=np.clip(0.6+lic*0.18,0,1)*mm+0.6*(1-mm)
cv2.imwrite('T_Carla_Hair_AO.png',(ao*255).astype(np.uint8))
print('tilt',np.abs(hx*k).mean(), 'coh',coh[m>0].mean())
cv2.imwrite('n_prev.jpg',cv2.cvtColor(out[500:1012,500:1012],cv2.COLOR_RGB2BGR))
