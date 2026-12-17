import json, struct, sys, numpy as np, pickle
from glb import *
from scipy.spatial import cKDTree
SRC='/mnt/user-data/uploads/Documents/NiZ_tools/import/sneaker_leopard.glb'
FLOOR=float(sys.argv[1]) if len(sys.argv)>1 else 0.28
MIRROR_L=int(sys.argv[2]) if len(sys.argv)>2 else 0
j,B=load('/mnt/user-data/uploads/Documents/NiZ_tools/import/p_carla_root.glb')
j2,B2=load(SRC)
n=[n for n in j2['nodes'] if 'mesh' in n][0]
assert not n.get('rotation') and not n.get('scale'), n
t=np.array(n.get('translation',[0,0,0]))
prims=[]
for p in j2['meshes'][n['mesh']]['primitives']:
    P=acc(j2,B2,p['attributes']['POSITION']).astype(np.float64)+t; N=acc(j2,B2,p['attributes']['NORMAL']).astype(np.float64)
    UV=acc(j2,B2,p['attributes']['TEXCOORD_0']); I=acc(j2,B2,p['indices']).ravel()
    TG=acc(j2,B2,p['attributes']['TANGENT']) if 'TANGENT' in p['attributes'] else None
    prims.append(dict(P=P,N=N,UV=UV,I=I,mat=p.get('material')))
A=np.vstack([q['P'] for q in prims]); amin,amax=A.min(0),A.max(0); ext=amax-amin
print('src bbox',amin.round(3),amax.round(3))
lax=int(np.argmax([ext[0],0,ext[2]]))  # length axis x or z
x=A[:,lax]; L=ext[lax]
lo=A[x<amin[lax]+0.15*L][:,1].max(); hi=A[x>amax[lax]-0.15*L][:,1].max()
toe=-1 if hi>lo else 1   # toe at the low end
print('length axis', 'xyz'[lax], 'toe at', ('-' if toe<0 else '+'))
def orient(P,N):
    # make toe -> +Z, up Y, width X (proper rotation about Y)
    if lax==0:
        R=np.array([[0,0,-1],[0,1,0],[1,0,0]]) if toe>0 else np.array([[0,0,1],[0,1,0],[-1,0,0]])
    else:
        R=np.eye(3) if toe>0 else np.diag([-1,1,-1])
    return P@R.T, N@R.T
body=[m for m in j['meshes'] if m['name']=='body'][0]
BP=[];BJ=[];BW=[]
for p in body['primitives']:
    BP.append(acc(j,B,p['attributes']['POSITION'])); BJ.append(acc(j,B,p['attributes']['JOINTS_0']).astype(np.int32)); BW.append(acc(j,B,p['attributes']['WEIGHTS_0']))
BP=np.vstack(BP).astype(np.float64); BJ=np.vstack(BJ); BW=np.vstack(BW)
nj=len(j['skins'][0]['joints'])
sel=BP[:,1]<0.10; tree=cKDTree(BP[sel]); SJ=BJ[sel]; SW=BW[sel]
out={}
for side,sn in [(1,'L'),(-1,'R')]:
    foot=BP[(np.sign(BP[:,0])==side)&(BP[:,1]<0.075)]; fmin,fmax=foot.min(0),foot.max(0)
    res=[]
    mirror = (side<0) ^ bool(MIRROR_L)
    allP=[]
    for q in prims:
        P,N=orient(q['P'],q['N'])
        if mirror: P=P*[-1,1,1]; N=N*[-1,1,1]
        allP.append(P); res.append([P,N])
    AP=np.vstack(allP); mn,mx=AP.min(0),AP.max(0); e=mx-mn
    s_len=(fmax[2]-fmin[2]+0.034)/e[2]
    s_wid=np.clip((fmax[0]-fmin[0]+0.026)/e[0], s_len*0.85, s_len*1.2)
    S=np.array([s_wid,s_len,s_len])
    floor_y=mn[1]+FLOOR*e[1]
    T=np.array([(fmin[0]+fmax[0])/2-(mn[0]+mx[0])/2*S[0], fmin[1]-floor_y*S[1], fmin[2]-0.013-mn[2]*S[2]])
    for r in res:
        r[0]=r[0]*S+T; r[1]=r[1]/S; r[1]/=np.linalg.norm(r[1],axis=1,keepdims=True)
    AP=np.vstack([r[0] for r in res])
    print(sn,'S',S.round(3),'bbox',AP.min(0).round(3),AP.max(0).round(3),'foot',fmin.round(3),fmax.round(3),'mirror',mirror)
    # --- push shoe out where the foot pokes through
    footv=BP[(np.sign(BP[:,0])==side)&(BP[:,1]<0.052)]
    ftree=cKDTree(footv)
    for q,r in ([] if True else zip(prims,res)):
        P,N=r[0],r[1]; I3=q['I'].reshape(-1,3)
        cx=(fmin[0]+fmax[0])/2; cy=0.03
        outward=((P[:,0]-cx)*N[:,0]+(P[:,1]-cy)*N[:,1]*0.6)>-0.002
        nb=ftree.query_ball_point(P,0.025)
        disp=np.zeros(len(P))
        for i,lst in enumerate(nb):
            if not lst or not outward[i]: continue
            b=footv[lst]-P[i]; along=b@N[i]; tang=np.linalg.norm(b-np.outer(along,N[i]),axis=1)
            m=tang<0.008
            if m.any(): disp[i]=min(0.012,max(0.0,(along[m]+0.004).max()))
        # smooth displacement over mesh adjacency
        import scipy.sparse as sp
        nv=len(P); e=np.vstack([I3[:,[0,1]],I3[:,[1,2]],I3[:,[2,0]]]); A_=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(nv,nv)); A_=((A_+A_.T)>0).astype(np.float64)
        deg=np.asarray(A_.sum(1)).ravel()+1e-9
        dsp=disp.copy()
        for it in range(25): dsp=np.maximum(disp, (A_@dsp)/deg*0.98)
        for it in range(6): dsp=0.5*dsp+0.5*(A_@dsp)/deg
        dsp=np.maximum(dsp,disp*0.9)
        P+=N*dsp[:,None]
        print(sn,'pushed verts',(disp>0).sum(),'max mm',round(disp.max()*1000,1))
    for r in res:
        P=r[0]; d,ix=tree.query(P,k=6); w=1/(d+1e-4)**2; w/=w.sum(1,keepdims=True)
        aw=np.zeros((len(P),nj))
        for k in range(6):
            for c in range(4): np.add.at(aw,(np.arange(len(P)),SJ[ix[:,k],c]),w[:,k]*SW[ix[:,k],c])
        top=np.argsort(-aw,1)[:,:4]; tw=np.take_along_axis(aw,top,1); tw/=tw.sum(1,keepdims=True)
        r+= [top,tw]
    out[sn]=dict(res=res,mirror=mirror,foot=BP[(np.sign(BP[:,0])==side)&(BP[:,1]<0.11)])
