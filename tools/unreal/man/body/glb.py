import json, struct, numpy as np
CT={5126:np.float32,5121:np.uint8,5123:np.uint16,5125:np.uint32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); bs=20+l; BIN=b[bs+8:bs+8+struct.unpack('<I',b[bs:bs+4])[0]]
    return j,BIN
def acc(j,BIN,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0)
    dt=CT[a['componentType']]; n=NC[a['type']]; st=bv.get('byteStride',0); isz=np.dtype(dt).itemsize*n
    if st and st!=isz:
        raw=np.frombuffer(BIN,np.uint8,a['count']*st,o).reshape(-1,st)[:,:isz].copy()
        arr=raw.view(dt).reshape(a['count'],n)
    else: arr=np.frombuffer(BIN,dt,a['count']*n,o).reshape(a['count'],n)
    if a.get('normalized') and dt!=np.float32: arr=arr.astype(np.float32)/np.iinfo(dt).max
    return arr
