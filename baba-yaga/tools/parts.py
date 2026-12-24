# python3 parts.py -> data/parts.json: welcher Abschnitt des Raumnetzes ist welcher Gegenstand
import os,sys,json,struct,gzip
H=os.path.dirname(os.path.abspath(__file__));B=H+'/..';sys.dont_write_bytecode=True;sys.path.insert(0,H)
import layout as L
def head(f):
    b=open(f,'rb').read()
    if b[:2]==b'\x1f\x8b':b=gzip.decompress(b)
    n=struct.unpack('<I',b[:4])[0];return json.loads(b[4:4+n])['meshes'],b,4+n
P,_,_=head(B+'/data/props.bin');M,b,o0=head(B+'/data/level.bin');out={}
for r in [*L.R,'yard']:
    if 'p_'+r not in M:continue
    i=v=0;l=[];pos=M['p_'+r]['a']['position'];vs=struct.unpack_from('<%df'%(pos[3]*3),b,o0+pos[2])
    for f in L.F:
        if f[0]!=r:continue
        _,m,x,z,yaw,y,s,sc=f;ni=P[m]['i'][2];nv=P[m]['a']['position'][3]
        c=(sum(vs[v*3:(v+nv)*3:3])/nv,sum(vs[v*3+2:(v+nv)*3:3])/nv);l.append([m,round(x,3),round(y,3),round(z,3),yaw,sc,i,ni])
        if abs(c[0]-x)>1.6 or abs(c[1]-z)>1.6:print('daneben',r,m,c,x,z)
        i+=ni;v+=nv
    print(r,len(l),'Teile, Index',i,'von',M['p_'+r]['i'][2],'Ecken',v,'von',pos[3]);out[r]=l
json.dump(out,open(B+'/data/parts.json','w'),separators=(',',':'))
