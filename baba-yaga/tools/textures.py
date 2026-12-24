# python3 textures.py <workdir>: Wand-/Bodentexturen -> data/mats_c.jpg, mats_n.jpg (Raster 4x3), dazu Logs, Tapete, Himmel, Ikone, Bilder
import sys,os,io,glob,tarfile,math,random,numpy as np;from PIL import Image,ImageDraw,ImageFilter
S=sys.argv[1];O=os.path.dirname(os.path.abspath(__file__))+'/../data/';r=np.random.default_rng(2)
IDX={}
for i in range(8):
    for l in open(f'{S}/acg/{i}.lst'):IDX[l.strip().split('/')[-1]]=(i,l.strip())
def tex(n,k):
    for s in('_1K-JPG','_1K-PNG','_1K'):
        for f,(i,p) in IDX.items() if False else ((f,IDX[f]) for f in (f'{n}_1K-JPG_{n}_1K-JPG_{k}.jpg',f'{n}_1K-JPG_{k}.jpg',f'{n}_1K_{k}.jpg',f'{n}_1K-PNG_{n}_1K-PNG_{k}.png',f'{n}_1K-PNG_{k}.png') if f in IDX):
            return np.asarray(Image.open(io.BytesIO(tarfile.open(f'{S}/acg/dataset_0{i}.tar').extractfile(p).read())).convert('RGB').resize((1024,1024)),'f4')/255
    raise SystemExit('fehlt '+n+k+str([f for f in IDX if f.startswith(n)][:6]))
C=lambda n:tex(n,'Color');N=lambda n:tex(n,'NormalGL')
def grade(c,sat=.7,mul=(1,1,1),g=1.):
    l=c.mean(-1,keepdims=True);return np.clip((l+(c-l)*sat)*np.array(mul),0,1)**g
def nrm(h,k):
    gx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;gy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;n=np.stack([-gx,gy,np.ones_like(h)],-1);return n/np.linalg.norm(n,axis=-1,keepdims=True)
def noise(s,o=4):
    a=np.zeros((1024,1024))
    for i in range(o):
        k=s*2**i;q=r.random((k,k));q=np.pad(q,((0,1),(0,1)),'wrap');a+=np.asarray(Image.fromarray(q.astype('f4')).resize((1024+1024//k,)*2,Image.BICUBIC))[:1024,:1024]/2**i
    return (a-a.min())/(a.max()-a.min())
def logs():
    a=C('Planks037A');an=N('Planks037A')*2-1;mo=C('Moss001');n=8;H=1024//n;c=np.zeros((1024,1024,3));h=np.zeros((1024,1024));dn=np.zeros((1024,1024,3))
    for i in range(n):
        ox=r.integers(1024);oy=r.integers(1024);c[i*H:(i+1)*H]=np.roll(np.roll(a,ox,1),oy,0)[:H]*(.8+.35*r.random());dn[i*H:(i+1)*H]=np.roll(np.roll(an,ox,1),oy,0)[:H]
    v=(np.arange(1024)%H+.5)/H*2-1;pr=np.sqrt(np.maximum(0,1-(v*.97)**2));nz=noise(6);e=pr[:,None]+.05*nz;seam=np.clip((.42-e)/.2,0,1)[...,None]
    c=c*(.35+.65*np.clip(pr[:,None,None]*1.25,0,1));c=c*(1-seam)+grade(mo,.5,(.45,.42,.34))*seam*(.5+.6*noise(40,2)[...,None])
    m=nrm(e*H*.5+seam[...,0]*noise(60,2)*6,.5);m[...,:2]+=dn[...,:2]*.8*(1-seam);return grade(c,.75,(.95,.9,.85)),m/np.linalg.norm(m,axis=-1,keepdims=True)
def paper(bg,fg,fg2,seed):
    random.seed(seed);im=Image.new('L',(1024,1024),0);d=ImageDraw.Draw(im)
    def flower(x,y,s,rot):
        for dx in(-1024,0,1024):
            for dy in(-1024,0,1024):
                X,Y=x+dx,y+dy
                for k in range(8):
                    a=rot+k*math.pi/4
                    for t in np.linspace(.25,1,9):
                        q=s*.2*math.sin(t*math.pi)**.7*(1.2 if k%2 else .8);d.ellipse((X+math.cos(a)*s*t-q,Y+math.sin(a)*s*t-q,X+math.cos(a)*s*t+q,Y+math.sin(a)*s*t+q),fill=200 if k%2 else 130)
                d.ellipse((X-s*.2,Y-s*.2,X+s*.2,Y+s*.2),fill=255)
                for sg in(-1,1):
                    for t in np.linspace(0,1,60):
                        px=X+sg*(s*.35+math.sin(t*math.pi*1.6)*s*.75);py=Y+s*1.1+t*s*1.5;d.ellipse((px-4,py-4,px+4,py+4),fill=170)
                        if int(t*60)%12==6:d.ellipse((px+sg*4-16,py-9,px+sg*4+16,py+9),fill=150)
    for i in range(4):
        for j in range(4):flower(128+i*256,(64+j*256+(i%2)*128)%1024,54,(i+j)*.4)
    m=np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)),'f4')/255
    st=np.asarray(Image.new('L',(1,1)));w=C('PaintedPlaster016');wl=w.mean(-1);x=np.arange(1024);band=(np.abs((x%256)-128)>118)*.5
    c=np.ones((1024,1024,3))*bg;c=c*(1-m[...,None])+np.where(m[...,None]>.6,fg2,fg)*m[...,None];c=c*(1-band[None,:,None]*.35)
    dirt=noise(3,6);c=c*(.55+.6*dirt[...,None])*(.85+.25*noise(90,2)[...,None])
    torn=np.clip((noise(4,6)-.66)*14,0,1)[...,None];c=c*(1-torn)+w*.55*torn;mould=np.clip((noise(5,6)-.62)*5,0,1)[...,None];c=c*(1-mould*.55)
    return grade(c,.8),nrm(-torn[...,0]*5+noise(50,3)*1.5+m*.6,.6)
