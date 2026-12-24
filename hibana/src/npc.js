// Passanten, Verkaeufer, Gegner und Polizei: Verhalten, Treffer, Tod, Fahndung
import {seen,T,G,V3,clamp,lerp,damp,angDiff,rnd,pick,emit,on} from './core.js';
import {VX,HZ,CITY_Y,WALK,ROAD_W,B,floorAt,ground,collide,los,ray,insideOf} from './map.js';
import {BODIES,Crowd,randomLook} from './people.js';
import {col} from './geo.js';
import {interiorOf} from './city.js';
import {vehicles,spawn,remove,drive,fwd,hurt} from './vehicles.js';
import {blood,pool,tracer,muzzle,impact} from './fx.js';
export const N=[];let crowds;export const wanted={lv:0,heat:0,seen:0,lost:0,last:V3()};G.feet=N;export const crowdMax={n:24};
let P;export const initNpc=(scene,player)=>{P=player;crowds=BODIES.map(b=>new Crowd(scene,b,14))};
export function add(o){const n={hp:100,ph:rnd(6),am:0,pose:0,fall:0,fl:0,yaw:0,v:0,st:'walk',t:0,cd:rnd(1),brave:Math.random(),cash:rnd(5,60)|0,...randomLook(),...o};n.y=o.y??floorAt(n.x,n.z,(o.y||CITY_Y)+2);N.push(n);return n}
export const clearNpc=f=>{for(let i=N.length-1;i>=0;i--)if(!f||f(N[i]))N.splice(i,1)};
export const cop=(x,z,o={})=>{const n=add({x,z,cop:true,st:'cop',gun:true,hp:110,dmg:5,brave:1,...o});n.body=1;n.cols=[n.cols[0],col('#16233f'),col('#10182b'),col('#15110f')];return n};
export const foe=(x,z,o={})=>{const n=add({x,z,foe:true,st:'foe',gun:true,hp:100,dmg:5,cash:rnd(60,220)|0,...o});n.cols=[n.cols[0],col(o.color||'#5a1420'),col('#141416'),n.cols[3]];return n};
// Gehwege: Rundweg um jeden Block
const HW=ROAD_W/2+1.5,per=75-2*HW;
const walkAt=(i,j,s)=>{const L=per*4;s=((s%L)+L)%L;const e=s/per|0,f=s%per,x0=VX[i]+HW,z0=HZ[j]+HW;return e===0?[x0+f,z0]:e===1?[x0+per,z0+f]:e===2?[x0+per-f,z0+per]:[x0,z0+per-f]};
const newWalker=(i,j,s)=>{const[x,z]=walkAt(i,j,s);return add({x,z,y:CITY_Y+WALK,i,j,s,dir:Math.random()<.5?1:-1,sp:rnd(1.05,1.6),off:rnd(-.8,.8)})};
let pop=0;
function populate(eye,dt){if((pop-=dt)>0)return;pop=.3;let c=0;for(let i=N.length-1;i>=0;i--){const n=N[i],d=Math.hypot(n.x-eye.x,n.z-eye.z);if(n.keep)continue;if(d>(n.cop?170:115)||n.st==='dead'&&n.t>75&&d>20)N.splice(i,1);else if(n.i!==undefined&&n.st!=='dead')c++}
  if(Math.abs(eye.x)<390&&eye.z>-60&&eye.z<430&&c<crowdMax.n*(G.hour<5||G.hour>23?.6:1))for(let t=0;t<16;t++){const i=Math.random()*8|0,j=Math.random()*4|0,s=Math.random()*per*4,[x,z]=walkAt(i,j,s),d=Math.hypot(x-eye.x,z-eye.z);if(d>95||d<(G.t<5?5:42))continue;newWalker(i,j,s);break}
  for(const b of B){const r=interiorOf(b);if(!r?.clerk||r.npc&&N.includes(r.npc)||(b.dead||0)>G.t)continue;r.npc=add({x:r.clerk.x,z:r.clerk.z,y:b.y,yaw:Math.atan2(-(b.x+b.door-r.clerk.x),-(b.z+b.side*b.d/2-r.clerk.z)),st:'clerk',keep:true,b,brave:['guns','bar','police'].includes(b.type)?.98:rnd(.8)});if(b.type==='police'){r.npc.cop=true;r.npc.body=1;r.npc.cols[1]=col('#16233f')}}
  for(let i=N.length-1;i>=0;i--)if(N[i].b&&!interiorOf(N[i].b))N.splice(i,1)}
