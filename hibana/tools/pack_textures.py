"""Laedt CC0-Materialien von Poly Haven (Spiegel auf Hugging Face) und packt sie fuers Spiel.
Je Material: *_c.jpg = Farbe, *_n.jpg = Normale in RG, Rauheit in B. Aufruf: python3 pack_textures.py <cache> <ziel>"""
import sys,os,subprocess,json
import numpy as np
from PIL import Image
SRC='https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k/resolve/main/'
# Name im Spiel: (Poly-Haven-Name, faerbbar)
M=dict(asphalt=('asphalt_02',0),pave=('concrete_pavers',0),sand=('coast_sand_01',0),grass=('leafy_grass',0),rock=('rock_face_03',0),lava=('dark_rock',0),
 forest=('forrest_ground_01',0),plaster=('white_plaster_02',1),brick=('red_brick_03',0),concrete=('concrete_wall_008',1),tiles=('interior_tiles',0),wood=('oak_veneer_01',0),
 parquet=('herringbone_parquet',0),marble=('marble_01',0),fabric=('hessian_230',1),metal=('box_profile_metal_sheet',1),bark=('palm_tree_bark',0),planks=('weathered_planks',0))
cache,out=sys.argv[1:3];os.makedirs(cache,exist_ok=True);os.makedirs(out,exist_ok=True)
idx={r['id']:r for r in map(json.loads,open(os.path.join(cache,'index.jsonl')))}
def get(p):
    f=os.path.join(cache,p.replace('/','__'))
    if not os.path.exists(f): subprocess.run(['curl','-sfL','--retry','3','-o',f,SRC+p],check=True)
    return Image.open(f).convert('RGB').resize((512,512),Image.LANCZOS)
for n,(s,tint) in M.items():
    t=idx[s]['textures'];c=np.asarray(get(t['baseColor'][0])).astype(float)
    if tint: g=c.mean(2,keepdims=True);c=c*.15+g*.85;c=np.clip(208+(c/c.mean((0,1),keepdims=True)*208-208)*(.3 if n=='plaster' else .6),0,255)
    Image.fromarray(c.astype('uint8')).save(f'{out}/{n}_c.jpg',quality=86)
    a=np.asarray(get(t['normalOpenGL'][0])).copy();a[...,2]=np.asarray(get(t['roughness'][0]))[...,0]
    Image.fromarray(a).save(f'{out}/{n}_n.jpg',quality=84,subsampling=0);print(n,s,c.mean((0,1)).astype(int),'rau',a[...,2].mean().round())