pickle.dump((prims,out),open('fit2.pkl','wb'))
# --- write GLB, carrying textures/materials
nodes=j['nodes']; mn_=[i for i,nn in enumerate(nodes) if 'mesh' in nn]
for i in mn_: nodes[i].pop('mesh'); nodes[i].pop('skin',None)
shoenode=[i for i in mn_ if 'shoe' in nodes[i]['name']][0]
BIN=bytearray(); bvs=[]; accs=[]
def addraw(raw,target=None):
    global BIN
    BIN+=b'\0'*((-len(BIN))%4); off=len(BIN); BIN+=raw; bv={'buffer':0,'byteOffset':off,'byteLength':len(raw)}
    if target: bv['target']=target
    bvs.append(bv); return len(bvs)-1
def add(arr,ctype,typ,target=None,minmax=False):
    a={'bufferView':addraw(arr.tobytes(),target),'componentType':ctype,'count':int(arr.shape[0]),'type':typ}
    if minmax: a['min']=arr.min(0).tolist(); a['max']=arr.max(0).tolist()
    accs.append(a); return len(accs)-1
images=[]
for im in j2.get('images',[]):
    bv=j2['bufferViews'][im['bufferView']]; o=bv.get('byteOffset',0)
    images.append({'mimeType':im['mimeType'],'bufferView':addraw(B2[o:o+bv['byteLength']]),'name':im.get('name','img')})
gp=[]
for mi in sorted(set(q['mat'] for q in prims)):
    P=[];N=[];UV=[];J=[];W=[];I=[];nv=0
    for sn in ['L','R']:
        for q,r in zip(prims,out[sn]['res']):
            if q['mat']!=mi: continue
            ii=q['I'].reshape(-1,3)
            if out[sn]['mirror']: ii=ii[:,::-1]
            P.append(r[0]);N.append(r[1]);UV.append(q['UV']);J.append(r[2]);W.append(r[3]);I.append(ii.ravel()+nv); nv+=len(r[0])
    a=dict(POSITION=add(np.vstack(P).astype(np.float32),5126,'VEC3',34962,True),NORMAL=add(np.vstack(N).astype(np.float32),5126,'VEC3',34962),
           TEXCOORD_0=add(np.vstack(UV).astype(np.float32),5126,'VEC2',34962),JOINTS_0=add(np.vstack(J).astype(np.uint8),5121,'VEC4',34962),
           WEIGHTS_0=add(np.vstack(W).astype(np.float32),5126,'VEC4',34962))
    gp.append({'attributes':a,'indices':add(np.concatenate(I).astype(np.uint32),5125,'SCALAR',34963),'material':mi})
    print('prim mat',mi,'verts',sum(len(p) for p in P),'tris',sum(len(i) for i in I)//3)
skin=dict(j['skins'][0]); skin['inverseBindMatrices']=add(acc(j,B,j['skins'][0]['inverseBindMatrices']).astype(np.float32),5126,'MAT4')
nodes[shoenode].update(mesh=0,skin=0,name='shoe2~sneakers_leopard')
mats=j2['materials']; 
for m in mats: m['name']='SNL_'+m.get('name','mat')
o={'asset':{'version':'2.0'},'scene':0,'scenes':j['scenes'],'nodes':nodes,'meshes':[{'name':'shoe2~sneakers_leopard','primitives':gp}],'materials':mats,
   'textures':j2.get('textures',[]),'images':images,'samplers':j2.get('samplers',[{}]),'skins':[skin],'accessors':accs,'bufferViews':bvs,'buffers':[{'byteLength':len(BIN)}]}
js=json.dumps(o,separators=(',',':')).encode(); js+=b' '*((-len(js))%4); BIN+=b'\0'*((-len(BIN))%4)
dst='/mnt/user-data/outputs/ue/carla_sneakers_leopard.glb'
open(dst,'wb').write(b'glTF'+struct.pack('<II',2,12+8+len(js)+8+len(BIN))+struct.pack('<I',len(js))+b'JSON'+js+struct.pack('<I',len(BIN))+b'BIN\0'+bytes(BIN))
print('written',os.path.getsize(dst) if False else 12+8+len(js)+8+len(BIN))
