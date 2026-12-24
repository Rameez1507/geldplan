// Greifen, Tragen, Werfen: lose Gegenstaende mit einfacher Physik, Laternen, Scherben, Tueren von Hand
import {T,G,V3,clamp,rnd,damp,emit,on} from './core.js';
import {dynMesh,dropDyn,glowSprite,point,patch} from './gfx.js';
import {N,collide,floorY,roomAt,los,lvOf,LV} from './nav.js';
import {W} from './world.js';
import {P,interact,removeInteract,rumble,mainHand,offHand,has} from './player.js';
import {Y,stun,voice} from './yaga.js';
import {sfx} from './audio.js';
import {A} from './assets.js';
import {message} from './ui.js';
export const LO=[];
const H2=Math.PI/2;
// name, hart (Lautstaerke), Glas, schwer, Haltung
const KIND={lantern:{n:'Laterne',l:.8,lamp:1,hold:[0,0,0],at:[0,-.17,-.05]},kero:{n:'Petroleumlampe',l:.9,lamp:1,at:[0,.02,-.13]},claypot:{n:'Tontopf',l:1.1,br:1},claypot2:{n:'Krug',l:1.1,br:1},jar:{n:'Einmachglas',l:1.2,br:1},formalin:{n:'Glas',l:1.2,br:1},
  book:{n:'Buch',l:.5},candlestick:{n:'Kerzenständer',l:1,hv:1},skull:{n:'Schädel',l:.8,hv:1},voodoo:{n:'Strohpuppe',l:.2},butcher:{n:'Hackbeil',l:1.1,hv:1,hold:[0,H2,0],at:[0,.02,-.12]},knife:{n:'Messer',l:.8,hold:[0,H2,0],at:[0,.02,-.09]},axe:{n:'Beil',l:1.2,hv:1,hold:[H2,-H2,0],at:[0,.02,-.2]},mortar:{n:'Mörser',l:1.2,hv:1},teapot:{n:'Teekanne',l:1.1,hv:1},doll:{n:'Alte Puppe',l:.3},bottle:{n:'Flasche',l:1.2,br:1},
  chair:{n:'Stuhl',l:1.2,hv:1,big:1},stump:{n:'Hackklotz',l:1.2,hv:1,big:1},tv:{n:'Fernseher',l:1.3,hv:1,big:1},basket:{n:'Korb',l:.5},tomb:{n:'Grabkreuz',l:1.2,hv:1,big:1},broom:{n:'Besen',l:.6},shovel:{n:'Schaufel',l:1.2,hv:1},pitchfork:{n:'Mistgabel',l:1.2,hv:1},papers:{n:'Papiere',l:.05},ussr:{n:'Fahne',l:.1},mush:{n:'Pilze',l:.05},mirror:{n:'Spiegel',l:1.2,br:1},frame:{n:'Ahnenbild',l:.9,br:1},samovar:{n:'Samowar',l:1.4,hv:1},sewing:{n:'Nähmaschine',l:1.3,hv:1}};
