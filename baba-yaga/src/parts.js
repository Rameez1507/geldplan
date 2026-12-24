// Alles anfassen: Einzelteile aus den verbackenen Raumnetzen loesen, Schranktueren, Schubladen, Deckel, Vorhaenge, Fenster
import {T,G,V3,clamp,damp,rnd,rng,emit,on,after} from './core.js';
import {A} from './assets.js';
import {M,litMesh,boxMesh,roomId} from './gfx.js';
import {N,roomAt} from './nav.js';
import {W} from './world.js';
import {P,interact,removeInteract,rumble,has} from './player.js';
import {sfx} from './audio.js';
import {message} from './ui.js';
import {LO,addLoose,grab,wake} from './grab.js';
import {Q,put,avail} from './story.js';
export const PT=[],FL=[];
const PI=Math.PI,v=V3(),v2=V3(),v3=V3(),q=new T.Quaternion(),m4=new T.Matrix4(),UP=V3(0,1,0);
const CARRY='candlestick candle doll mortar kero teapot samovar papers books books2 skull claypot claypot2 voodoo jar formalin frame mirror knife butcher axe ussr lantern broom shovel pitchfork basket chair stump tomb sewing tv mush'.split(' ');
const SKIP=['curtain','rug','cobweb']; // eigene Behandlung
const NAME={wardrobe:'Schranktür',buffet:'Schranktür',cupboard:'Schranktür',dresser:'Schranktür',nightstand:'Schublade',chest:'Truhe',chestsmall:'Koffer',sovbox:'Kiste',stove2:'Ofenklappe'};
// Bewegliche Teile je Modell: Art, x0,y0,x1,y1, Angel. in: Hohlraum dahinter
const FLAP={
  wardrobe:{f:[['d',-.5,.27,0,1.87,'l'],['d',0,.27,.5,1.87,'r']],in:[[-.49,.29,.49,1.85]]},
  buffet:{f:[['d',-0.61,0.1,-0.3,0.57,'l'],['d',-0.265,0.1,0.25,0.57,'l'],['d',0.3,0.1,0.61,0.57,'l'],['d',-0.55,1.28,-0.185,1.92,'l'],['d',0.185,1.28,0.55,1.92,'r'],['s',-0.61,0.6,-0.3,0.705],['s',-0.26,0.6,0.25,0.705],['s',0.29,0.6,0.61,0.705],['s',-0.545,1.09,-0.235,1.18],['s',-0.545,0.95,-0.235,1.045],['s',-0.545,0.805,-0.235,0.905],['s',0.235,1.09,0.545,1.18],['s',0.235,0.95,0.545,1.045],['s',0.235,0.805,0.545,0.905]],in:[[-0.598,0.112,-0.312,0.558],[-0.253,0.112,0.238,0.558],[0.312,0.112,0.598,0.558],[-0.538,1.292,-0.197,1.908],[0.197,1.292,0.538,1.908],[-0.598,0.612,-0.312,0.693],[-0.248,0.612,0.238,0.693],[0.302,0.612,0.598,0.693],[-0.533,1.102,-0.247,1.168],[-0.533,0.962,-0.247,1.033],[-0.533,0.817,-0.247,0.893],[0.247,1.102,0.533,1.168],[0.247,0.962,0.533,1.033],[0.247,0.817,0.533,0.893]]},
  cupboard:{f:[['d',-.46,.18,0,.67,'l'],['d',0,.18,.46,.67,'r']],in:[[-.45,.2,.45,.65]]},
  dresser:{f:[['d',-.46,.11,0,.66,'l'],['d',0,.11,.46,.66,'r'],['d',-.43,1.2,0,1.98,'l'],['d',0,1.2,.43,1.98,'r']],in:[[-.45,.13,.45,.64],[-.42,1.22,.42,1.96]]},
  nightstand:{f:[['s',-.21,.555,.21,.7],['s',-.21,.415,.21,.55],['d',-.21,.03,.21,.4,'r']],in:[[-.2,.56,.2,.69],[-.2,.42,.2,.54],[-.2,.04,.2,.39]]},
  chest:{f:[['l',-9,.585,9,9]],in:[[-.36,.16,.36,.57]]},
  chestsmall:{f:[['l',-9,.225,9,9]],in:[[-.24,.04,.12,.22]]},
  sovbox:{f:[['l',-9,.185,9,9]],in:[[-.4,.03,.4,.18]]},
  stove2:{f:[['d',-.2,.64,.12,.98,'l']],in:[[-.18,.66,.1,.96]]}};
