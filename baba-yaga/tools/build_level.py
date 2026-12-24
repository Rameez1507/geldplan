# python3 build_level.py <workdir> geo            -> geometrie + level.json
# python3 build_level.py <workdir> bake <moon|lamp|fire> <samples> -> work/lm_<g>.npy, work/vl_<g>.npy
# python3 build_level.py <workdir> pack           -> data/level.bin, data/light.jpg
import sys,os,json,math,pickle,numpy as np
H0=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H0)
import layout as L;from layout import R,DO,WI,LA,FI,F,roofy
S=sys.argv[1];mode=sys.argv[2];OUT=H0+'/../data'
RN=list(R)+['yard'];RI={r:i for i,r in enumerate(RN)}
MATS=['log','plaster','papera','paperb','brick','plank','old','ceil','dirt','ground','roof','wood'];MI={m:i for i,m in enumerate(MATS)};MI['roofin']=MI['ceil']
LM=2048;T=.1
Q=[]  # (P[4,3], uv[4,2], mat, room, wm, hm, dichte)
def quad(a,b,c,d,mat,room,dens=1.,uo=0,vo=0):
    a,b,c,d=[np.array(p,float) for p in(a,b,c,d)];w=max(np.linalg.norm(b-a),np.linalg.norm(c-d));h=max(np.linalg.norm(d-a),np.linalg.norm(c-b))
    if w<1e-4 or h<1e-4:return
    Q.append((np.array([a,b,c,d]),np.array([[uo,vo],[uo+w,vo],[uo+w,vo+h],[uo,vo+h]]),MI[mat],RI[room],w,h,dens))
def box(x0,y0,z0,x1,y1,z1,mat,room,dens=.5,skip=''):
    v=lambda i,j,k:(x1 if i else x0,y1 if j else y0,z1 if k else z0)
    if 'S' not in skip:quad(v(0,0,1),v(1,0,1),v(1,1,1),v(0,1,1),mat,room,dens)
    if 'N' not in skip:quad(v(1,0,0),v(0,0,0),v(0,1,0),v(1,1,0),mat,room,dens)
    if 'E' not in skip:quad(v(1,0,1),v(1,0,0),v(1,1,0),v(1,1,1),mat,room,dens)
    if 'W' not in skip:quad(v(0,0,0),v(0,0,1),v(0,1,1),v(0,1,0),mat,room,dens)
    if 'T' not in skip:quad(v(0,1,1),v(1,1,1),v(1,1,0),v(0,1,0),mat,room,dens)
    if 'B' not in skip:quad(v(0,0,0),v(1,0,0),v(1,0,1),v(0,0,1),mat,room,dens)
def rbox(c,sz,rot,mat,room,dens=.4): # rot: 3x3
    n=len(Q);x,y,z=[s/2 for s in sz];box(-x,-y,-z,x,y,z,mat,room,dens)
    for i in range(n,len(Q)):
        q=list(Q[i]);q[0]=q[0]@np.array(rot).T+np.array(c);Q[i]=tuple(q)
def rz(a):c,s=math.cos(a),math.sin(a);return[[c,-s,0],[s,c,0],[0,0,1]]
def rx(a):c,s=math.cos(a),math.sin(a);return[[1,0,0],[0,c,-s],[0,s,c]]
DW,DH=.95,2.06;AW=1.3
def openings():
    o=[]
    for k,(a,b,ax,ln,c,y,t) in DO.items():
        w=AW if t=='arch' else DW;o.append((ax,ln,c-w/2,c+w/2,y,y+(2.2 if t=='arch' else DH),'door',a,b))
    for r,ax,ln,c,y,w,h in WI:o.append((ax,ln,c-w/2,c+w/2,y,y+h,'win',r,'yard'))
    return o
