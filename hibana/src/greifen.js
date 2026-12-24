// Dinge zum Anfassen: liegen, rollen, fallen, lassen sich mit beiden Haenden greifen, werfen und benutzen
import {T,V3,G,rnd,clamp,emit} from './core.js';import {Geo} from './geo.js';import {cityMat} from './city.js';import {floorAt,collide} from './map.js';import {P,give,equip,rumble,main,setPose} from './player.js';import {WEAPONS,weaponMesh} from './weapons.js';import {sfx} from './audio.js';import {vehicles,fwd} from './vehicles.js';import {N,hit} from './npc.js';import {blood} from './fx.js';import {curb} from './missions.js';
export const things=[];let sc,ph=null;const v=V3(),v2=V3(),d=V3(),q=new T.Quaternion(),q2=new T.Quaternion(),AX=V3();
const lathe=(g,p,o)=>g.tube(p.map(([y,r])=>[0,y,0,r]),{m:16,...o});
// r: Rollradius/Hoehe des Schwerpunkts, s: Greifumfang, trink: heilt, kg
const KINDS={
  dose:{n:'Getränkedose',r:.033,s:.06,kg:.35,trink:6,roll:1,make(g,i){const c=[[.75,.05,.06],[.05,.22,.6],[.05,.45,.2],[.9,.75,.1]][i%4];lathe(g,[[-.058,.024],[-.052,.032],[.048,.033],[.057,.027]],{c,g:.85});lathe(g,[[.057,.027],[.06,.0275],[.061,.024]],{c:[.75,.76,.78],g:.95});g.box(0,.061,.004,.012,.002,.02,{c:[.7,.7,.72],g:.9});lathe(g,[[-.012,.0334],[.014,.0334]],{c:[.92,.92,.9],g:.6,caps:false})}},
  flasche:{n:'Glasflasche',r:.034,s:.06,kg:.6,trink:8,roll:1,bruch:1,make(g,i){const c=[[.12,.05,.015],[.03,.16,.06],[.5,.6,.62]][i%3];lathe(g,[[-.11,.03],[-.105,.034],[.03,.034],[.062,.026],[.085,.0145],[.13,.0135],[.135,.0155],[.142,.0155]],{c,g:.95});lathe(g,[[-.07,.0344],[.012,.0344]],{c:[.88,.84,.72],g:.15,caps:false});lathe(g,[[.142,.0158],[.149,.0145]],{c:[.75,.6,.2],g:.8})}},
  becher:{n:'Kaffeebecher',r:.04,s:.07,kg:.2,trink:5,roll:1,make(g){lathe(g,[[-.055,.03],[.05,.041]],{c:[.86,.84,.8],g:.2});lathe(g,[[-.02,.0365],[.025,.0395]],{c:[.35,.2,.11],g:.1,caps:false});lathe(g,[[.05,.043],[.056,.043],[.062,.036]],{c:[.06,.06,.065],g:.4})}},
  karton:{n:'Karton',r:.15,s:.2,kg:1.2,make(g){g.box(0,-.15,0,.42,.3,.32,{c:[.56,.41,.26],g:.08});g.box(0,-.151,0,.424,.303,.05,{c:[.72,.6,.4],g:.4});g.box(0,.149,0,.05,.004,.322,{c:[.72,.6,.4],g:.4})}},
  kegel:{n:'Verkehrskegel',r:.24,s:.2,kg:1.5,make(g){g.box(0,-.24,0,.3,.025,.3,{c:[.09,.09,.1],g:.25});lathe(g,[[-.215,.115],[-.05,.075]],{c:[.92,.24,.04],g:.3});lathe(g,[[-.05,.076],[.06,.05]],{c:[.92,.92,.92],g:.55});lathe(g,[[.06,.05],[.24,.022]],{c:[.92,.24,.04],g:.3})}},
  ball:{n:'Ball',r:.11,s:.13,kg:.4,roll:1,sprung:.72,make(g){g.ball(0,0,0,.11,.11,.11,{c:[.85,.34,.08],g:.3,h:12,m:18});for(const a of[0,Math.PI/2])g.push(0,0,0,a).tube([[0,-.004,0,.1112],[0,.004,0,.1112]],{c:[.05,.04,.04],m:24,caps:false}).pop();g.push(0,0,0,0,Math.PI/2).tube([[0,-.004,0,.1112],[0,.004,0,.1112]],{c:[.05,.04,.04],m:24,caps:false}).pop()}},
  geld:{n:'Geldbörse',r:.014,s:.08,kg:.2,make(g){g.box(0,-.012,0,.115,.012,.09,{c:[.16,.08,.045],g:.35});g.box(0,.001,.002,.113,.011,.088,{c:[.19,.1,.055],g:.35});g.box(.004,-.001,.003,.112,.004,.09,{c:[.72,.68,.55],g:.05});g.box(.05,-.006,0,.018,.012,.02,{c:[.13,.065,.035],g:.4})}}};
