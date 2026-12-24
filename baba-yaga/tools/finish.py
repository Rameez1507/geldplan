# python3 finish.py <workdir> -> data/manifest.json (Groessen fuer den Ladebalken) und data/credits.json
import os,sys,json,pickle,glob
H=os.path.dirname(os.path.abspath(__file__));B=H+'/..';S=sys.argv[1];sys.path.insert(0,H)
import props_list,re
D=[f for f in glob.glob(B+'/data/*') if not f.endswith(('manifest.json','credits.json'))];N=sorted(os.path.basename(f)[:-4] for f in glob.glob(B+'/snd/*.ogg'))
json.dump({'bytes':sum(map(os.path.getsize,D+glob.glob(B+'/snd/*.ogg'))),'snd':N},open(B+'/data/manifest.json','w'),separators=(',',':'))
M={m['u']:m for m in pickle.load(open(S+'/meta/all.pkl','rb'))};ids={v[0] for v in props_list.P.values()}
src=open(H+'/creatures.py').read();pre=re.findall(r"'([0-9a-f]{7})'",src)+['73ef58af341e46afba1da53366ed79cf','a2a64ad5132e41ae9a531fcd116230c0'];out=[];miss=[]
for i in sorted(ids|set(pre)):
    k=[u for u in M if u.startswith(i)]
    if not k:miss.append(i);continue
    m=M[k[0]];out.append([m['n'],m['by'],m['l'],m['url']])
s=json.load(open(S+'/snd_credits.json'));sn=sorted({(v['t'],v['by'],v['l'],f"https://freesound.org/s/{v['id']}/") for v in s.values()})
json.dump({'models':out,'sounds':sn},open(B+'/data/credits.json','w'),ensure_ascii=False,separators=(',',':'));print(len(out),'Modelle',len(sn),'Toene, fehlend:',miss,{x[2] for x in out})
