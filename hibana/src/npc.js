// Passanten, Beschaeftigte, Gegner und Polizei: Verhalten, Treffer, Tod, Zeugen, Fahndung
import {seen,T,G,V3,clamp,lerp,damp,angDiff,rnd,pick,emit,on} from './core.js';
import {floorAt,ground,collide,los,ray,insideOf,edges,nodes,edgesNear,other,signal,findPath,nearNode,urban,lotsNear,lotAt} from './map.js';
import {CAST,castOf,beginPeople,putPerson,endPeople,ragdoll,rigOf,hands,handAt,randomLook} from './people.js';
import {Geo,col} from './geo.js';
import {U,worldMat} from './gfx.js';
import {floorsOf} from './city.js';
import {vehicles,spawn,remove,drive,fwd,hurt,lanePoint,local} from './vehicles.js';
import {weaponMesh} from './weapons.js';
import {blood,pool,tracer,muzzle,impact} from './fx.js';
export const N=[];export const wanted={lv:0,heat:0,seen:0,lost:0,last:V3()};G.feet=N;export const crowdMax={n:24};
let P;export const initNpc=(scene,player)=>{P=G.me=player;initProps(scene)};
const f_=n=>CAST[n.skin]?.f?1:0;
export function add(o){const n={hp:100,ph:rnd(6),pose:0,fl:0,yaw:0,v:0,st:'walk',t:0,cd:rnd(1),brave:Math.random(),cash:rnd(5,60)|0,...randomLook(),...o};n.y=o.y??floorAt(n.x,n.z,1e4);n.f=f_(n);N.push(n);return n}
export const clearNpc=f=>{for(let i=N.length-1;i>=0;i--)if(!f||f(N[i]))N.splice(i,1)};
const as=(n,r,dye=0)=>{n.skin=castOf(r);n.dye=dye;n.f=f_(n);n.s=n.f?rnd(.93,.98):rnd(.97,1.04);return n};
export const cop=(x,z,o={})=>as(add({x,z,cop:true,st:'cop',gun:true,hp:110,dmg:5,brave:1,...o}),o.swat?'swat':'polizei');
export const foe=(x,z,o={})=>{const n=as(add({x,z,foe:true,st:'foe',gun:true,hp:100,dmg:5,cash:rnd(60,220)|0,...o}),o.role||'gegner');if(o.s)n.s=o.s;return n};
// ---------- Gehwege entlang der Strassen. n.e Kante, n.n Startknoten, n.s Weg, n.sd Seite (+1 rechts)
const WALKC=e=>e.c!=='auto'&&e.c!=='rampe'&&!e.hi;const oe=(e,n)=>e.a===n.i?e.oa:e.ob;
const wOff=e=>e.wk>=1?e.hw+e.wk*.5:e.c==='fuss'||e.c==='weg'?e.hw*.45:e.hw*.8;
const wp=(n,e,k,s,sd,off=0)=>{const d=e.a===k.i?1:-1,dx=e.dx*d,dz=e.dz*d,o=(wOff(e)+off)*sd;return[k.x+dx*s-dz*o,k.z+dz*s+dx*o]};
const newWalker=(e,k,s)=>{const sd=Math.random()<.5?1:-1,off=e.wk>1.5?rnd(-.7,.7):rnd(-.25,.25),[x,z]=wp(0,e,k,s,sd,off),n=add({x,z,e,n:k,ws:s,sd,off,sp:rnd(1.05,1.55)});n.y=floorAt(x,z,lerp(k.y,other(e,k).y,s/e.len)+.6);
  const r=Math.random();n.carry=r<.1?'phone':r<.16?'call':r<.32?'bag':r<.37?'drink':undefined;n.umb=Math.random()<.78;if(Math.random()<.06){n.gait='walk_old';n.sp=.8}else if(Math.random()<.05&&(G.hour>22||G.hour<4)){n.gait='walk_drunk';n.sp=.9}else if(Math.random()<.04&&G.hour>6&&G.hour<21)n.sp=2.9;return n};
/** Am Ende der Kante: um die Ecke weiter oder die Strasse queren */
function corner(n){const m=other(n.e,n.n),q=oe(n.e,m),k=m.o.length,i=m.o.indexOf(q);if(k===1){n.wq=[[n.sd>0?q.lk:q.k]];n.nx={e:n.e,n:m,sd:-n.sd};return}
  const st=n.sd>0?-1:1,at=j=>m.o[(i+j*st+k*4)%k],cr=(x,far)=>{const a=n.sd>0?(far?x.k:x.lk):(far?x.lk:x.k);return a};let j=1;const pts=[];const c0=n.sd>0?q.lk:q.k;pts.push([c0]);
  // Weiterlaufen ueber die Querstrasse, wenn es dort weitergeht
  while(j<k-1&&Math.random()<(j===1?.55:.25)){const x=at(j);if(!WALKC(x.e))break;pts.push([cr(x,1),x,m]);j++}
  let x=at(j);if(!WALKC(x.e)){j=k;x=q}
  n.wq=pts;n.nx={e:x.e,n:m,sd:j===k?-n.sd:n.sd}}