lg=logs()
L=[lg,(grade(C('PaintedPlaster016'),.6,(.8,.77,.68)),N('PaintedPlaster016')*2-1),paper((.42,.40,.27),(.30,.27,.15),(.50,.22,.15),1),paper((.30,.34,.36),(.20,.23,.26),(.52,.47,.36),2),
(grade(C('Bricks094'),.6,(.62,.58,.55)),N('Bricks094')*2-1),(grade(C('WoodFloor043'),.75,(.85,.8,.78)),N('WoodFloor043')*2-1),(grade(C('WoodFloor041'),.6,(.75,.72,.7)),N('WoodFloor041')*2-1),(grade(C('Planks024A'),.6,(1.1,1.0,.9)),N('Planks024A')*2-1),
(grade(C('Ground067'),.5,(.55,.52,.5)),N('Ground067')*2-1),(grade(C('Ground042'),.5,(.75,.75,.75)),N('Ground042')*2-1),(grade(C('ThatchedRoof002B'),.5,(.8,.8,.75)),N('ThatchedRoof002B')*2-1),(grade(C('Planks037A'),.6,(.62,.58,.55)),N('Planks037A')*2-1)]
A=np.zeros((3072,4096,3));B=np.zeros((1536,2048,3))
for i,(c,n) in enumerate(L):
    y,x=i//4,i%4;A[y*1024:(y+1)*1024,x*1024:(x+1)*1024]=c;q=n*.5+.5;B[y*512:(y+1)*512,x*512:(x+1)*512]=np.asarray(Image.fromarray((np.clip(q,0,1)*255).astype('u1')).resize((512,512),Image.LANCZOS),'f4')/255
I=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1'))
I(A).save(O+'mats_c.jpg',quality=85);I(B).save(O+'mats_n.jpg',quality=88);I(A).resize((1600,1200)).save(S+'/mats_prev.png')
I(grade(C('Bark009'),.35,(.95,.95,.95))).resize((512,512)).save(O+'birch.jpg',quality=85);I(grade(C('Bark001'),.5,(.6,.55,.5))).resize((512,512)).save(O+'bark.jpg',quality=85)
I(grade(C('Ground042'),.5,(.75,.75,.75))).resize((512,512)).save(O+'leaves.jpg',quality=85)
I(grade(C('Fabric061'),.4,(.5,.47,.46))).resize((512,512)).save(S+'/cloth.png')