const SEAT={chair:.47,rocking:.46,sofa:.45,bedmetal:.52,bedwood:.5,bedbig:.55,bath:.45,cage:.1,well:.8,coatrack:0,spinwheel:.2};
const LIST=[ // Modell, Raum, x, Hoehe, z, Drehung
 ['lantern','bed',2.9,.5,1.35,.4,{on:1}],['book','bed',3.7,0,3.9,1],['jar','bed',4.55,0,2.5,0],
 ['doll','corr1',2.4,0,5.35,2.6],['claypot2','corr1',13.4,0,6.5,0],['skull','bath',8.3,0,7.2,2],['jar','bath',6.4,0,10.55,0],['formalin','bath',5.4,0,8.9,0,{eyes:1}],
 ['book','study',3.35,.5,9,.3],['candlestick','study',2.35,.85,9.0,0],['teapot','study',.45,0,7.9,1],
 ['voodoo','yaga',8.4,.6,1.9,.5,{fig:1}],['knife','yaga',6.35,0,3.3,.8],['claypot','yaga',9.6,0,.4,0],['doll','kids',11.7,0,1.7,.6],['skull','kids',13.55,0,4.75,2.4],['book','kids',10.4,0,2.6,.7],
 ['claypot2','kitchen',2.45,.85,3.65,0],['knife','kitchen',3.1,.85,2.35,.7],['jar','kitchen',2.4,.85,2.25,0],['formalin','kitchen',2.2,.5,3.8,0,{eyes:1}],['butcher','kitchen',4.6,0,3.9,2],['lantern','kitchen',.45,0,3.55,0],
 ['mortar','gorn',5.35,0,3.3,0],['claypot','gorn',9.55,0,3.4,1],['candlestick','gorn',8.15,.8,3.0,0],['formalin','gorn',8.25,.8,4.5,0,{eyes:1}],
 ['jar','pantry',13.4,.9,1.7,0],['skull','pantry',13.4,.9,.7,-1.4],['claypot','pantry',11.9,0,4.6,0],['bottle','pantry',12.95,.62,4.55,0],
 ['teapot','spin',4.6,0,10,.4],['jar','spin',.4,0,6.98,0],['book','spin',1.6,0,10.6,.2],['axe','seni',5.65,.9,10.4,.7],['claypot2','seni',9.6,0,7.2,0],['lantern','corr0',.55,0,6.5,.3],
 ['jar','cell1',4.4,.9,.7,0],['claypot','cell1',1.65,.62,4.45,0],['lantern','corrC',.75,.9,5.9,0],['bottle','cell2',5.65,.9,.8,0],['mortar','cell2',6.6,0,4.6,0],['claypot2','cell3',12.1,0,.4,0],
 ['lantern','attic',8.6,0,8.8,0],['claypot','attic',.8,.9,4,0],['doll','attic',3.4,0,8.9,2],
 ['jar','banya',-6.2,.9,15.45,0],['claypot2','parilka',-9.4,.9,18.4,0],['axe','shed',21.4,.9,17.3,1],['lantern','yard',4.9,.9,11.9,0,{on:1}],['claypot','yard',16.2,.62,14.6,0]];