let pop=0;
function populate(eye,dt){if((pop-=dt)>0)return;pop=G.t<3||G.freshN>0?.04:.28;const nah=G.t<3||G.freshN>0;if(G.freshN>0)G.freshN--;let c=0,al=0;for(let i=N.length-1;i>=0;i--){const n=N[i],d=Math.hypot(n.x-eye.x,n.z-eye.z);if(n.fl_){if(n.fl_.gone){N.splice(i,1);continue}}if(n.st!=='dead')al++;if(n.keep)continue;if(d>(n.cop?170:112)||n.st==='dead'&&n.t>90&&d>18&&!seen(n.x,n.z,60))N.splice(i,1);else if(n.e&&n.st!=='dead')c++}
  const Es=edgesNear(eye.x,eye.z,92,WALKC);if(Es.length&&al<46){const hr=G.hour<5||G.hour>23.5?.45:G.hour<7||G.hour>21?.8:1,ub=urban(eye.x,eye.z),cap=crowdMax.n*hr*(1-.35*U.rain.value)*(.2+.8*ub)*clamp(Es.length/14,.15,1);if(c<cap&&!geist(eye))for(let t=0,w=0;t<12;t++){const e=pick(Es);if(Math.random()>({haupt:1,strasse:.75,gasse:.6,fuss:.7}[e.c]||.2))continue;const k=nodes[Math.random()<.5?e.a:e.b],s=rnd(e.len),[x,z]=wp(0,e,k,s,1),d=Math.hypot(x-eye.x,z-eye.z);if(d>92||d<(nah?5:26))continue;if(!nah&&d<70&&seen(x,z,90))continue;newWalker(e,k,s);if(!nah||++w>4)break}}
  // Leute in offenen Haeusern
  for(const b of lotsNear(eye.x,eye.z,46))for(const f of floorsOf(b)){if(f.pop||f.gone)continue;f.pop=1;const open=!['office','school','lab','library'].includes(b.type)||G.hour>6.5&&G.hour<21;for(const p of f.ppl){if((b.dead||0)>G.t&&p.job==='clerk')continue;if(!open&&p.job!=='clerk'&&p.role!=='wache'&&Math.random()<.85)continue;if(N.length>52&&p.job!=='clerk')continue;const n=as(add({x:p.x,y:p.y,z:p.z,yaw:p.yaw,st:p.job==='clerk'?'clerk':'post',keep:true,b,fl_:f,home:[p.x,p.z,p.yaw],pose:p.pose||0,pose0:p.pose||0,act:p.act,act0:p.act,hold:p.hold,job:p.job,talks:p.talks,brave:['guns','bar','police'].includes(b.type)?.98:rnd(.85)}),p.role,Math.random()<.5&&p.role==='strasse'?rnd(.05,1):0);if(p.role==='polizei'){n.cop=true;n.brave=1}if(p.job==='laeuft')n.v=2.5;if(p.job==='clerk')f.npc=n}}}
const geist=e=>e.x<-2200&&e.z>200&&e.z<900;
/** Laerm oder Verbrechen: Leute in der Naehe reagieren */
export function scare(p,r=28,from=p){for(const n of N){if(n.st==='dead'||n.cop||n.foe||n.ally||n.keep&&!n.b||Math.abs(n.y-p.y)>5)continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(d>r)continue;n.act=undefined;n.hold=undefined;n.drop=true;n.shout=true;if(n.b){if(n.st==='hands'||n.st==='fight')continue;if(d<16){n.st=n.job==='clerk'?(n.brave>.95?'fight':'hands'):n.act0==='sit'||n.brave<.5?'cower':'hands';n.t=0;if(n.st==='fight')n.gun=true}continue}if(n.brave>.972){n.st='fight';n.gun=Math.random()<.5;n.dmg=4}else if(n.brave<.12&&d<9)n.st='cower';else n.st='flee';n.t=0;n.fx=from.x;n.fz=from.z}for(const v of vehicles)if(v.ai==='lane'&&Math.hypot(v.x-p.x,v.z-p.z)<r)v.scared=8}
let calls=[];
function report(k,p){wanted.heat=Math.min(6.2,Math.max(wanted.heat,.001)+k);const l=Math.min(5,Math.ceil(wanted.heat-.35));if(l>wanted.lv){wanted.lv=l;emit('wanted',l)}wanted.seen=G.t;wanted.last.set(p.x,p.y,p.z)}
/** Straftat. need: nur wenn es jemand sieht. Polizisten melden sofort, Zeugen rufen erst an */
export function crime(k,p,need=true){if(!need||wanted.lv){let s=!need;if(!s)for(const n of N)if(n.st!=='dead'&&!n.foe&&!n.ally&&Math.hypot(n.x-p.x,n.z-p.z)<(n.cop?50:30)){s=true;break}if(!s)return false;report(k,P.pos);return true}
  let w=null,wd=34;for(const n of N){if(n.st==='dead'||n.foe||n.ally||Math.abs(n.y-p.y)>5)continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(n.cop&&d<45&&los(V3(n.x,n.y+1.5,n.z),V3(P.pos.x,P.pos.y+1.4,P.pos.z))){report(k,P.pos);return true}if(d<wd&&d>1&&!n.wit){wd=d;w=n}}
  if(!w){const c=calls[0];if(c)c.k+=k;return false}const c=calls.find(c=>c.w.st!=='dead');if(c)c.k+=k;else{w.wit=true;calls.push({k,w,t:rnd(6,9),x:P.pos.x,y:P.pos.y,z:P.pos.z});emit('witness',w)}return true}