// --- Netzabschnitt eines Teils
const zero=(g,i,n)=>{const a=g.index.array;const s=a.slice(i,i+n);a.fill(a[i],i,i+n);g.index.addUpdateRange(i,n);g.index.needsUpdate=true;return s};
const back=(g,i,s)=>{g.index.array.set(s,i);g.index.addUpdateRange(i,s.length);g.index.needsUpdate=true};
const geoOf=p=>A.geo['p_'+p.room];
/** Dreiecke des Teils in eigenen Koordinaten, mit gebackenem Licht. Ecke: 3 Ort, 3 Normale, 2 uv, 4 rm, 4 vl */
function tris(p){
  if(p.T)return p.T;const g=geoOf(p),a=g.attributes,ix=p.sv||g.index.array.slice(p.i,p.i+p.n),o=[],c=Math.cos(-p.yaw),s=Math.sin(-p.yaw);
  const L=[['uv',2],['rm',a.rm.itemSize],['vl',a.vl.itemSize]];
  for(let t=0;t<ix.length;t+=3){const T3=[];for(let k=0;k<3;k++){const i=ix[t+k],x=a.position.getX(i)-p.x,y=a.position.getY(i)-p.y,z=a.position.getZ(i)-p.z,nx=a.normal.getX(i),nz=a.normal.getZ(i),V=[x*c+z*s,y,-x*s+z*c,nx*c+nz*s,a.normal.getY(i),-nx*s+nz*c];for(const[n,w]of L)for(let j=0;j<4&&(j<w||n!=='uv');j++)V.push(j<w?a[n].getComponent(i,j):0);T3.push(V)}o.push(T3)}
  return p.T=o;
}
function build(list,room,off=[0,0,0]){
  const n=list.length*3,P0=new Float32Array(n*3),N0=new Float32Array(n*3),U=new Float32Array(n*2),R=new Float32Array(n*4),L=new Float32Array(n*4);let i=0;
  for(const t of list)for(const e of t){P0.set([e[0]-off[0],e[1]-off[1],e[2]-off[2]],i*3);N0.set(e.slice(3,6),i*3);U.set(e.slice(6,8),i*2);R.set(e.slice(8,12),i*4);L.set(e.slice(12,16),i*4);i++}
  const g=new T.BufferGeometry();for(const[k,b,s]of[['position',P0,3],['normal',N0,3],['uv',U,2],['rm',R,4],['vl',L,4]])g.setAttribute(k,new T.BufferAttribute(b,s));
  g.setAttribute('aRoom',new T.InstancedBufferAttribute(new Float32Array([roomId(room)]),1));g.computeBoundingSphere();const m=new T.Mesh(g,M.prop);m.castShadow=m.receiveShadow=true;return m;
}
/** Vielecke an einer Ebene teilen: Seite mit s*(e[ax]-c)>0 und der Rest */
function cut(list,ax,c,s){
  const A1=[],B1=[];
  for(const t of list){const d=t.map(e=>s*(e[ax]-c));if(d.every(x=>x>=-1e-6)){A1.push(t);continue}if(d.every(x=>x<=1e-6)){B1.push(t);continue}
    const a=[],b=[];for(let i=0;i<3;i++){const j=(i+1)%3,e=t[i],f=t[j];(d[i]>=0?a:b).push(e);if(d[i]>=0!==d[j]>=0){const k=d[i]/(d[i]-d[j]),m=e.map((x,q)=>x+(f[q]-x)*k);a.push(m);b.push(m)}}
    for(const[P1,O]of[[a,A1],[b,B1]])for(let i=1;i<P1.length-1;i++)O.push([P1[0],P1[i],P1[i+1]])}
  return[A1,B1];
}
function carve(list,box){let r=[],k=list;for(const[ax,c,s]of box){const[a,b]=cut(k,ax,c,s);r=r.concat(b);k=a}return[k,r]}
function frontZ(list,x0,y0,x1,y1){const h=[];let s=0;for(const t of list){const x=(t[0][0]+t[1][0]+t[2][0])/3,y=(t[0][1]+t[1][1]+t[2][1])/3,z=(t[0][2]+t[1][2]+t[2][2])/3;if(x<x0||x>x1||y<y0||y>y1||t[0][5]<.6)continue;const w=Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]));h.push([z,w]);s+=w}
  if(!h.length)return Math.max(...list.flat().map(e=>e[2]));h.sort((a,b)=>b[0]-a[0]);let c=0;for(const[z,w]of h)if((c+=w)>s*.2)return z;return h[0][0]}
