// Dauerhafte Bedrohung: Angst, Glöckchenschnüre, wandernde Puppe, Stromausfall, Überraschungen in Schränken und an Fenstern
import {T,G,V3,clamp,damp,rnd,rng,pick,emit,on,after,script} from './core.js';
import {A} from './assets.js';
import {litMesh,point,canvasTex} from './gfx.js';
import {N,floorY,roomAt,los,cell} from './nav.js';
import {W,flick,blackout} from './world.js';
import {P,interact,removeInteract,rumble} from './player.js';
import {Y,comeBack} from './yaga.js';
import {sfx,layer} from './audio.js';
import {message,UI} from './ui.js';
import {LO,addLoose,dropLoose} from './grab.js';
import {Q,avail} from './story.js';
import {jack,scareOK} from './scares.js';
import {FL} from './parts.js';
const F=k=>!!G.flags[k],v=V3(),v2=V3();
const far=()=>!Y.on||Y.dist>8;
const sees=(p,k=.35)=>{v.copy(p).sub(G.head).setY(0).normalize();return v.x*-Math.sin(G.headYaw)+v.z*-Math.cos(G.headYaw)>k&&los(G.head,p)};
// --- Glöckchenschnüre: gebückt darunter durch, abnehmen oder verraten werden
const SP=[['corr0',5.4],['corr0',11.6],['corr1',5.8],['corr1',11.2],['corrC',4.6],['corrC',9.2]];let str=[];
function strings(seed){
  for(const s of str){s.g.removeFromParent();removeInteract(s.i)}str=[];const R=rng(seed+31),c=SP.map(s=>[R(),s]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]),n=[2,3,4][G.diff];
  for(const[r,x]of c.slice(0,n)){const q=A.level.rooms[r],y=q[4]+1.2,z0=q[1]+.12,z1=q[3]-.12,g=new T.Group(),pt=[];for(let i=0;i<=10;i++){const t=i/10;pt.push(V3(0,-.09*Math.sin(t*Math.PI),z0+(z1-z0)*t))}
    g.add(litMesh(new T.TubeGeometry(new T.CatmullRomCurve3(pt),16,.0035,4),{color:0x9a1c12,roughness:.9},r,1.6));g.bells=[];for(const t of[.2,.42,.6,.83]){const b=litMesh(new T.SphereGeometry(.019,8,6),{color:0xb08a3a,roughness:.3,metalness:.4},r,1.8);b.position.copy(new T.CatmullRomCurve3(pt).getPoint(t));b.position.y-=.022;g.add(b);g.bells.push(b)}
    g.position.set(x,y,0);W.rooms[r].add(g);const s={g,x,y,r,side:0,cd:0,sw:0,on:true};
    s.i=interact({pos:V3(x,y-.08,(z0+z1)/2),r:.22,room:r,label:()=>'Glöckchenschnur vorsichtig lösen',use:()=>{s.on=false;g.visible=false;sfx('chime',s.i.pos.clone(),{v:.12,r:2.4,ref:1});emit('noise',{p:s.i.pos.clone(),r:1.6,k:'glocke'});rumble('both',.2,40)},on:()=>s.on});str.push(s)}
}
let told=0;
function tickStrings(dt){for(const s of str){if(!s.on)continue;s.cd-=dt;s.sw*=Math.exp(-1.6*dt);s.g.bells.forEach((b,i)=>{b.position.x=Math.sin(G.t*15+i*2)*.03*s.sw});s.g.visible=G.chapter>1;
  if(G.chapter<2||P.room!==s.r){s.side=0;continue}const sd=Math.sign(P.pos.x-s.x)||1;if(s.side&&sd!==s.side&&G.head.y>s.y-.02&&s.cd<0){s.cd=2.5;s.sw=1;for(let i=0;i<4;i++)after(i*.13,()=>sfx('keys',V3(s.x,s.y,P.pos.z),{v:.75,r:1.7+i*.12,ref:3}));emit('noise',{p:P.pos.clone(),r:19,k:'glocke'});rumble('both',.8,200);P.shake=.3;G.fear=Math.min(1,G.fear+.2);if(!told){told=1;message('Glöckchen! Sie hat Schnüre gespannt.\nGebückt kommst du darunter durch.',3.5)}if(!Y.on&&Y.back>12)Y.back=12}s.side=sd}}
