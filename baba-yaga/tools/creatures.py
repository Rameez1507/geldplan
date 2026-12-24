# python3 creatures.py <workdir> [namen] -> data/<name>.glb  (Tiere, Haende, Spinnweben)
import bpy,sys,glob,math,os
from mathutils import Vector,Matrix
S=sys.argv[1];OUT=os.path.dirname(os.path.abspath(__file__))+'/../data/'
# name: datei, laengste Kante (m), max. Dreiecke, Texturgroesse, Animationen (None=alle), Objekte weglassen
C={'rat':('978e065',.42,1500,512,['Iddle','Walk','Run','Eat'],()),'cat':('fc6e597',.62,2600,512,None,()),
'crow':('d5a9b0d',.5,1800,256,None,()),'spider':('746f5c5',.3,1552,512,['Idle','Walk'],('pPlane',)),
'hands':('9f63e92',None,5000,1024,[],()),'cobweb':('941c92f',None,200,512,None,())}
for n in sys.argv[2:] or C:
    f,size,tri,tx,an,skip=C[n];bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glob.glob(f'{S}/glb/{f}*')[0]);D=bpy.data
    for o in list(D.objects):
        if o.name.startswith('Icosphere') or any(o.name.startswith(s) for s in skip):D.objects.remove(o)
    ms=[o for o in D.objects if o.type=='MESH'];cnt=sum(len(o.data.polygons) for o in ms)
    for o in ms:
        if cnt>tri*1.05:
            m=o.modifiers.new('d','DECIMATE');m.ratio=tri/cnt;bpy.context.view_layer.objects.active=o
            while o.modifiers[0]!=m:bpy.ops.object.modifier_move_up(modifier='d')
            bpy.ops.object.modifier_apply(modifier='d')
    for i in D.images:
        if i.size[0]>tx or i.size[1]>tx:k=tx/max(i.size);i.scale(max(1,int(i.size[0]*k)),max(1,int(i.size[1]*k)))
    if n=='cat': # schwarzer Kater
        import numpy as np
        for i in D.images:
            if i.size[0]:a=np.empty(i.size[0]*i.size[1]*4,'f');i.pixels.foreach_get(a);a=a.reshape(-1,4);l=a[:,:3].mean(1,keepdims=True);a[:,:3]=l*.10+.012;i.pixels.foreach_set(a.ravel());i.pack()
    if an is not None:
        for a in list(D.actions):
            if not any(a.name.split('|')[-1].replace('Spider_','')==k for k in an):D.actions.remove(a)
    for o in D.objects:
        if o.animation_data and not an and an is not None:o.animation_data_clear()
    bpy.context.scene.frame_set(0);bpy.context.view_layer.update()
    if size:
        dg=bpy.context.evaluated_depsgraph_get();P=[]
        for o in ms:
            e=o.evaluated_get(dg);P+=[e.matrix_world@v.co for v in e.data.vertices]
        lo=Vector([min(p[i] for p in P) for i in range(3)]);hi=Vector([max(p[i] for p in P) for i in range(3)]);k=size/max(hi-lo)
        r=D.objects.new('scale',None);bpy.context.scene.collection.objects.link(r)
        for o in D.objects:
            if o.parent is None and o is not r:o.parent=r
        r.scale=(k,)*3;r.location=(-k*(lo.x+hi.x)/2,-k*(lo.y+hi.y)/2,-k*lo.z);print(n,cnt,'ext',[round((hi[i]-lo[i])*k,2) for i in range(3)])
    bpy.ops.export_scene.gltf(filepath=OUT+n+'.glb',export_format='GLB',export_image_format='AUTO' if n =='cobweb' else 'JPEG',export_jpeg_quality=82,export_animations=an is None or bool(an),export_optimize_animation_size=True)
    print(n,os.path.getsize(OUT+n+'.glb')//1024,'KB')