function tickCalls(dt){for(const c of calls.slice()){const w=c.w;c.t-=dt;if(w.st==='dead'||!N.includes(w)){calls.splice(calls.indexOf(c),1);emit('nocall');continue}if(c.t<4&&w.st!=='hands'&&w.st!=='fight'){w.hold='call';w.shout=false}if(w.st==='hands')c.t+=dt;if(c.t<0){calls.splice(calls.indexOf(c),1);w.hold=undefined;w.wit=false;report(c.k,c)}}}
export function clearWanted(){calls=[];wanted.lv=0;wanted.heat=0;emit('wanted',0);for(const n of N){n.wit=false;if(n.cop&&n.st==='cop'&&!n.b)n.leave=true}}
/** Schaden an einer Person. part: kopf, rumpf, bein */
export function hit(n,dmg,d,p,by,part='rumpf'){if(n.st==='dead'||n.god)return;const k=part==='kopf'?3.2:part==='bein'?.55:1;n.hp-=dmg*k;n.fl=1;n.act=undefined;n.hold=undefined;if(part==='bein')n.limp=6;n.v*=.4;if(p)blood(p,d,part==='kopf'?1.6:clamp(dmg/28,.5,1.5));emit('hurtnpc',n);
  if(n.hp<=0){n.st='dead';n.t=0;n.shout=false;n.talk=0;n.kick=[d.x*clamp(dmg/30,.4,2.6),(d.y||0)+.3,d.z*clamp(dmg/30,.4,2.6),part];if(n.keep)n.keep=!!n.fl_;if(n.b&&n.job==='clerk')n.b.dead=G.t+500;emit('kill',n,by);if(by==='player'&&!n.foe)crime(n.cop?1.1:.6,n);if(by==='player')emit('drop',n)}
  else if(by==='player'){if(n.cop){n.st='cop';crime(.35,n,false)}else if(!n.foe){crime(.25,n);if(n.brave>.72){n.st='fight';n.t=0;n.dmg=4}else{n.st=n.b?'hands':'flee';n.t=0;n.fx=P.pos.x;n.fz=P.pos.z}}}}
/** Schuss gegen Menschen, Wagen, Waende. Liefert Treffer */
export function shoot(o,d,dmg,by,range=130){let best=ray(o,d,range),who=null,part='rumpf',car=null;const box=ray.box;
  const cyl=(x,z,y0,y1,r)=>{const dx=o.x-x,dz=o.z-z,a=d.x*d.x+d.z*d.z,b=dx*d.x+dz*d.z,c=dx*dx+dz*dz-r*r,q=b*b-a*c;if(q<0||a<1e-6)return 1e9;const t=(-b-Math.sqrt(q))/a,y=o.y+d.y*t;return t>0&&y>y0&&y<y1?t:1e9};
  for(const n of N){if(n===by||n.st==='dead'||by&&by.cop&&n.cop||by&&by.ally&&n.ally||by==='player'&&n.ally)continue;const s=n.s,low=n.pose===5?.7:n.act==='sit'||n.pose===4?.42:0;let t=cyl(n.x,n.z,n.y+1.48*s-low,n.y+1.78*s-low,.13);let q='kopf';if(t>=best){t=cyl(n.x,n.z,n.y+.05,n.y+1.48*s-low,.25);q=o.y+d.y*t<n.y+.8-low?'bein':'rumpf'}if(t<best){best=t;who=n;part=q;car=null}}
  for(const v of vehicles){if(v===by?.car||by==='player'&&v===P.car)continue;const[fx,fz]=fwd(v.yaw);for(const f of[-1,0,1]){const l=v.K.L/2-v.K.W/2,t=cyl(v.x+fx*l*f,v.z+fz*l*f,v.y+.15,v.y+(f?v.K.boat?1:1.05:v.K.roof||1.2),v.K.W/2);if(t<best){best=t;car=v;who=null}}}
  let pl=false;if(by!=='player'&&!P.dead){const t=cyl(P.pos.x,P.pos.z,P.pos.y,P.pos.y+1.75,P.car?.9:.3);if(t<best+(P.car?1:0)){best=t;who=car=null;pl=true}}
  const p=V3().copy(o).addScaledVector(d,best);if(who)hit(who,dmg,d,p,by,part);else if(car){hurt(car,dmg*.32,by);impact(p,d.clone().negate());if(car.ai==='lane'){car.scared=9}emit('metal',p);if(by==='player'&&car.K.cop)crime(.6,p,false)}else if(pl)P.hurt(dmg*(P.car?.45:1),o);else if(best<range-.1){impact(p,box?d.clone().negate():V3(0,1,0));emit('ric',p)}
  return{p,who,car,pl,t:best}}