const GEOS={};const geo=(k,i)=>{const n=k+(k==='dose'?i%4:k==='flasche'?i%3:0);if(!GEOS[n]){const g=new Geo();KINDS[k].make(g,i);GEOS[n]=g.build()}return GEOS[n]};
export const initGreifen=s=>{sc=s};
/** Ding in die Welt legen. o: w Waffe, a Munition, cash, t Lebensdauer, vel */
export function thing(k,x,y,z,o={}){let m,K;if(o.w){m=weaponMesh(o.w);K={n:WEAPONS[o.w].n,r:.03,s:.14,kg:2,flat:1};m.rotation.set(0,rnd(6.28),Math.PI/2)}else{K=KINDS[k];m=new T.Mesh(geo(k,Math.random()*12|0),cityMat.world);m.castShadow=true;m.rotation.y=rnd(6.28)}m.position.set(x,y,z);sc.add(m);const t={k,K,m,v:o.vel||V3(),w3:V3(),rest:false,t:1e9,...o};things.push(t);return t}
export function drop(t){t.m.removeFromParent();const i=things.indexOf(t);if(i>=0)things.splice(i,1);for(const s of['right','left'])if(P.hands[s].hold===t)P.hands[s].hold=null;if(ph===t)ph=null}
/** Aufheben: Waffen kommen in die Hand und ins Inventar, Geld in die Tasche, alles andere haelt die Hand */
export function take(t,h){if(t.w){const k=t.w;give(k,t.a??(k==='smg'?32:WEAPONS[k].mag||0));drop(t);equip(k);rumble(.7,60,h?.s||'both');sfx('reload',null,{v:.4,r:1.2});emit('took',WEAPONS[k].n);return}
  if(t.cash){P.money+=t.cash;sfx('cash',null,{v:.6});emit('took','+¥h '+t.cash);drop(t);rumble(.5,40,h?.s||'both');return}
  t.rest=false;t.fly=0;t.t=1e9;if(h){h.hold=t}else{ph=t;if(P.w!=='faust')equip('faust')}t.held=h||'pc';t.amb=false;rumble(.5,40,h?.s||'both');sfx('ping',null,{v:.15,r:.6})}
export const holding=()=>ph;
export function letGo(t,vel){t.held=null;t.v.copy(vel).clampLength(0,16);t.w3.set(rnd(-4,4),rnd(-3,3),rnd(-4,4)).multiplyScalar(Math.min(1,vel.length()/4));t.rest=false;t.thrown=vel.length()>3?1.5:0;t.t=90;if(ph===t)ph=null}
/** Waffe aus der Hand legen */
export function dropWeapon(vel){const k=P.w;if(k==='faust')return;P.ws=P.ws.filter(x=>x!==k);v.copy(G.head);let q0=null;const h=main();if(h.wp&&h.g.visible){h.wp.updateWorldMatrix(true,false);h.wp.matrixWorld.decompose(v,q,v2);q0=q.clone()}else{d.set(0,0,-1).applyQuaternion(G.headQ);v.addScaledVector(d,.6);v.y-=.35}equip('faust');const t=thing('',v.x,v.y,v.z,{w:k,a:0,t:120,vel:vel?vel.clone():V3(d.x*2,1,d.z*2)});if(q0)t.m.quaternion.copy(q0);return t}
/** Naechstes greifbares Ding: um die Hand oder in Zeigerichtung */
export function nearest(p,dir,reach=.2,far=2.4){let b=null,bd=1e9;for(const t of things){if(t.held||t.fly)continue;const o=t.m.position,l=o.distanceTo(p),s=t.K.s;let e=1e9;if(l<reach+s)e=l;else if(dir&&l<far){v2.subVectors(o,p).divideScalar(l);const a=Math.acos(clamp(v2.dot(dir),-1,1));if(a<.2+s/l*.7)e=1+a*3+l*.3}if(e<bd){bd=e;b=t}}return b}
const wv=V3();let amb=0,seenS=0;
/** VR-Haende: greifen, halten, loslassen, trinken */
export function handsTick(dt,ui){if(!G.vr)return;for(const s of['right','left']){const h=P.hands[s];if(!h.on)continue;h.g.updateWorldMatrix(true,false);v.setFromMatrixPosition(h.g.matrixWorld);d.set(0,0,-1).transformDirection(h.g.matrixWorld);wv.copy(h.vel).applyQuaternion(P.rig.quaternion);(h.va||=V3()).lerp(wv,1-Math.exp(-25*dt));
    if(h.hold){const t=h.hold;h.grabbed=true;if(!h.grip||ui&&0){h.hold=null;letGo(t,h.va.clone().multiplyScalar(1.15));continue}}
    else if(h.gripE&&!ui&&!P.car&&!(h===main()&&P.w!=='faust')&&!(P.two&&h!==main())){const t=nearest(v,d);if(t){h.grabbed=true;h.gripE=false;if(t.m.position.distanceTo(v)>.3){t.fly=1;t.to=h;t.fs=t.m.position.clone();t.ft=0;rumble(.25,30,s)}else take(t,h)}}
    // Zeigen auf greifbares Ding: sanftes Ruetteln als Rueckmeldung
    else if(!h.grip&&!ui&&!P.car){const t=nearest(v,d,.2,1.2);if(t&&h.near!==t)rumble(.12,18,s);h.near=t}
    // Doppelt druecken legt die Waffe weg
    if(h===main()&&P.w!=='faust'&&h.gripE&&!ui&&!P.car){if(G.t-(h.gt||-9)<.35){h.gripE=false;dropWeapon(h.va)}h.gt=G.t}}}