/** Dunkles Inneres: Kaesten von innen gesehen, in einem Netz */
function hollow(L,room){const gs=L.map(([x0,y0,z0,x1,y1,z1])=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)),g=new T.BufferGeometry(),ix=[];for(const[k,w]of[['position',3],['normal',3],['uv',2]]){const o=new Float32Array(24*w*gs.length);gs.forEach((q,i)=>o.set(q.attributes[k].array,i*24*w));g.setAttribute(k,new T.BufferAttribute(o,w))}
  gs.forEach((q,i)=>{for(const j of q.index.array)ix.push(j+i*24)});g.setIndex(ix);return litMesh(g,{color:0x2a1b10,roughness:.95,side:T.BackSide},room,.8)}
// --- Klappen
/** kind d Tuer, s Schublade, l Deckel, c Vorhang, w Fenster */
function flap(p,par,o){
  const f={p,...o,open:0,to:0,pos:V3(),spd:1,drag:null,hp:null};f.i=interact({pos:f.pos,r:o.r||.13,room:p.room,flap:f,wall:1,label:()=>f.on&&!f.on()?null:f.name+(f.to>.3?' schließen':' öffnen'),use:()=>use(f)});FL.push(f);return f}
export function apply(f){const g=f.g,o=f.open;
  if(f.kind==='d')g.rotation.y=(f.left?-1:1)*o*1.95;else if(f.kind==='s')g.position.z=f.z0+o*.27;else if(f.kind==='l')g.rotation.x=-o*1.3;else if(f.kind==='c')g.scale.x=1.12-o*.8;else if(f.kind==='w')g.position.y=f.y0+o*f.H;
  g.updateMatrixWorld(true);f.pos.copy(f.h).applyMatrix4(g.matrixWorld);if(f.it?.m.parent)f.it.m.getWorldPosition(f.it.pos)}
const LOCKMSG='Da liegt noch etwas darauf.';
function blocked(f){if(f.kind!=='l')return false;const p=f.p,on=(o,r)=>Math.hypot(o.x-p.x,o.z-p.z)<r&&o.y>p.y+f.yh-.05&&o.y<p.y+f.yh+.8;return Q.items.some(i=>i!==f.it&&!f.loot2?.includes(i)&&on(i.pos,.5))||LO.some(b=>!b.hold&&on(b.pos,.5))}
function first(f){if(f.seen||f.kind==='c')return;f.seen=true;if(f.kind==='w'){emit('window',f);return}const k=f.loot;if(typeof k==='string'&&!k.startsWith('!')){
    const c=v.set(...f.c).applyMatrix4(f.p.g.matrixWorld);const it=put(k,[f.p.room,c.x,c.y,c.z],{id:'x_'+f.id,r:.16});if(it){f.it=it;it.i.on=()=>f.open>.35;it.i.r=.17;if(f.kind==='s'){it.m.position.y+=.005;f.g.updateMatrixWorld(true);const z=f.g.position.z;f.g.position.z=f.z0;f.g.updateMatrixWorld(true);f.g.attach(it.m);f.g.position.z=z}}}
  emit('opened',f,k)}
function use(f){
  if(f.on&&!f.on())return;if(blocked(f)){sfx('knock',f.pos,{v:.3,r:1.4});message(LOCKMSG,1.8);return}
  make(f);f.to=f.to>.3?0:1;f.spd=P.low?.5:1.3;snd(f,P.low?.35:.8);emit('noise',{p:P.pos.clone(),r:P.low?1:f.kind==='w'?6:2.6,k:'tuer'})}