const D=V3(),A=V3(),Bv=V3();
function step(n,tx,tz,sp,dt){const dx=tx-n.x,dz=tz-n.z,l=Math.hypot(dx,dz);if(l<.05){n.v=damp(n.v,0,8,dt);return l}if(n.limp>0){n.limp-=dt;sp=Math.min(sp,1.2)}const y=Math.atan2(-dx,-dz);let a=y;if(n.blk>0){n.blk-=dt;a+=n.bs}n.yaw+=angDiff(a,n.yaw)*Math.min(1,dt*(sp>3?9:5));n.v=damp(n.v,sp*(1-.7*Math.min(1,Math.abs(angDiff(a,n.yaw))/1.6)),6,dt);const ox=n.x,oz=n.z;n.x-=Math.sin(n.yaw)*n.v*dt;n.z-=Math.cos(n.yaw)*n.v*dt;collide(n,.26,n.y,n.y+1.7);if(Math.hypot(n.x-ox,n.z-oz)<n.v*dt*.35&&!(n.blk>0)){n.blk=rnd(.5,1.1);n.bs=Math.random()<.5?1.5:-1.5}return l}
function gunner(n,tgt,dt,range){const d=Math.hypot(tgt.x-n.x,tgt.z-n.z);A.set(n.x,n.y+1.45,n.z);Bv.set(tgt.x,(tgt.y||n.y)+1.2,tgt.z);if((n.lt=(n.lt||0)-dt)<0){n.lt=.35+Math.random()*.2;n.see=d<65&&los(A,Bv)}
  const best=n.gun?range:1.1;if(d>best||!n.see&&n.gun)step(n,tgt.x,tgt.z,n.gun?4.1:4.6,dt);else{n.v=damp(n.v,0,9,dt);n.yaw+=angDiff(Math.atan2(n.x-tgt.x,n.z-tgt.z),n.yaw)*Math.min(1,dt*8)}
  n.aimP=Math.atan2(Bv.y-A.y,d||1);n.pose=n.gun?(n.see&&d<38?2:0):d<1.7?6:0;if(n.see&&(n.cd-=dt)<0&&d<(n.gun?42:1.7)){n.cd=n.gun?rnd(.55,1.5):rnd(.7,1.1);if(n.gun){const mv=P.car?Math.min(1,Math.abs(P.car.v)/16):clamp((P.speed||0)/5,0,1);D.subVectors(Bv,A).normalize();const sp=.022+d*.0009+mv*.05;D.x+=rnd(-sp,sp);D.y+=rnd(-sp,sp);D.z+=rnd(-sp,sp);D.normalize();const m=n.mz&&G.t-n.mzT<.3?n.mz.clone():A.clone().addScaledVector(D,.75);muzzle(m,D);const r=shoot(m,D.clone(),n.dmg||5,n);tracer(m,r.p);emit('shot',m,n)}else if(tgt===P.pos)P.hurt(n.dmg||5,A);else if(tgt.st)hit(tgt,14,D.subVectors(Bv,A).normalize().clone(),Bv.clone(),n)}return d}
const back=n=>{const r=edgesNear(n.x,n.z,60,WALKC);let b=1e9;for(const e of r){const a=nodes[e.a],s=clamp((n.x-a.x)*e.dx+(n.z-a.z)*e.dz,0,e.len);for(const sd of[1,-1]){const[x,z]=wp(0,e,a,s,sd),q=(x-n.x)**2+(z-n.z)**2;if(q<b){b=q;n.e=e;n.n=a;n.ws=s;n.sd=sd;n.wq=null}}}n.off=0;return b<1e9};
function walk(n,dt){n.pose=0;if(!n.e&&!back(n)){n.v=damp(n.v,0,5,dt);return}
  const want=U.rain.value>.25&&n.umb&&n.roof!==1?'umbrella':n.carry;if(n.hold!=='call'||!n.wit){n.hold=want;if(U.rain.value>.35&&!n.umb&&n.sp<2)n.hur=2.4}let sp=n.hur&&U.rain.value>.35?n.hur:n.sp;if(n.stop>0){n.stop-=dt;sp=0;if(n.stop<=0)n.look=null}
  if(n.wq){const w=n.wq[0],t=w[0],x=w[1];const l=Math.hypot(t.x-n.x,t.z-n.z);if(x&&!n.go){const m=w[2],red=m.sig?signal(m,x.g,G.t)===2:!vehicles.some(v=>Math.abs(v.v)>2&&Math.hypot(v.x-n.x,v.z-n.z)<11);n.v=damp(n.v,0,6,dt);n.yaw+=angDiff(Math.atan2(n.x-t.x,n.z-t.z),n.yaw)*Math.min(1,dt*3);n.wt=(n.wt||0)+dt;if(red&&n.wt>.5||n.wt>25){n.go=1;n.wt=0}else return}
    step(n,t.x,t.z,x?Math.max(1.6,sp):sp,dt);n.ct=(n.ct||0)+dt;if(l<.7||n.ct>14){n.ct=0;n.go=0;n.wq.shift();if(!n.wq.length){n.wq=null;n.e=n.nx.e;n.n=n.nx.n;n.sd=n.nx.sd;n.ws=oe(n.e,n.n).T;n.look=null}}return}
  const m=other(n.e,n.n),end=n.e.len-oe(n.e,m).T;const[tx,tz]=wp(0,n.e,n.n,Math.min(n.ws+1.8,n.e.len),n.sd,n.off);const d=step(n,tx,tz,sp,dt);const a=n.n,dd=n.e.a===a.i?1:-1;n.ws=clamp((n.x-a.x)*n.e.dx*dd+(n.z-a.z)*n.e.dz*dd,0,n.e.len);if(d>9)back(n);if(n.ws>end-.8)corner(n);else if(!(n.stop>0)&&n.sp<2&&Math.random()<dt*.012){n.stop=rnd(3,8);n.look={x:n.x+rnd(-6,6),y:n.y+rnd(1,3),z:n.z+rnd(-6,6)}}}
