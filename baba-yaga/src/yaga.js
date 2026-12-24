// Baba Jaga: Sinne, Entscheidungen, Bewegung, Fangszene
import {T,G,V3,clamp,lerp,damp,rnd,pick,emit,on,script,cancel,smooth,angDiff,shuffle} from './core.js';
import {A} from './assets.js';
import {skinned,point,U} from './gfx.js';
import {gorePrep,goreMat,eyeGlow,EYE} from './gore.js';
import {N,LV,floorY,roomAt,path,pathLen,los,hearing,roomPoint,lvOf} from './nav.js';
import {W,flick} from './world.js';
import {P,rumble,noSlat} from './player.js';
import {sfx,layer,heart} from './audio.js';
import {say,fade,UI} from './ui.js';
export const D=[ // leicht, normal, Albtraum
 {walk:.95,run:2.5,hear:.75,see:.42,check:.08,pull:.10,lose:3.2,range:9,bold:.5},
 {walk:1.05,run:2.7,hear:.95,see:.58,check:.18,pull:.26,lose:4.5,range:12,bold:.8},
 {walk:1.25,run:2.83,hear:1.2,see:.95,check:.32,pull:.45,lose:6.5,range:15,bold:1.1}];
export const Y={pos:V3(0,-50,0),yaw:0,state:'away',path:null,i:0,see:0,t:0,used:{},heat:.3,menace:0,on:false,speed:0,avail:()=>true,log:[]};
const v=V3(),v2=V3(),q=new T.Quaternion(),q2=new T.Quaternion(),X=V3(1,0,0),bones={};let mx,act={},cur=null,breath=null,g;
const dd=()=>{const d=D[G.diff],n=Math.min(4,G.night-1)*.035;const h=Y.hex||1;return{...d,walk:d.walk*(1+n)*h,run:d.run*(1+n)*h,hear:d.hear*(1+n),see:d.see*(1+n)*(Y.blind||1)}};
export function initYaga(scene){
  const m=A.glb.yaga;g=Y.g=new T.Group();g.add(m.scene);Y.m=m.scene;scene.add(g);g.visible=false;
  m.scene.traverse(o=>{if(o.isBone)bones[o.name.replace('Base_Human','').replace(/_\d+$/,'')]=o;});gorePrep(m.scene);
  skinned(g,'yaga',{bright:1.15});goreMat(g);Y.bones=bones;eyeGlow(g,Y);
  mx=new T.AnimationMixer(m.scene);for(const c of m.animations){const a=act[c.name.replace('_InPlace','')]=mx.clipAction(c);if(c.name==='FallingBack'||c.name==='Attack'){a.setLoop(T.LoopOnce);a.clampWhenFinished=true}}
  on('noise',n=>Y.hear(n));on('hide',id=>{Y.sawHide=Y.state==='chase'&&(Y.vis||G.t-Y.lastSee<.6)?id:null;Y.used[id]=(Y.used[id]||0)+1});on('unhide',()=>{Y.sawHide=null});
}
function anim(n,f=.25,ts=1){const a=act[n];if(!a)return;a.timeScale=ts;if(cur===a)return;a.reset().play();if(cur)a.crossFadeFrom(cur,f,false);cur=a}
const set=s=>{if(Y.state!==s){Y.log.push([+G.t.toFixed(1),s]);if(Y.log.length>200)Y.log.shift();Y.state=s;Y.t=0;Y.sub=null}};
/** Stimme mit Mindestabstand */
export function voice(n,force){if(!force&&G.t-(Y.vt||-9)<7)return;Y.vt=G.t;Y.cv?.stop?.();v.copy(Y.pos);v.y+=1.65;Y.cv=say('y_'+n,v.clone(),{v:1.15,ref:3,follow:bones.HeadJaw,maxd:26});Y.talk=Y.cv.dur}
export function spawn(p,yaw=0){untrap();Y.pos.set(p.x,p.y,p.z);Y.yaw=yaw;Y.on=true;g.visible=true;Y.path=null;Y.see=0;anim('Idle',0);if(!breath||breath.done)breath=sfx('breath_y',v.set(p.x,p.y+1.6,p.z),{loop:true,v:.55,ref:1.3,follow:bones.HeadJaw});set('patrol');Y.wait=1}
export const setAnim=(n,ts)=>anim(n,.2,ts);
export function away(s=60){G.yd=99;untrap();Y.on=false;g.visible=false;Y.pos.y=-50;breath?.stop(.5);breath=null;set('away');Y.back=s;Y.see=0;Y.path=null}
export function goTo(p,then){const w=path(Y.pos,p);if(!w)return false;Y.path=w;Y.i=0;Y.then=then;Y.stuck=0;return true}
/** Abstand auf dem Laufweg */
export const pdist=()=>{const w=path(Y.pos,P.pos);return w?pathLen(Y.pos,w):99};
Y.hear=n=>{
  if(!Y.on||Y.state==='stun'||Y.state==='trapped'||Y.state==='scene'||Y.state==='catch'||P.dead)return;const d=hearing({x:n.p.x,y:n.p.y+.5,z:n.p.z},{x:Y.pos.x,y:Y.pos.y+1.2,z:Y.pos.z}).d,R=n.r*dd().hear;
  if(d>R)return;
  if(Y.state==='chase'){if(!Y.vis){Y.last.copy(n.p);Y.lost=0}return}
  if(n.k==='versteck'&&P.hidden&&d<3.2){Y.sus=(Y.sus||0)+.5}
  const j=clamp(d*.12,0,1.8);v.set(n.p.x+rnd(-j,j),n.p.y,n.p.z+rnd(-j,j));Y.src=n;
  if(Y.state!=='investigate'||n.r>3){const loud=n.r>9;investigate(v,loud);if(Math.random()<.6)voice(n.k==='tuer'?'door':'hear')}
};
export function investigate(p,fast){Y.last=(Y.last||V3()).copy(p);set('investigate');Y.fast=fast;Y.path=null;Y.wait=.45;goTo(p)}
function noteSee(dt){ // Sehen
  const d=dd(),h=bones.Head.getWorldPosition(v2);Y.eye=(Y.eye||V3()).set(Y.pos.x,Y.pos.y+1.62,Y.pos.z);
  const dx=G.head.x-Y.pos.x,dz=G.head.z-Y.pos.z,D=Math.hypot(dx,dz);Y.dist=Math.hypot(D,(P.pos.y-Y.pos.y)*1.5);
  if((Y.st=(Y.st||0)-dt)<0){Y.st=.1;let s=0;
    if(!P.hidden&&!P.dead&&Math.abs(P.pos.y-Y.pos.y)<2&&D<d.range*(.45+P.lightLv*1.1)+(Y.state==='chase'?2:0)){
      const a=Math.abs(angDiff(Math.atan2(dx,dz),Y.yaw+(Y.look||0)));const cone=Y.state==='chase'?1.9:1.05;
      if((a<cone||D<1.3)&&los(Y.eye,G.head)){s=clamp(.35+P.lightLv*1.2+(P.speed>1?.2:0)+(P.running?.3:0)-(P.low?.32:0),.08,1.6);s*=D<2?2.6:D<4?1.35:3.6/D;if(P.lightOn){const u=v.set(Y.pos.x-G.head.x,0,Y.pos.z-G.head.z).normalize();const f=P.spot.target.position.clone().sub(P.spot.position);if(f.x*u.x+f.z*u.z>.9)s*=1.7}}}
    Y.vis=s>0;Y.sv=s*d.see}
  if(Y.vis){Y.see=Math.min(1.2,Y.see+Y.sv*dt*1.25);Y.lastSee=G.t}else Y.see=Math.max(0,Y.see-dt*.22);
}
function speedTo(p,sp,dt){
  const dx=p.x-Y.pos.x,dz=p.z-Y.pos.z,d=Math.hypot(dx,dz);if(d<.02)return true;const y=Math.atan2(dx,dz);Y.yaw+=angDiff(y,Y.yaw)*(1-Math.exp(-(sp>2?11:6)*dt));const k=Math.abs(angDiff(y,Y.yaw));const s=sp*(k>1.2?.25:1)*dt;
  if(s>=d){Y.pos.x=p.x;Y.pos.z=p.z}else{Y.pos.x+=dx/d*s;Y.pos.z+=dz/d*s}
  Y.pos.y=floorY(Y.pos.x,Y.pos.z,Y.pos.y);Y.sd=(Y.sd||0)+Math.min(s,d);
  if(Y.sd>(sp>2?1.05:.68)){Y.sd=0;v.copy(Y.pos);sfx('stepy'+(Math.random()*5|0),v.clone(),{v:sp>2?1.1:.75,ref:2.2,r:rnd(.9,1.05)});if(Math.random()<.22)sfx('floorwalk'+(Math.random()*8|0),v.clone(),{v:.6,ref:2,r:rnd(.7,.9)});const q=Y.dist;if(q<4)rumble('both',(1-q/4)*.45,45)}
  return s>=d;
}
function follow(sp,dt){
  if(!Y.path)return true;const w=Y.path[Y.i];if(!w){Y.path=null;Y.then?.();return true}
  if(Y.doorT>0){Y.doorT-=dt;anim('Idle',.2);return false}
  for(const d of W.doorList){if(d.solid&&Math.abs(d.y-Y.pos.y)<1&&d.open<.4){const dx=d.pos.x-Y.pos.x,dz=d.pos.z-Y.pos.z,l=Math.hypot(dx,dz);if(l<1.0){const u=Math.hypot(w.x-Y.pos.x,w.z-Y.pos.z)||1;const nx=(w.x-Y.pos.x)/u,nz=(w.z-Y.pos.z)/u;const across=d.ax==='z'?(Y.pos.z-d.ln)*(w.z-d.ln)<0||Math.abs(nz)>.5&&dz*nz>0&&Math.abs(dx)<.6:(Y.pos.x-d.ln)*(w.x-d.ln)<0||Math.abs(nx)>.5&&dx*nx>0&&Math.abs(dz)<.6;
      if(across&&d.to<.45&&W.barred?.(d)&&(d.hp??=[4,7,9][2-G.diff]+2)>0){ // verrammelt: erst wirft sie sich dagegen
        const r=rnd(.8,1.4);d.hp-=r;Y.doorT=r;sfx('pound',d.pos,{v:1.2,ref:3.5,r:rnd(.8,1)});if(Math.random()<.3)voice(pick(['door','come','bones']));P.shake=Math.max(P.shake,Y.dist<5?.25:0);if(Y.dist<5)rumble('both',.5,90);emit('bang',d);return false}
      if(across&&d.to<.45){const br=W.barred?.(d);d.hp=undefined;if(br){sfx('crack',d.pos,{v:1.2,ref:3});W.shove?.(br,Y.pos)}const f=Y.state==='chase';if(f)sfx('pound',d.pos,{v:1});d.set(1,Y.pos,f?2.6:Y.state==='patrol'?.55:.9);d.byHer=true;Y.doorT=f?1.15:.85;return false}
      if(across){Y.doorT=.12;return false}}}}
  const at=speedTo(w,sp,dt);anim(sp>2?'Run':'Walk',.25,sp>2?sp/3.0:sp/1.05);Y.speed=sp;
  Y.stuck=(Y.stuck||0)+dt;if(at){Y.i++;Y.stuck=0}else if(Y.stuck>7){Y.pos.set(w.x,w.y??floorY(w.x,w.z,Y.pos.y),w.z);Y.stuck=0}
  return false;
}
const ROOMS=['kitchen','gorn','pantry','corr0','spin','seni','bed','yaga','kids','corr1','study','bath','cell1','cell2','cell3','corrC','attic','yard','banya','shed'];
function nextRoom(){
  const o=[];let s=0;const smell=G.t-(Y.lastSee||0)>75&&Math.random()<Y.heat*dd().bold;
  for(const r of ROOMS){if(!Y.avail(r)||r===Y.room)continue;const c=roomPoint(r),d=Math.hypot(c.x-P.pos.x,(c.y-P.pos.y)*4,c.z-P.pos.z);let w=smell?Math.exp(-d*.45):.45+Math.exp(-d*(.05+Y.heat*.16))*1.1;if(Y.recent?.includes(r))w*=.25;if(r==='yaga')w*=1.4;if(r==='gorn')w*=1.3;if(r==='yard'||r==='shed'||r==='banya')w*=G.chapter>=3?1.2:0;o.push([r,c,w]);s+=w}
  let k=Math.random()*s;for(const x of o)if((k-=x[2])<0)return x;return o[0];
}
/** Kontrolle eines Verstecks. Nah dran, schnueffeln, vielleicht zugreifen */
function checkHide(id,sure){
  const h=A.level.hides[id];set('check');Y.chk=id;Y.sus=sure?2:0;
  goTo({x:h[5],y:lvY(h),z:h[6]},()=>{Y.sub='sniff';Y.t=0;Y.face=Math.atan2(h[1]-h[5],h[3]-h[6]);P.held=0;emit('sniffs',id);sfx('sniff',Y.pos.clone().setY(Y.pos.y+1.5),{v:1,ref:2.2,follow:bones.Head});if(sure)voice(pick(['hide','smell']),true);else if(Math.random()<.5)voice(pick(['hide','where','come','lost']))});
}
const lvY=h=>LV[lvOf(floorY(h[1],h[3],h[2]))];
const hidesIn=r=>Object.keys(A.level.hides).filter(k=>A.level.hides[k][0]===r);
function patrol(dt,d){
  if(Y.path){const sp=d.walk*(!Y.vis&&Y.dist>13?1.2:1);follow(sp,dt);return}
  anim('Idle',.35);Y.wait-=dt;Y.look=Math.sin(Y.t*1.1)*.9;
  if(Y.wait<=0){
    if(P.hidden&&P.hidden.h[0]===Y.room&&!Y.didChk){Y.didChk=true;const u=Y.used[P.hidden.id]||0;if(Math.random()<d.check+Math.min(.45,(u-1)*.14)+(P.lightOn?.8:0)){checkHide(P.hidden.id);return}}
    else if(Math.random()<.22){const hs=hidesIn(Y.room).filter(x=>x!==P.hidden?.id);if(hs.length&&!Y.didChk){Y.didChk=true;checkHide(pick(hs));return}}
    const n=nextRoom();if(!n)return;(Y.recent||=[]).push(n[0]);if(Y.recent.length>4)Y.recent.shift();Y.look=0;
    if(!goTo(n[1],()=>{Y.wait=rnd(4,10);Y.t=0;Y.didChk=false;const r=Math.random();if(r<.26)sfx('sniff',Y.pos.clone().setY(Y.pos.y+1.5),{v:.9,ref:2,follow:bones.Head});else if(r<.5)voice(pick(['where','oven','sing','bones','come','smell','sing']))}))Y.wait=1}
}
function chase(dt,d){
  heartK=1;Y.look=0;
  if(Y.t<.75&&Y.sub==='shock'){anim('Idle',.1);Y.yaw+=angDiff(Math.atan2(G.head.x-Y.pos.x,G.head.z-Y.pos.z),Y.yaw)*(1-Math.exp(-14*dt));return}
  if(P.hidden){if(Y.sawHide===P.hidden.id){checkHide(P.hidden.id,true);return}Y.lost+=dt}
  else if(Y.vis||Y.dist<1.6){Y.last.copy(P.pos);Y.lost=0}else Y.lost+=dt;
  if((Y.rp=(Y.rp||0)-dt)<0||!Y.path){Y.rp=Y.vis?.28:.7;const t=Y.lost<1.1&&!P.hidden?P.pos:Y.last;const at=Math.hypot(t.x-Y.pos.x,t.z-Y.pos.z)<.5&&Math.abs(t.y-Y.pos.y)<1;if(!at){const i=Y.stuck;if(!goTo(t))Y.lost+=1;Y.stuck=i}else Y.lost+=dt*3+.3}
  const dz=Math.hypot(P.pos.x-Y.pos.x,P.pos.z-Y.pos.z);
  if(!P.hidden&&dz<2.2&&dz>.5&&Y.vis&&Math.abs(P.pos.y-Y.pos.y)<.5&&!(Y.doorT>0)){speedTo(P.pos,d.run*(Y.t>8?.92:1),dt);anim('Run',.2,1.05)}else follow(d.run*(Y.dist>12?1.15:Y.t>8?.86:1),dt);
  if(!P.hidden&&dz<.98&&Math.abs(P.pos.y-Y.pos.y)<1&&los(Y.eye,G.head)){caught();return}
  if(Math.random()<dt*.16)voice(pick(['run','come','bones','see']));
  if(Y.lost>d.lose){emit('escaped');voice('lost',true);search()}
}
export function search(){
  set('search');Y.plan=[];const r=roomAt(Y.last.x,Y.last.z,Y.last.y+.1),l=lvOf(Y.last.y);
  const near=Object.keys(A.level.hides).filter(k=>{const h=A.level.hides[k];return lvOf(lvY(h))===l&&Math.hypot(h[1]-Y.last.x,h[3]-Y.last.z)<6.5});
  const d=dd(),n=shuffle(near).slice(0,1+(G.diff>0?1:0)+(Math.random()<.4?1:0));
  if(P.hidden&&near.includes(P.hidden.id)&&!n.includes(P.hidden.id)&&Math.random()<d.check+(Y.used[P.hidden.id]-1)*.15)n[0]=P.hidden.id;
  Y.plan.push({p:Y.last.clone()});for(const k of n)Y.plan.push({h:k});for(let i=0;i<2;i++)Y.plan.push({p:roomPoint(r)});
}
function doSearch(dt,d){
  heartK=.75;if(Y.path){follow(d.walk*1.35,dt);return}anim('Idle',.3);Y.look=Math.sin(Y.t*2)*1.1;Y.wait-=dt;if(Y.wait>0)return;
  const n=Y.plan.shift();if(!n){set('patrol');Y.wait=1.5;Y.heat=Math.max(.15,Y.heat-.25);return}
  if(n.h){const pl=Y.plan;checkHide(n.h);Y.plan=pl;Y.after='search';return}
  goTo(n.p,()=>{Y.wait=rnd(1,2.3);Y.t=0;if(Math.random()<.4)voice(pick(['where','hide','lost','come']))});
}
function check(dt,d){
  heartK=P.hidden&&Y.chk===P.hidden.id?1:.6;
  if(Y.path&&Y.sub!=='sniff'){follow(d.walk*(Y.sus>=2?1.9:1.1),dt);return}
  if(Y.sub!=='sniff'){Y.sub='sniff';Y.t=0}
  anim('Idle',.3);Y.yaw+=angDiff(Y.face??Y.yaw,Y.yaw)*(1-Math.exp(-5*dt));Y.lean=damp(Y.lean||0,1,2,dt);
  const me=P.hidden&&P.hidden.id===Y.chk;if(me){Y.sus+=Math.max(0,P.hidden.mv-.28)*dt*(.8+G.diff*.35);if(P.lightOn)Y.sus+=dt*2;flick(P.room,.3)}
  if(me&&Y.sus>=2&&Y.t>.6||me&&Y.sus>.95){caught(true);return}
  if(Y.t>rnd(3.6,4)+G.diff*.8){Y.lean=0;
    if(me){const u=Y.used[Y.chk]||1;if(Math.random()<d.pull*(.5+.45*Math.min(3,u-1))*(P.held>1.5?.3:1)){caught(true);return}emit('nearmiss')}
    if(Y.after==='search'){Y.after=null;const pl=Y.plan;set('search');Y.plan=pl;Y.wait=.2}else{set('patrol');Y.wait=.3}Y.didChk=true}
}
export function startChase(){
  if(Y.state==='chase'||P.dead)return;Y.last=(Y.last||V3()).copy(P.pos);Y.lost=0;Y.rp=0;set('chase');Y.sub='shock';Y.see=1;voice(pick(['see','run']),true);sfx('scream3',Y.pos.clone().setY(Y.pos.y+1.6),{v:.8,ref:3});sfx(pick(['sting0','sting1','sting2']),null,{v:.6});P.shake=.5;rumble('both',.9,260);flick(roomAt(Y.pos.x,Y.pos.z,Y.pos.y+.1),3,1.3);emit('chase');
}
export function stun(s,hard){
  if(!Y.on||['stun','catch','scene','trapped'].includes(Y.state))return false;set('stun');Y.stunT=s;Y.hard=hard;Y.path=null;Y.see=0;if(hard){anim('FallingBack',.08);sfx('scream2',Y.pos.clone().setY(1.6+Y.pos.y),{v:1.1,ref:3})}else{anim('Idle',.1);sfx('growl',Y.pos.clone().setY(1.6+Y.pos.y),{v:1,ref:2.5})}setTimeout(()=>voice('stun',true),500);emit('stunned');return true;
}
/** In der Vorratskammer eingesperrt: sie haemmert gegen die Tuer und bricht dann aus */
export function trap(s){set('trapped');Y.stunT=s;Y.path=null;Y.see=0;Y.pk=0;const d=W.doors.d_pan;d.locked='riegel';W.doors.d_gp.locked='riegel';voice('stun',true);emit('stunned')}
export const untrap=()=>{W.doors.d_pan.p.position.z=0;for(const k of['d_pan','d_gp'])if(W.doors[k].locked==='riegel')W.doors[k].locked=null};
function trapped(dt){const d=W.doors.d_pan;Y.yaw+=angDiff(Math.atan2(d.pos.x-Y.pos.x,d.pos.z-Y.pos.z),Y.yaw)*(1-Math.exp(-5*dt));if(Math.hypot(d.pos.x-Y.pos.x,d.pos.z-.55-Y.pos.z)>.25&&Y.t<6){v.set(d.pos.x,0,d.pos.z-.6);speedTo(v.clone(),1.6,dt);anim('Walk',.2,1.4)}else{anim('Idle',.2);Y.pk-=dt;if(Y.pk<0){Y.pk=rnd(.5,1.5);sfx('pound',d.pos,{v:1.2,ref:3,r:rnd(.8,1)});d.p.position.z=.02;Y.lean=.5;if(Math.random()<.2)voice(pick(['door','come','bones']))}d.p.position.z*=.8}
  if(Y.t>Y.stunT){d.p.position.z=0;untrap();sfx('crack',d.pos,{v:1.3,ref:4});d.set(1,Y.pos,3);Y.heat=.8;Y.last=(Y.last||V3()).copy(P.pos);investigate(P.pos,true)}}
