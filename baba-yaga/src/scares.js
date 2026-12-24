// Schreckmomente und Ungeziefer. Zufaellig, aber nie zweimal hintereinander dasselbe
import {T,G,V3,rnd,pick,clamp,script,after,on,emit,damp,running} from './core.js';
import {A} from './assets.js';
import {clone as cloneSkin} from 'three/addons/utils/SkeletonUtils.js';
import {skinned,point,canvasTex,U,patch,glowSprite} from './gfx.js';
import {polter} from './grab.js';
import {goreMat,eyeGlow} from './gore.js';
import {N,roomAt,floorY,los,cell,roomPoint} from './nav.js';
import {W,flick} from './world.js';
import {P,rumble,offHand} from './player.js';
import {Y,comeBack} from './yaga.js';
import {sfx,layer,S} from './audio.js';
import {say,message,UI} from './ui.js';
import {ring,avail} from './story.js';
export const SC={next:50,last:'',log:[]};
let ghost,gm,gb={};
const RED=new T.Color(1,.3,.15),COLD=new T.Color(.5,.7,1);
export function initScares(scene){
  // Erscheinung: zweite Figur, die nur steht und verschwindet
  ghost=new T.Group();const c=cloneSkin(A.glb.yaga.scene);ghost.add(c);scene.add(ghost);ghost.visible=false;skinned(ghost,'yaga',{bright:1.2,shadow:false});goreMat(ghost);gm=new T.AnimationMixer(c);gm.clipAction(A.glb.yaga.animations.find(a=>a.name==='Idle')).play();c.traverse(o=>{if(o.isBone)gb[o.name.replace('Base_Human','').replace(/_\d+$/,'')]=o});eyeGlow(ghost,{bones:gb});
  on('nearmiss',()=>{after(1,()=>sfx('breath_p',null,{v:.4}))});on('behind',()=>ghostBehind());
  critters(scene);on('spider',()=>dropSpider());
}
const showG=(x,y,z,face=true,yaw)=>{ghost.position.set(x,y,z);ghost.rotation.y=face?Math.atan2(G.head.x-x,G.head.z-z):yaw;ghost.userData.room=roomAt(x,z,y+.2);ghost.visible=true;gm.setTime(rnd(2))};
const hideG=()=>{ghost.visible=false};
export const scareOK=()=>!ghost.visible;
/** Sie steht im Schrank */
export function jack(x,y,z,room){showG(x,y,z);sfx('sting1',null,{v:1});sfx('scream1',V3(x,y+1.6,z),{v:1});P.shake=1.2;rumble('both',1,420);script(function*(){let t=0;while(t<1){t+=G.dt;ghost.rotation.y=Math.atan2(G.head.x-x,G.head.z-z);point(2,V3(x,y+1.7,z).lerp(G.head,.45),2.6,RED,1.3+.6*Math.sin(t*50));yield 0}point(2,null,1,RED,0);hideG();flick(room,1.4,1.6);P.jam=.8},'scare')}
const far=()=>!Y.on||Y.dist>9;
const fwd=()=>V3(-Math.sin(G.headYaw),0,-Math.cos(G.headYaw));
const dotTo=p=>{const d=V3(p.x-G.head.x,0,p.z-G.head.z).normalize();return d.dot(fwd())};
function ghostBehind(){ // steht hinter dem Spieler, verschwindet beim Umdrehen
  if(!far()||P.hidden)return false;const f=fwd(),p=V3(P.pos.x-f.x*1.7,P.pos.y,P.pos.z-f.z*1.7);if(!los(G.head,V3(p.x,p.y+1.6,p.z)))return false;
  sfx('whisp1',V3(p.x,p.y+1.6,p.z),{v:1.1,ref:1.5});showG(p.x,p.y,p.z);script(function*(){let t=0;while(t<7){t+=G.dt;ghost.rotation.y=Math.atan2(G.head.x-p.x,G.head.z-p.z);if(dotTo(p)>.55){sfx('sting0',null,{v:.85});sfx('scream3',p,{v:.8});P.shake=1;rumble('both',1,250);flick(P.room,1.4,1.6);P.jam=.7;yield .22;break}yield 0}hideG()},'scare');return true;
}
const LIST={
  flick:[4,()=>W.power&&W.lamp[P.room]?.has,()=>{flick(P.room,rnd(1.5,3.5),1.4);after(.8,()=>sfx('hum',G.head.clone(),{v:.2}))}],
  black:[2,()=>W.power&&W.lamp[P.room]?.has&&far(),()=>{const r=P.room;flick(r,1,1.6);after(1,()=>{W.lamp[r].on=false;sfx('zap',G.head.clone().setY(G.head.y+1),{v:.8});after(rnd(5,9),()=>{W.lamp[r].on=true;flick(r,1.2,1.4)})});after(2.6,()=>{if(P.room===r)sfx('breath_y',V3(G.head.x,G.head.y,G.head.z).addScaledVector(fwd(),-1),{v:.5})})}],
  door:[6,()=>true,()=>{const c=W.doorList.filter(d=>!d.locked&&d.k!=='front'&&Math.abs(d.y-P.pos.y)<1&&d.pos.distanceTo(G.head)<9&&d.pos.distanceTo(G.head)>1.6&&(d.a!=='yard'&&d.b!=='yard'));if(!c.length)return false;const d=pick(c);if(d.to){const f=Math.random()<.5;d.set(0,P.pos,f?3:.35);if(f){after(.35,()=>{sfx('thump2',d.pos,{v:1});P.shake=.3;rumble('both',.5,90)})}}else d.set(1,null,.3)}],
  knock:[4,()=>far(),()=>{const p=G.head.clone().addScaledVector(fwd(),-rnd(2,4));sfx(pick(['knock','pound']),p,{v:.8,ref:2});}],
  step:[4,()=>far()&&P.pos.y<3.5,()=>{const p=G.head.clone();p.y+=2.6;p.x+=rnd(-2,2);script(function*(){for(let i=0;i<5;i++){p.x+=.6;sfx('stepy'+i,p.clone(),{v:.9,ref:2.2,occ:false});yield .8}},'scare')}],
  whisper:[4,()=>true,()=>{const f=fwd();sfx(pick(['whisp1','whisp2']),G.head.clone().add(V3(f.z*.5,0,-f.x*.5).multiplyScalar(pick([-1,1]))),{v:.8,ref:1})}],
  baby:[2,()=>far(),()=>{sfx(pick(['baby','cry']),roomC(pick(['kids','cell3','attic','bath'])),{v:1,ref:3})}],
  laugh:[2,()=>far(),()=>{sfx(pick(['laugh1','laugh2']),roomC(pick(['yaga','spin','gorn','attic'])),{v:.9,ref:3})}],
  phone:[2,()=>G.chapter===2&&P.pos.y>-1,()=>ring()],
  chime:[2,()=>true,()=>{sfx('chime',V3(9.1,1.6,5.5),{v:1,ref:3})}],
  crow:[3,()=>true,()=>{const w=A.level.windows.find(w=>w[0]===P.room);const p=w?(w[1]==='z'?V3(w[3],w[4]+.5,w[2]):V3(w[2],w[4]+.5,w[3])):V3(P.pos.x,9,P.pos.z);sfx('crow',p,{v:1,ref:2.5});sfx('wings',p,{v:.8,ref:2})}],
  window:[7,()=>far()&&winOf(),()=>{const w=winOf();if(!w)return false;const o=w[1]==='z'?(w[2]<1?-1:1):(w[2]<1?-1:1),x=w[1]==='z'?w[3]+.17:w[2]+o*.3,z=w[1]==='z'?w[2]+o*.3:w[3]+.17;showG(x,w[4]+.42-1.5,z);ghost.userData.room='yard';script(function*(){let t=0,seen=0;while(t<14){t+=G.dt;const p=V3(x,0,z);if(dotTo(p)>.86){if(!seen){sfx('sting2',null,{v:.75});sfx('knock',V3(x,w[4]+.5,z),{v:1,r:1.4});P.shake=.6;rumble('both',.9,200)}seen+=G.dt}ghost.rotation.y=Math.atan2(G.head.x-x,G.head.z-z);point(2,V3(x,w[4]+.7,z).addScaledVector(V3(G.head.x-x,0,G.head.z-z).normalize(),.42),1.8,COLD,.6);if(seen>1.1)break;yield 0}point(2,null,1,COLD,0);hideG()},'scare')}],
  hall:[7,()=>far(),()=>{const f=fwd();for(let d=9;d>4;d-=.5){const p=V3(G.head.x+f.x*d,P.pos.y,G.head.z+f.z*d);const c=roomAt(p.x,p.z,p.y+.2);if(c==='yard'&&P.room!=='yard')continue;const q=V3(p.x,p.y+1.6,p.z);if(Math.abs(floorY(p.x,p.z,p.y)-p.y)<.2&&los(G.head,q)){showG(p.x,p.y,p.z);flick(c,2,1.5);script(function*(){let t=0;sfx('swell',null,{v:.5});while(t<2.4){t+=G.dt;const D=Math.hypot(P.pos.x-p.x,P.pos.z-p.z);if(D<3.2)break;point(2,V3(p.x,p.y+1.7,p.z).addScaledVector(f,-.7),2.4,COLD,.07);yield 0}P.jam=.5;yield .25;point(2,null,1,COLD,0);hideG();sfx('sting0',null,{v:.5})},'scare');return}}return false}],
  behind:[3,()=>far()&&P.speed<.2,()=>ghostBehind()],
  polter:[7,()=>far(),()=>polter()],
  slam:[4,()=>far(),()=>{const c=W.doorList.filter(d=>!d.locked&&d.k!=='front'&&Math.abs(d.y-P.pos.y)<1&&d.a!=='yard'&&d.b!=='yard'&&d.pos.distanceTo(G.head)<12&&d.pos.distanceTo(G.head)>1.3);if(c.length<2)return false;c.sort((a,b)=>b.pos.distanceTo(G.head)-a.pos.distanceTo(G.head));script(function*(){for(const d of c.slice(-4)){d.set(d.to?0:1,P.pos,3.2);sfx('thump2',d.pos,{v:1,ref:3});P.shake=.25;rumble('both',.4,70);yield .55}flick(P.room,1.5,1.4)},'scare')}],
  eyes:[6,()=>far()&&!P.lightOn,()=>{const f=fwd();for(let d=7;d>2.8;d-=.4){const p=V3(G.head.x+f.x*d+rnd(-.6,.6),P.pos.y+rnd(1.2,1.7),G.head.z+f.z*d+rnd(-.6,.6));if(roomAt(p.x,p.z,P.pos.y+.2)==='yard'&&P.room!=='yard'||!los(G.head,p))continue;const s=V3(-f.z,0,f.x),E=[-1,1].map(k=>{const g=glowSprite(0xff2408,.075,0);g.position.copy(p).addScaledVector(s,k*.036);W.root.add(g);return g});script(function*(){let t=0;while(t<6&&!P.lightOn&&Math.hypot(P.pos.x-p.x,P.pos.z-p.z)>1.9){t+=G.dt;const b=(t%2.6)>2.45?0:1;E.forEach(e=>e.material.opacity=Math.min(1,t)*.95*b);yield 0}sfx('breath_y',p,{v:.9,ref:2});for(let k=1;k>0;k-=G.dt*5){E.forEach(e=>e.material.opacity=k);yield 0}E.forEach(e=>e.removeFromParent())},'scare');return}return false}],
  ceil:[4,()=>far()&&P.room!=='yard'&&P.room!=='stair'&&P.room!=='attic',()=>{const f=fwd(),R=A.level.rooms[P.room];for(let d=3.4;d>1.9;d-=.3){const p=V3(G.head.x+f.x*d,0,G.head.z+f.z*d);if(p.x<R[0]+.5||p.x>R[2]-.5||p.z<R[1]+.5||p.z>R[3]-.5)continue;const top=R[4]+R[5];sfx('scuttle',V3(p.x,top,p.z),{v:1,ref:2});after(1.1,()=>{showG(p.x,top+.75,p.z);ghost.rotation.set(0,ghost.rotation.y,Math.PI);sfx('sting2',null,{v:.9});sfx('scream3',V3(p.x,top-.7,p.z),{v:.9});P.shake=.9;rumble('both',1,280);flick(P.room,1.3,1.6);script(function*(){let t=0;while(t<.85){t+=G.dt;ghost.position.y=top+.75-Math.min(.35,t*1.6);point(2,V3(p.x,top-.6,p.z).addScaledVector(f,-.6),2.6,RED,.35);yield 0}point(2,null,1,RED,0);ghost.rotation.set(0,0,0);hideG()},'scare')});return}return false}],
  spider:[3,()=>P.has('flashlight')&&P.lightOn,()=>{dropSpider()}],
  sing:[3,()=>far(),()=>say('y_sing',roomC(pick(['yaga','spin','bed'])),{v:1,ref:3,maxd:14})],
};
const roomC=r=>{const q=A.level.rooms[r];return V3((q[0]+q[2])/2,q[4]+1.5,(q[1]+q[3])/2)};
function winOf(){return A.level.windows.find(w=>w[0]===P.room&&w[4]<2&&!['stair','kitchen','gorn','pantry'].includes(P.room)&&Math.hypot((w[1]==='z'?w[3]:w[2])-G.head.x,(w[1]==='z'?w[2]:w[3])-G.head.z)<5)}
export function scare(n){const e=LIST[n];if(!e)return false;if(e[2]()===false)return false;SC.last=n;SC.log.push([+G.t.toFixed(0),n]);return true}
export const scareNames=()=>Object.keys(LIST);
// --- Ungeziefer
const rats=[];let ro,rn=44,rp=[],spid,fl;
function critters(scene){
  for(let i=0;i<3;i++){const g=new T.Group();g.add(cloneSkin(A.glb.rat.scene));scene.add(g);g.visible=false;skinned(g,'corr0',{bright:1.3});const mx=new T.AnimationMixer(g.children[0]),a={};for(const c of A.glb.rat.animations)a[c.name.split('|').pop()]=mx.clipAction(c);rats.push({g,mx,a,s:'off',t:rnd(3,14)})}
  // Kakerlaken
  const g=new T.SphereGeometry(.011,7,5).scale(.62,.34,1.15);const h=new T.BufferGeometry();{const p=[...g.attributes.position.array],n=[...g.attributes.normal.array],ix=[...g.index.array];const leg=(x,z,a)=>{const k=p.length/3;p.push(x*.4,0,z,x*.4,0,z+.0012,x*1.9,-.002,z+a);for(let i=0;i<3;i++)n.push(0,1,0);ix.push(k,k+1,k+2,k,k+2,k+1)};for(const s of[-1,1]){leg(s*.0075,.004,.006);leg(s*.0085,0,0);leg(s*.008,-.005,-.007);leg(s*.002,.012,.013)}h.setAttribute('position',new T.Float32BufferAttribute(p,3));h.setAttribute('normal',new T.Float32BufferAttribute(n,3));h.setIndex(ix)}
  const u={value:new T.Color(.02,.02,.02)};ro=new T.InstancedMesh(h,patch(new T.MeshStandardMaterial({color:0x2a1408,roughness:.32}),'SKIN',{uAmb:u}),rn);ro.userData.u=u;ro.frustumCulled=false;scene.add(ro);for(let i=0;i<rn;i++)rp.push({x:0,y:-50,z:0,a:rnd(6),t:0,go:0});
  const s=new T.Group();s.add(A.glb.spider.scene);scene.add(s);s.visible=false;skinned(s,'corr0',{tint:0x3a3430,noemit:true,bright:1.4});const sm=new T.AnimationMixer(A.glb.spider.scene);spid={g:s,mx:sm,w:sm.clipAction(A.glb.spider.animations.find(a=>/Walk/.test(a.name)))};spid.w.play();
  // Fliegen und Motten
  const n=13,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random();const fg=new T.BufferGeometry();fg.setAttribute('position',new T.BufferAttribute(p,3));fl=new T.Points(fg,new T.ShaderMaterial({transparent:true,uniforms:{t:U.uT,c:{value:V3(0,-99,0)}},vertexShader:'uniform float t;uniform vec3 c;void main(){vec3 s=position*60.;vec3 p=c+vec3(sin(t*(3.+position.x*3.)+s.x)*.4+sin(t*7.+s.y)*.08,sin(t*(2.6+position.y*3.)+s.y)*.25+sin(t*9.+s.z)*.05,cos(t*(2.9+position.z*3.)+s.z)*.4);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(4.5/-m.z,1.2,5.);}',fragmentShader:'void main(){vec2 p=gl_PointCoord*2.-1.;if(dot(p,p)>1.)discard;gl_FragColor=vec4(.012,.01,.008,.9);}'}));fl.frustumCulled=false;fl.visible=false;scene.add(fl);
}
function dropSpider(){ // faellt auf die Lampenhand, krabbelt den Aermel hoch
  if(spid.on)return false;spid.on=true;const L=offHand().g,g=spid.g;L.add(g);g.visible=true;g.scale.setScalar(.42);g.userData.room=P.room;sfx('scuttle',G.head,{v:.5});rumble('left',.7,150);
  script(function*(){let t=0;while(t<3.4){t+=G.dt;spid.mx.update(G.dt*2.2);const k=t/3.4;g.position.set(Math.sin(t*3)*.012,.055+k*.05,.02+k*.2);g.rotation.set(-.5,Math.sin(t*2)*.4,0);if(Math.random()<G.dt*4)rumble(offHand().s,.25,30);yield 0}g.visible=false;spid.on=false},'spider');
}
const BUGR={kitchen:1,pantry:1,cell1:1,cell2:.6,cell3:1,corrC:1,bath:1,corr0:.5,gorn:.5,seni:.4,attic:.5,parilka:.8};
const FLY={kitchen:[2.9,1.05,2.85],pantry:[12.4,.7,3],cell3:[10.9,-2.2,1],cell2:[9.3,-1.8,2.4]};
let br='',mm=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),one=V3(1,1,1),pv=V3(),hitP=V3(),flyS=null,scT=0;
function bugs(dt){
  if(P.room!==br){br=P.room;const k=BUGR[br]||0;for(const[i,b]of rp.entries()){if(i<rn*k){const p=roomPoint(br);b.x=p.x+rnd(-.3,.3);b.z=p.z+rnd(-.3,.3);b.y=p.y+.006}else b.y=-50}
    flyS?.stop?.(.4);flyS=null;const f=FLY[br];fl.visible=!!f;if(f){fl.material.uniforms.c.value.set(...f);flyS=sfx('fly',V3(...f),{loop:true,v:.35,ref:.8})}}
  if(!BUGR[br]){ro.count=0;return}ro.count=rn;ro.userData.u.value.setRGB(...ambArr());
  const lp=P.spot.position,ld=pv.copy(P.spot.target.position).sub(lp);let fleeing=0;
  rp.forEach((b,i)=>{if(b.y>-40){const dx=b.x-P.pos.x,dz=b.z-P.pos.z,d=Math.hypot(dx,dz);let f=d<1;if(P.lightOn&&!f){const vx=b.x-lp.x,vy=b.y-lp.y,vz=b.z-lp.z,l=Math.hypot(vx,vy,vz);if(l<6&&(vx*ld.x+vy*ld.y+vz*ld.z)/l>.93)f=true}
      if(f&&b.go<.1){b.go=rnd(.5,1.5);b.a=Math.atan2(dx,dz)+rnd(-.8,.8)}if(b.go>0){b.go-=dt;fleeing++;b.a+=rnd(-4,4)*dt;const s=.75*dt,nx=b.x+Math.sin(b.a)*s,nz=b.z+Math.cos(b.a)*s,r=A.level.rooms[br];if(nx>r[0]+.13&&nx<r[2]-.13&&nz>r[1]+.13&&nz<r[3]-.13){b.x=nx;b.z=nz}else{b.y=-50}}
      else if(Math.random()<dt*.25)b.go=rnd(.1,.3)}
    ro.setMatrixAt(i,mm.compose(pv.set(b.x,b.y,b.z),q.setFromEuler(e.set(0,b.a,0)),one))});ro.instanceMatrix.needsUpdate=true;
  if(fleeing>5&&(scT-=dt)<0){scT=3;sfx('scuttle',P.pos.clone(),{v:.35,ref:1})}
}
import {ambOf} from './gfx.js';const tc=new T.Color();const ambArr=()=>{ambOf(P.room,tc);return[tc.r,tc.g,tc.b]};
function ratTick(dt){
  for(const r of rats){r.t-=dt;
    if(r.s==='off'){if(r.t<0){r.t=rnd(8,26);const rm=P.room;if(rm==='stair'||!A.level.rooms[rm]&&rm!=='yard'||P.room==='yard'&&Math.random()<.5)continue;let a=null,b=null;for(let i=0;i<14&&!b;i++){a=roomPoint(rm);if(rm==='yard'){a.x=P.pos.x+rnd(-6,6);a.z=P.pos.z+rnd(-6,6)}const c=roomPoint(rm);if(rm==='yard'){c.x=a.x+rnd(-5,5);c.z=a.z+rnd(-5,5)}if(Math.hypot(a.x-c.x,a.z-c.z)>1.4&&Math.hypot(a.x-P.pos.x,a.z-P.pos.z)>1.2&&los(V3(a.x,a.y+.1,a.z),V3(c.x,c.y+.1,c.z)))b=c}if(!b)continue;
        r.s='run';r.b=b;r.pa=Math.random()<.4?rnd(1.5,3.5):0;r.g.position.set(a.x,a.y,a.z);r.g.userData.room=rm;r.g.visible=true;play(r,'Run');sfx(pick(['rat1','rat2','scurry']),r.g.position.clone(),{v:.6,ref:1.4,follow:r.g});r.m=Math.hypot(b.x-a.x,b.z-a.z)/2}}
    else{const p=r.g.position,dx=r.b.x-p.x,dz=r.b.z-p.z,d=Math.hypot(dx,dz);r.mx.update(dt);
      if(r.pa>0&&d<r.m){r.pa-=dt;play(r,Math.random()<.01?'Eat':r.cur==='Eat'?'Eat':'Iddle');if(Math.hypot(p.x-P.pos.x,p.z-P.pos.z)<1.6){r.pa=0;sfx('rat2',p.clone(),{v:.7})}continue}
      play(r,'Run');const s=Math.min(d,2.6*dt);p.x+=dx/d*s||0;p.z+=dz/d*s||0;r.g.rotation.y=Math.atan2(dx,dz);if(d<.05){r.g.visible=false;r.s='off'}}}
}
const play=(r,n)=>{if(r.cur===n)return;r.cur=n;for(const k in r.a)r.a[k].stop();r.a[n]?.play()};
/** Umgebungsgeraeusche und Zeitplan */
let am=6;
export function tickScares(dt){
  if(ghost.visible)gm.update(dt);bugs(dt);ratTick(dt);
  const out=W.out,near=Y.on&&Y.dist<9,ch=Y.state==='chase';
  layer('wind',out?.55:.13);layer('night',out?.4:.03);layer('drone0',ch?.0:P.pos.y<-1?.1:.26);layer('drone1',ch?.05:P.pos.y<-1?.42:near?.3:.04);layer('fire',P.room==='gorn'?.35:P.room==='parilka'?.2:0);
  if((am-=dt)<0){am=rnd(5,14);const p=G.head.clone().add(V3(rnd(-6,6),rnd(-1,3),rnd(-6,6)));const n=P.pos.y<-1?pick(['drip','drip','thump1','rats','scuttle']):out?pick(['owl','crickets','crow','night']):pick(['floorwalk0','floorwalk4','floorwalk6','mwind','rats','thump2','tick','floorwalk2']);sfx(n,p,{v:rnd(.25,.6),r:rnd(.8,1.1),ref:2,occ:n!=='mwind'})}
  if(G.chapter<2||ch||Y.state==='check'||P.dead||P.hidden||G.reading){return}
  SC.next-=dt*(near?.4:1);if(SC.next<0){SC.next=(rnd(38,95)-G.night*3)*[1.9,1,.6][G.set.scares];const c=Object.entries(LIST).filter(([k,e])=>k!==SC.last&&e[1]());let s=c.reduce((a,[,e])=>a+e[0],0);for(let t=0;t<4;t++){let k=Math.random()*s;const x=c.find(([,e])=>(k-=e[0])<0);if(x&&scare(x[0]))break}}
}
export const quietScares=()=>{hideG();spid.g.visible=false;spid.on=false;point(2,null,1,COLD,0);flyS?.stop?.();flyS=null;br=''};