OP=openings()
def wall(ax,ln,u0,u1,y0,topf,mat,room,face,off,dens=1.,brk=()):
    """Wandflaeche bei ax=ln+off, Normale face(+1/-1); Loecher aus OP; topf(u)->Oberkante"""
    hs=[o for o in OP if o[0]==ax and abs(o[1]-ln)<1e-6 and o[2]>u0-.01 and o[3]<u1+.01 and o[5]>y0 and o[4]<topf((o[2]+o[3])/2)]
    us=sorted({u0,u1,*[b for b in brk if u0<b<u1],*[h[2] for h in hs],*[h[3] for h in hs]});c=ln+off
    def P(u,y):return (u,y,c) if ax=='z' else (c,y,u)
    for a,b in zip(us,us[1:]):
        m=(a+b)/2;ys=y0
        for h in sorted([h for h in hs if h[2]<m<h[3]],key=lambda h:h[4])+[None]:
            ta,tb=(h[4],h[4]) if h else (topf(a),topf(b))
            if max(ta,tb)>ys+1e-4:
                q=[P(a,ys),P(b,ys),P(b,tb),P(a,ta)]
                flip=(ax=='z')==(face<0)
                if flip:q=[q[1],q[0],q[3],q[2]]
                quad(*q,mat,room,dens,-b if flip else a,ys)
            if h:ys=h[5]
def reveal():
    for ax,ln,a,b,y0,y1,t,ra,rb in OP:
        def P(u,y,d):return (u,y,ln+d) if ax=='z' else (ln+d,y,u)
        fl=ax=='x'
        def q(*p):quad(*(p[::-1] if fl else p),'wood',ra if ra!='yard' else rb,.6)
        q(P(a,y0,T),P(a,y0,-T),P(a,y1,-T),P(a,y1,T)) if fl is None else None
        q(P(a,y0,-T),P(a,y0,T),P(a,y1,T),P(a,y1,-T)) ;q(P(b,y0,T),P(b,y0,-T),P(b,y1,-T),P(b,y1,T));q(P(a,y1,T),P(b,y1,T),P(b,y1,-T),P(a,y1,-T));q(P(a,y0,-T),P(b,y0,-T),P(b,y0,T),P(a,y0,T))
        # Zargen auf beiden Seiten
        for sd,rm in((1,None),(-1,None)):
            cands=[r for r in(ra,rb) if r!='yard'];side='yard'
            for r in cands:
                x0,z0,x1,z1=R[r][:4];cen=(z0+z1)/2 if ax=='z' else (x0+x1)/2
                if (cen-ln)*sd>0:side=r
            d0,d1=sorted((sd*T,sd*(T+.03)));w=.09
            def B(u0,u1,v0,v1):
                if ax=='z':box(u0,v0,ln+d0,u1,v1,ln+d1,'wood',side,.35)
                else:box(ln+d0,v0,u0,ln+d1,v1,u1,'wood',side,.35)
            B(a-w,a,y0,y1+w);B(b,b+w,y0,y1+w);B(a,b,y1,y1+w)
            if t=='win':B(a-w,b+w,y0-.07,y0)
        if t=='win':
            def B(u0,u1,v0,v1):
                if ax=='z':box(u0,v0,ln-.03,u1,v1,ln+.03,'wood',ra,.35)
                else:box(ln-.03,v0,u0,ln+.03,v1,u1,'wood',ra,.35)
            m=(a+b)/2;ym=y0+(y1-y0)*.62
            B(a,a+.05,y0,y1);B(b-.05,b,y0,y1);B(a,b,y0,y0+.05);B(a,b,y1-.05,y1);B(m-.025,m+.025,y0,y1);B(a,b,ym-.02,ym+.02)
def boards(): # vernagelte Fenster von aussen
    rng=np.random.default_rng(4)
    for i,(r,ax,ln,c,y,w,h) in enumerate(WI):
        if r in('attic','banya','shed','stair') or i%2:continue
        s=-1 if ln in(0,-10) else 1
        for k in range(2 if i%4 else 3):
            yy=y+h*(.2+.32*k);a=rng.uniform(-.16,.16)
            rot=rz(a) if ax=='z' else rx(a);sz=(w+.5,.14,.03) if ax=='z' else(.03,.14,w+.5)
            rbox((c,yy,ln+s*.15) if ax=='z' else(ln+s*.15,yy,c),sz,rot,'old',"yard")