const local=(t,o,qq)=>{t.m.position.copy(o);t.m.quaternion.copy(qq)};
export function tickThings(dt){amb-=dt;if(amb<0){amb=1.5;scatter()}const e=G.head;
  for(let i=things.length-1;i>=0;i--){const t=things[i],m=t.m,p=m.position,K=t.K;if(!t.held)t.t-=dt;if(t.t<=0){drop(t);continue}
    const dd=Math.hypot(p.x-e.x,p.z-e.z);m.visible=dd<55;if(t.amb&&dd>75){drop(t);continue}
    if(t.fly){t.ft+=dt/.16;const h=t.to;if(!h.grip||!h.on){t.fly=0;t.rest=false;continue}h.g.updateWorldMatrix(true,false);v.setFromMatrixPosition(h.g.matrixWorld);p.lerpVectors(t.fs,v,Math.min(1,t.ft));if(t.ft>=1){t.fly=0;take(t,h)}continue}
    if(t.held){if(t.held==='pc'){d.set(.2,-.22,-.55).applyQuaternion(G.headQ).add(e);local(t,d,q.copy(G.headQ));if(P.car||P.dead)letGo(t,V3())}else{const h=t.held;h.g.updateWorldMatrix(true,false);h.g.matrixWorld.decompose(v,q,v2);local(t,v,q)}
      // Trinken: Dose oder Flasche an den Mund
      if(K.trink&&!t.leer){v.copy(e);v.y-=.09;if(G.vr?p.distanceTo(v)<.17:t.sip){t.st=(t.st||0)+dt;if(t.st>.9){t.leer=true;P.hp=Math.min(100,P.hp+K.trink);P.stam=1;sfx('ping',null,{v:.3});emit('took','Ausgetrunken')}}}continue}
    // Autos schieben Dinge weg
    if(dd<45)for(const c of vehicles){if(c.K.boat||Math.abs(c.v)<1.2)continue;const f=fwd(c.yaw),x=p.x-c.x,z=p.z-c.z,a=x*f[0]+z*f[1],b=x*f[1]-z*f[0];if(Math.abs(a)<c.K.L/2+.15&&Math.abs(b)<c.K.W/2+.12&&p.y<c.y+1){t.v.set(f[0]*c.v*1.1+f[1]*b*2,2+Math.abs(c.v)*.12,f[1]*c.v*1.1-f[0]*b*2);t.w3.set(rnd(-9,9),rnd(-6,6),rnd(-9,9));t.rest=false;sfx('thump',p,{v:.4,r:1.5});break}}
    // Anstossen mit dem Fuss
    if(t.rest&&!t.w&&!P.car&&P.speed>1.4&&Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<.3+K.r&&Math.abs(p.y-P.pos.y)<.5&&K.kg<2){v.set(p.x-P.pos.x,0,p.z-P.pos.z).normalize();t.v.copy(v).multiplyScalar(P.speed*.9/Math.max(.5,K.kg));t.v.y=.6;t.w3.set(v.z*8,0,-v.x*8);t.rest=false}
    if(t.rest)continue;
    const st=Math.min(dt,.04);t.v.y-=9.8*st;const sp=t.v.length(),n=Math.max(1,Math.ceil(sp*st/.12));for(let j=0;j<n;j++){p.addScaledVector(t.v,st/n);v.set(p.x,0,p.z);const c={x:p.x,z:p.z},hw=collide(c,Math.max(.05,K.r),p.y-K.r+.02,p.y+K.r);if(hw>.001){v.set(c.x-p.x,0,c.z-p.z);const l=v.length();if(l>1e-4){v.divideScalar(l);const k=t.v.dot(v);if(k<0){t.v.addScaledVector(v,-k*(1.35));bump(t,-k)}}p.x=c.x;p.z=c.z}
      const f=floorAt(p.x,p.z,p.y+.15)+K.r;if(p.y<f){p.y=f;if(t.v.y<0){const k=-t.v.y;bump(t,k);t.v.y=k>.7?k*(K.sprung||.28):0;const fr=K.roll?.94:.6;t.v.x*=fr;t.v.z*=fr;t.w3.multiplyScalar(.6)}t.gnd=true}else t.gnd=false}
    if(!things.includes(t))continue;
    if(t.gnd){const k=Math.exp(-(K.roll?1.1:7)*st);t.v.x*=k;t.v.z*=k}const s=Math.hypot(t.v.x,t.v.z);
    if(t.gnd&&K.roll&&s>.05){// rollen: liegende Achse quer zur Bewegung
      AX.set(t.v.z/s,0,-t.v.x/s);m.quaternion.premultiply(q.setFromAxisAngle(AX,s*st/K.r));if(!K.sprung){v.set(0,1,0).applyQuaternion(m.quaternion);v2.copy(AX);if(v.dot(v2)<0)v2.negate();q.setFromUnitVectors(v,v2);m.quaternion.premultiply(q2.identity().slerp(q,1-Math.exp(-9*st)))}}
    else if(!t.gnd){const w=t.w3.length();if(w>.01)m.quaternion.premultiply(q.setFromAxisAngle(AX.copy(t.w3).divideScalar(w),w*st))}
    else{// flach hinlegen
      if(t.w){v.set(1,0,0).applyQuaternion(m.quaternion);v2.set(0,v.y<0?-1:1,0)}else{v.set(0,1,0).applyQuaternion(m.quaternion);v2.set(0,Math.abs(v.y)>.6||!K.roll?Math.sign(v.y)||1:0,0);if(!v2.y)v2.set(v.x,0,v.z).normalize();if(K.sprung)v2.copy(v)}q.setFromUnitVectors(v,v2);m.quaternion.premultiply(q2.identity().slerp(q,1-Math.exp(-12*st)));if(sp<.25&&v.dot(v2)>.999)t.rest=true}
    // Geworfenes trifft Leute
    if(t.thrown>0){t.thrown-=dt;if(sp>4)for(const n of N){if(n.st==='dead'||n.ally)continue;if(Math.hypot(n.x-p.x,n.z-p.z)<.32+K.r&&p.y>n.y&&p.y<n.y+1.85){const dm=Math.min(45,sp*K.kg*2.2),dir=t.v.clone().normalize();hit(n,dm,dir,p.clone(),'player',p.y-n.y>1.48?'kopf':'rumpf');sfx('thump',p,{v:.9});t.v.multiplyScalar(-.2);t.thrown=0;bump(t,sp);break}}}
    if(p.y<-40)t.t=0}}