/** Blick und Ausweichen: Leute schauen dich an, wenn du nah bist */
const notice=(n,d,pc,dt)=>{if(d<3.4&&!P.car){n.see_=(n.see_||0)+dt;if(n.see_<4||n.dlg>0)n.look={x:G.head.x,y:G.head.y,z:G.head.z}}else if(n.see_){n.see_=0;n.look=null}};
export function tickNpc(dt,eye){populate(eye,dt);tickCalls(dt);wantedTick(dt,eye);const pc=P.pos;
  for(const n of N){n.t+=dt;n.fl=Math.max(0,n.fl-dt*3.4);const ds=Math.hypot(n.x-eye.x,n.z-eye.z);
    if(n.talk>0)n.talk-=dt;if(n.talks&&n.st==='post'&&!(n.talk>0)&&Math.random()<dt*.5)n.talk=rnd(2,6);
    if(n.st==='dead'){n.hold=undefined;n.gunIn=0;n.look=null;const g=rigOf(n).rag;if(!n.blut&&n.t>1.1){n.blut=1;pool(n.px??n.x,n.y+.3,n.pz??n.z);emit('body',n)}continue}
    if(n.dlg>0){n.dlg-=dt;n.v=damp(n.v,0,8,dt);n.yaw+=angDiff(Math.atan2(n.x-pc.x,n.z-pc.z),n.yaw)*Math.min(1,dt*4)*(n.act?0:1);n.look={x:G.head.x,y:G.head.y,z:G.head.z};continue}
    if(n.st==='walk'){walk(n,dt);notice(n,ds,pc,dt);if(P.armed&&ds<7&&!P.car&&!n.keep&&n.brave<.9&&(n.at=(n.at||0)+dt)>1.2){n.at=0;n.st='flee';n.t=2;n.fx=pc.x;n.fz=pc.z;n.shout=true}}
    else if(n.st==='post'){if(n.job!=='laeuft')n.v=0;n.pose=n.pose0;n.act=n.act0;if(!n.act&&n.job!=='laeuft')notice(n,ds,pc,dt)}
    else if(n.st==='flee'){n.pose=0;n.act=undefined;if(!(n.wit&&n.hold))n.hold=undefined;const dx=n.x-n.fx,dz=n.z-n.fz,l=Math.hypot(dx,dz)||1;step(n,n.x+dx/l*6,n.z+dz/l*6,n.wit&&l>22?0:5,dt);if(n.t>3)n.shout=false;if(n.t>10||l>60){n.st='walk';n.hold=undefined;n.e=null}}
    else if(n.st==='cower'){n.pose=5;n.act=undefined;n.v=0;if(n.t>12){n.shout=false;if(n.b)n.st='post';else{n.st='flee';n.t=3}}}
    else if(n.st==='hands'){n.pose=1;n.v=0;if(!n.b||n.job==='clerk')n.yaw+=angDiff(Math.atan2(n.x-pc.x,n.z-pc.z),n.yaw)*Math.min(1,dt*3);if(n.t>16){n.shout=false;n.st=n.job==='clerk'?'clerk':n.b?'post':'flee'}}
    else if(n.st==='clerk'){n.pose=0;n.v=0;if(ds<6){n.look={x:G.head.x,y:G.head.y,z:G.head.z};if(!n.hi){n.hi=1;n.talk=1.6;emit('hello',n)}}else{n.look=null;n.yaw+=angDiff(n.home[2],n.yaw)*dt}}
    else if(n.st==='fight'||n.st==='foe'){const g=n.st==='foe'&&!n.on;if(g){n.v=damp(n.v,0,5,dt);n.pose=0;const d=Math.hypot(pc.x-n.x,pc.z-n.z);if(d<(n.sight||22)&&(n.lt=(n.lt||0)-dt)<0){n.lt=.4;A.set(n.x,n.y+1.5,n.z);const f=fwd(n.yaw),k=((pc.x-n.x)*f[0]+(pc.z-n.z)*f[1])/d;if((k>.2||d<5)&&los(A,Bv.set(pc.x,pc.y+1.3,pc.z)))for(const o of N)if(o.foe&&o.grp===n.grp)o.on=true}}else{gunner(n,pc,dt,14);if(n.st==='fight'&&n.t>25)n.st='flee'}}
    else if(n.st==='ally'){let e=null,b=30;for(const o of N)if((o.foe&&o.on||o.cop&&wanted.lv&&!o.leave&&o.st==='cop')&&o.st!=='dead'){const d=Math.hypot(o.x-n.x,o.z-n.z);if(d<b){b=d;e=o}}if(P.car){const f=fwd(P.car.yaw),K=P.car.K;n.pose=4;n.inCar=true;n.v=0;n.yaw=P.car.yaw;const q=K.boat?local(P.car,.45,.2,.35):local(P.car,-K.eye[0],K.eye[1]-1.19,K.eye[2]+.02);n.x=q.x;n.z=q.z;n.y=q.y;n.look=null;continue}if(n.inCar){n.inCar=false;n.pose=0;n.x=pc.x+1;n.z=pc.z+1;n.y=pc.y}if(e)gunner(n,e,dt,16);else{n.pose=0;const d=Math.hypot(pc.x-n.x,pc.z-n.z);if(d>40||Math.abs(pc.y-n.y)>3&&d<6){n.x=pc.x+1.2;n.z=pc.z+1.2;n.y=pc.y;collide(n,.3,n.y,n.y+1.7)}else if(d>2.6)step(n,pc.x,pc.z,d>7?5.4:2.6,dt);else{n.v=damp(n.v,0,8,dt);n.look={x:G.head.x,y:G.head.y,z:G.head.z}}n.hold=U.rain.value>.3&&!insideOf(n.x,n.z,n.y+1)&&!e?'umbrella':undefined}n.hp=Math.min(100,n.hp+3*dt)}
    else if(n.st==='cop'){if(!wanted.lv||n.leave||P.dead){n.pose=0;n.gunIn=0;if(n.b){n.v=0}else{if(!n.e)back(n);n.umb=false;if(n.e)walk(n,dt)}}else{const tg=G.t-wanted.seen<4?pc:wanted.last;const lo=wanted.lv===1&&!P.car&&!P.armed;n.gun=!lo;const d=gunner(n,tg,dt,lo?.9:13);if(n.see&&d<60){wanted.seen=G.t;wanted.last.copy(pc)}if(lo&&d<1.5&&!P.dead){P.bust=(P.bust||0)+dt;if(P.bust>1.6)emit('busted')}}}
    else if(n.st==='tourist'){n.pose=0;n.v=0;n.hold=U.rain.value>.25?'umbrella':undefined;n.yaw+=angDiff(Math.atan2(n.x-pc.x,n.z-pc.z),n.yaw)*Math.min(1,dt*3)}
    n.gunIn=n.gun&&['fight','foe','cop','ally'].includes(n.st)&&(n.pose===2||n.on||n.st!=='foe')?1:n.st==='foe'&&n.gun?1:0;if(n.st==='ally'&&n.pose!==2)n.gunIn=0;
    n.y=damp(n.y,floorAt(n.x,n.z,n.y+.6),12,dt);
    // Ueberfahren
    for(const v of vehicles){const s=Math.abs(v.v);if(s<3||Math.abs(v.x-n.x)>4||Math.abs(v.z-n.z)>4||Math.abs(v.y-n.y)>1.5)continue;const f=fwd(v.yaw),dx=n.x-v.x,dz=n.z-v.z,a=dx*f[0]+dz*f[1],c=Math.abs(dx*f[1]-dz*f[0]),sd=Math.sign(v.v);if(n.st==='walk'&&v===P.car&&a*sd>0&&a*sd<s*.7+2&&c<1.7&&n.brave<.8&&!(n.jmp>G.t)){n.jmp=G.t+2;const q=dx*f[1]-dz*f[0]>0?1:-1;n.fx=n.x-f[1]*q*3;n.fz=n.z+f[0]*q*3;n.st='flee';n.t=7;n.shout=true;emit('dodge',n)}
      if(Math.abs(a)<v.K.L/2+.25&&c<v.K.W/2+.2){hit(n,s*s*1.1,V3(f[0]*sd,.25,f[1]*sd),V3(n.x,n.y+.9,n.z),v===P.car?'player':v);if(n.st==='dead')n.kick=[f[0]*v.v*.34,clamp(s*.05,.3,1),f[1]*v.v*.34,'bein'];else{n.x+=f[0]*sd*.5;n.z+=f[1]*sd*.5}v.v*=.93;emit('thump',v,s)}}}
}
// --- Fahndung
let ct=0;const cars=()=>vehicles.filter(v=>v.ai==='cop'&&v.hp>0),CARE=e=>e.c!=='fuss'&&e.c!=='weg'&&e.c!=='gasse';
function wantedTick(dt,eye){P.bust=Math.max(0,(P.bust||0)-dt*.4);if(!wanted.lv){for(const v of cars())if(Math.hypot(v.x-eye.x,v.z-eye.z)>60){v.ai=null}else if(Math.abs(v.v)>.5)drive(v,0,0,true,dt);wanted.heat=Math.max(0,wanted.heat-dt*.03);return}
  wanted.lost=G.t-wanted.seen;const hide=14+wanted.lv*7;if(wanted.lost>hide){clearWanted();emit('escaped');return}
  const L=wanted.lv,cs=cars(),fs=N.filter(n=>n.cop&&n.st==='cop'&&!n.leave&&!n.b).length;if((ct-=dt)<0){ct=rnd(2.5,5)-L*.3;const Es=edgesNear(eye.x,eye.z,150,CARE);
    if(cs.length<Math.ceil(L*.8)&&Es.length)for(let t=0;t<30;t++){const e=pick(Es),k=nodes[Math.random()<.5?e.a:e.b],p=lanePoint(e,k,e.len/2,1.8),d=Math.hypot(p.x-eye.x,p.z-eye.z);if(d<60||d>155||d<100&&seen(p.x,p.z,150)||vehicles.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<9))continue;const v=spawn('polizei',p.x,p.z,Math.atan2(p.x-eye.x,p.z-eye.z),{ai:'cop',crew:2,y:p.y});if(Math.abs(angDiff(p.yaw,v.yaw))<1.57)v.yaw=p.yaw;else v.yaw=p.yaw+Math.PI;emit('siren',v);break}
    else if(fs<L*2&&!Es.length)for(let t=0;t<20;t++){const a=rnd(6.28),r=rnd(38,55),x=eye.x+Math.cos(a)*r,z=eye.z+Math.sin(a)*r;if(ground(x,z)<1)continue;cop(x,z,{dmg:4+L});break}}
  for(const v of cs)copDrive(v,dt,eye,L)}