def rooms():
    for r,(x0,z0,x1,z1,y,h,wm,fm,cm,_,_) in R.items():
        slope=r in('attic','stair');brk=(5.5,) if r=='attic' else ()
        tz=(lambda u:roofy(u)-.12) if slope else (lambda u:y+h)
        a,b,c,d=x0+T,z0+T,x1-T,z1-T;e=y+h
        wall('z',z0,a,c,y,(lambda u:roofy(b)-.12) if slope else tz,wm,r,1,T);wall('z',z1,a,c,y,(lambda u:roofy(d)-.12) if slope else tz,wm,r,-1,-T)
        wall('x',x0,b,d,y,tz,wm,r,1,T,1,brk);wall('x',x1,b,d,y,tz,wm,r,-1,-T,1,brk)
        quad((a,y,d),(c,y,d),(c,y,b),(a,y,b),fm,r,1.15,a,b)
        if slope:
            zs=[b,5.5,d] if r=='attic' else [b,d]
            for p,q in zip(zs,zs[1:]):quad((a,roofy(p)-.12,p),(c,roofy(p)-.12,p),(c,roofy(q)-.12,q),(a,roofy(q)-.12,q),'ceil',r,.7,a,p)
            if r=='attic':
                for x in(1.6,3.9,6.2,8.5):
                    for s in(-1,1):
                        ln=math.hypot(4.3,4.3*.525);zc=5.5+s*2.15;rbox((x,roofy(zc)-.22,zc),(.14,.18,ln),rx(s*math.atan(.525)),'wood',r)
                    box(x-.07,8.25-.0,3.6,x+.07,8.25+.16,7.4,'wood',r)
        else:
            quad((a,e,b),(c,e,b),(c,e,d),(a,e,d),cm,r,.6,a,b)
            # Deckenbalken
            lx=c-a>d-b;n=max(2,round((c-a if lx else d-b)/1.25))
            for i in range(1,n):
                p=(a+(c-a)*i/n) if lx else (b+(d-b)*i/n)
                if lx:box(p-.09,e-.17,b,p+.09,e,d,'wood',r,.5,'TNS')
                else:box(a,e-.17,p-.09,c,e,p+.09,'wood',r,.5,'TEW')
            # Fussleisten
            if wm!='brick':
                for ax,ln,s,u0,u1 in(('z',z0,1,a,c),('z',z1,-1,a,c),('x',x0,1,b,d),('x',x1,-1,b,d)):
                    cut=sorted([(o[2]-.09,o[3]+.09) for o in OP if o[0]==ax and o[1]==ln and o[6]=='door' and abs(o[4]-y)<.01 and o[2]>u0-.02 and o[3]<u1+.02]);p=u0
                    for q0,q1 in cut+[(u1,u1)]:
                        if q0>p+.02:
                            i0,i1=sorted((ln+s*T,ln+s*(T+.025)))
                            if ax=='z':box(p,y,i0,q0,y+.11,i1,'wood',r,.3,'BEW'+('N' if s>0 else 'S'))
                            else:box(i0,y,p,i1,y+.11,q0,'wood',r,.3,'BNS'+('W' if s>0 else 'E'))
                        p=q1
def stairs():
    r='stair';x0,x1=10.1,13.9
    for y in(0,3,6):
        quad((x0,y,8.2),(x1,y,8.2),(x1,y,6.9),(x0,y,6.9),'old',r,1);quad((x0,y-.2,6.9),(x1,y-.2,6.9),(x1,y-.2,8.2),(x0,y-.2,8.2),'ceil',r,.5);quad((x0,y-.2,8.2),(x1,y-.2,8.2),(x1,y,8.2),(x0,y,8.2),'wood',r,.5)
    for y0,y1 in((-2.8,0),(0,3),(3,6)):
        m=(y0+y1)/2;quad((x0,m,10.9),(x1,m,10.9),(x1,m,10),(x0,m,10),'old',r,1);quad((x0,m-.2,10),(x1,m-.2,10),(x1,m-.2,10.9),(x0,m-.2,10.9),'ceil',r,.5);quad((x1,m-.2,10),(x0,m-.2,10),(x0,m,10),(x1,m,10),'wood',r,.5)
        n=8;rs=(m-y0)/n;ru=1.8/n
        for i in range(n):
            z=8.2+i*ru;y=y0+(i+1)*rs;a,b=12.1,x1
            quad((b,y-rs,z),(a,y-rs,z),(a,y,z),(b,y,z),'wood',r,.6);quad((a,y,z+ru),(b,y,z+ru),(b,y,z),(a,y,z),'old',r,.7)
            z=10-i*ru;y=m+(i+1)*rs;a,b=x0,11.9
            quad((a,y-rs,z),(b,y-rs,z),(b,y,z),(a,y,z),'wood',r,.6);quad((a,y,z),(b,y,z),(b,y,z-ru),(a,y,z-ru),'old',r,.7)
        quad((12.1,y0-.05,8.25),(x1,y0-.05,8.25),(x1,m-.2,10),(12.1,m-.2,10),'ceil',r,.4)
        quad((x0,m-.2,10),(11.9,m-.2,10),(11.9,y1-.2,8.2),(x0,y1-.2,8.2),'ceil',r,.4)
        # Wangen + Gelaender
        for xa,xb,ya,yb in((12.0,12.1,y0,m),(11.9,12.0,y1,m)):
            for f,x in((-1,xa),(1,xb)):
                p=[(x,ya-.2,8.2),(x,yb-.2,10),(x,yb+.12,10),(x,ya+.12,8.2)]
                quad(*(p if f<0 else [p[1],p[0],p[3],p[2]]),'wood',r,.5)
            quad((xa,ya+.12,8.2),(xa,yb+.12,10),(xb,yb+.12,10),(xb,ya+.12,8.2),'wood',r,.4)
            for i in range(5):
                z=8.25+i*.43;y=ya+(yb-ya)*(z-8.2)/1.8;xm=(xa+xb)/2;box(xm-.02,y,z-.02,xm+.02,y+.95,z+.02,'wood',r,.25,'TB')
            ln=math.hypot(1.8,yb-ya);rbox(((xa+xb)/2,(ya+yb)/2+.97,9.1),(.06,.06,ln),rx(-math.atan2(yb-ya,1.8)),'wood',r)