/** Laerm oder Verbrechen: Leute in der Naehe reagieren */
export function scare(p,r=28,from=p){for(const n of N){if(n.st==='dead'||n.cop||n.foe||n.ally||n.keep&&!n.b)continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(d>r)continue;if(n.b){if(d<14){n.st=n.brave>.95?'fight':'hands';n.t=0;if(n.st==='fight')n.gun=true}continue}if(n.brave>.965){n.st='fight';n.gun=Math.random()<.5;n.dmg=4}else if(n.brave<.1&&d<9)n.st='cower';else n.st='flee';n.t=0;n.fx=from.x;n.fz=from.z}for(const v of vehicles)if(v.ai==='lane'&&Math.hypot(v.x-p.x,v.z-p.z)<r)v.scared=8}
export function crime(k,p,need=true){let seen=!need;for(const n of N)if(n.st!=='dead'&&!n.foe&&!n.ally&&Math.hypot(n.x-p.x,n.z-p.z)<(n.cop?45:26)){seen=true;break}if(!seen)return false;wanted.heat=Math.min(6.2,Math.max(wanted.heat,.001)+k);const l=Math.min(5,Math.ceil(wanted.heat-.35));if(l>wanted.lv){wanted.lv=l;emit('wanted',l)}wanted.seen=G.t;wanted.last.set(P.pos.x,P.pos.y,P.pos.z);return true}
export function clearWanted(){wanted.lv=0;wanted.heat=0;emit('wanted',0);for(const n of N)if(n.cop&&n.st==='cop'&&!n.b)n.leave=true}
/** Schaden an einer Person. part: kopf, rumpf, bein */
export function hit(n,dmg,d,p,by,part='rumpf'){if(n.st==='dead'||n.god)return;const k=part==='kopf'?3.2:part==='bein'?.55:1;n.hp-=dmg*k;n.fl=1;n.v*=.4;if(p)blood(p,d,part==='kopf'?1.6:clamp(dmg/28,.5,1.5));emit('hurtnpc',n);
  if(n.hp<=0){n.st='dead';n.t=0;n.fall=0;const f=fwd(n.yaw);n.vr=f[0]*d.x+f[1]*d.z>0?-1:1;n.kx=d.x*clamp(dmg/30,.3,2.6);n.kz=d.z*clamp(dmg/30,.3,2.6);n.keep&&(n.keep=false);if(n.b)n.b.dead=G.t+500;emit('kill',n,by);if(by==='player'&&!n.foe)crime(n.cop?1.1:.6,n);if(by==='player')emit('drop',n)}
  else if(by==='player'){if(n.cop){n.st='cop';crime(.35,n,false)}else if(!n.foe){crime(.25,n);if(n.brave>.72){n.st='fight';n.t=0;n.dmg=4}else{n.st=n.b?'hands':'flee';n.t=0;n.fx=P.pos.x;n.fz=P.pos.z}}}}
