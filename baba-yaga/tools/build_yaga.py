# python3 build_yaga.py <workdir> : setzt Baba Yaga zusammen -> data/yaga.glb
import bpy,bmesh,sys,os,math,random,numpy as np
from mathutils import Vector,kdtree
from PIL import Image,ImageDraw,ImageFilter
S=sys.argv[1];O=os.path.dirname(os.path.abspath(__file__))+'/../data/'
rng=np.random.default_rng(5);random.seed(5)
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=S+'/glb/73ef58af341e46afba1da53366ed79cf.glb')
arm=next(o for o in bpy.data.objects if o.type=='ARMATURE');MW=arm.matrix_world.copy()
B={}
for b in arm.data.bones:
    n=b.name.replace('Base Human','');B[n.rsplit('_',1)[0]]=b.name
parts=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('Icosphere')]
for o in list(bpy.data.objects):
    if o.name.startswith('Icosphere'):bpy.data.objects.remove(o)
def world(o):return [o.matrix_world@v.co for v in o.data.vertices]
def dom(o):
    s={}
    for v in o.data.vertices:
        for g in v.groups:s[o.vertex_groups[g.group].name]=s.get(o.vertex_groups[g.group].name,0)+g.weight
    return max(s,key=s.get)
# Gewichte des Originalkoerpers als Referenz
ref=[];
for o in parts:
    W=world(o)
    for v,p in zip(o.data.vertices,W):ref.append((p,{o.vertex_groups[g.group].name:g.weight for g in v.groups if g.weight>.02}))
kd=kdtree.KDTree(len(ref))
for i,(p,_) in enumerate(ref):kd.insert(p,i)
kd.balance()
def near(p,k=5):
    w={};
    for _,i,d in kd.find_n(p,k):
        for g,x in ref[i][1].items():w[g]=w.get(g,0)+x/(d+.01)
    t=sum(w.values());return {g:x/t for g,x in w.items()}
keep=[];sleeve=[]
for o in parts:
    d=dom(o);W=world(o);c=sum(W,Vector())/len(W);print(o.name,d,[round(x,2) for x in c])
    if any(k in d for k in('Palm','Digit','Forearm','Calf','LegFoot','RFoot')):keep.append(o)
    if any(k in d for k in('Upperarm','Forearm')):sleeve.append(o)
def newobj(n,verts,faces,uvs,wts,mat,smooth=True):
    me=bpy.data.meshes.new(n);me.from_pydata([tuple(v) for v in verts],[],faces);o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o)
    ul=me.uv_layers.new(name='UVMap')
    for l in me.loops:ul.data[l.index].uv=uvs[l.vertex_index]
    for p in me.polygons:p.use_smooth=smooth
    me.materials.append(mat)
    for i,w in enumerate(wts):
        for g,x in w.items():
            if x>.01:(o.vertex_groups.get(g) or o.vertex_groups.new(name=g)).add([i],x,'REPLACE')
    return o
def bind(o):
    o.parent=arm;o.matrix_parent_inverse=MW.inverted();m=o.modifiers.new('A','ARMATURE');m.object=arm
