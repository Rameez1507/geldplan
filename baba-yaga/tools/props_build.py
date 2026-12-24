# python3 props_build.py <workdir> <part> <parts>  -> work/props/<name>.npz + _c.png/_n.png
import bpy,sys,os,re,json,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from props_list import P
W,part,parts=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);only=sys.argv[4:]
from mathutils import Matrix
os.makedirs(W+'/props',exist_ok=True)
def tex(node_input):
    if not node_input.is_linked:return None
    n=node_input.links[0].from_node;seen=0
    while n and n.type!='TEX_IMAGE' and seen<6:
        seen+=1;nx=None
        for i in n.inputs:
            if i.is_linked:nx=i.links[0].from_node;break
        n=nx
    return n.image if n and n.type=='TEX_IMAGE' else None
def px(img,s):
    im=img.copy();im.scale(s,s);a=np.empty(s*s*4,'f');im.pixels.foreach_get(a);bpy.data.images.remove(im);return a.reshape(s,s,4)
def save(a,p):
    from PIL import Image;Image.fromarray((np.clip(a[::-1,:,:3],0,1)*255+.5).astype('u1')).save(p)
for k,(nm,(uid,ax,size,mt,ts,yaw,opt)) in enumerate(P.items()):
    if (only and nm not in only) or (not only and k%parts!=part):continue
    try:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=f'{W}/glb/{uid}.glb')
        ms=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('Icosphere') and not(opt.get('skip') and re.search(opt['skip'],o.name))]
        dg=bpy.context.evaluated_depsgraph_get();new=[]
        for o in ms:
            me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg);me.transform(o.matrix_world)
            if o.matrix_world.determinant()<0:me.flip_normals()
            for l in list(me.uv_layers)[1:]:me.uv_layers.remove(l)
            if me.uv_layers:me.uv_layers[0].name='UV'
            for a in list(me.color_attributes):
                if not opt.get('vc'):me.color_attributes.remove(a)
            q=bpy.data.objects.new('m',me);bpy.context.scene.collection.objects.link(q);new.append(q)
        for o in ms:bpy.data.objects.remove(o)
        bpy.ops.object.select_all(action='DESELECT')
        for q in new:q.select_set(True)
        bpy.context.view_layer.objects.active=new[0]
        if len(new)>1:bpy.ops.object.join()
        o=bpy.context.object;me=o.data
        # normalise: blender z up -> size
        co=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3);lo,hi=co.min(0),co.max(0);d=hi-lo
        s=size/{'h':d[2],'w':max(d[0],d[1]),'m':max(d)}[ax]
        me.transform(Matrix.Scale(s,4)@Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2])))
        import math
        if yaw:me.transform(Matrix.Rotation(math.radians(yaw),4,'Z'))
        me.calc_loop_triangles();nt=len(me.loop_triangles)
        if nt>mt:
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0002);bpy.ops.object.mode_set(mode='OBJECT')
            m=o.modifiers.new('d','DECIMATE');m.ratio=mt/nt;bpy.ops.object.modifier_apply(modifier='d')
        mats=[m for m in me.materials if m]
        used={p.material_index for p in me.polygons};mats=[me.materials[i] for i in used if i<len(me.materials) and me.materials[i]]
        uv=np.empty(len(me.loops)*2,'f')
        if me.uv_layers:me.uv_layers[0].data.foreach_get('uv',uv)
        rough,metal=.8,0.;bs=[]
        for m in mats:
            b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None);bs.append(b)
        b0=bs[0] if bs else None;nimg=None
        if b0:
            ri,mi=tex(b0.inputs['Roughness']),tex(b0.inputs['Metallic'])
            rough=float(px(ri,32)[...,1].mean()) if ri else b0.inputs['Roughness'].default_value
            metal=float(px(mi,32)[...,2].mean()) if mi else b0.inputs['Metallic'].default_value
        single=len(mats)==1 and b0 and tex(b0.inputs['Base Color']) and uv.min()>-.02 and uv.max()<1.02
        if single:
            c=px(tex(b0.inputs['Base Color']),ts);nimg=tex(b0.inputs['Normal'])
        else:
            for b in bs:
                if b:
                    for i in('Metallic','Transmission Weight','Alpha'):
                        for l in list(b.inputs[i].links):b.id_data.links.remove(l)
                        b.inputs[i].default_value=1. if i=='Alpha' else 0.
            img=bpy.data.images.new('bk',ts,ts)
            nl=me.uv_layers.new(name='BK');me.uv_layers.active=nl
            bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004);bpy.ops.object.mode_set(mode='OBJECT')
            me.uv_layers[0].active_render=True
            for m in me.materials:
                if not m:continue
                n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;m.node_tree.nodes.active=n
            sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=4;sc.render.bake.margin=6
            bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
            bpy.ops.object.bake(type='DIFFUSE',pass_filter={'COLOR'},uv_layer='BK')
            c=np.empty(ts*ts*4,'f');img.pixels.foreach_get(c);c=c.reshape(ts,ts,4)
            me.uv_layers['BK'].data.foreach_get('uv',uv)
        save(c,f'{W}/props/{nm}_c.png')
        n=px(nimg,ts//2) if nimg else np.tile(np.array([.5,.5,1,1],'f'),(ts//2,ts//2,1));save(n,f'{W}/props/{nm}_n.png')
        me.calc_loop_triangles();T=len(me.loop_triangles);li=np.empty(T*3,'i');me.loop_triangles.foreach_get('loops',li)
        vi=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
        no=np.empty(len(me.loops)*3,'f');me.corner_normals.foreach_get('vector',no);no=no.reshape(-1,3)
        A=np.concatenate([co[vi],no,uv.reshape(-1,2)],1)[li].round(5);U,ix=np.unique(A,axis=0,return_inverse=True)
        pos=U[:,[0,2,1]]*[1,1,-1];nor=U[:,[3,5,4]]*[1,1,-1]
        np.savez(f'{W}/props/{nm}.npz',pos=pos.astype('f'),nor=nor.astype('f'),uv=U[:,6:8].astype('f'),idx=ix.reshape(-1).astype('u4'),rm=np.array([rough,metal],'f'),ts=ts)
        print('OK',nm,'tris',T,'verts',len(U),'bake' if not single else 'tex','r%.2f m%.2f'%(rough,metal),np.round(pos.max(0)-pos.min(0),2),flush=True)
    except Exception as e:
        print('FAIL',nm,repr(e)[:200],flush=True)
