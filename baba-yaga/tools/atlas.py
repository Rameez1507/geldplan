# python3 atlas.py <workdir> <out data dir>
import sys,os,json,numpy as np;from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from props_list import P;import binpack
W,O=sys.argv[1:3];A=4096
it=sorted(P,key=lambda n:-P[n][4]);cells=[]
grid=np.zeros((16,16),bool)
def place(s):
    for y in range(0,17-s,s):
        for x in range(0,17-s,s):
            if not grid[y:y+s,x:x+s].any():grid[y:y+s,x:x+s]=1;return x,y
    raise SystemExit('Atlas voll')
C=Image.new('RGB',(A,A),(90,80,70));N=Image.new('RGB',(A//2,A//2),(128,128,255));M={}
TINT={k:(.55,.53,.5) for k in('key1','padlock','crowbar','oilcan','safe','cage','butcher')}|{'samovar':(.8,.6,.35),'formalin':(.62,.7,.35),'skull':(1.5,1.45,1.3),'oldfence':(1.05,.82,.72),'teapot':(.5,.48,.44),'doll':(.85,.8,.75)}
METAL={'safe':.6,'key3':.5,'padlock':.6,'cage':.5,'crowbar':.5,'oilcan':.5,'butcher':.5,'samovar':.75}
for n in it:
    ts=P[n][4];x,y=place(ts//256);x*=256;y*=256
    c=Image.open(f'{W}/props/{n}_c.png').resize((ts,ts))
    if n=='ham': # die Vorlage hat keine Textur
        r=np.random.default_rng(2);w,h=c.size;q=np.asarray(Image.fromarray((r.random((9,9))*255).astype('u1')).resize((w,h),3))/255.;f=np.asarray(Image.fromarray((r.random((40,6))*255).astype('u1')).resize((w,h),3))/255.
        c=Image.fromarray((np.stack([120+60*q,52+38*q+50*(f>.68),36+26*q+38*(f>.68)],-1)).clip(0,255).astype('u1'))
    if n in TINT:c=Image.fromarray((np.asarray(c)*np.array(TINT[n])).clip(0,255).astype('u1'))
    C.paste(c,(x,y));N.paste(Image.open(f'{W}/props/{n}_n.png').resize((ts//2,ts//2)),(x//2,y//2))
    d=np.load(f'{W}/props/{n}.npz');uv=np.clip(d['uv'],.004,.996)
    u=np.stack([(x+uv[:,0]*ts)/A,1-(y+(1-uv[:,1])*ts)/A],1).astype('f4')
    r,m=d['rm'];m=METAL.get(n,0 if m>.98 else min(m,.35));r=max(r,.35)
    k=len(u);rm=np.tile(np.array([r*255,m*255],'u1'),(k,1));rm=np.concatenate([rm,np.zeros((k,2),'u1')],1)
    nor=np.concatenate([np.round(np.clip(d['nor'],-1,1)*127).astype('i1'),np.zeros((k,1),'i1')],1)
    M[n]={'attrs':{'position':(np.round(d['pos'],4).astype('f4'),0),'normal':(nor,1),'uv':(u,0),'rm':(rm,1)},'index':d['idx']}
print('belegt',grid.mean());C.save(W+'/atlas_c.png');C.save(O+'/props_c.jpg',quality=86);N.save(O+'/props_n.jpg',quality=84)
import pickle;pickle.dump({n:{k:v[0] for k,v in m['attrs'].items()}|{'idx':m['index']} for n,m in M.items()},open(W+'/props.pkl','wb'))
binpack.write(O+'/props.bin',M)
