import json,gzip,struct,numpy as np
T={'float32':'f4','uint32':'u4','uint16':'u2','uint8':'u1','int8':'i1','int16':'i2'}
def write(path,meshes,extra=None):
    """meshes: {name:{'attrs':{name:(array,normalized)},'index':array,'meta':{}}} -> gzip-Binaerdatei"""
    H={'meshes':{},'extra':extra or {}};B=[];off=0
    def add(a):
        nonlocal off
        a=np.ascontiguousarray(a);b=a.tobytes();b+=b'\0'*(-len(b)%4);B.append(b);o=off;off+=len(b);return o
    for n,m in meshes.items():
        e={'a':{},'m':m.get('meta',{})}
        for k,(a,nz) in m['attrs'].items():e['a'][k]=[a.dtype.name,a.shape[1] if a.ndim>1 else 1,add(a),len(a),int(nz)]
        i=m['index'];i=i.astype('u2') if len(next(iter(m['attrs'].values()))[0])<65536 else i.astype('u4')
        e['i']=[i.dtype.name,add(i),len(i)];H['meshes'][n]=e
    h=json.dumps(H,separators=(',',':'),ensure_ascii=False).encode();h+=b' '*(-len(h)%4)
    raw=struct.pack('<I',len(h))+h+b''.join(B)
    open(path,'wb').write(gzip.compress(raw,9,mtime=0));print(path,len(raw)//1024,'KB ->',len(gzip.compress(raw,9))//1024,'KB')