function snd(f,k){const o=f.to>.3||f.drag;sfx(f.kind==='s'?'drawer':f.kind==='c'?'whoosh':f.kind==='w'?(o?'door_open3':'door_close'):f.kind==='l'?'door_open2':o?'door_open':'click',f.pos.clone(),{v:(f.kind==='c'?.18:.4)*k,r:f.kind==='c'?.7:f.kind==='l'?.8:rnd(1.25,1.5),ref:1.6})}
/** VR: Hand haelt das bewegliche Teil */
export function dragFlap(f,h){if(f.on&&!f.on())return;if(blocked(f)){sfx('knock',f.pos,{v:.3,r:1.4});message(LOCKMSG,1.8);return}make(f);h.fl=f;f.drag={h,a0:null,o0:f.open,t:0,ac:0};rumble(h.s,.35,40);snd(f,.4)}
const loc=(f,h)=>{h.g.getWorldPosition(v);return f.p.g.worldToLocal(v)};
function meas(f,l){return f.kind==='d'?Math.atan2(l.z-f.z0,(l.x-f.xh)*(f.left?1:-1))/1.95:f.kind==='s'?l.z/.27:f.kind==='l'?Math.atan2(l.y-f.yh,l.z-f.zh)/1.3:f.kind==='w'?l.y/f.H:-l.x*f.side/.62*-1}
export function tickDrag(h,dt){const f=h.fl;if(!f)return;const d=f.drag,l=loc(f,h);if(!d||!h.grab||!h.on||v2.setFromMatrixPosition(h.g.matrixWorld).distanceTo(f.pos)>1.1){h.fl=null;f.drag=null;if(d&&d.t<.38&&d.ac<.06){f.to=f.to>.3?0:1;f.spd=1.2;snd(f,.7)}else{f.to=f.open<.06?0:f.open;f.spd=1}return}
  d.t+=dt;const a=meas(f,l);if(d.a0===null)d.a0=a;const was=f.open;f.open=damp(f.open,clamp(d.o0+a-d.a0),18,dt);f.to=f.open;const w=Math.abs(f.open-was);d.ac+=w;f.ac=(f.ac||0)+w;if(f.open>.12)first(f);if(f.ac>.09){f.ac=0;rumble(h.s,.2,20);if(G.t-(f.st||0)>.35){f.st=G.t;sfx(f.kind==='s'?'drawer':f.kind==='c'?'whoosh':'floorwalk3',f.pos.clone(),{v:clamp(w/dt*.25,.05,.4),r:1.3});emit('noise',{p:P.pos.clone(),r:clamp(w/dt*2,.5,6),k:'tuer'})}}apply(f)}