// --- Die Puppe: bewegt sich nur, wenn niemand hinsieht
let doll=null,dt0=60,dseen=false,dcool=0;
function dollReset(){doll=null;dt0=rnd(70,120);dseen=false}
function tickDoll(dt){
  if(G.chapter!==2)return;if(doll&&!LO.includes(doll))doll=null;dt0-=dt;
  if(doll){const p=v2.copy(doll.pos);if(doll.hold){if(!doll.lau){doll.lau=1;sfx('laugh1',p.clone(),{v:.8,r:1.5,ref:1.5});rumble('both',.7,300);after(1.6,()=>{if(doll&&doll.hold){flick(P.room,1,1.6);emit('noise',{p:P.pos.clone(),r:9,k:'puppe'});sfx('baby',G.head.clone(),{v:.7,r:1.2});dropLoose(doll);doll=null;dt0=rnd(150,240);message('Sie war eben noch in deiner Hand.',3)}})}return}
    if(sees(p)&&p.distanceTo(G.head)<6){if(!dseen){dseen=true;dt0=Math.max(dt0,rnd(4,9));sfx(pick(['whisp1','tick','mbox']),p.clone(),{v:.5,ref:1.5});G.fear=Math.min(1,G.fear+.12)}return}
    if(dt0>0||!far())return}
  else if(dt0>0||!far())return;
  if(P.hidden||P.room==='stair'||P.room==='yard'||P.speed>2)return;
  // Platz hinter dem Spieler, zur Not im Tuerrahmen
  for(let i=0;i<14;i++){const a=G.headYaw+Math.PI+rnd(-1.1,1.1),d=rnd(1.3,3),x=P.pos.x-Math.sin(a)*d*1,z=P.pos.z-Math.cos(a)*d,y=P.pos.y;if(roomAt(x,z,y+.2)!==P.room)continue;v.set(x,y+.5,z);if(sees(v,.2)||!los(G.head,V3(x,y+1,z))||N.props.some(p=>Math.abs(p.y-y)<1&&Math.hypot(p.x-x,p.z-z)<p.rad))continue;
    if(doll)dropLoose(doll);doll=addLoose('doll',P.room,x,0,z,Math.atan2(G.head.x-x,G.head.z-z),{nm:'Die Puppe'});doll.stalk=1;dseen=false;dt0=rnd(14,34);sfx('stepw'+(Math.random()*5|0),V3(x,y,z),{v:.28,r:1.9,ref:1});return}
  dt0=3;
}
// --- Stromausfall
let trip=0;
export const tripped=()=>!!Q.trip;
export function untrip(){Q.trip=0;trip=rnd(260,420);blackout(true);sfx('zap',V3(2.6,-1.4,.5),{v:1});for(const r in W.lamp)flick(r,rnd(1,3),1.4);emit('noise',{p:V3(2.6,-2,.6),r:8,k:'laut'});message('Der Hebel rastet ein.',2)}
function tickTrip(dt){if(!F('power')||Q.trip||G.chapter!==2||Y.state==='chase'||P.pos.y<-1)return;if((trip-=dt)<0){Q.trip=1;for(const r in W.lamp)flick(r,1.6,1.6);script(function*(){yield 1.5;blackout(false);sfx('zap',G.head.clone(),{v:1.1});sfx('thump1',null,{v:.9});P.shake=.3;yield 2.5;sfx('laugh2',V3(2.6,-1.5,2),{v:1,ref:5});yield 1.5;message('Jemand hat unten im Keller den Hebel umgelegt.',4)},'scare')}}
// --- Angst: Dunkel und Nähe nähren sie, Licht und Verstecke beruhigen
let br=0,wh=0,hinted=0,trem=0;
function tickFear(dt){
  if(G.chapter<2){G.fear=0;return}const lit=P.lightOn||P.skullOn||P.lamp||P.lightLv>.42,near=Y.on&&Y.dist<8&&Math.abs(P.pos.y-Y.pos.y)<2,ch=Y.state==='chase';
  G.fear=clamp(G.fear+dt*(ch?.09:near?.03:0)+dt*(lit?-.035:P.hidden?-.012:.009+.003*G.diff));const f=G.fear;
  if(f>.55&&!hinted){hinted=1;message('Die Dunkelheit kriecht in dich hinein. Licht hilft.',4)}
  if(f>.5&&(br-=dt)<0){br=rnd(5,7)-f*2.4;sfx('breath_p',null,{v:(f-.4)*.55,r:1.05+f*.2});if(f>.78&&!P.hidden)emit('noise',{p:P.pos.clone(),r:2.6+f*1.6,k:'atem'})}
  if(f>.62&&(wh-=dt)<0){wh=rnd(9,20);const a=rnd(6.3);sfx(pick(['whisp1','whisp2','cry','breath_y']),G.head.clone().add(V3(Math.sin(a)*1.1,0,Math.cos(a)*1.1)),{v:.55,r:rnd(.75,1.05),ref:1})}
  UI.fu.v.value=Math.max(UI.fu.v.value,(f-.5)*.75+(f>.5?Math.sin(G.t*4.2)*.03:0));
}
/** Zittern der Haende, von player.js abgefragt */
export const tremble=()=>G.set.scares?Math.max(0,G.fear-.55)*.006:0;
// --- Was hinter Tueren und Fenstern wartet
function surprise(f,k){
  if(k==='!sie'&&far()){f.to=1;jack(f.p.x+Math.sin(f.p.yaw)*.24,f.p.y-.24,f.p.z+Math.cos(f.p.yaw)*.24,f.p.room);f.loot=null;G.fear=1;return}
  if(!far())return;const p=f.pos.clone();f.loot=null;
  if(k==='!ratte'){sfx('rat2',p,{v:1.1,ref:2});sfx('scurry',p,{v:.9});rumble('both',.9,220);P.shake=.35;G.fear=Math.min(1,G.fear+.12)}
  if(k==='!spinne'){sfx('scuttle',p,{v:1,ref:1.5});emit('spider');G.fear=Math.min(1,G.fear+.1)}
  if(k==='!fluestern'){sfx('whisp2',p,{v:1.2,ref:1.2});flick(f.p.room,1.2,1.4)}
  if(k==='!kichern'){sfx('mbox',p,{v:.8});after(2.2,()=>{sfx('laugh1',p,{v:.8,r:1.4});emit('noise',{p,r:9,k:'kichern'})})}
  if(k==='!hand'){sfx('sting2',null,{v:.8});sfx('scream3',p,{v:.7,r:1.3});f.to=0;f.spd=4;rumble('both',1,300);P.shake=.8;G.fear=Math.min(1,G.fear+.3);after(.3,()=>message('Etwas hat die Klappe von innen zugezogen.',3))}
}
function winScare(f){const w=f.win;sfx('mwind',f.pos.clone(),{v:1,ref:3});if(!far()||f.jk||Math.random()<.45)return;f.jk=1;script(function*(){yield rnd(2.5,6);if(f.open<.3||G.head.distanceTo(f.pos)>3.4)return;const p=f.pos.clone();sfx('crow',p,{v:1.2,ref:2});yield .5;f.to=0;f.spd=5;sfx('thump2',p,{v:1.2});sfx('sting0',null,{v:.7});rumble('both',1,240);P.shake=.7;G.fear=Math.min(1,G.fear+.25);emit('noise',{p,r:10,k:'fenster'})},'scare')}
// --- Schrift, die erscheint, wenn man wegsieht
const WR=[['bed',2.6,4.55,.13,0,'ТЫ МОЯ'],['kitchen',.13,1.75,1.4,Math.PI/2,'Я ГОЛОДНА'],['corr1',11.8,4.75,5.13,0,'ОБЕРНИСЬ'],['study',4.87,4.8,9.6,-Math.PI/2,'НЕ ДЫШИ'],['corr0',7.2,1.8,6.67,Math.PI,'Я РЯДОМ']];let wr=[],wt=0;
function writing(seed){for(const m of wr)m.removeFromParent();wr=WR.map(([r,x,y,z,a,t])=>{const tx=canvasTex(512,192,(c)=>{const R=rng(seed+x*9|0);c.textAlign='center';c.textBaseline='middle';c.font='bold 82px serif';c.fillStyle='#5c0a06';for(let i=0;i<4;i++){c.globalAlpha=.45;c.fillText(t,256+R()*5,78+R()*5)}for(let i=0;i<16;i++){const X=70+R()*370,h=R()*85;c.globalAlpha=.75;c.fillRect(X,92,2.5+R()*2,h);c.beginPath();c.arc(X+1.5,92+h,3.2,0,7);c.fill()}});
  const m=litMesh(new T.PlaneGeometry(1.35,.5),{map:tx,transparent:true,depthWrite:false,roughness:.35,polygonOffset:true,polygonOffsetFactor:-3},r);m.position.set(x,y,z);m.rotation.y=a;m.visible=false;W.rooms[r].add(m);return m});wt=rnd(90,150)}