def outside():
    r='yard'
    top=lambda z:roofy(z)-.1
    wall('z',0,-T,14+T,-.3,lambda u:roofy(0)-.1,'log',r,-1,-T,.6);wall('z',11,-T,14+T,-.3,lambda u:roofy(11)-.1,'log',r,1,T,.6)
    wall('x',0,-T,11+T,-.3,top,'log',r,-1,-T,.6,(5.5,));wall('x',14,-T,11+T,-.3,top,'log',r,1,T,.6,(5.5,))
    for s,ze in((-1,-.9),(1,11.9)):
        p=[(-.8,roofy(5.5),5.5),(14.8,roofy(5.5),5.5),(14.8,roofy(ze),ze),(-.8,roofy(ze),ze)]
        o=[(x,y+.14,z) for x,y,z in p]
        if s<0:p,o=p[::-1],o[::-1]
        quad(*(o[::-1]),'roof',r,.35);quad(*p,'ceil',r,.25)
        z=ze;y=roofy(ze);q=[(-.8,y,z),(14.8,y,z),(14.8,y+.14,z),(-.8,y+.14,z)];quad(*(q if s>0 else [q[1],q[0],q[3],q[2]]),'wood',r,.25)
        for x,f in((-.8,-1),(14.8,1)):
            q=[(x,roofy(5.5),5.5),(x,roofy(ze),ze),(x,roofy(ze)+.14,ze),(x,roofy(5.5)+.14,5.5)]
            if (f*s)>0:q=[q[1],q[0],q[3],q[2]]
            quad(*q,'wood',r,.25)
    box(5.4,8.2,.6,6.3,10.6,1.5,'brick',r,.4,'B')
    # Stufe vor der Haustuer, Eckbalken
    box(6.6,-.2,11.1,8.4,.0+.001,12.0,'old',r,.6,'BN')
    for x in(-.1,14.1):
        for z in(-.1,11.1):box(x-.14,-.3,z-.14,x+.14,6.4,z+.14,'wood',r,.3,'B')
    for n in('banya','parilka','shed'):
        x0,z0,x1,z1,y,h=R[n][:6];t=h+.12
        if n!='parilka':wall('z',z0,x0-T,x1+T,-.2,lambda u:t,'log',r,-1,-T,.5)
        if n!='banya':wall('z',z1,x0-T,x1+T,-.2,lambda u:t,'log',r,1,T,.5)
        wall('x',x0,z0-(0 if n=='parilka' else T),z1+(0 if n=='banya' else T),-.2,lambda u:t,'log',r,-1,-T,.5);wall('x',x1,z0-(0 if n=='parilka' else T),z1+(0 if n=='banya' else T),-.2,lambda u:t,'log',r,1,T,.5)
    for x0,x1,z0,z1,t in((-10,-5,15,21,2.42),(17,22,14,18,2.52)):
        xm=(x0+x1)/2
        for s,xe in((-1,x0-.5),(1,x1+.5)):
            yb=t-.2;p=[(xm,t+1.4,z0-.5),(xm,t+1.4,z1+.5),(xe,yb,z1+.5),(xe,yb,z0-.5)]
            if s>0:p=[p[1],p[0],p[3],p[2]]
            quad(*[(x,y+.1,z) for x,y,z in p][::-1],'roof',r,.35);quad(*p,'ceil',r,.2)
        for z,s in((z0-T,-1),(z1+T,1)):
            q=[(x0-T,t,z),(x1+T,t,z),(xm,t+1.36,z),(xm,t+1.36,z)]
            if s<0:q=[q[1],q[0],q[3],q[2]]
            quad(*q,'old',r,.4)
    X0,Z0,X1,Z1=L.YARD;st=2
    rng=np.random.default_rng(1);hh=lambda x,z:0
    for x in range(X0,X1,st):
        for z in range(Z0,Z1,st):
            if (0<=x and x+st<=14 and 0<=z and z+st<=10):continue
            quad((x,-.02,z+st),(x+st,-.02,z+st),(x+st,-.02,z),(x,-.02,z),'ground',r,.18,x,z)