/** Moebel aufschneiden: erst wenn es jemand anfasst */
function make(f){if(f.g&&f.g.children.length)return;f.p.open?.()}
function openable(p,spec){
  p.flaps=spec.f.map((s,n)=>{const[kind,x0,y0,x1,y1,hg]=s;const b=p.bb,f=flap(p,null,{kind,id:p.id+'_'+n,name:kind==='s'?'Schublade':p.k==='nightstand'?'Türchen':NAME[p.k],left:hg==='l',s,r:p.k==='buffet'&&kind==='s'?.08:.14});
    const X0=Math.max(x0,b.min.x),X1=Math.min(x1,b.max.x);f.h0=kind==='d'?[hg==='l'?X1-.06:X0+.06,p.k==='wardrobe'?1.08:(y0+y1)/2,b.max.z]:kind==='s'?[(X0+X1)/2,(y0+y1)/2,b.max.z]:[p.k==='chestsmall'?-.06:0,(y0+b.max.y)/2,b.max.z];f.yh=y0;f.pos.set(...f.h0).applyMatrix4(p.mx);return f});
  p.open=()=>{const Ts=tris(p),b=p.bb;p.sv=zero(geoOf(p),p.i,p.n);p.g=new T.Group();p.g.applyMatrix4(p.mx);W.rooms[p.room].add(p.g);let rest=Ts;
    const zs=[];p.flaps.forEach((f,n)=>{const[kind,x0,y0,x1,y1]=f.s;let off,leaf;
      if(kind==='l'){[leaf,rest]=carve(rest,[[1,y0,1]]);f.zh=b.min.z+.01;off=[0,y0,f.zh];f.h=V3(f.h0[0],f.h0[1]-y0,b.max.z-f.zh)}
      else{const z=frontZ(Ts,x0,y0,x1,y1);zs[n]=z;[leaf,rest]=carve(rest,[[2,z-.022,1],[0,x0,1],[0,x1,-1],[1,y0,1],[1,y1,-1]]);f.z0=z-.02;f.xh=kind==='s'?0:Math.max(b.min.x,Math.min(b.max.x,f.left?x0:x1));off=[f.xh,0,f.z0];f.h=V3(f.h0[0]-f.xh,f.h0[1],.05)}
      f.g=new T.Group();f.g.position.set(...off);const m=build(leaf,p.room,off);f.g.add(m);if(kind==='s'){const d=f.z0-b.min.z-.05;f.g.add(hollow([[x0+.02,y0+.012,-d,x1-.02,y1-.03,-.004]],p.room))}p.g.add(f.g)});
    const HB=[];spec.in.forEach((c,n)=>{const f=p.flaps[Math.min(n*(p.k==='dresser'?2:1),p.flaps.length-1)];if(p.k==='wardrobe')rest=carve(rest,[[2,f.z0-.3,1],[0,c[0],1],[0,c[2],-1],[1,c[1],1],[1,c[3],-1]])[1];const z1=f.kind==='l'?b.max.z-.05:(f.z0??0)-.004,z0=b.min.z+.035;if(z1-z0>.04)HB.push([c[0],c[1],z0,c[2],c[3]+(f.kind==='l'?.01:0),z1])});p.g.add(hollow(HB,p.room));p.g.add(build(rest,p.room));
    p.g.updateMatrixWorld(true);for(const f of p.flaps){const c=f.s,b1=p.bb;f.c=f.kind==='l'?[p.k==='chestsmall'?-.06:0,(spec.in[0][1])+.01,0]:f.kind==='s'?[0,c[2]+.018,(f.z0+b1.min.z)/2]:[(Math.max(c[1],b1.min.x)+Math.min(c[3],b1.max.x))/2,c[2]+.03,f.z0-.13];apply(f)}};
}
function curtain(p){
  p.flaps=[-1,1].map(s=>{const f=flap(p,null,{kind:'c',id:p.id+s,name:'Vorhang',side:s,r:.2});f.pos.set(s*.55,.75,.05).applyMatrix4(p.mx);return f});for(const f of p.flaps)f.i.label=()=>'Vorhang '+(f.to>.3?'zuziehen':'aufziehen');
  p.open=()=>{const Ts=tris(p);p.sv=zero(geoOf(p),p.i,p.n);p.g=new T.Group();p.g.applyMatrix4(p.mx);W.rooms[p.room].add(p.g);const[rod,cloth]=cut(Ts,1,1.6,1);p.g.add(build(rod,p.room));const[R,L]=cut(cloth,0,0,1);p.flaps.forEach(f=>{const e=f.side*.82,g=f.g=new T.Group();g.position.x=e;g.add(build(f.side>0?R:L,p.room,[e,0,0]));p.g.add(g);f.h=V3(-f.side*.27,.75,.05);f.open=.15;if(!f.touched)f.to=.15;f.touched=true;apply(f)})};
}
// --- Fenster: der Fluegel gleitet nach oben in die Wand
function windowOf(w,n){
  const[r,ax,ln,c,y,ww,h]=w;if(r==='stair')return;const R=A.level.rooms[r],mid=ax==='z'?(R[1]+R[3])/2:(R[0]+R[2])/2,s=mid>ln?1:-1;
  const p={k:'window',room:r,id:'win'+n,x:ax==='z'?c:ln,y,z:ax==='z'?ln:c,yaw:ax==='z'?(s>0?0:PI):(s>0?PI/2:-PI/2)};p.mx=new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,p.y,p.z);
  const f=flap(p,null,{kind:'w',id:p.id,name:'Fenster',r:.24,win:w});f.H=h*.72;f.y0=0;f.h=V3(0,.12,.06);f.pos.copy(f.h).applyMatrix4(p.mx);p.flaps=[f];
  p.open=()=>{const g=A.geo['s_'+r],a=g.attributes.position,ix=g.index.array;p.zs=[];for(let i=0;i<ix.length;i+=6){let ok=true;for(let k=0;k<6&&ok;k++){const j=ix[i+k],X=a.getX(j),Y=a.getY(j),Z=a.getZ(j),u=ax==='z'?X:Z,e=ax==='z'?Z:X;ok=Math.abs(e-ln)<.036&&Math.abs(u-c)<ww/2+.01&&Y>y-.01&&Y<y+h+.01}if(ok)p.zs.push([i,zero(g,i,6)])}
    p.g=new T.Group();p.g.applyMatrix4(p.mx);W.rooms[r].add(p.g);const x=ww/2,ym=h*.62;f.g=new T.Group();
    f.g.add(boxMesh([[-x+.025,h/2,0,.05,h,.06,11],[x-.025,h/2,0,.05,h,.06,11],[0,.025,0,ww,.05,.06,11],[0,h-.025,0,ww,.05,.06,11],[0,h/2,0,.05,h,.06,11],[0,ym,0,ww,.04,.06,11],[0,.055,.045,.16,.02,.03,11,0,0,0,0,1]],r));
    for(const G0 of[W.glassIn]){const i=n*6;p.gs=zero(G0.geometry,i,6);const m=new T.Mesh(new T.PlaneGeometry(ww,h).translate(0,h/2,0),W.glassIn.material);m.renderOrder=3;f.g.add(m)}
    p.g.add(f.g);const bars=[];for(let k=1;k<5;k++)bars.push([-x+k*ww/5,h/2,-.075,.018,h,.018,11,0,0,0,0,1]);p.g.add(boxMesh(bars,r));apply(f)};
}
// --- Rest: alles, was zu schwer ist, laesst sich packen und ruetteln
const HEAVY={heavy:1};
function shake(p,h){h.sh={p,o:null,t:0,ac:0};if(!p.g){tris(p);p.sv=zero(geoOf(p),p.i,p.n);p.g=new T.Group();p.g.applyMatrix4(p.mx);p.g.add(build(p.T,p.room));W.rooms[p.room].add(p.g)}p.base??=p.g.position.clone();p.sh=1;rumble(h.s,.4,40);sfx('thump1',v.setFromMatrixPosition(h.g.matrixWorld).clone(),{v:.2,r:1.4})}
export function tickShake(h,dt){const s=h.sh;if(!s)return;const p=s.p;v.setFromMatrixPosition(h.g.matrixWorld);if(!h.grab||!h.on){h.sh=null;p.sh=0;return}s.o??=v.clone();v.sub(s.o);const l=v.length(),mx=.022;if(l>mx)v.multiplyScalar(mx/l);v2.copy(p.base).add(v.setY(v.y*.15));s.ac+=p.g.position.distanceTo(v2);p.g.position.lerp(v2,1-Math.exp(-14*dt));p.g.rotation.z=(p.g.position.x-p.base.x)*.35;
  if(s.ac>.03){s.ac=0;rumble(h.s,.5,35);if(G.t-(p.st||0)>.3){p.st=G.t;sfx('floorwalk'+(Math.random()*8|0),p.g.position.clone().setY(p.y+.5),{v:.4,r:1.2});emit('noise',{p:P.pos.clone(),r:3.5,k:'laut'})}}}