function copDrive(v,dt,eye,L){const tg=wanted.lost<4?P.pos:wanted.last,dx=tg.x-v.x,dz=tg.z-v.z,d=Math.hypot(dx,dz);if((v.lt=(v.lt||0)-dt)<0){v.lt=.4;v.see=los(V3(v.x,v.y+1.3,v.z),V3(P.pos.x,P.pos.y+1.2,P.pos.z))}if(d<55&&v.see){wanted.seen=G.t;wanted.last.copy(P.pos)}
  v.stau=Math.abs(v.v)<1.2&&d<55?(v.stau||0)+dt:0;if((d<16||v.stau>2.5)&&(!P.car||Math.abs(P.car.v)<3)||v.crew===0){v.v=damp(v.v,0,4,dt);drive(v,0,0,true,dt);if(v.crew&&Math.abs(v.v)<1.5){const f=fwd(v.yaw);for(let i=0;i<v.crew;i++){const s=i?1:-1;cop(v.x+f[1]*s*1.7,v.z-f[0]*s*1.7,{dmg:4+L*.8,y:v.y,swat:L>3})}v.crew=0;emit('door',v)}if(v.crew===0&&P.car&&d>30&&Math.abs(P.car.v)>4)v.crew=1;return}
  let tx=tg.x,tz=tg.z;if(d>26||!v.see&&d>12){if((v.pt=(v.pt||0)-dt)<0||!v.path){v.pt=rnd(1.6,2.4);const a=nearNode(v.x,v.z,CARE),b=nearNode(tg.x,tg.z,CARE);v.path=a!=null&&b!=null?findPath(a,b):null;v.pi=0;if(v.path&&v.path.length>1){const A=nodes[v.path[0]],B=nodes[v.path[1]];if((B.x-A.x)*(v.x-A.x)+(B.z-A.z)*(v.z-A.z)>0)v.pi=1}}const p=v.path;if(p){while(v.pi<p.length&&Math.hypot(nodes[p[v.pi]].x-v.x,nodes[p[v.pi]].z-v.z)<8+Math.abs(v.v)*.25)v.pi++;if(v.pi<p.length){tx=nodes[p[v.pi]].x;tz=nodes[p[v.pi]].z}}}
  const e=angDiff(Math.atan2(v.x-tx,v.z-tz),v.yaw),l=Math.hypot(tx-v.x,tz-v.z);if(v.back>0){v.back-=dt;drive(v,-1,clamp(e*2,-1,1),false,dt);return}const sp=Math.min(16+L*3.5,Math.abs(e)>.5?8:8+l*.75);drive(v,v.v<sp?1:-.6,clamp(-e*2.4,-1,1),false,dt);if(Math.abs(v.v)<.8){v.stk=(v.stk||0)+dt;if(v.stk>1.4){v.stk=0;v.back=1.5}}else v.stk=0}