const v=V3(),v2=V3(),v3=V3(),q=new T.Quaternion(),q2=new T.Quaternion(),e=new T.Euler(),UP=V3(0,1,0);
let shards,sh=[],glint=[];
export function initGrab(scene){
  const g=new T.TetrahedronGeometry(.02).scale(1,.25,1.5);const m=patch(new T.MeshStandardMaterial({color:0x8a8f86,roughness:.25}),'SKIN',{uAmb:shU});shards=new T.InstancedMesh(g,m,72);shards.count=0;shards.frustumCulled=false;scene.add(shards);
  for(let i=0;i<6;i++){const s=glowSprite(0xfff0c8,.09,0);s.visible=false;scene.add(s);glint.push(s)}
  on('hide',()=>{for(const h of[P.hands.left,P.hands.right])if(h.hold?.lamp&&h.hold.on)lamp(h.hold,false)});
  on('caught',()=>{for(const h of[P.hands.left,P.hands.right]){if(h.hold)release(h,V3());h.drag=null}});
}
const shU={value:new T.Color(.05,.05,.05)};
/** Stuetzhoehe unter einem Punkt; Moebel oder Boden */
function support(x,z,y){let s=floorY(x,z,y);for(const p of N.props){if(Math.abs(x-p.x)>p.rad||Math.abs(z-p.z)>p.rad)continue;const dx=x-p.x,dz=z-p.z,u=p.c*dx-p.s*dz,w=p.s*dx+p.c*dz;if(u<p.ax||u>p.bx||w<p.az||w>p.bz)continue;const t=p.y+(SEAT[p.m]??p.h);if(t<=y+.13&&t>s)s=t}return s}
const ext=b=>{const m=v3.set(0,1,0).applyQuaternion(q2.copy(b.g.quaternion).invert());return Math.abs(m.x)*b.h.x+Math.abs(m.y)*b.h.y+Math.abs(m.z)*b.h.z};
export function addLoose(k,room,x,y,z,yaw=0,o={}){
  const m=dynMesh(k,room),bb=m.geometry.boundingBox,c=bb.getCenter(V3()),g=new T.Group();m.position.copy(c).negate();g.add(m);
  const b={k,...(KIND[k]||{n:'Gegenstand',l:.7}),...o,g,m,h:bb.getSize(V3()).multiplyScalar(.5),v:V3(),w:V3(),pos:g.position,rest:true,hold:null,room};b.r=Math.max(.03,Math.min(b.h.x,b.h.z));
  if(k==='bottle'||k==='jar'||k==='formalin')m.userData.bright=1.25;g.quaternion.setFromAxisAngle(UP,yaw);if(k==='axe'||k==='book'&&0)g.quaternion.multiply(q.setFromAxisAngle(UP,0));
  const fy=room==='yard'?0:A.level.rooms[room][4];g.position.set(x,support(x,z,fy+y+.02)+b.h.y,z);W.rooms[room].add(g);if(b.lamp)b.oil=230;
  if(o.at){const p=o.at;m.scale.setScalar(p.sc);m.position.multiplyScalar(p.sc);b.h.multiplyScalar(p.sc);g.quaternion.setFromAxisAngle(UP,p.yaw);g.position.copy(c.multiplyScalar(p.sc)).applyMatrix4(p.mx);b.r=Math.max(.03,Math.min(b.h.x,b.h.z))}if(b.nm===undefined)delete b.nm;
  if(b.lamp){b.gl=glowSprite(0xffa850,.3,0);b.gl.position.y=-b.h.y*.25;g.add(b.gl);b.on=!!o.on;m.userData.bright=1}
  b.i=interact({pos:b.pos,r:Math.max(.13,Math.max(b.h.x,b.h.y,b.h.z)*.9),room,loose:b,label:()=>(b.nm||b.n)+(G.vr?' greifen':' nehmen'),use:h=>grab(b,h),on:()=>!b.hold});
  LO.push(b);return b;
}
export function dropLoose(b){for(const h of[P.hands.left,P.hands.right])if(h.hold===b)h.hold=null;if(b.np)free(b);b.g.removeFromParent();dropDyn(b.m);removeInteract(b.i);const i=LO.indexOf(b);if(i>=0)LO.splice(i,1)}
export function resetLoose(){for(const b of LO.slice())dropLoose(b);for(const h of[P.hands.left,P.hands.right]){h.hold=null;h.drag=null}sh.length=0;for(const l of LIST)addLoose(...l)}
export function lamp(b,on,quiet){if(on&&!quiet){if(b.oil<=0)return message('Kein Öl mehr.',1.6);if(!has('matches'))return message('Ohne Streichhölzer geht sie nicht an.',2)}b.on=on;sfx(on?'match':'whoosh',b.pos.clone(),{v:on?.5:.25,r:on?1:1.8})}
export function grab(b,h){
  if(h.hold)return;if(b.np){const i=N.props.indexOf(b.np);if(i>=0)N.props.splice(i,1);b.np=null}b.hold=h;h.hold=b;b.rest=false;b.t=0;h.g.updateMatrixWorld(true);
  // Nah genug: genau so halten, wie die Hand zugreift. Sonst fliegt es in die Hand.
  q.setFromRotationMatrix(h.g.matrixWorld).invert();b.fq=q.clone().multiply(b.g.quaternion);b.fp=b.pos.clone().applyMatrix4(v3m.copy(h.g.matrixWorld).invert());const near=G.vr&&b.fp.length()<.17+b.r;
  if(near){b.tq=b.fq.clone();b.tp=b.fp.clone()}else{b.tq=new T.Quaternion().setFromEuler(new T.Euler(...(KIND[b.k].hold||[0,0,0]),'YXZ'));b.tp=V3(...(b.at||[0,.02,-.05-b.r]))}
  b.hs=[];sfx('click',b.pos.clone(),{v:.35,r:.7});rumble(h.s,.5,45);emit('grab',b);
}
const v3m=new T.Matrix4();
export function release(h,vel){const b=h.hold;if(!b)return;h.hold=null;b.hold=null;b.v.copy(vel);b.w.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).multiplyScalar(vel.length()*1.3);b.rest=false;b.air=0;b.by=vel.length()>2.2;
  if(!los(G.head,b.pos)||b.pos.distanceTo(G.head)>1.4)b.pos.lerp(v.copy(G.head).setY(Math.min(G.head.y,b.pos.y)),.65)}