/** Schuss gegen Menschen, Wagen, Waende. Liefert Treffer */
export function shoot(o,d,dmg,by,range=130){let best=ray(o,d,range),who=null,part='rumpf',car=null;const box=ray.box;
  const cyl=(x,z,y0,y1,r)=>{const dx=o.x-x,dz=o.z-z,a=d.x*d.x+d.z*d.z,b=dx*d.x+dz*d.z,c=dx*dx+dz*dz-r*r,q=b*b-a*c;if(q<0||a<1e-6)return 1e9;const t=(-b-Math.sqrt(q))/a,y=o.y+d.y*t;return t>0&&y>y0&&y<y1?t:1e9};
  for(const n of N){if(n===by||n.st==='dead'||by&&by.cop&&n.cop||by&&by.ally&&n.ally||by==='player'&&n.ally)continue;const s=n.s,low=n.pose===5||n.pose===4?.45:0;let t=cyl(n.x,n.z,n.y+1.48*s-low,n.y+1.78*s-low,.13);let q='kopf';if(t>=best){t=cyl(n.x,n.z,n.y+.05,n.y+1.48*s-low,.25);q=o.y+d.y*t<n.y+.8?'bein':'rumpf'}if(t<best){best=t;who=n;part=q;car=null}}
  for(const v of vehicles){if(v===by?.car||by==='player'&&v===P.car)continue;const[fx,fz]=fwd(v.yaw);for(const f of[-1,0,1]){const l=v.K.L/2-v.K.W/2,t=cyl(v.x+fx*l*f,v.z+fz*l*f,v.y+.15,v.y+(f?v.K.boat?1:1.05:v.K.roof||1.2),v.K.W/2);if(t<best){best=t;car=v;who=null}}}
  let pl=false;if(by!=='player'&&!P.dead){const t=cyl(P.pos.x,P.pos.z,P.pos.y,P.pos.y+1.75,P.car?.9:.3);if(t<best+(P.car?1:0)){best=t;who=car=null;pl=true}}
  const p=V3().copy(o).addScaledVector(d,best);if(who)hit(who,dmg,d,p,by,part);else if(car){hurt(car,dmg*.32,by);impact(p,d.clone().negate());if(car.ai==='lane'){car.scared=9}emit('metal',p);if(by==='player'&&car.K.cop)crime(.6,p,false)}else if(pl)P.hurt(dmg*(P.car?.45:1),o);else if(best<range-.1){impact(p,box?d.clone().negate():V3(0,1,0));emit('ric',p)}
  return{p,who,car,pl,t:best}}
const D=V3(),A=V3(),Bv=V3();
function step(n,tx,tz,sp,dt){const dx=tx-n.x,dz=tz-n.z,l=Math.hypot(dx,dz);if(l<.05){n.v=damp(n.v,0,8,dt);return l}const y=Math.atan2(-dx,-dz);let a=y;if(n.blk>0){n.blk-=dt;a+=n.bs}n.yaw+=angDiff(a,n.yaw)*Math.min(1,dt*9);n.v=damp(n.v,sp,6,dt);const ox=n.x,oz=n.z;n.x-=Math.sin(n.yaw)*n.v*dt;n.z-=Math.cos(n.yaw)*n.v*dt;collide(n,.28,n.y,n.y+1.7);if(Math.hypot(n.x-ox,n.z-oz)<n.v*dt*.35&&!(n.blk>0)){n.blk=rnd(.5,1.1);n.bs=Math.random()<.5?1.5:-1.5}return l}
function gunner(n,tgt,dt,range){const d=Math.hypot(tgt.x-n.x,tgt.z-n.z);A.set(n.x,n.y+1.45,n.z);Bv.set(tgt.x,(tgt.y||n.y)+1.2,tgt.z);if((n.lt=(n.lt||0)-dt)<0){n.lt=.35+Math.random()*.2;n.see=d<65&&los(A,Bv)}
  const best=n.gun?range:1.1;if(d>best||!n.see&&n.gun)step(n,tgt.x,tgt.z,n.gun?4.1:4.6,dt);else{n.v=damp(n.v,0,9,dt);n.yaw+=angDiff(Math.atan2(n.x-tgt.x,n.z-tgt.z),n.yaw)*Math.min(1,dt*8)}
  n.pose=n.gun?(n.see&&d<38?2:0):d<1.7?6:0;if(n.see&&(n.cd-=dt)<0&&d<(n.gun?42:1.7)){n.cd=n.gun?rnd(.55,1.5):rnd(.7,1.1);if(n.gun){const mv=P.car?Math.min(1,Math.abs(P.car.v)/16):clamp((P.speed||0)/5,0,1);D.subVectors(Bv,A).normalize();const sp=.022+d*.0009+mv*.05;D.x+=rnd(-sp,sp);D.y+=rnd(-sp,sp);D.z+=rnd(-sp,sp);D.normalize();const m=A.clone().addScaledVector(D,.75);muzzle(m,D);const r=shoot(m,D.clone(),n.dmg||5,n);tracer(m,r.p);emit('shot',m,n)}else if(tgt===P.pos)P.hurt(n.dmg||5,A);else if(tgt.st)hit(tgt,14,D.subVectors(Bv,A).normalize().clone(),Bv.clone(),n)}return d}