def geo():
    rooms();stairs();reveal();boards();outside()
    # Lightmap packen
    for dens in np.arange(44,8,-1.):
        rc=[(max(3,math.ceil(q[4]*dens*q[6]))+2,max(3,math.ceil(q[5]*dens*q[6]))+2,i) for i,q in enumerate(Q)]
        rc.sort(key=lambda r:(-r[1],-r[0]));x=y=rowh=0;pl={};ok=True
        for w,h,i in rc:
            if w>LM:ok=False;break
            if x+w>LM:y+=rowh;x=0;rowh=0
            if y+h>LM:ok=False;break
            pl[i]=(x,y,w,h);x+=w;rowh=max(rowh,h)
        if ok:break
    print('Quads',len(Q),'Texel/m',dens)
    pos=[];nor=[];uv=[];lm=[];ml=[];idx=[];rmid=[]
    for i,(P,u,m,r,w,h,_) in enumerate(Q):
        n=np.cross(P[1]-P[0],P[2]-P[0]);l=np.linalg.norm(n);n=n/l if l>1e-9 else np.cross(P[2]-P[0],P[3]-P[0]);n=n/np.linalg.norm(n)
        x,y,pw,ph=pl[i];q=np.array([[x+1,y+1],[x+pw-1,y+1],[x+pw-1,y+ph-1],[x+1,y+ph-1]])/LM
        b=len(pos)*4;pos.append(P);nor.append(np.tile(n,(4,1)));uv.append(u);lm.append(q);ml+=[(m,r,0,0)]*4;idx.append([b,b+1,b+2,b,b+2,b+3]);rmid.append(r)
    G=dict(pos=np.concatenate(pos).astype('f4'),nor=np.concatenate(nor).astype('f4'),uv=np.concatenate(uv).astype('f4'),lm=np.concatenate(lm).astype('f4'),mr=np.array(ml,'u1'),idx=np.array(idx,'u4'),qr=np.array(rmid))
    # Requisiten je Raum
    PR=pickle.load(open(S+'/props.pkl','rb'));PM={}
    for r in RN:
        A={k:[] for k in('position','normal','uv','rm')};I=[];b=0
        items=[f for f in F if f[0]==r]
        if r=='yard':
            import random;rnd=random.Random(3);X0,Z0,X1,Z1=L.YARD
            for x in np.arange(X0+2,X1,4):
                items.append((r,'oldfence',x,Z0,180,0,0,1))
                if abs(x-7)>2.6:items.append((r,'oldfence',x,Z1,0,0,0,1))
            for z in np.arange(Z0+2,Z1,4):items+=[(r,'oldfence',X0,z,90,0,0,1),(r,'oldfence',X1,z,-90,0,0,1)]
        for _,m,x,z,yaw,y,s,sc in items:
            p=PR[m];a=math.radians(yaw);c,sn=math.cos(a),math.sin(a);M=np.array([[c,0,sn],[0,1,0],[-sn,0,c]])
            q=p['position']*sc@M.T+[x,y,z]
            if m=='oldfence':q[:,1]*=1.5
            n=p['normal'][:,:3].astype('f4')/127@M.T;A['position'].append(q);A['normal'].append(n);A['uv'].append(p['uv']);A['rm'].append(p['rm']);I.append(p['idx']+b);b+=len(q)
        if b:PM[r]={k:np.concatenate(v) for k,v in A.items()}|{'idx':np.concatenate(I)};print(r,len(PM[r]['idx'])//3,'Dreiecke')
    pickle.dump((G,PM),open(S+'/geo.pkl','wb'))
    # level.json
    col=[]
    for r,m,x,z,yaw,y,s,sc in F:
        if s:
            b=PR[m]['position'];lo,hi=b.min(0)*sc,b.max(0)*sc
            if m=='cauldron':lo,hi=lo*.6,hi*[.6,1,.6]
            if m=='deadtree':lo,hi=lo*.18,hi*[.18,1,.18]
            if m=='curtain':continue
            col.append([r,m,round(x,3),round(z,3),yaw,round(y,3),*[round(float(v),3) for v in(lo[0],lo[2],hi[0],hi[2],hi[1])]])
    J=dict(rooms={r:v for r,v in R.items()},yard=L.YARD,doors=DO,windows=WI,lamps=LA,fires=FI,props=col,hides=L.H,spots=L.SP,roomIndex=RN,mats=MATS)
    json.dump(J,open(OUT+'/level.json','w'),ensure_ascii=False,separators=(',',':'))
def bake(grp,spp):
    import bpy;from mathutils import Vector
    G,PM=pickle.load(open(S+'/geo.pkl','rb'));bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
    C=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1)
    COL={'log':(.3,.2,.13),'plaster':(.5,.48,.44),'papera':(.35,.33,.26),'paperb':(.33,.3,.3),'brick':(.3,.2,.16),'plank':(.25,.16,.09),'old':(.18,.15,.12),'ceil':(.15,.12,.1),'dirt':(.2,.16,.12),'ground':(.12,.1,.07),'roof':(.12,.12,.09),'wood':(.22,.15,.1)}
    def mat(n,c):
        m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=1;b.inputs['Specular IOR Level'].default_value=0;return m
    def mesh(n,pos,idx,nor):
        me=bpy.data.meshes.new(n);me.from_pydata(C(pos).tolist(),[],idx.reshape(-1,3).tolist());o=bpy.data.objects.new(n,me);sc.collection.objects.link(o)
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.normals_split_custom_set_from_vertices(C(nor).tolist());return o,me
    sh,me=mesh('shell',G['pos'],G['idx'],G['nor'])
    img=bpy.data.images.new('lm',LM,LM,float_buffer=True)
    for m in MATS:
        a=mat(m,COL[m]);me.materials.append(a);t=a.node_tree.nodes.new('ShaderNodeTexImage');t.image=img;a.node_tree.nodes.active=t
    me.polygons.foreach_set('material_index',np.repeat(G['mr'][::4,0],2).astype('i4'))
    ul=me.uv_layers.new(name='lm');li=np.empty(len(me.loops),'i4');me.loops.foreach_get('vertex_index',li);ul.data.foreach_set('uv',G['lm'][li].ravel())
    pm=mat('prop',(.25,.2,.16));PO=[]
    for r,p in PM.items():
        o,m=mesh('P_'+r,p['position'],p['idx'],p['normal']);m.materials.append(pm);m.color_attributes.new('L','FLOAT_COLOR','POINT');PO.append(o)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=(1,1,1,1);bg.inputs[1].default_value=.09 if grp=='moon' else 0
    if grp=='moon':
        l=bpy.data.lights.new('s','SUN');l.energy=2.2;l.angle=.012;o=bpy.data.objects.new('s',l);sc.collection.objects.link(o)
        d=Vector((.62,-.55,-.62));o.rotation_euler=d.to_track_quat('-Z','Y').to_euler() # Mond aus Nordwest
        l=bpy.data.lights.new('s2','SUN');l.energy=.55;l.angle=.03;o=bpy.data.objects.new('s2',l);sc.collection.objects.link(o);o.rotation_euler=Vector((.3,.75,-.5)).to_track_quat('-Z','Y').to_euler()
    for r,x,y,z,p in (LA if grp=='lamp' else FI if grp=='fire' else []):
        l=bpy.data.lights.new('p','POINT');l.energy=p*(1.5 if grp=='lamp' else 1.8);l.shadow_soft_size=.06 if grp=='lamp' else .08;o=bpy.data.objects.new('p',l);o.location=(x,-z,y);sc.collection.objects.link(o)
    sc.render.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=5;sc.cycles.use_denoising=False;sc.render.bake.margin=2;sc.render.threads_mode='FIXED';sc.render.threads=int(os.environ.get('THR','4'));sc.cycles.sample_clamp_indirect=4
    def run(o,**k):
        for q in bpy.context.selected_objects:q.select_set(False)
        o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},**k)
    import time;t0=time.time()
    run(sh);a=np.empty(LM*LM*4,'f');img.pixels.foreach_get(a);np.save(f'{S}/lm_{grp}.npy',a.reshape(LM,LM,4)[...,:3].mean(-1));print(grp,'shell',time.time()-t0,flush=True)
    sc.cycles.samples=spp*2;sc.render.bake.target='VERTEX_COLORS';V={}
    for o in PO:
        run(o);c=np.empty(len(o.data.vertices)*4,'f');o.data.color_attributes['L'].data.foreach_get('color',c);V[o.name[2:]]=c.reshape(-1,4)[:,:3].mean(1)
    np.savez(f'{S}/vl_{grp}.npz',**V);print(grp,'props',time.time()-t0,flush=True)