/** Bildschirm: Wurf in Blickrichtung, sanft=ablegen */
export function toss(h,soft){const b=h.hold;if(!b)return;v2.set(0,soft?-.05:.17,-1).applyQuaternion(G.headQ).multiplyScalar(soft?.9:b.hv?8:9.5);if(!soft){sfx('whoosh',G.head.clone(),{v:.4,r:1.2});P.swing=1}release(h,v2)}
function shatter(b,sp){
  sfx('glass',b.pos.clone(),{v:clamp(.5+sp*.08,0,1.1),r:b.k.startsWith('clay')?.62:rnd(.95,1.15),ref:3});emit('noise',{p:b.pos.clone(),r:14,k:'glas'});
  for(let i=0;i<13;i++){if(sh.length>=72)sh.shift();sh.push({p:b.pos.clone().add(V3(rnd(-.04,.04),rnd(-.05,.05),rnd(-.04,.04))),v:V3(rnd(-1.6,1.6),rnd(.3,2.4),rnd(-1.6,1.6)),q:new T.Quaternion().setFromEuler(e.set(rnd(6),rnd(6),rnd(6))),s:rnd(.6,1.9),d:0,room:b.room})}
  emit('broken',b);dropLoose(b)}
let hitT=0;
function body(b,dt){
  const n=Math.max(1,Math.ceil(b.v.length()*dt/.06));dt/=n;b.air=(b.air||0)+dt*n;
  for(let i=0;i<n;i++){
    b.v.y-=9.8*dt;const p=b.pos,ox=p.x,oz=p.z;p.addScaledVector(b.v,dt);const sp=b.v.length();
    if(b.w.lengthSq()>.001)b.g.quaternion.premultiply(q.setFromAxisAngle(v.copy(b.w).normalize(),b.w.length()*dt)).normalize();
    const hy=ext(b),fl=floorY(p.x,p.z,p.y-hy+.1);let hit=0;
    v2.copy(p);if(collide(v2,fl,Math.min(.1,b.r),false)){const nx=v2.x-p.x,nz=v2.z-p.z,l=Math.hypot(nx,nz)||1,d=b.v.x*nx/l+b.v.z*nz/l;p.x=v2.x;p.z=v2.z;if(d<0){hit=Math.max(hit,-d);b.v.x-=1.35*d*nx/l;b.v.z-=1.35*d*nz/l}}
    for(const o of N.props){if(Math.abs(p.x-o.x)>o.rad||Math.abs(p.z-o.z)>o.rad)continue;const top=o.y+(SEAT[o.m]??o.h);if(p.y-hy>top-.13||p.y+hy<o.y)continue;const dx=p.x-o.x,dz=p.z-o.z,u=o.c*dx-o.s*dz,w=o.s*dx+o.c*dz;if(u<o.ax||u>o.bx||w<o.az||w>o.bz)continue;p.x=ox;p.z=oz;hit=Math.max(hit,Math.hypot(b.v.x,b.v.z));b.v.x*=-.3;b.v.z*=-.3}
    const rm=roomAt(p.x,p.z,p.y);if(rm!=='yard'&&rm!=='stair'){const c=A.level.rooms[rm],t=c[4]+c[5]-hy;if(p.y>t){p.y=t;if(b.v.y>0){hit=Math.max(hit,b.v.y);b.v.y*=-.3}}}
    const s=support(p.x,p.z,p.y-hy+.05)+hy;if(p.y<s){p.y=s;if(b.v.y<0){hit=Math.max(hit,-b.v.y);b.v.y*=-.28;if(b.v.y<.45)b.v.y=0;b.v.x*=.62;b.v.z*=.62;b.w.multiplyScalar(.55)}}
    // Treffer gegen sie
    if(Y.on&&sp>3.2&&b.by&&Math.hypot(p.x-Y.pos.x,p.z-Y.pos.z)<.42&&p.y>Y.pos.y&&p.y<Y.pos.y+1.95&&!['stun','catch','scene','trapped'].includes(Y.state)){b.v.multiplyScalar(-.2);b.by=false;hit=sp;emit('hither',b);if((b.hv||b.br)&&G.t-hitT>16){hitT=G.t;stun(b.hv?2.6:1.7,false)}else{Y.see=1;voice('hear',true)}}
    if(hit>1.1){if(b.br&&hit>3.4){shatter(b,hit);return}if(b.lamp&&hit>4&&b.on)lamp(b,false);if(G.t-(b.st||0)>.12){b.st=G.t;const k=clamp(hit/6);const s0=b.k==='voodoo'||b.k==='doll'||b.k==='book'?'thump1':b.k==='skull'||b.br?'knock':'clatter';sfx(s0,p.clone(),{v:.2+k*.8,r:rnd(.9,1.25),ref:2});if(b.air>.15)emit('noise',{p:p.clone(),r:clamp(hit*1.9*b.l,.8,13),k:'wurf'});emit('landed',b)}}
  }
  // Zur Ruhe kommen: auf die naechste Seite kippen
  if(b.v.lengthSq()<.09){v.set(0,1,0).applyQuaternion(q.copy(b.g.quaternion).invert());const[hx,hy,hz]=[b.h.x,b.h.y,b.h.z],mx=Math.max(hx,hy,hz),F=h=>h===mx&&mx>3.2*(hx+hy+hz-mx-Math.min(hx,hy,hz)+.0001)||h===mx&&Math.min(hx,hy,hz)<mx*.13?.02:1,a=Math.abs(v.x)*F(hx),c=Math.abs(v.y)*F(hy),d=Math.abs(v.z)*F(hz);v2.set(a>c&&a>d?Math.sign(v.x):0,c>=a&&c>=d?Math.sign(v.y):0,d>c&&d>=a?Math.sign(v.z):0).applyQuaternion(b.g.quaternion);q.setFromUnitVectors(v2,UP);const an=2*Math.acos(clamp(Math.abs(q.w),0,1));if(an<.02){b.w.set(0,0,0);if(++b.sl>4){b.rest=true;b.by=false;b.v.set(0,0,0);b.pos.y=support(b.pos.x,b.pos.z,b.pos.y-ext(b)+.05)+ext(b);settle(b)}}else{b.g.quaternion.premultiply(q2.identity().slerp(q,Math.min(1,dt*n*9)));b.w.multiplyScalar(.6);b.sl=0}}else b.sl=0;
}
/** Grosses wird nach dem Abstellen wieder zum Hindernis */
function settle(b){if(!b.big||b.np)return;const e=b.g.quaternion,ax=k=>{v.set(k===0?1:0,0,k===2?1:0).applyQuaternion(q2.copy(e).invert());return Math.abs(v.x)*b.h.x+Math.abs(v.y)*b.h.y+Math.abs(v.z)*b.h.z},hx=ax(0),hz=ax(2),hy=ext(b);v.set(0,1,0).applyQuaternion(e);const up=v.y>.9;
  b.np={m:up?b.k:'lose',r:b.room,x:b.pos.x,z:b.pos.z,y:b.pos.y-hy,h:hy*2,c:1,s:0,ax:-hx,bx:hx,az:-hz,bz:hz,rad:Math.hypot(hx,hz)};N.props.push(b.np)}