// --- Gegenstaende in den Haenden
const PR={};const cp=V3(),cq=new T.Quaternion(),cm=new T.Matrix4(),cs=V3(1,1,1),up=new T.Quaternion();
function initProps(sc){const mat=worldMat({key:'prop',side:T.DoubleSide,env:.8,head:'attribute vec3 iC;attribute float part;varying vec3 vPC;',vert:'vPC=part>.5?iC:vec3(1.);',fhead:'varying vec3 vPC;',frag:'diffuseColor.rgb*=tx.rgb*vPC;'});
  const mk=(k,n,f)=>{const g=new Geo().parts();f(g);const G_=g.build(),c=new T.InstancedBufferAttribute(new Float32Array(n*3),3);G_.setAttribute('iC',c);const m=new T.InstancedMesh(G_,mat,n);m.frustumCulled=false;m.castShadow=k==='umbrella';m.count=0;m.c=c;m.N=n;sc.add(m);PR[k]=m};
  mk('umbrella',26,g=>{g.tube([[0,-.12,0,.012],[0,0,0,.013],[0,.86,0,.006]],{c:[.25,.25,.26],g:.7,m:6});g.part=1;const R=[[.0,.9],[.22,.86],[.42,.74],[.55,.58]];for(let i=0;i<8;i++){const a=i*.7854,b=a+.7854;for(let j=0;j<3;j++){const[r0,y0]=R[j],[r1,y1]=R[j+1],s=j===2?.035:0;g.quad([Math.cos(a)*r0,y0,Math.sin(a)*r0],[Math.cos(b)*r0,y0,Math.sin(b)*r0],[Math.cos(b)*r1,y1,Math.sin(b)*r1],[Math.cos(a)*r1,y1,Math.sin(a)*r1],{g:.5})}}g.part=0;for(let i=0;i<8;i++){const a=i*.7854;g.push(0,.52,0,-a).push(.0,0,0,0,0,.42).box(.24,.0,0,.5,.005,.005,{c:[.6,.6,.62],g:.8}).pop().pop()}});
  mk('phone',14,g=>{g.box(0,-.02,0,.072,.15,.008,{c:[.03,.03,.035],g:.9});g.box(0,-.012,.0046,.064,.136,.001,{c:[.55,.7,1],e:1.1})});
  mk('bag',14,g=>{g.part=1;g.box(0,-.42,0,.32,.26,.12,{});g.part=0;for(const s of[-1,1])g.box(s*.07,-.17,0,.012,.18,.012,{c:[.1,.08,.07]})});
  mk('paper',10,g=>{g.box(0,-.05,0,.21,.3,.004,{c:[.92,.92,.9]});for(let i=0;i<8;i++)g.box(0,.0+i*.026,.003,.16,.006,.001,{c:[.25,.25,.28]})});
  mk('drink',12,g=>{g.tube([[0,-.06,0,.03],[0,.05,0,.038],[0,.055,0,.036]],{c:[.9,.88,.84],m:10});g.part=1;g.tube([[0,-.03,0,.0335],[0,.02,0,.0365]],{m:10,caps:false})});
  for(const[k,w]of[['g0','pistole'],['g1','smg'],['g2','gewehr']]){const m0=weaponMesh(w,true),m=new T.InstancedMesh(m0.geometry,m0.material,20);m.frustumCulled=false;m.castShadow=true;m.count=0;m.N=20;sc.add(m);PR[k]=m}}