export function caught(hidden){
  if(P.dead||P.safe)return;P.dead=true;P.frozen=true;Y.grab=G.head.y;set('catch');emit('caught');Y.path=null;Y.cv?.stop();
  script(function*(){
    if(hidden){sfx('door_open3',G.head,{v:1,r:1.6});if(P.hidden&&!G.vr)P.pitch=0;noSlat()}
    Y.jaw=0;faceGrab();sfx('scream1',G.head,{v:1.25});sfx('sting1',null,{v:1});rumble('both',1,900);P.shake=1.6;anim('Attack',.05,.7);
    let t=0;while(t<1.25){t+=G.dt;Y.jaw=Math.min(1,t*6);faceGrab(t);P.hideHands=true;point(2,G.head,2.2,RED,(.75+.35*Math.sin(t*60))*1.5);UI.fu.r.value=clamp(t);UI.fu.v.value=.35;yield 0}
    fade(1,.12);sfx('bones',null,{v:1});point(2,null,1,RED,0);yield 1.1;say('y_caught',null,{v:.8});yield 1.8;UI.fu.r.value=0;Y.jaw=0;P.hideHands=false;emit('dead');
  },'catch');
}
const RED=new T.Color(1,.42,.24);
function faceGrab(t=0){const k=.85-.33*Math.min(1,t*2.4),a=G.headYaw;v.set(0,0,-1).applyQuaternion(G.headQ);if(Math.abs(v.y)>.6)v.y=0;v.normalize();Y.pos.set(G.head.x+v.x*k,0,G.head.z+v.z*k);Y.yaw=a;Y.grab=G.head.y+v.y*k+rnd(-.006,.006);g.visible=true}
// --- Regie: Anspannung und Erholung
function director(dt){
  const near=Y.on&&Y.dist<9;Y.menace=clamp(Y.menace+(Y.state==='chase'?.05:near?.012:-.012)*dt,0,1);
  if(Y.state!=='chase'&&Y.state!=='away')Y.heat=clamp(Y.heat+dt*(.0032+.0016*G.diff),0,1);
  if(Y.menace>.9&&(Y.state==='patrol')&&Y.dist>4&&!Y.vis){Y.menace=.35;Y.heat=.1;emit('leaves');}
}
let heartK=0,hk=0;
export function tickYaga(dt){
  heartK=0;Y.t+=dt;const d=dd();
  if(!Y.on){Y.dist=99;Y.vis=false;if(Y.state==='away'&&Y.back>0&&!G.hold){Y.back-=dt;if(Y.back<=0)comeBack()}}
  else{
    if(Y.state!=='catch'&&Y.state!=='scene'&&Y.state!=='stun'&&Y.state!=='trapped')noteSee(dt);else Y.dist=Math.hypot(G.head.x-Y.pos.x,G.head.z-Y.pos.z,(P.pos.y-Y.pos.y)*1.5);
    Y.room=roomAt(Y.pos.x,Y.pos.z,Y.pos.y+.1);
    if(['patrol','investigate','search','check'].includes(Y.state)&&Y.see>=1&&!P.hidden&&!P.safe)startChase();
    else if(['patrol','search'].includes(Y.state)&&Y.see>.45&&Y.vis){investigate(P.pos);if(Math.random()<.7)voice('where')}
    if(Y.state!=='check')Y.lean=damp(Y.lean||0,0,4,dt);
    switch(Y.state){
      case'patrol':patrol(dt,d);break;case'chase':chase(dt,d);break;case'search':doSearch(dt,d);break;case'check':check(dt,d);break;
      case'investigate':heartK=.55;if(Y.wait>0){Y.wait-=dt;anim('Idle',.2);Y.yaw+=angDiff(Math.atan2(Y.last.x-Y.pos.x,Y.last.z-Y.pos.z),Y.yaw)*(1-Math.exp(-4*dt))}else if(Y.path)follow(d.walk*(Y.fast?2.0:1.45),dt);else{Y.wait=0;search()}break;
      case'stun':if(Y.t>Y.stunT-1.3&&Y.hard){act.FallingBack.paused=false;act.FallingBack.timeScale=-1.1}if(Y.t>Y.stunT){act.FallingBack.timeScale=1;Y.heat=.6;Y.last=(Y.last||V3()).copy(Y.pos);anim('Idle',.3);search();Y.wait=.6}break;
      case'trapped':trapped(dt);break;
      case'scene':if(Y.path)follow(Y.sceneSpeed||d.walk,dt);else if(Y.sceneAnim!==false)anim(Y.sceneAnim||'Idle',.3);break;
    }
    if(Y.dist<11){const same=Math.abs(P.pos.y-Y.pos.y)<2;heartK=Math.max(heartK*(same?1:.6),same?clamp(1-Y.dist/9)*.7:clamp(1-Y.dist/9)*.25)}
  }
  director(dt);
  hk=damp(hk,P.dead?0:heartK,heartK>hk?3:.5,dt);heart(dt,hk);Y.hk=hk;
  layer('chase',Y.state==='chase'&&!P.dead?.5:0);layer('drone2',Y.state==='search'||Y.state==='check'||Y.state==='investigate'?.42:0);
  pose(dt);
}
export function comeBack(where){
  const c=shuffle((where?[where]:['yaga','gorn','seni','cell2','attic','spin'].filter(r=>Y.avail(r)))).map(r=>roomPoint(r));let b=c[0],bd=-1;for(const p of c){const l=Math.hypot(p.x-P.pos.x,(p.y-P.pos.y)*4,p.z-P.pos.z);if(l>bd){bd=l;b=p}}
  spawn(b,rnd(6));sfx('door_heavy',V3(7.5,1,11),{v:1,ref:4});emit('returns');Y.heat=Math.max(Y.heat,.25);
}
// --- Haltung nach der Animation: Buckel, Kiefer, Blick zum Spieler
function rotW(b,ax,a){if(!b||Math.abs(a)<1e-3)return;b.parent.getWorldQuaternion(q);g.getWorldQuaternion(q2);v.copy(ax).applyQuaternion(q2).applyQuaternion(q.invert()).normalize();b.quaternion.premultiply(q2.setFromAxisAngle(v,a))}
const UPV=V3(0,1,0),QA=new T.Quaternion(),QB=new T.Quaternion(),FACE=new T.Quaternion(.5,.52,.52,.44).normalize();let hy=0;
export function pose(dt){
  if(!g.visible)return;
  g.position.copy(Y.pos);g.rotation.y=Y.yaw;mx.update(dt);
  const run=cur===act.Run,fall=cur===act.FallingBack,h=fall?0:(run?.12:.2)+.3*(Y.lean||0);
  g.updateMatrixWorld(true);rotW(bones.Spine1,X,h);rotW(bones.Spine2,X,h*.7);bones.Pelvis&&g.updateMatrixWorld(true);rotW(bones.Ribcage,X,h*.6);rotW(bones.Neck,X,-h*.9);
  // Kopf dreht sich zum Spieler, wenn sie ihn ahnt
  let ty=Y.look||0,tp=0;if((Y.vis||Y.state==='chase'||Y.state==='catch')&&!fall){ty=clamp(angDiff(Math.atan2(G.head.x-Y.pos.x,G.head.z-Y.pos.z),Y.yaw),-1.3,1.3)}
  if(Y.state==='check'&&Y.sub==='sniff')tp=.15+Math.sin(G.t*7)*.05;hy=damp(hy,Y.state==='stun'?0:ty,5,dt);g.updateMatrixWorld(true);rotW(bones.Neck,UPV,hy*.45);g.updateMatrixWorld(true);rotW(bones.Head,UPV,hy*.5);rotW(bones.Head,X,tp-h*.7);
  if(Y.state!=='stun')rotW(bones.Head,V3(0,0,1),Math.sin(G.t*.7)*.12+(Math.sin(G.t*.37)>.97?Math.sin(G.t*60)*.12:0));
  if(Y.talk>0){Y.talk-=dt;Y.tj=damp(Y.tj||0,Math.abs(Math.sin(G.t*11)*Math.sin(G.t*4.3)),20,dt)}else Y.tj=damp(Y.tj||0,Y.state==='chase'?.35:.05,8,dt);
  bones.HeadJaw.rotateX(Math.max(Y.tj*.22,(Y.jaw||0)*.55));
  // Beim Fang schaut sie dem Spieler ins Gesicht, egal was die Animation macht
  if(Y.state==='catch'&&P.dead){g.updateMatrixWorld(true);bones.Head.parent.getWorldQuaternion(QA).invert();QB.setFromAxisAngle(UPV,Y.yaw).multiply(FACE);bones.Head.quaternion.copy(QA.multiply(QB));bones.Head.rotateZ(Math.sin(G.t*53)*.05);g.updateMatrixWorld(true);const hd=bones.HeadREye.getWorldPosition(v),h2=bones.LEye?bones.LEye.getWorldPosition(v2):hd;hd.add(h2).multiplyScalar(.5);g.position.x+=Y.pos.x-hd.x;g.position.y+=Y.grab-hd.y;g.position.z+=Y.pos.z-hd.z}
  { // Augen folgen dem Spieler, auch wenn der Kopf es nicht tut
    const near=Y.dist<9||Y.state==='catch',H=bones.Head;let ex=0,ey=0;if(near&&Y.state!=='stun'){v.copy(G.head);Y.g.worldToLocal(v);v2.setFromMatrixPosition(H.matrixWorld);Y.g.worldToLocal(v2);ex=clamp(angDiff(Math.atan2(v.x-v2.x,v.z-v2.z),hy*.95)*.5,-.35,.35);ey=clamp((v.y-v2.y)*.12,-.2,.2)}
    EYE.x.value=damp(EYE.x.value,ex+(Math.random()<.02?rnd(-.12,.12):0),9,dt);EYE.y.value=damp(EYE.y.value,ey,9,dt);EYE.k.value=damp(EYE.k.value,Y.state==='chase'||Y.state==='catch'?1.9:Y.state==='stun'?.15:1,4,dt)}
  G.yd=Y.on?Y.dist:99;for(const s of Y.eg||[]){const d=Math.min(12,G.yd);s.material.opacity=Y.state==='stun'?0:clamp((d-1.6)*.22,0,.95);s.scale.setScalar(s.userData.s*(1+d*.09))}
  g.userData.room=Y.room&&Y.state!=='catch'?Y.room:P.room||'corr0';g.updateMatrixWorld(true);
}