export function calm(dt){for(const p of PT)if(p.base&&!p.sh&&p.g){p.g.position.lerp(p.base,1-Math.exp(-10*dt));p.g.rotation.z*=Math.exp(-10*dt);if(p.g.position.distanceTo(p.base)<.0004){p.g.position.copy(p.base);p.g.rotation.z=0;p.base=null;if(!p.flaps){p.g.removeFromParent();p.g=null;back(geoOf(p),p.i,p.sv);p.sv=null}}}}
/** Naechster Punkt auf dem Kasten eines Teils */
function near(p,o){v3.copy(o).applyMatrix4(p.inv);const b=p.bb;return Math.hypot(Math.max(b.min.x-v3.x,0,v3.x-b.max.x),Math.max(b.min.y-v3.y,0,v3.y-b.max.y),Math.max(b.min.z-v3.z,0,v3.z-b.max.z))}
function rayBox(p,o,d){v2.copy(o).applyMatrix4(p.inv);v3.copy(d).transformDirection(p.inv);let a=0,b=9;for(const k of['x','y','z']){const u=1/(v3[k]||1e-9),t0=(p.bb.min[k]-v2[k])*u,t1=(p.bb.max[k]-v2[k])*u;a=Math.max(a,Math.min(t0,t1));b=Math.min(b,Math.max(t0,t1))}return a<=b?a:9}
/** Teil in die Hand nehmen: aus dem Raumnetz loesen und als loser Gegenstand weiterfuehren */
function lift(p,h){
  if(p.gone)return;p.gone=true;p.sv=zero(geoOf(p),p.i,p.n);removeInteract(p.it);const o=N.props.find(x=>x.m===p.k&&Math.abs(x.x-p.x)<.02&&Math.abs(x.z-p.z)<.02&&Math.abs(x.y-p.y)<.05);if(o){o.off=true;p.np=o}
  const b=addLoose(p.k,p.room,p.x,0,p.z,p.yaw,{at:p,part:p,nm:p.nm});if(p.over){for(const m of p.over)if(m.parent)b.g.attach(m)}
  if(o){const top=p.y+p.bb.max.y;for(const i of Q.items)if(Math.hypot(i.pos.x-p.x,i.pos.z-p.z)<Math.max(p.bb.max.x,p.bb.max.z)&&i.pos.y>p.y+.2&&i.pos.y<top+.3){const dy=i.pos.y-p.y-.05;i.m.position.y-=dy;i.pos.y-=dy}wake(p,Math.max(p.bb.max.x,p.bb.max.z)+.15)}
  if(h)grab(b,h);emit('lifted',b);return b}