function bump(t,k){if(k<1)return;const p=t.m.position;if(t.K.bruch&&k>4.2&&!t.w){sfx('glass',p,{v:.8,r:1.3});t.t=0;return}if(k>1.2)sfx(t.w?'click':'thump',p,{v:Math.min(.6,k*.09),r:t.w?.7:t.K.r<.05?2.2:1.4})}
/** Alltagsdinge am Strassenrand */
function scatter(){if(P.inside||P.pos.y<-1)return;if(things.filter(t=>t.amb).length>=12)return;const a=rnd(6.28),r=rnd(14,46),x=P.pos.x+Math.cos(a)*r,z=P.pos.z+Math.sin(a)*r,c=curb(x,z,40);if(!c||Math.hypot(c.x-P.pos.x,c.z-P.pos.z)>55||Math.hypot(c.x-P.pos.x,c.z-P.pos.z)<9)return;const f=fwd(c.yaw),o=rnd(2.1,3.2),px=c.x-f[1]*o,pz=c.z+f[0]*o,k=['dose','dose','flasche','becher','karton','kegel'][Math.random()*6|0];const p={x:px,z:pz},y=floorAt(px,pz,c.y+1);if(Math.abs(y-c.y)>.6||collide(p,.25,y+.1,y+.6)>.01)return;thing(k,px,y+KINDS[k].r,pz,{amb:true})}