const free=b=>{if(b.np){const i=N.props.indexOf(b.np);if(i>=0)N.props.splice(i,1);b.np=null}b.rest=false;b.sl=0;b.air=0};
/** Umliegendes verliert den Halt */
export function wake(p,r){for(const b of LO)if(!b.hold&&b.rest&&Math.hypot(b.pos.x-p.x,b.pos.z-p.z)<r&&b.pos.y>p.y+.15&&b.pos.y<p.y+2)free(b)}
/** Steht etwas Schweres vor der Tuer? */
W.barred=d=>LO.find(b=>b.big&&b.rest&&Math.abs(b.pos.y-d.pos.y)<1.3&&Math.hypot(b.pos.x-d.pos.x,b.pos.z-d.pos.z)<.85);
export function shove(b,from,k=2.4){free(b);v.copy(b.pos).sub(from).setY(0).normalize();b.v.set(v.x*k,1.1,v.z*k);b.w.set(rnd(-3,3),rnd(-2,2),rnd(-3,3));sfx('clatter',b.pos.clone(),{v:.9,ref:2.5})}
W.shove=shove;
const WARM=new T.Color(1,.56,.22);
function setRoom(b){const r=roomAt(b.pos.x,b.pos.z,b.pos.y);if(r!==b.room){b.room=r;b.i.room=r;b.m.userData.room=r;W.rooms[r].add(b.g)}}
// --- Tuer mit der Hand ziehen
export function dragDoor(d,h){h.drag={d,off:null,ac:0,t:G.t,o:d.open};rumble(h.s,.4,40)}
function drag(h,dt){
  const g=h.drag,d=g.d;h.g.getWorldPosition(v);if(!h.grab||d.locked||v.distanceTo(d.pos)>1.7){h.drag=null;if(!d.locked&&G.t-g.t<.4&&Math.abs(d.open-g.o)<.05){const o=g.o>.3?0:1;if(o)d.open=0;d.to=o?0:d.to;d.set(o,P.pos,P.low?.45:1.1,P.low?.4:1);emit('noise',{p:d.pos.clone(),r:P.low?1.5:4,k:'tuer'})}else if(d.open<.07){d.open=Math.max(d.open,.012);d.to=0;d.spd=.7}else if(d.open>.9)d.to=1;return}
  v.sub(d.g.position);const s=Math.sin(d.g.rotation.y),c=Math.cos(d.g.rotation.y),lx=v.x*c-v.z*s,lz=v.x*s+v.z*c,a=Math.atan2(-lz,lx),cur=d.p.rotation.y;if(g.off===null)g.off=cur-a;
  let t=clamp(Math.atan2(Math.sin(a+g.off),Math.cos(a+g.off)),-1.78,1.78);if(d.open<.02&&Math.abs(t)>.02)d.dir=Math.sign(t);if(t*d.dir<0)t=0;const k=Math.abs(t)/1.78,o=1-Math.sqrt(1-k),was=d.open;d.open=d.to=damp(d.open,o,16,dt);const w=Math.abs(d.open-was)/dt;g.ac+=Math.abs(d.open-was);
  if(g.ac>.1){g.ac=0;const f=clamp(w/1.4);rumble(h.s,.15+f*.3,30);if(G.t-(g.st||0)>.5){g.st=G.t;sfx(f>.5?'door_open2':'floorwalk3',d.pos,{v:.12+f*.6,r:rnd(.75,.95)});emit('noise',{p:d.pos.clone(),r:.8+f*4.5,k:'tuer'})}}
}
let gt=0;
export function tickGrab(dt){
  for(const h of[mainHand(),offHand()]){
    if(h.drag)drag(h,dt);const b=h.hold;if(!b)continue;
    if(!h.on){release(h,V3());continue}
    b.t+=dt;const k=Math.min(1,b.t/.16);v.copy(b.fp).lerp(b.tp,k);q.copy(b.fq).slerp(b.tq,k);h.g.updateMatrixWorld(true);v.applyMatrix4(h.g.matrixWorld);if(b.big&&k===1)b.pos.lerp(v,1-Math.exp(-9*dt));else b.pos.copy(v);b.g.quaternion.setFromRotationMatrix(h.g.matrixWorld).multiply(q);
    if(b.k==='lantern'&&k===1&&b.tp.y<0){b.g.quaternion.setFromEuler(e.set(Math.sin(G.t*2.3)*.06,G.vr?G.headYaw:P.yaw,Math.sin(G.t*1.9)*.07));v.set(0,-.02,-.04).applyMatrix4(h.g.matrixWorld);b.pos.set(v.x,v.y-b.h.y*.86,v.z)} // haengt am Henkel
    b.hs.push([b.pos.x,b.pos.y,b.pos.z,dt]);if(b.hs.length>6)b.hs.shift();setRoom(b);
    if(G.vr&&!h.grab){const a=b.hs[0],n=b.hs.length;let t=0;for(let i=1;i<n;i++)t+=b.hs[i][3];v2.set(0,0,0);if(t>0)v2.set(b.pos.x-a[0],b.pos.y-a[1],b.pos.z-a[2]).divideScalar(t).multiplyScalar(1.35);if(v2.length()>13)v2.setLength(13);release(h,v2)}
  }
  let best=null,bs=1e9;
  for(const b of LO.slice()){if(b.lamp&&b.on&&(b.oil-=dt)<=0){b.oil=0;lamp(b,false);if(b.pos.distanceTo(G.head)<4)message('Die Laterne ist leergebrannt.',2)}
    if(b.np&&Y.on&&Y.speed>0&&Math.abs(Y.pos.y-b.np.y)<.6&&Math.hypot(Y.pos.x-b.pos.x,Y.pos.z-b.pos.z)<b.np.rad*.8+.2&&Y.path&&!(Y.doorT>0))shove(b,Y.pos,1.9);if(!b.hold&&!b.rest){body(b,dt);if(LO.includes(b))setRoom(b)}
    {const D=b.pos.distanceTo(G.head);b.m.castShadow=!!b.hold||!b.rest||D<2.6;b.g.visible=D<(b.lamp?14:7.5)}
    if(b.lamp){const f=b.on?.85+.1*Math.sin(G.t*11+b.h.x*50)+.06*Math.sin(G.t*23):0;b.gl.material.opacity=f*.75;b.m.userData.bright=b.on?3:1;if(b.on){const d=b.hold?0:b.pos.distanceTo(G.head);if(d<bs&&d<10&&(b.hold||b.room===P.room||W.vis.has(b.room)&&los(G.head,b.pos))){bs=d;best=b}}}}
  P.lamp=best&&(best.hold||bs<2.5);if(!P.skullOn&&G.mode!=='forest'){if(best){v.copy(best.pos);v.y+=.1;point(1,v,6.2,WARM,(best.hold?1.5:1.15)*(.9+.07*Math.sin(G.t*11)+.05*Math.sin(G.t*27)));P.wasL=true}else if(P.wasL){P.wasL=false;point(1,null,1,WARM,0)}}
  // Scherben
  if(sh.length){let c=0;for(const s of sh){if(s.d<1){s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);const f=floorY(s.p.x,s.p.z,s.p.y)+.006;if(s.p.y<f){s.p.y=f;s.d=1}}if(!W.vis.has(s.room))continue;shards.setMatrixAt(c++,v3m.compose(s.p,s.q,v.setScalar(s.s)))}shards.count=c;shards.instanceMatrix.needsUpdate=true}else shards.count=0;
}
/** Schimmer auf wichtigen Dingen, damit man sie im Dunkeln findet */
export function tickGlint(items,dt){
  if((gt-=dt)<0){gt=.25;const c=[];for(const i of items){if(i.k==='page'&&G.diff===2)continue;const L=i.k==='flashlight',d=i.pos.distanceTo(G.head);if(d<(L?11:G.diff===2?1.6:G.diff?3.4:5)&&W.vis.has(i.room)&&(L||los(G.head,i.pos)))c.push([d,i])}c.sort((a,b)=>a[0]-b[0]);glint.forEach((s,k)=>{s.it=c[k]?.[1]})}
  glint.forEach((s,k)=>{const i=s.it;s.visible=!!i&&items.includes(i);if(!s.visible)return;const L=i.k==='flashlight';s.position.copy(i.pos);s.position.y+=.05;s.position.addScaledVector(v.copy(G.head).sub(i.pos).normalize(),.07);s.material.color.setHex(L?0xff3a20:0xffe9b8);s.scale.setScalar(L?.09:.11);s.material.opacity=L?(G.t%1.3<.35?.95:.12):Math.max(0,Math.sin(G.t*1.9+k*1.7))**6*.6+.05});
}
/** Poltergeist: etwas in der Naehe fliegt von allein los */
export function polter(){const c=LO.filter(b=>b.rest&&!b.lamp&&!b.fig&&!b.eyes&&b.k!=='skull'&&b.room===P.room&&b.pos.distanceTo(G.head)<5&&los(G.head,b.pos));if(!c.length)return false;const b=c[Math.random()*c.length|0];b.rest=false;b.air=0;b.sl=0;v.copy(G.head).sub(b.pos).setY(0).normalize();const s=Math.random()<.5?1:-1;b.v.set(v.x*1.2-v.z*s*2.6,rnd(2,3.2),v.z*1.2+v.x*s*2.6);b.w.set(rnd(-6,6),rnd(-6,6),rnd(-6,6));sfx('whisp2',b.pos.clone(),{v:.8});return true}