const UC=['#15161a','#15161a','#1d2a44','#c9ccd0','#7d1f24','#2d4a3a','#d8c27a'].map(col),BC=['#2a1d16','#111214','#6b4a2f','#7a2430','#c9b89a'].map(col);
function drawProps(){for(const k in PR)PR[k].i=0;const put=(k,c)=>{const m=PR[k];if(m.i>=m.N)return;m.setMatrixAt(m.i,cm.compose(cp,cq,cs));if(c&&m.c)m.c.setXYZ(m.i,...c);m.i++};
  for(const h of hands){const n=h.n;if(n.st==='dead')continue;const sd=(h.r.seed*97|0);if(n.gunIn){handAt(h,'R',cp,cq);cp.add(D.set(-.03,.0,-.035).applyQuaternion(cq));put(n.w==='smg'?'g1':n.w==='gewehr'?'g2':'g0');(n.mz||=V3()).copy(cp).addScaledVector(D.set(0,0,-1).applyQuaternion(cq),.3);n.mzT=G.t;continue}
    const k=n.hold;if(!k)continue;const pk=k==='call'?'phone':k;if(!PR[pk])continue;handAt(h,k==='bag'?'L':'R',cp,cq);if(k==='umbrella'){const w=U.wind.value;cq.setFromEuler(new T.Euler(-Math.cos(n.yaw)*.12+w.y*w.z*.12,0,Math.sin(n.yaw)*-.12-w.x*w.z*.12))}else if(k==='bag')cq.setFromAxisAngle(D.set(0,1,0),n.yaw+Math.PI/2);else if(k==='drink')cq.setFromAxisAngle(D.set(0,1,0),n.yaw);put(pk,k==='umbrella'?UC[sd%7]:BC[sd%5])}
  for(const k in PR){const m=PR[k];m.count=m.i;m.visible=m.i>0;m.instanceMatrix.needsUpdate=true;if(m.c)m.c.needsUpdate=true}}
/** Alle Personen zeichnen; extra: weitere Personen (Spiegelbild, Fahrer) */
export function drawNpc(dt,extra=[]){beginPeople();const e=G.head;const L=N.filter(n=>!n.hide&&(n.ally||seen(n.x,n.z,120,8))&&!(n.fl_&&n.b!==P.inside&&Math.hypot(n.x-e.x,n.z-e.z)>30));L.sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z));for(const n of extra)putPerson(n,dt,{hero:1,all:1});for(const n of L){putPerson(n,dt,n.ally?{hero:1}:{});if(n.st==='dead'&&!n.rag_&&n.kick){n.rag_=1;ragdoll(n,...n.kick)}}
  // Fahrer in den Wagen in der Naehe
  let k=0;for(const v of vehicles){if(!v.driver&&!(v.ai==='cop'&&v.crew)||v.player||v.K.boat||k>5||!seen(v.x,v.z,38,6))continue;k++;const f=fwd(v.yaw),n=v.dn||={skin:v.K.cop?castOf('polizei'):castOf('strasse'),s:.97,dye:0,pose:4,wheel:1,st:'x'};const q=local(v,v.K.eye[0],v.K.eye[1]-1.19,v.K.eye[2]+.02);n.x=q.x;n.z=q.z;n.y=q.y;n.yaw=v.yaw;putPerson(n,dt)}
  endPeople();drawProps()}
