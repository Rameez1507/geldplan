"""Packt CC0-Fotos von ambientCG: Wandebenen nach tex/ und den Laubatlas tex/laub.webp.
Aufruf: python3 -I pack_acg.py <ordner mit ambientCG-Fotos> <ziel tex/>"""
import sys,os,random,math
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image,ImageFilter
src,out=sys.argv[1:3]
def f(n,k):return os.path.join(src,f'{n}_1K-JPG_{n}_1K-JPG_{k}.jpg')
# Name im Spiel: (Foto, faerbbar)
M=dict(putz2=('PaintedPlaster015',1),putz3=('Plaster007',1),kachel=('Tiles133B',1),mosaik=('Tiles035',0),ziegel=('RoofingTiles009',0),dachrot=('RoofingTiles013A',1),latten=('WoodSiding007',0),
 blech=('CorrugatedSteel005',1),rost=('Rust004',0),beton2=('Concrete027',1),kiefer=('Bark001',0),rinde=('Bark014',0),moos=('Moss001',0),laubboden=('Ground023',0),kies=('Gravel033',0),fels2=('Rock035',0),noppen=('TactilePaving006',0),platten=('Tiles115',0),teppich=('Tiles043',1))
def pack(it):
    n,(p,tint)=it;o=lambda k:Image.open(f(p,k)).convert('RGB')
    def sq(i,m=Image.LANCZOS):
        if i.width!=i.height:s=min(i.size);i=i.crop((0,0,s,s))
        return i.resize((512,512),m)
    c=np.asarray(sq(o('Color'))).astype(float)
    if tint:g=c.mean(2,keepdims=True);c=c*.2+g*.8;c=np.clip(205+(c/c.mean((0,1),keepdims=True)*205-205)*.85,0,255)
    Image.fromarray(c.astype('uint8')).save(f'{out}/{n}_c.jpg',quality=86)
    k='NormalGL' if os.path.exists(f(p,'NormalGL')) else 'Normal';a=np.asarray(sq(o(k))).copy();a[...,2]=np.asarray(sq(o('Roughness')))[...,0]
    Image.fromarray(a).save(f'{out}/{n}_n.jpg',quality=84,subsampling=0);return n,p,c.mean((0,1)).astype(int).tolist(),int(a[...,2].mean())