# ---- Stofftextur
T=1024;im=Image.new('RGB',(T,T));a=np.tile(np.asarray(Image.open(S+'/cloth.png').resize((T//4,T//4),Image.LANCZOS),'f4')/255,(4,4,1));a=a.mean()+(a-a.mean())*.6
n1=np.asarray(Image.fromarray((rng.random((9,9))*255).astype('u1')).resize((T,T),Image.BICUBIC),'f4')/255;n2=np.asarray(Image.fromarray((rng.random((40,40))*255).astype('u1')).resize((T,T),Image.BICUBIC),'f4')/255
y=np.arange(T)[:,None]/T # 0 oben
c=a.mean(-1,keepdims=True)*np.array([.42,.36,.33])*1.1
c=np.where((y<.36)[...,None],a.mean(-1,keepdims=True)*np.array([.62,.13,.10])*1.0,c)      # Kopftuch/Schultertuch: ausgeblichenes Rot
c=np.repeat(c[:, :, :],1,1).copy()
im=Image.fromarray((np.clip(c,0,1)*255).astype('u1'));d=ImageDraw.Draw(im)
def rose(x,y,s):
    for k in range(6):
        t=k*math.pi/3+.3;d.ellipse((x+math.cos(t)*s*.6-s*.45,y+math.sin(t)*s*.6-s*.45,x+math.cos(t)*s*.6+s*.45,y+math.sin(t)*s*.6+s*.45),fill=random.choice([(150,120,80),(140,105,70),(120,60,50)]))
    d.ellipse((x-s*.35,y-s*.35,x+s*.35,y+s*.35),fill=(90,25,20))
    for t in(.4,2.5,4.4):d.line((x+math.cos(t)*s,y+math.sin(t)*s,x+math.cos(t)*s*2,y+math.sin(t)*s*2),fill=(50,66,38),width=max(2,int(s/4)));d.ellipse((x+math.cos(t)*s*2-s*.3,y+math.sin(t)*s*2-s*.2,x+math.cos(t)*s*2+s*.3,y+math.sin(t)*s*2+s*.2),fill=(55,70,42))
for i in range(26):rose(random.randrange(T),random.randrange(20,int(T*.33)),random.randrange(10,24))
# Stickerei am Saum (rote Kreuzstiche)
px=8
for band,h in((int(T*.905),7),(int(T*.86),3)):
    for i in range(T//px):
        for j in range(h):
            k=i%16;on=(abs(k-8)+abs(j-3))%4==0 or j in(0,h-1)
            if on and random.random()>.12:x0,y0=i*px,band+j*px;d.line((x0+1,y0+1,x0+px-2,y0+px-2),fill=(120,28,22),width=2);d.line((x0+px-2,y0+1,x0+1,y0+px-2),fill=(120,28,22),width=2)
# Schuerze vorn (u um .5)
ap=Image.new('L',(T,T),0);q=ImageDraw.Draw(ap);q.polygon([(int(T*.40),int(T*.58)),(int(T*.60),int(T*.58)),(int(T*.64),int(T*.88)),(int(T*.36),int(T*.88))],fill=255);ap=np.asarray(ap.filter(ImageFilter.GaussianBlur(2)),'f4')[...,None]/255
c=np.asarray(im,'f4')/255;c=c*(1-ap)+a.mean(-1,keepdims=True)*np.array([1.0,.92,.78])*.95*ap
stain=np.clip((n1*.7+n2*.5-.62)*5,0,1)[...,None];c=c*(1-stain*.6);bl=np.clip((n2*.7+np.roll(n1,300,1)*.6-.78)*7,0,1)[...,None]*ap;c=c*(1-bl)+np.array([.16,.02,.015])*bl
c*=np.where(y[...,None]>.36,1-.55*np.clip((y[...,None]-.8)/.2,0,1),1);Image.fromarray((np.clip(c,0,1)*255).astype('u1')).save(S+'/yaga_cloth.png')
def mat(n,img,r=.9,nimg=None,ds=False,em=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=r;m.use_backface_culling=not ds
    if isinstance(img,tuple):b.inputs['Base Color'].default_value=(*img,1)
    else:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);nt.links.new(t.outputs[0],b.inputs['Base Color'])
    if em:b.inputs['Emission Color'].default_value=(*em,1);b.inputs['Emission Strength'].default_value=1
    return m
cloth=mat('cloth',S+'/yaga_cloth.png',.95,ds=True)
# ---- Kleid + Schultertuch
def lathe(name,prof,seg,uv0,uv1,wf,fold,cy=.045,tatter=0):
    V=[];F=[];U=[];WT=[];ph=rng.random(4)*6
    for i,(z,rx,ry,am) in enumerate(prof):
        for j in range(seg+1):
            t=(j%seg)/seg*2*math.pi;f=1+am*(math.sin(fold*t+ph[0]+z*2)*.55+math.sin((fold*2-1)*t+ph[1])*.3+math.sin(3*t+ph[2]+z*5)*.35)
            zz=z+(tatter*(math.sin(23*t)*.4+math.sin(41*t+1)*.35+math.sin(7*t)*.5) if i==len(prof)-1 else 0)
            # j=seg/2 zeigt nach vorn (-y)
            p=Vector((math.sin(t)*rx*f,cy+math.cos(t)*ry*f,zz));V.append(p);U.append((j/seg,1-(uv0+(uv1-uv0)*i/(len(prof)-1))));WT.append(wf(p))
    for i in range(len(prof)-1):
        for j in range(seg):
            a=i*(seg+1)+j;F.append((a,a+seg+1,a+seg+2,a+1))
    o=newobj(name,V,F,U,WT,cloth);return o
P,RT,LT,RC,LC=B['Pelvis'],B['RThigh'],B['LLegThigh'],B['RCalf'],B['LLegCalf']
def wskirt(p):
    if p.z>1.12:return near(p,8)
    l=sm(-.16,.16,p.x);k=sm(1.05,.72,p.z);c=sm(.62,.25,p.z)*.55
    m_=.62+.3*sm(.05,-.12,p.y);w={P:1-m_*k,LT:l*m_*k*(1-c),RT:(1-l)*m_*k*(1-c),LC:l*m_*k*c,RC:(1-l)*m_*k*c};t=sum(w.values());w={g:x/t for g,x in w.items()}
    if p.z>1.0:
        b=(p.z-1.0)/.12;n=near(p,8);w={g:w.get(g,0)*(1-b)+n.get(g,0)*b for g in{*w,*n}}
    return w
prof=[(1.60,.10,.09,0),(1.565,.20,.125,0),(1.50,.225,.15,.02),(1.40,.22,.17,.03),(1.28,.205,.17,.03),(1.16,.185,.16,.03),(1.07,.172,.155,.03),(1.02,.18,.165,.04),(.95,.215,.195,.06)]+[(.95-.87*i/13,.225+.145*(i/13)**.8,.215+.16*(i/13)**.8,.06+.07*i/13) for i in range(1,14)]
dress=lathe('dress',prof,48,.38,.995,wskirt,8,tatter=.035)
RB=B['Ribcage'];NK=B['Neck'];HD=B['Head'];JW=B['HeadJaw']
def wsh(p):
    n=near(p,10);n={g:x for g,x in n.items() if 'Head' not in g};t=sum(n.values()) or 1;n={g:x/t*.6 for g,x in n.items()};n[RB]=n.get(RB,0)+.4;return n
sh=[(1.735,.082,.085,0),(1.70,.088,.095,.02),(1.665,.115,.112,.04),(1.64,.19,.145,.03),(1.61,.285,.175,.03),(1.55,.335,.205,.05),(1.46,.345,.225,.07),(1.36,.335,.235,.10),(1.26,.32,.24,.13)]
shawl=lathe('shawl',sh,44,.12,.355,wsh,7,cy=.05,tatter=.05)
# ---- Kopf
bpy.ops.import_scene.gltf(filepath=S+'/glb/a2a64ad5132e41ae9a531fcd116230c0.glb')
h=bpy.context.selected_objects[0] if bpy.context.selected_objects[0].type=='MESH' else [o for o in bpy.context.selected_objects if o.type=='MESH'][0]
me=h.data;me.transform(h.matrix_world);h.parent=None;h.matrix_world.identity()
himg=next(n.image for n in me.materials[0].node_tree.nodes if n.type=='TEX_IMAGE');himg.filepath_raw=S+'/yhead.png';himg.file_format='PNG';himg.save()
hi=np.asarray(Image.open(S+'/yhead.png').convert('RGB'),'f4')/255;l=hi.mean(-1,keepdims=True);hi=np.clip((l+(hi-l)*.55)*np.array([.80,.80,.70]),0,1)**1.25;Image.fromarray((hi*255).astype('u1')).save(S+'/yhead2.png')
for l_ in list(me.uv_layers)[1:]:me.uv_layers.remove(l_)
me.uv_layers[0].name='UVMap'
for a_ in list(me.color_attributes):me.color_attributes.remove(a_)
bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
# Koordinaten hier: x, y=-vorn, z=hoch (wie im Bild: hoch=y, vorn=z)
scarfsrc=bm.copy()
def ml(x):return -.0305-.006*(x/.03)**2   # Mundlinie
kill=[f for f in bm.faces if (lambda c:abs(c.x-.002)<.0285 and abs(c.z-ml(c.x))<.0016 and -c.y>.05)(f.calc_center_median())];bmesh.ops.delete(bm,geom=kill,context='FACES')
kill=[f for f in bm.faces if (lambda c:(-c.y<-.005 and c.z>-.06) or c.z>.112 or (abs(c.x)>.078 and c.z<.05))(f.calc_center_median())];bmesh.ops.delete(bm,geom=kill,context='FACES')
for v in bm.verts:
    x,f,z=v.co.x-.001,-v.co.y,v.co.z
    k=math.exp(-(x/.0125)**2)*math.exp(-((z-.004)/.017)**2)*sm(.076,.104,f);f+=.040*k;z-=.030*k*k        # lange Hakennase
    k=math.exp(-(x/.009)**2)*math.exp(-((z-.028)/.010)**2)*sm(.075,.09,f);f+=.007*k                         # Hoecker
    k=math.exp(-(x/.020)**2)*math.exp(-((z+.064)/.016)**2)*sm(.05,.085,f);f+=.022*k;z+=.009*k              # spitzes Kinn
    for s in(-1,1):
        k=math.exp(-((x-s*.045)/.016)**2)*math.exp(-((z+.018)/.022)**2)*sm(.02,.05,f);f-=.013*k;x-=s*.007*k  # hohle Wangen
        k=math.exp(-((x-s*.030)/.0135)**2)*math.exp(-((z-.043)/.0085)**2)*sm(.03,.055,f);f-=.0085*k          # tiefe Augen
        k=math.exp(-((x-s*.03)/.02)**2)*math.exp(-((z-.062)/.008)**2)*sm(.03,.055,f);f+=.006*k;z-=.003*k     # Brauenwulst
    wt=math.exp(-((x-.011)/.0028)**2-((z+.004)/.003)**2)*sm(.07,.09,f);f+=.006*wt                          # Warze
    v.co=Vector((x+.001,-f,z))
bm.to_mesh(me);me.update()
SC=1.12;EY=Vector((0,-.105,1.865))
def place(p):return Vector((p.x*SC,(p.y+.065)*SC+EY.y,(p.z-.041)*SC+EY.z))
def jaw(p):
    x,f,z=abs(p.x),-p.y,p.z;d=.0015+.05*sm(.024,.055,x);w=sm(0,d,ml(min(x,.03))-z)
    return w*sm(-.0,.045,f)*(1-sm(.074,.1,-z)*.8)
WT=[]
for v in me.vertices:
    j=jaw(v.co);nk=sm(.085,.125,-v.co.z);WT.append({JW:j*(1-nk),HD:(1-j)*(1-nk),NK:nk})
for v in me.vertices:v.co=place(v.co)
me.materials.clear();skinh=mat('skinhead',S+'/yhead2.png',.62);me.materials.append(skinh)
for g in list(h.vertex_groups):h.vertex_groups.remove(g)
for i,w in enumerate(WT):
    for g,x in w.items():
        if x>.01:(h.vertex_groups.get(g) or h.vertex_groups.new(name=g)).add([i],x,'REPLACE')
for p in me.polygons:p.use_smooth=True
h.name='yhead'
# Mundhoehle, Zaehne, Augen
dark=mat('dark',(.012,.004,.004),1.,ds=True);bone=mat('teeth',(.34,.27,.13),.5);eye=mat('eye',(.75,.72,.5),.2,em=(.30,.27,.10))
def blob(n,c,r,wts,m,seg=8):
    V=[];F=[];U=[]
    for i in range(seg+1):
        for j in range(seg*2):
            t=math.pi*i/seg;q=2*math.pi*j/(seg*2);V.append(place(Vector((c[0]+r[0]*math.sin(t)*math.cos(q),c[1]+r[1]*math.sin(t)*math.sin(q),c[2]+r[2]*math.cos(t)))));U.append((.5,.5))
    for i in range(seg):
        for j in range(seg*2):F.append((i*seg*2+j,(i+1)*seg*2+j,(i+1)*seg*2+(j+1)%(seg*2),i*seg*2+(j+1)%(seg*2)))
    return newobj(n,V,F,U,[wts]*len(V),m)
hs=[h]
o=blob('mouth',(.001,-.052,-.040),(.024,.018,.020),{HD:.5,JW:.5},dark);hs.append(o)
for i in range(7):
    if i in(2,5):continue
    x=-.0165+i*.0056;hs.append(blob('t',(x,-.072+abs(x)*.32,-.0345),(.0021,.002,.0055+random.random()*.004),{HD:1},bone,4))
for i in range(6):
    if i in(1,):continue
    x=-.014+i*.0055;hs.append(blob('t',(x,-.070+abs(x)*.32,-.0365),(.0021,.002,.005+random.random()*.0035),{JW:1},bone,4))
for s in(-1,1):hs.append(blob('eye',(s*.0305+.0015,-.0505,.0415),(.0115,.0105,.0100),{HD:1},eye,8))
# ---- Kopftuch
for v in scarfsrc.verts:
    if abs(v.co.x)>.074:v.co.x=.074*(1 if v.co.x>0 else -1)
kill=[f for f in scarfsrc.faces if (lambda c:-c.y>.012+.075*sm(.045,.085,c.z) and c.z<.086)(f.calc_center_median())]
bmesh.ops.delete(scarfsrc,geom=kill,context='FACES')
for _ in range(14):bmesh.ops.smooth_vert(scarfsrc,verts=scarfsrc.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
scarfsrc.normal_update()
for v in scarfsrc.verts:
    a_=math.atan2(v.co.x,v.co.z-.02);v.co+=v.normal*(.0135+.003*math.sin(a_*9+v.co.y*60)+.002*math.sin(v.co.z*150+v.co.y*90))
sme=bpy.data.meshes.new('scarf');scarfsrc.to_mesh(sme)
dm=bpy.data.objects.new('tmp',sme);bpy.context.scene.collection.objects.link(dm);bpy.context.view_layer.objects.active=dm
for x in bpy.context.selected_objects:x.select_set(False)
dm.select_set(True);mo=dm.modifiers.new('d','DECIMATE');mo.ratio=.22;bpy.ops.object.modifier_apply(modifier='d')
V=[v.co.copy() for v in dm.data.vertices];F=[tuple(p.vertices) for p in dm.data.polygons]
U=[(.5+math.atan2(v.x,v.z-.0)/6.3*1.2,1-(.02+.30*sm(-.13,.10,-v.y))) for v in V]
scarf=newobj('scarf',[place(v) for v in V],F,U,[{HD:1-sm(.07,.12,-v.z)*.7,NK:sm(.07,.12,-v.z)*.7} for v in V],cloth);bpy.data.objects.remove(dm)
# ---- Haarstraehnen
hv=[];hf=[];hu=[];hw=[];hairm=mat('hair',(.23,.22,.20),.8,ds=True)
for i in range(54):
    s=-1 if i%2 else 1;t=random.random();x=s*(.036+.036*t);f=.075-.055*t;z=.082-.02*t;L_=random.uniform(.10,.27);wd=random.uniform(.0012,.0035);b=len(hv);dx=random.uniform(-.012,.02)*s;df=random.uniform(-.005,.03)
    for k in range(6):
        q=k/5;c=Vector((x+dx*q+s*.012*math.sin(q*3)+math.sin(q*9+i)*.003,-(f+.006+df*math.sin(q*2.2)),z-L_*q));w_=wd*(1-q*.8)
        for e in(-1,1):hv.append(place(c+Vector((e*w_*.6,e*w_,0))));hu.append((.5,.5));hw.append({HD:1})
        if k:hf.append((b+k*2-2,b+k*2-1,b+k*2+1,b+k*2))
hair=newobj('hair',hv,hf,hu,hw,hairm)
# ---- Aermel
sl=[]
for o in sleeve:
    W=world(o);n3=MW.to_3x3().normalized();fa='Forearm' in dom(o);pa=arm.matrix_world@arm.data.bones[B['LArmPalm' if W[0].x>0 else 'RArmPalm']].head_local;V=[];n0=(o.matrix_world.to_3x3()).normalized()
    keepv=[not fa or (p-pa).length>.10 for p in W]
    for v,p in zip(o.data.vertices,W):
        k=(1-min(1,(p-pa).length/.27)) if fa else 0;V.append(p+(n0@v.normal).normalized()*(.017+.028*k*k))
    F=[tuple(p.vertices) for p in o.data.polygons if all(keepv[i] for i in p.vertices)]
    sl.append(newobj('sleeve',V,F,[(.1+v.x*.6,1-(.45+(1.7-v.z)*.25)) for v in V],[{o.vertex_groups[g.group].name:g.weight for g in v.groups} for v in o.data.vertices],cloth))
# ---- Haut des Koerpers abdunkeln
im0=next(n.image for n in keep[0].data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and any(l.to_socket.name=='Base Color' or l.to_node.type!='NORMAL_MAP' for l in n.outputs[0].links))
im0.filepath_raw=S+'/ybody.png';im0.file_format='PNG';im0.save();q=np.asarray(Image.open(S+'/ybody.png').convert('RGB'),'f4')/255;l=q.mean(-1,keepdims=True);q=np.clip((l+(q-l)*.5)*np.array([1.05,1.0,.86])*(.42/max(.05,float(np.median(l)))),0,1);Image.fromarray((q*255).astype('u1')).save(S+'/ybody2.png');skinb=mat('skinbody',S+'/ybody2.png',.65)
for o in parts:
    if o not in keep:bpy.data.objects.remove(o)
    else:o.data.materials.clear();o.data.materials.append(skinb)
def join(L,n):
    for x in bpy.context.selected_objects:x.select_set(False)
    for x in L:x.select_set(True)
    bpy.context.view_layer.objects.active=L[0];bpy.ops.object.join();L[0].name=n;return L[0]
# Kopf vereinfachen (Vorderseite bleibt fein)
for x in bpy.context.selected_objects:x.select_set(False)
h.select_set(True);bpy.context.view_layer.objects.active=h;mo=h.modifiers.new('d','DECIMATE');mo.ratio=.62;bpy.ops.object.modifier_apply(modifier='d')
hd=join(hs,'yhead');cl=join([dress,shawl,scarf,*sl,hair],'ycloth')
for o in(hd,cl):bind(o)
bo=join(keep,'ybody')
for a_ in list(bpy.data.actions):
    if a_.name in('Run','Walk','Walk1','FallingForward'):
        for t in list(arm.animation_data.nla_tracks):
            if t.name==a_.name:arm.animation_data.nla_tracks.remove(t)
        bpy.data.actions.remove(a_)
for o in bpy.data.objects:
    if o.type=='MESH':print(o.name,len(o.data.polygons),[m.name for m in o.data.materials])
bpy.ops.export_scene.gltf(filepath=S+'/yaga_raw.glb',export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_animation_mode='NLA_TRACKS',export_yup=True,export_apply=False,export_morph=False)