def pack():
    import binpack;from PIL import Image;from scipy.ndimage import gaussian_filter
    G,PM=pickle.load(open(S+'/geo.pkl','rb'));gr=('moon','lamp','fire');SC=1.6
    enc=lambda v:np.sqrt(np.clip(v/SC,0,1))
    ch=[np.load(f'{S}/lm_{g}.npy') for g in gr]
    # Entrauschen innerhalb jeder Flaeche
    out=np.zeros((LM,LM,3),'f')
    for c,a in enumerate(ch):
        for q in G['lm'].reshape(-1,4,2)*LM:
            x0,y0=np.round(q.min(0)).astype(int);x1,y1=np.round(q.max(0)).astype(int);p=a[y0:y1,x0:x1]
            if not p.size:continue
            v=gaussian_filter(np.minimum(p,np.median(p)*30+.3),.9,mode='nearest');o=out[...,c];o[y0-1:y1+1,x0-1:x1+1]=np.pad(v,1,'edge')
    im=(enc(out)*255+.5).astype('u1')[::-1];Image.fromarray(im).save(OUT+'/light.jpg',quality=93,subsampling=0)
    n8=lambda n:np.concatenate([np.round(np.clip(n,-1,1)*127).astype('i1'),np.zeros((len(n),1),'i1')],1);M={}
    qi=G['qr'];amb={}
    for r in RN:
        k=np.where(qi==RI[r])[0]
        vs=(k[:,None]*4+np.arange(4)).ravel();I=(np.arange(len(k))[:,None]*4+np.array([0,1,2,0,2,3])).ravel()
        M['s_'+r]=dict(attrs={'position':(np.round(G['pos'][vs],4),0),'normal':(n8(G['nor'][vs]),1),'uv':(np.round(G['uv'][vs],4),0),'uv1':(G['lm'][vs],0),'mr':(G['mr'][vs],0)},index=I.astype('u4'))
        tx=[]
        for q in G['lm'].reshape(-1,4,2)[k]*LM:
            x0,y0=q.min(0).astype(int);x1,y1=q.max(0).astype(int);tx.append(out[y0:y1,x0:x1].reshape(-1,3))
        amb[r]=[round(float(v),4) for v in np.concatenate(tx).mean(0)]
    V=[np.load(f'{S}/vl_{g}.npz') for g in gr]
    for r,p in PM.items():
        l=np.stack([enc(v[r]) for v in V]+[np.zeros(len(p['uv']))],1);rm=p['rm'].copy()
        M['p_'+r]=dict(attrs={'position':(np.round(p['position'],4).astype('f4'),0),'normal':(n8(p['normal']),1),'uv':(p['uv'],0),'rm':(rm,1),'vl':((l*255+.5).astype('u1'),1)},index=p['idx'],meta={'room':RI[r]})
    binpack.write(OUT+'/level.bin',M,{'ambient':amb,'scale':SC});print(amb)
{'geo':geo,'bake':lambda:bake(sys.argv[3],int(sys.argv[4])),'pack':pack}[mode]()