def leaves(n):
    """Einzelne Blaetter eines Bogens ausschneiden, Farbe unter den Rand ziehen"""
    c=Image.open(f(n,'Color')).convert('RGB');a=np.asarray(Image.open(f(n,'Opacity')).convert('L'));m=a>100;H,W=m.shape;lab=np.zeros((H//4,W//4),int);sm=m[::4,::4][:H//4,:W//4];k=0;L=[]
    for y in range(sm.shape[0]):
        for x in range(sm.shape[1]):
            if not sm[y,x] or lab[y,x]:continue
            k+=1;st=[(y,x)];lab[y,x]=k;x0=x1=x;y0=y1=y;cnt=0
            while st:
                q,p=st.pop();cnt+=1;x0=min(x0,p);x1=max(x1,p);y0=min(y0,q);y1=max(y1,q)
                for dy in(-1,0,1):
                    for dx in(-1,0,1):
                        u,v=q+dy,p+dx
                        if 0<=u<sm.shape[0] and 0<=v<sm.shape[1] and sm[u,v] and not lab[u,v]:lab[u,v]=k;st.append((u,v))
            if cnt>60:L.append((cnt,(x0*4,y0*4,x1*4+4,y1*4+4),k))
    big=max(l[0] for l in L);r=[]
    for cnt,b,k in L:
        if cnt<big*.3:continue
        al=np.asarray(Image.fromarray((np.repeat(np.repeat(lab==k,4,0),4,1)*255).astype('uint8')).filter(ImageFilter.MaxFilter(9)));al=np.minimum(al,a[:al.shape[0],:al.shape[1]])
        i=c.crop((0,0,al.shape[1],al.shape[0])).convert('RGBA');i.putalpha(Image.fromarray(al));r.append(i.crop(b))
    return r
def put(cv,l,x,y,ang,size,base='u',lit=1.):
    """Blatt l mit Stielansatz an (x,y), ang Richtung der Spitze (0 = nach oben), size Laenge in px. base: wo der Stiel im Foto liegt"""
    if base=='l':l=l.rotate(-90,expand=True)
    if base=='r':l=l.rotate(90,expand=True)
    if base=='o':l=l.rotate(180,expand=True)
    s=size/l.height;l=l.resize((max(2,int(l.width*s)),max(2,int(l.height*s))),Image.LANCZOS)
    if lit!=1:
        q=np.asarray(l).astype(float);q[...,:3]=np.clip(q[...,:3]*lit,0,255);l=Image.fromarray(q.astype('uint8'),'RGBA')
    d=int(math.hypot(*l.size))*2+4;t=Image.new('RGBA',(d,d));t.paste(l,(d//2-l.width//2,d//2-l.height));t=t.rotate(-math.degrees(ang),Image.BICUBIC);cv.alpha_composite(t,(int(x-d/2)+PAD,int(y-d/2)+PAD))
PAD=700
def stroke(cv,p,w0,w1,c):
    from PIL import ImageDraw
    d=ImageDraw.Draw(cv);n=len(p)
    for i in range(n-1):
        w=w0+(w1-w0)*i/n;d.line([(p[i][0]+PAD,p[i][1]+PAD),(p[i+1][0]+PAD,p[i+1][1]+PAD)],fill=c,width=max(1,int(w)));r=w/2;d.ellipse([p[i][0]+PAD-r,p[i][1]+PAD-r,p[i][0]+PAD+r,p[i][1]+PAD+r],fill=c)
def new(w,h):return Image.new('RGBA',(w+2*PAD,h+2*PAD))
def cut(cv,w,h):return cv.crop((PAD,PAD,PAD+w,PAD+h))
def wedel(seed,dry=0):
    R=random.Random(seed);W,H=512,1024;cv=new(W,H);bl=leaves('Foliage008')
    rib=[(W/2+math.sin(i/60*2.2)*10,H-4-i*(H-90)/60) for i in range(61)]
    N=64
    for i in range(N):
        t=i/(N-1);k=int(4+t*56);x,y=rib[k];L=(110+175*math.sin(min(1,t*1.25+.12)*math.pi*.62))*(1-.62*t**3);
        for s in(-1,1):
            if R.random()<.035:continue
            b=R.choice(bl);a=s*(1.28-.82*t+R.uniform(-.09,.09));put(cv,b,x,y+R.uniform(-4,4),a,L*R.uniform(.88,1.06),'l',R.uniform(.72,1.15)*(1-dry*.2))
    stroke(cv,rib,11,2,(122,132,62,255));return cut(cv,W,H)
def zweig(seed,sheet,base,n=26,sz=(105,150),W=512,H=512,lit=1.,c=(84,68,48,255)):
    R=random.Random(seed);cv=new(W,H);L=leaves(sheet)
    main=[(W/2+math.sin(i/12)*14,H-2-i*(H-110)/40) for i in range(41)];tw=[(main,1)]
    for j in range(7):
        k=6+j*5;x,y=main[k];s=1 if j%2 else -1;ln=R.uniform(120,190)*(1-j*.07);a=s*R.uniform(.75,1.05);tw.append(([(x+math.sin(a+s*.25*i/12)*ln*i/12,y-math.cos(a+s*.25*i/12)*ln*i/12) for i in range(13)],.5))
    for p,w in tw:stroke(cv,p,7*w,2,c)
    J=[]
    for p,w in tw:
        m=len(p)
        for i in range(max(2,m//6),m,max(1,m//9)):
            for s in(-1,1):J.append((p[i],math.atan2(p[i][0]-p[i-2][0],-(p[i][1]-p[i-2][1]))+s*R.uniform(.5,1.15)))
        J.append((p[-1],math.atan2(p[-1][0]-p[-3][0],-(p[-1][1]-p[-3][1]))))
    R.shuffle(J)
    for (x,y),a in J:put(cv,R.choice(L),x,y,a,R.uniform(*sz),base,R.uniform(.62,1.12)*lit)
    return cut(cv,W,H)
def nadel(seed):
    R=random.Random(seed);W=H=512;cv=new(W,H);L=leaves('LeafSet019');stroke(cv,[(W/2,H-2-i*8) for i in range(50)],9,3,(88,66,46,255))
    for i in range(17):
        t=i/16;s=1 if i%2 else -1;put(cv,R.choice(L),W/2,H-40-t*330,s*(1.25-.75*t)+R.uniform(-.12,.12),(260-70*t)*R.uniform(.85,1.1),'r',R.uniform(.6,1.05))
    put(cv,L[-1],W/2,140,0,150,'r',.95);return cut(cv,W,H)
def gras(seed):
    R=random.Random(seed);W=H=512;cv=new(W,H);A=leaves('Foliage001');B=leaves('Foliage002');C=leaves('Foliage006')
    for i in range(62):
        l=R.choice(A if R.random()<.75 else C);x=W/2+R.gauss(0,62);put(cv,l,x,H+3,(x-W/2)/W*1.9+R.gauss(0,.17),R.uniform(190,455),'u',R.uniform(.55,1.2))
    for i in range(5):put(cv,R.choice(B),W/2+R.gauss(0,60),H,R.gauss(0,.2),R.uniform(380,480),'u',1.1)
    return cut(cv,W,H)
def bleed(im):
    """Farbe in durchsichtige Pixel ziehen, damit Mipmaps keine dunklen Raender bekommen"""
    a=np.asarray(im).astype(float);al=a[...,3:]/255;c=a[...,:3]*al;w=al.copy();o=a[...,:3].copy();done=al[...,0]>.9
    for r in(2,6,18,60):
        g=lambda x:np.asarray(Image.fromarray(np.clip(x,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
        cc=g(c);ww=g((w*255).repeat(3,2))/255;ok=(ww[...,0]>.02)&~done;o[ok]=(cc/np.maximum(ww,.001))[ok];done|=ok
    o[~done]=o[done].mean(0);return Image.fromarray(np.dstack([np.clip(o,0,255),a[...,3]]).astype('uint8'),'RGBA')
JOBS=[('wedel',wedel,(3,)),('wedel',wedel,(8,1)),('nadel',nadel,(1,)),('nadel',nadel,(2,)),('laub',zweig,(4,'LeafSet024','u',30,(62,92))),('ahorn',zweig,(5,'LeafSet010','u',26,(80,112))),('herbst',zweig,(6,'LeafSet027','u',26,(80,112))),('gelb',zweig,(7,'LeafSet007','r',26,(75,105))),('busch',zweig,(9,'LeafSet002','u',20,(120,170))),('gras',gras,(1,)),('gras',gras,(2,)),('efeu',zweig,(11,'LeafSet029','l',26,(80,110)))]
def job(j):return bleed(j[1](*j[2]))
if __name__=='__main__':
    with ProcessPoolExecutor(4) as ex:
        A=ex.map(pack,M.items());I=list(ex.map(job,JOBS))
        for r in A:print(*r)
    at=Image.new('RGBA',(2048,2048));at.paste(I[0],(0,0));at.paste(I[1],(512,0))
    for k,(x,y) in enumerate([(1024,0),(1536,0),(1024,512),(1536,512),(0,1024),(512,1024),(1024,1024),(1536,1024),(0,1536),(512,1536)]):at.paste(I[k+2],(x,y))
    # frei: 1024..2048 x 1536 (Zaun, Blumen)
    for k,(n,x) in enumerate([('Fence005',1024),('FlowerSet001',1536)]):
        c=Image.open(f(n,'Color')).convert('RGB').resize((512,512));c.putalpha(Image.open(f(n,'Opacity')).convert('L').resize((512,512)));at.paste(bleed(c),(x,1536))
    at.save(f'{out}/laub.webp',quality=86,alpha_quality=92,exact=True);print('laub',os.path.getsize(f'{out}/laub.webp'))
    v=Image.new('RGBA',at.size,(150,170,200,255));v.alpha_composite(at);v.convert('RGB').resize((1400,1400)).save(sys.argv[3]) if len(sys.argv)>3 else None