export function tickNpc(dt,eye){populate(eye,dt);wantedTick(dt,eye);const pc=P.pos;
  for(const n of N){n.t+=dt;n.fl=Math.max(0,n.fl-dt*3.4);const ds=Math.hypot(n.x-eye.x,n.z-eye.z);
    if(n.st==='dead'){n.pose=3;n.am=n.vr;const f0=n.fall;n.fall=Math.min(1,n.fall+dt*1.75);if(n.fall<1){n.x+=n.kx*dt;n.z+=n.kz*dt;collide(n,.25,n.y,n.y+1)}else if(f0<1){const[x,z]=fwd(n.yaw);n.px=n.x-x*1.1*n.vr;n.pz=n.z-z*1.1*n.vr;emit('body',n);pool(n.px,n.y+.2,n.pz)}n.y=damp(n.y,floorAt(n.x,n.z,n.y+.6),8,dt);continue}
    if(n.st==='walk'){n.pose=0;if(n.i===undefined){n.v=0}else{const[tx,tz]=walkAt(n.i,n.j,n.s+n.dir*1.6);const w=n.sp*(n.wait>0?0:1);if(n.wait>0)n.wait-=dt;else if(Math.random()<dt*.015)n.wait=rnd(2,7);n.s+=n.dir*n.v*dt;const c=((n.s%per)+per)%per;if(c<.4&&Math.random()<dt*1.2){const d=pick([[1,0],[-1,0],[0,1],[0,-1]]),i=n.i+d[0],j=n.j+d[1];if(i>=0&&i<8&&j>=0&&j<4){n.st='cross';n.ni=i;n.nj=j}}step(n,tx+n.off*.3,tz+n.off*.3,w,dt);if(Math.hypot(tx-n.x,tz-n.z)>6){let b=1e9;for(let s=0;s<per*4;s+=2){const[x,z]=walkAt(n.i,n.j,s),q=(x-n.x)**2+(z-n.z)**2;if(q<b){b=q;n.s=s}}}}}
    else if(n.st==='cross'){if(n.tx===undefined){let b=1e9;for(let e=0;e<4;e++){const[x,z]=walkAt(n.ni,n.nj,e*per),q=Math.hypot(x-n.x,z-n.z);if(q<b){b=q;n.tx=x;n.tz=z;n.s2=e*per}}}if(step(n,n.tx,n.tz,1.9,dt)<.6){n.i=n.ni;n.j=n.nj;n.s=n.s2;n.st='walk';n.tx=undefined}}
    else if(n.st==='flee'){n.pose=0;const dx=n.x-n.fx,dz=n.z-n.fz,l=Math.hypot(dx,dz)||1;step(n,n.x+dx/l*6,n.z+dz/l*6,5.2,dt);if(n.t>9||l>60){n.st='walk';if(n.i!==undefined){let b=1e9;for(let i=0;i<8;i++)for(let j=0;j<4;j++){const q=(VX[i]+37-n.x)**2+(HZ[j]+37-n.z)**2;if(q<b){b=q;n.i=i;n.j=j}}}}}
    else if(n.st==='cower'){n.pose=5;n.v=0;if(n.t>11){n.st='flee';n.t=3}}
    else if(n.st==='hands'){n.pose=1;n.v=0;if(n.t>16)n.st=n.b?'clerk':'flee'}
    else if(n.st==='clerk'){n.pose=0;n.v=0}
    else if(n.st==='fight'||n.st==='foe'){const g=n.st==='foe'&&!n.on;if(g){n.v=damp(n.v,0,5,dt);n.pose=n.gun?7:0;const d=Math.hypot(pc.x-n.x,pc.z-n.z);if(d<(n.sight||22)&&(n.lt=(n.lt||0)-dt)<0){n.lt=.4;A.set(n.x,n.y+1.5,n.z);const f=fwd(n.yaw),k=((pc.x-n.x)*f[0]+(pc.z-n.z)*f[1])/d;if((k>.2||d<5)&&los(A,Bv.set(pc.x,pc.y+1.3,pc.z)))for(const o of N)if(o.foe&&o.grp===n.grp)o.on=true}}else{gunner(n,pc,dt,14);if(n.st==='fight'&&n.t>25)n.st='flee'}}
    else if(n.st==='ally'){let e=null,b=30;for(const o of N)if((o.foe&&o.on||o.cop&&wanted.lv&&!o.leave&&o.st==='cop')&&o.st!=='dead'){const d=Math.hypot(o.x-n.x,o.z-n.z);if(d<b){b=d;e=o}}if(P.car){n.hide=true;n.x=P.car.x;n.z=P.car.z;n.y=P.car.y;continue}n.hide=false;if(e)gunner(n,e,dt,16);else{n.pose=0;const d=Math.hypot(pc.x-n.x,pc.z-n.z);if(d>40){n.x=pc.x+1.5;n.z=pc.z+1.5}else if(d>2.6)step(n,pc.x,pc.z,d>7?5.4:2.6,dt);else n.v=damp(n.v,0,8,dt)}n.hp=Math.min(100,n.hp+3*dt)}
    else if(n.st==='cop'){if(!wanted.lv||n.leave||P.dead){n.pose=0;if(n.b){n.v=0}else step(n,n.x+(n.x-eye.x),n.z+(n.z-eye.z),1.6,dt)}else{const tg=G.t-wanted.seen<4?pc:wanted.last;const lo=wanted.lv===1&&!P.car&&!P.armed;n.gun=!lo;const d=gunner(n,tg,dt,lo?.9:13);if(n.see&&d<60){wanted.seen=G.t;wanted.last.copy(pc)}if(lo&&d<1.5&&!P.dead){P.bust=(P.bust||0)+dt;if(P.bust>1.6)emit('busted')}}}
    else if(n.st==='tourist'){n.pose=0;n.v=0;n.yaw+=angDiff(Math.atan2(n.x-pc.x,n.z-pc.z),n.yaw)*Math.min(1,dt*3)}
    n.y=damp(n.y,floorAt(n.x,n.z,n.y+.6),12,dt);n.ph+=n.v*dt*(n.v>3?2.9:3.9);n.am=damp(n.am,clamp(n.v/3.6,0,1.35),8,dt);
    // Ueberfahren
    for(const v of vehicles){const s=Math.abs(v.v);if(s<3||Math.abs(v.x-n.x)>4||Math.abs(v.z-n.z)>4||n===v.npc||Math.abs(v.y-n.y)>1.5)continue;const f=fwd(v.yaw),dx=n.x-v.x,dz=n.z-v.z,a=dx*f[0]+dz*f[1],c=Math.abs(dx*f[1]-dz*f[0]);if(Math.abs(a)<v.K.L/2+.25&&c<v.K.W/2+.2){const k=Math.sign(v.v);hit(n,s*s*1.1,V3(f[0]*k,.25,f[1]*k),V3(n.x,n.y+.9,n.z),v===P.car?'player':v);if(n.st==='dead'){n.kx=f[0]*v.v*.8;n.kz=f[1]*v.v*.8}else{n.x+=f[0]*k*.5;n.z+=f[1]*k*.5}v.v*=.93;emit('thump',v,s)}}}
}
// --- Fahndung
let ct=0;const cars=()=>vehicles.filter(v=>v.ai==='cop'&&v.hp>0);
function wantedTick(dt,eye){P.bust=Math.max(0,(P.bust||0)-dt*.4);if(!wanted.lv){for(const v of cars())if(Math.hypot(v.x-eye.x,v.z-eye.z)>60){v.ai=null}wanted.heat=Math.max(0,wanted.heat-dt*.03);return}
  wanted.lost=G.t-wanted.seen;const hide=14+wanted.lv*7;if(wanted.lost>hide){clearWanted();emit('escaped');return}
  const L=wanted.lv,cs=cars(),fs=N.filter(n=>n.cop&&n.st==='cop'&&!n.leave).length;if((ct-=dt)<0){ct=rnd(2.5,5)-L*.3;const inC=Math.abs(eye.x)<340&&eye.z>0&&eye.z<370;
    if(cs.length<Math.ceil(L*.8)&&inC)for(let t=0;t<30;t++){const i=Math.random()*9|0,j=Math.random()*5|0,x=VX[i],z=HZ[j],d=Math.hypot(x-eye.x,z-eye.z);if(d<65||d>150||vehicles.some(o=>Math.hypot(o.x-x,o.z-z)<9))continue;const v=spawn('polizei',x,z,Math.atan2(x-eye.x,z-eye.z),{ai:'cop',crew:2});emit('siren',v);break}
    else if(fs<L*2&&!inC)for(let t=0;t<20;t++){const a=rnd(6.28),r=rnd(38,55),x=eye.x+Math.cos(a)*r,z=eye.z+Math.sin(a)*r;if(ground(x,z)<1)continue;cop(x,z,{dmg:4+L});break}}
  for(const v of cs)copDrive(v,dt,eye,L)}