function tickWrite(dt){if(G.chapter!==2)return;if((wt-=dt)>0)return;wt=2;const c=wr.filter(m=>!m.visible&&m.userData.room===P.room&&!sees(m.position,.1)&&m.position.distanceTo(G.head)>1);if(!c.length)return;const m=pick(c);m.visible=true;wt=rnd(110,200);sfx('scuttle',m.position.clone(),{v:.45,r:.6,ref:1.5});sfx('drip',m.position.clone(),{v:.8,ref:2})}
export function initDread(){on('opened',(f,k)=>{if(typeof k==='string'&&k[0]==='!')surprise(f,k)});on('window',winScare);
  let bh=0;on('sniffs',id=>{if(P.hidden?.id===id&&bh<3){bh++;message(G.vr?'Beide Grifftasten halten: Luft anhalten.':'Umschalt halten: Luft anhalten.',3)}});on('chase',()=>{G.fear=Math.min(1,G.fear+.25)})}
export function resetDread(seed){G.fear=0;Q.trip=0;trip=rnd(200,330);told=0;strings(seed);dollReset();writing(seed)}
export function tickDread(dt){if(G.mode!=='play')return;tickFear(dt);tickStrings(dt);if(G.set.scares){tickDoll(dt);tickTrip(dt);tickWrite(dt)}if(W.draft)layer('wind',.13+W.draft*.5)}
G.fear=0;