const TILT=.293; // das Buefett steht in seiner Datei schraeg
const NM={chair:'Stuhl',candle:'Kerze',samovar:'Samowar',papers:'Papiere',books:'Bücher',books2:'Bücher',frame:'Ahnenbild',mirror:'Spiegel',broom:'Besen',shovel:'Schaufel',pitchfork:'Mistgabel',basket:'Korb',stump:'Hackklotz',tomb:'Grabkreuz',sewing:'Nähmaschine',tv:'Fernseher',ussr:'Fahne',mush:'Pilze',kero:'Petroleumlampe'};
export async function initParts(){
  const J=await(await fetch('data/parts.json')).json();let n=0;
  for(const room in J)for(const[k,x,y,z,yaw,sc,i,ni]of J[room]){
    const src=A.geo['i_'+k].boundingBox,p={k,room,id:room+n++,x,y,z,yaw:yaw*PI/180+(k==='buffet'?TILT:0),sc,i,n:ni,nm:NM[k]};p.bb=new T.Box3(src.min.clone().multiplyScalar(sc),src.max.clone().multiplyScalar(sc));if(k==='buffet')p.bb.setFromPoints(tris(p).flat().map(e=>V3(e[0],e[1],e[2])));p.mx=new T.Matrix4().makeRotationY(p.yaw).setPosition(x,y,z);p.inv=p.mx.clone().invert();p.over=W.over?.[k+'@'+room]?.filter(m=>Math.hypot(m.userData.at[0]-x,m.userData.at[1]-z)<.1);PT.push(p);
    const c=p.bb.getCenter(V3()),s=p.bb.getSize(V3()).multiplyScalar(.5);
    if(k==='curtain'){curtain(p);continue}if(k==='rug')continue;
    if(CARRY.includes(k)&&!(k==='doll'&&sc>1.1&&0)){p.c=c.applyMatrix4(p.mx);continue}
    if(FLAP[k])openable(p,FLAP[k]);
    p.heavy=true;p.it=interact({pos:c.applyMatrix4(p.mx),r:.1,far:3,room,heavy:1,wall:1,hit:(o,d)=>{const a=near(p,o);if(G.vr&&a<.07)return .95;const t=rayBox(p,o,d);return t<(G.vr?.5:1.3)?1.3+t:1e9},label:()=>null,use:h=>{if(G.vr)shake(p,h);else{sfx('floorwalk'+(Math.random()*8|0),P.pos.clone(),{v:.4,r:1.2});P.swing=.5;emit('noise',{p:P.pos.clone(),r:3,k:'laut'})}}})}
  A.level.windows.forEach(windowOf);
  on('hide',id=>{const h=A.level.hides[id];for(const f of FL)if(f.p.k==='wardrobe'&&f.p.room===h[0]&&f.g){f.to=0;f.spd=2}});
}
/** Alles zurueck an seinen Platz (neues Spiel) */
export function resetParts(seed){
  for(const p of PT){if(p.gone||p.g){if(p.over)for(const m of p.over){if(m.userData.par){m.userData.par.add(m);m.position.set(0,0,0);m.quaternion.identity();m.scale.set(1,1,1)}}if(p.sv)back(geoOf(p),p.i,p.sv);p.sv=null}p.g?.removeFromParent();p.g=null;p.base=null;p.sh=0;p.gone=false;if(p.np){p.np.off=false;p.np=null}
    if(!p.heavy&&!p.flaps&&p.k!=='rug'){if(p.it)removeInteract(p.it);p.it=interact({pos:p.c,r:Math.max(.12,Math.min(.34,Math.max(p.bb.max.x-p.bb.min.x,p.bb.max.y-p.bb.min.y,p.bb.max.z-p.bb.min.z)*.5)),room:p.room,wall:1,loose:1,label:()=>(p.nm||NAMEOF(p.k))+(G.vr?' greifen':' nehmen'),use:h=>lift(p,h)})}}
  for(const f of FL){const p=f.p;if(p.k==='window'){if(p.zs){for(const[i,s]of p.zs)back(A.geo['s_'+p.room],i,s);back(W.glassIn.geometry,A.level.windows.indexOf(f.win)*6,p.gs);p.zs=null}p.g?.removeFromParent();p.g=null}f.g=null;f.open=f.to=0;f.seen=false;f.it=null;f.drag=null;f.loot=null;f.touched=false;if(f.h0)f.pos.set(...f.h0).applyMatrix4(p.mx)}
  for(const s of['left','right']){P.hands[s].fl=P.hands[s].sh=null}
  // Inhalt: das meiste ist leer, manches nuetzt, manches nicht
  const R=rng(seed+77),C=FL.filter(f=>'dsl'.includes(f.kind)&&f.p.room!=='yard'&&f.p.k!=='stove2').map(f=>[R(),f]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);['battery','battery','bottle','shell','bottle','battery'].forEach((k,i)=>{if(C[i]&&(k!=='bottle'||C[i].kind!=='s'))C[i].loot=k});['!ratte','!ratte','!spinne','!fluestern','!kichern','!spinne','!hand'].forEach((k,i)=>{if(C[i+6])C[i+6].loot=k});
  const w=C.find(f=>f.p.k==='wardrobe'&&f.p.room!=='bed'&&!f.loot);if(w)w.loot='!sie';
}
const NAMEOF=k=>({candlestick:'Kerzenständer',doll:'Alte Puppe',mortar:'Mörser',teapot:'Teekanne',skull:'Schädel',claypot:'Tontopf',claypot2:'Krug',voodoo:'Strohpuppe',jar:'Einmachglas',formalin:'Glas',knife:'Messer',butcher:'Hackbeil',axe:'Beil',lantern:'Laterne'})[k]||'Gegenstand';
export function tickParts(dt){
  for(const s of['left','right']){const h=P.hands[s];if(h.fl)tickDrag(h,dt);if(h.sh)tickShake(h,dt);if(G.vr)touch(h,dt)}
  for(const f of FL){if(!f.g){if(f.to===f.open)continue;make(f)}if(f.drag||f.open===f.to)continue;const s=dt*2.1*f.spd;f.open=Math.abs(f.to-f.open)<=s?f.to:f.open+Math.sign(f.to-f.open)*s;apply(f);if(f.open>.12&&f.to>.2)first(f);if(f.open===0&&f.kind!=='c')sfx('click',f.pos.clone(),{v:.35,r:.7})}
  calm(dt);let o=0;for(const f of FL)if(f.kind==='w'&&f.open>.1&&f.p.room===P.room)o=Math.max(o,f.open);W.draft=o;
}
/** Die Hand spuert Waende und Moebel */
function touch(h,dt){if(!h.on)return;v.setFromMatrixPosition(h.g.matrixWorld);let t=0;const r=A.level.rooms[P.room];if(r&&P.room!=='stair'){const a=.12;if(v.x<r[0]+a||v.x>r[2]-a||v.z<r[1]+a||v.z>r[3]-a)t=1}if(!t)for(const p of PT)if(p.heavy&&p.room===P.room&&Math.abs(p.x-v.x)<1.6&&Math.abs(p.z-v.z)<1.6&&near(p,v)<.01){t=2;break}
  if(t&&t!==h.tc){rumble(h.s,.22,22);if(G.t-(h.ts||0)>.5){h.ts=G.t;sfx('knock',v.clone(),{v:.07,r:1.8,ref:.6})}}h.tc=t}