function copDrive(v,dt,eye,L){const tg=wanted.lost<4?P.pos:wanted.last,dx=tg.x-v.x,dz=tg.z-v.z,d=Math.hypot(dx,dz);if(wanted.lost>3&&d<40&&P.car&&los(V3(v.x,v.y+1.3,v.z),V3(P.pos.x,P.pos.y+1.2,P.pos.z))||d<14){wanted.seen=G.t;wanted.last.copy(P.pos)}
  if(d<15&&(!P.car||Math.abs(P.car.v)<3)){v.v=damp(v.v,0,4,dt);drive(v,0,0,true,dt);if(v.crew&&Math.abs(v.v)<1.5){const f=fwd(v.yaw);for(let i=0;i<v.crew;i++){const s=i?1:-1;cop(v.x+f[1]*s*1.7,v.z-f[0]*s*1.7,{dmg:4+L*.8})}v.crew=0;emit('door',v)}return}
  let tx=tg.x,tz=tg.z;const nx=VX.reduce((a,b)=>Math.abs(b-v.x)<Math.abs(a-v.x)?b:a),nz=HZ.reduce((a,b)=>Math.abs(b-v.z)<Math.abs(a-v.z)?b:a);if(d>18&&Math.abs(tg.x)<320&&tg.z>10&&tg.z<350){const onV=Math.abs(v.x-nx)<7,onH=Math.abs(v.z-nz)<7,tnx=VX.reduce((a,b)=>Math.abs(b-tg.x)<Math.abs(a-tg.x)?b:a),tnz=HZ.reduce((a,b)=>Math.abs(b-tg.z)<Math.abs(a-tg.z)?b:a);const tv=Math.abs(tg.x-tnx)<Math.abs(tg.z-tnz);
    if(tv){if(onV&&Math.abs(nx-tnx)<1){tx=nx;tz=tg.z}else if(onH){tx=tnx;tz=nz}else{tx=nx;tz=HZ.reduce((a,b)=>Math.abs(b-tg.z)+Math.abs(b-v.z)<Math.abs(a-tg.z)+Math.abs(a-v.z)?b:a)}}else{if(onH&&Math.abs(nz-tnz)<1){tz=nz;tx=tg.x}else if(onV){tz=tnz;tx=nx}else{tz=nz;tx=VX.reduce((a,b)=>Math.abs(b-tg.x)+Math.abs(b-v.x)<Math.abs(a-tg.x)+Math.abs(a-v.x)?b:a)}}}
  const e=angDiff(Math.atan2(v.x-tx,v.z-tz),v.yaw),l=Math.hypot(tx-v.x,tz-v.z);if(v.back>0){v.back-=dt;drive(v,-1,clamp(e*2,-1,1),false,dt);return}const sp=Math.min(16+L*3.5,Math.abs(e)>.5?8:7+l*.75);drive(v,v.v<sp?1:-.6,clamp(-e*2.4,-1,1),false,dt);if(Math.abs(v.v)<.8){v.stk=(v.stk||0)+dt;if(v.stk>1.4){v.stk=0;v.back=1.5}}else v.stk=0}
export function drawNpc(extra=[]){for(const c of crowds)c.begin();for(const n of N)if(!n.hide&&!n.own&&seen(n.x,n.z,130,7))crowds[n.body].put({x:n.x,y:n.y,z:n.z,yaw:n.yaw,ph:n.ph,am:n.am,pose:n.pose,fall:n.st==='dead'?n.fall:n.fl*.5,cols:n.cols,s:n.s,fat:n.fat});for(const c of crowds)c.end();for(const n of N)if(n.own){n.own.begin();if(!n.hide)n.own.put({x:n.x,y:n.y,z:n.z,yaw:n.yaw,ph:n.ph,am:n.am,pose:n.pose,fall:n.st==='dead'?n.fall:n.fl*.5,cols:n.cols,s:n.s,fat:n.fat});n.own.end()}}
