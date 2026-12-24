// Spieler: Bewegung, Haende, Ducken, Verstecke, Zielen, Taschenlampe; VR und Tastatur/Maus
import {T,G,V3,clamp,lerp,damp,rnd,pick,emit,on,smooth} from './core.js';
import {A} from './assets.js';
import {clone as cloneSkin} from 'three/addons/utils/SkeletonUtils.js';
import {U,M,point,ambOf,dynMesh,skinned,canvasTex,patch} from './gfx.js';
import {N,collide,floorY,roomAt,los,lvOf} from './nav.js';
import {W} from './world.js';
import {grab,toss,dragDoor,lamp} from './grab.js';
import {dragFlap} from './parts.js';
import {tremble} from './dread.js';
import {sfx,layer,heart,setEnv} from './audio.js';
import {UI,label,message,pointer,fade,closeNote,UIP} from './ui.js';
export const P={pos:V3(2.4,3,3.3),vy:0,yaw:0,pitch:0,crouch:false,ch:1.62,stam:1,sprint:false,speed:0,noise:0,hidden:null,items:{},tools:['doll'],tool:'doll',bat:0,light:false,frozen:false,hands:{},stepD:0,shake:0,lightLv:0,lastHide:null,pages:0};
G.head=V3();G.headQ=new T.Quaternion();G.headYaw=0;
const v=V3(),v2=V3(),v3=V3(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),tmp={x:0,z:0};
export const inp={mx:0,my:0,turn:0,use:false,useL:false,tool:false,flash:false,hint:false,bag:false,next:0,crouch:false,sprint:false,menu:false};
const keys={};let ren,cam,rig;
const INT=new Set();
/** Benutzbares: {pos,r,label(),use(hand),room,on()} */
export const interact=o=>{o.r??=.22;INT.add(o);return o};
export const removeInteract=o=>INT.delete(o);
export const allInteract=()=>INT;
export function initPlayer(renderer,scene,camera){
  ren=renderer;cam=camera;rig=P.rig=new T.Group();rig.add(cam);scene.add(rig);P.cam=cam;
  // Haende
  const src=A.glb.hands.scene;src.updateMatrixWorld(true);
  for(const s of['right','left']){
    const h=P.hands[s]={s,g:new T.Group(),grip:.25,cur:.25,ray:{o:V3(),d:V3(),press:false,len:2},prev:V3(),vel:0};rig.add(h.g);buildHand(h,src,s);
    const l=new T.Mesh(new T.BoxGeometry(.0022,.0022,1).translate(0,0,-.5),new T.MeshBasicMaterial({color:0xb0803c,transparent:true,opacity:.45,depthTest:false}));l.renderOrder=60;l.visible=false;h.g.add(l);h.beam=l}
  // Taschenlampe
  const sp=P.spot=new T.SpotLight(0xffe9cc,0,30,.74,.55,1.05);sp.castShadow=true;sp.shadow.mapSize.set(768,768);sp.shadow.camera.near=.12;sp.shadow.camera.far=20;sp.shadow.bias=-.0012;sp.shadow.normalBias=.025;sp.shadow.radius=2.5;
  sp.map=canvasTex(256,256,(x)=>{x.fillStyle='#000';x.fillRect(0,0,256,256);const g=x.createRadialGradient(128,128,0,128,128,128);for(const[p,c]of[[0,225],[.2,218],[.27,190],[.33,205],[.42,180],[.58,158],[.72,132],[.84,96],[.94,40],[1,0]])g.addColorStop(p,`rgb(${c},${c*.985|0},${c*.94|0})`);x.fillStyle=g;x.fillRect(0,0,256,256);x.globalAlpha=.13;x.fillStyle='#000';for(let i=0;i<40;i++){x.beginPath();x.arc(Math.random()*256,Math.random()*256,Math.random()*7,0,7);x.fill()}});
  scene.add(sp,sp.target);
  P.fl=new T.Group();{const m=dynMesh('flashlight','bed'),c=m.geometry.boundingBox.getCenter(V3());m.castShadow=false;m.rotation.y=Math.PI;m.position.set(c.x,-c.y+.012,c.z-.012);P.fl.add(m);P.flm=m}
  dust(scene);keysInit();
}
const NAMES=['INDEX','MIDDLE_F','RING','PINK','THUMB'];
const F=V3(0,.12,-1).normalize(),UPT=V3(0,1,.12).normalize(); // Fingerrichtung und Daumenseite in Handkoordinaten
function buildHand(h,src,s){
  const right=s==='right',scene=cloneSkin(src),top=new T.Group();top.add(scene);scene.updateMatrixWorld(true);let me=null,ax=null;
  scene.traverse(o=>{if(!o.isSkinnedMesh)return;const at=k=>o.skeleton.bones.find(b=>b.name.startsWith(k)).getWorldPosition(V3());
    const w=at('HANDPALM'),m=at('MIDDLE_F_BASE'),f=m.clone().sub(w).normalize(),sd=at('INDEX_BASE').sub(at('PINK_BASE'));sd.addScaledVector(f,-sd.dot(f)).normalize();const n=V3().crossVectors(f,sd);
    if((at('THUMB_TOP').sub(w).dot(n)<0)===right){me=o;ax={w,m,f,sd,n}}else o.visible=false});
  scene.traverse(o=>{if(o.isSkinnedMesh&&o!==me)o.material=me.material});
  const k=.092/ax.w.distanceTo(ax.m),c=ax.w.clone().lerp(ax.m,.72),R=new T.Matrix4().makeBasis(F,UPT,V3().crossVectors(F,UPT)).multiply(new T.Matrix4().makeBasis(ax.f,ax.sd,ax.n).transpose());
  top.matrixAutoUpdate=false;top.matrix.makeTranslation(right?.028:-.028,0,0).multiply(new T.Matrix4().makeScale(k,k,k)).multiply(R).multiply(new T.Matrix4().makeTranslation(-c.x,-c.y,-c.z));top.updateMatrixWorld(true);
  const palm=V3(right?-1:1,0,0);h.bones=[];
  for(const nm of NAMES){const j=['BASE','MID','TOP'].map(i=>me.skeleton.bones.find(b=>b.name.startsWith(nm+'_'+i)));const dir=nm==='THUMB'?j[2].getWorldPosition(V3()).sub(j[0].getWorldPosition(V3())).normalize():F;const axis=V3().crossVectors(dir,palm).normalize();
    j.forEach((b,i)=>h.bones.push({b,q0:b.quaternion.clone(),a:axis.clone().applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert()).normalize(),k:nm==='THUMB'?.42:[1.1,1.35,.9][i]}))}
  h.g.add(top);h.m=skinned(top,'bed',{shadow:false,rough:.62,bright:1.5});
  const sl=sleeve();sl.quaternion.setFromUnitVectors(V3(0,1,0),F.clone().negate());sl.position.copy(F).multiplyScalar(-.225);sl.position.x=right?.02:-.02;h.g.add(sl);h.sl=sl;
}
let slG;
function sleeve(){if(!slG){slG=new T.CylinderGeometry(.055,.043,.27,14,5,true);const p=slG.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i)),k=1+.07*Math.sin(a*3+y*50)+.05*Math.sin(y*90+a);p.setXYZ(i,p.getX(i)*k,y,p.getZ(i)*k)}slG.computeVertexNormals()}
  const t=canvasTex(64,64,(x)=>{x.fillStyle='#3a3d38';x.fillRect(0,0,64,64);for(let i=0;i<64;i+=2){x.fillStyle=`rgba(0,0,0,${.15+Math.random()*.2})`;x.fillRect(0,i,64,1);x.fillRect(i,0,1,64)}});const g=new T.Group();g.add(new T.Mesh(slG,new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.95})));return skinned(g,'bed',{shadow:false})}
const cq=new T.Quaternion();
function poseHand(h,dt){h.cur=damp(h.cur,h.grip,14,dt);for(const b of h.bones){cq.setFromAxisAngle(b.a,b.k*h.cur);b.b.quaternion.copy(b.q0).multiply(cq)}}
// --- Staub im Lichtkegel
let dm;function dust(scene){const n=260,p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=Math.random()*5;const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  dm=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.uT,c:{value:V3()},lp:{value:V3()},ld:{value:V3()},k:{value:0}},vertexShader:'uniform float t,k;uniform vec3 c,lp,ld;varying float a;void main(){vec3 p=position+vec3(sin(t*.2+position.y*3.),t*.03+sin(t*.13+position.x*2.)*.3,cos(t*.17+position.z*3.))*.35;p=mod(p-c,5.)+c-2.5;vec3 d=p-lp;float l=length(d),s=dot(d/l,ld);a=k*smoothstep(.90,.985,s)/(1.+l*l*.5)*smoothstep(.15,.5,l);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(5./-m.z,1.,5.);}',fragmentShader:'varying float a;void main(){vec2 p=gl_PointCoord*2.-1.;float r=1.-dot(p,p);if(r<0.)discard;gl_FragColor=vec4(vec3(1.,.9,.72)*a*r,1.);}'});
  const m=new T.Points(g,dm);m.frustumCulled=false;m.renderOrder=6;scene.add(m);P.dust=m}
// --- Tastatur und Maus
function keysInit(){
  addEventListener('keydown',ev=>{if(ev.repeat)return;keys[ev.code]=1;if(G.vr)return;const c=ev.code;if(c==='Tab')ev.preventDefault();
    if(c==='KeyE')inp.use=true;if(c==='KeyF')inp.flash=true;if(c==='KeyQ')inp.hint=true;if(c==='Tab')inp.bag=true;if(c==='KeyC'||c==='ControlLeft')inp.crouch=true;if(c==='KeyR')inp.reload=true;if(c==='Escape'||c==='KeyP')inp.menu=true;const n=+c.replace('Digit','');if(n>=1&&n<=6&&P.tools[n-1]){P.tool=P.tools[n-1];emit('tool')}});
  addEventListener('keyup',ev=>{keys[ev.code]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
  const el=ren.domElement;
  addEventListener('mousemove',ev=>{if(G.vr)return;if(document.pointerLockElement===el){const k=.0021;P.yaw-=ev.movementX*k;P.pitch=clamp(P.pitch-ev.movementY*k,-1.5,1.5);P.mv=(P.mv||0)+Math.abs(ev.movementX)+Math.abs(ev.movementY)}P.mouse={x:ev.clientX/innerWidth*2-1,y:1-ev.clientY/innerHeight*2}});
  el.addEventListener('mousedown',ev=>{if(G.vr)return;if(uiOpen()){inp.click=true;return}if(document.pointerLockElement!==el&&!G.auto){lock();return}if(ev.button===0)inp.tool=true;if(ev.button===2)inp.use=true});
  addEventListener('contextmenu',ev=>ev.preventDefault());addEventListener('wheel',ev=>{if(!G.vr)inp.next=Math.sign(ev.deltaY)},{passive:true});
  document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!G.vr&&!G.paused&&!uiOpen()&&!G.auto&&Date.now()-(P.unl||0)>400)inp.menu=true});
}
export const uiOpen=()=>[...UIP].some(p=>p.m.visible&&p.b.length&&(G.mode==='menu'||p.m.position.distanceTo(G.head)<5));
export const lock=()=>{try{const r=ren.domElement.requestPointerLock();r?.catch?.(()=>{})}catch{}};
export const unlock=()=>{P.unl=Date.now();if(document.pointerLockElement)document.exitPointerLock()};
// --- VR-Eingabe
const pb={};
function edge(k,d){const r=d&&!pb[k];pb[k]=d;return r}
function vrInput(){
  const s=ren.xr.getSession();if(!s)return;const fr=ren.xr.getFrame(),ref=ren.xr.getReferenceSpace();
  inp.mx=inp.my=inp.turn=0;inp.sprintBtn=false;
  // je Hand nur eine Quelle: Controller vor Handerkennung
  const src={},now=performance.now();for(const i of s.inputSources)if(!src[i.handedness]||(i.gamepad&&(!src[i.handedness].gamepad||src[i.handedness].hand)))src[i.handedness]=i;
  for(const n in P.hands){const h=P.hands[n];if(now-(h.sT||0)>600)h.on=false}
  for(const n in src){const i=src[n],h=P.hands[n];if(!h||!fr)continue;
    const rp=fr.getPose(i.targetRaySpace,ref),gp=i.gripSpace&&fr.getPose(i.gripSpace,ref);if(!rp)continue;h.on=true;h.sT=now;const t=(gp||rp).transform.position,o=rp.transform.orientation;h.g.position.set(t.x,t.y,t.z);h.g.quaternion.set(o.x,o.y,o.z,o.w);h.src=i;
    const g=i.gamepad;if(!g)continue;const b=n=>!!g.buttons[n]?.pressed,H=i.handedness,main=H===(G.set.left?'left':'right');const ax=g.axes[2]||0,ay=g.axes[3]||0,dz=x=>Math.abs(x)<.16?0:x;
    h.grab=(g.buttons[1]?.value||0)>.4||(g.buttons[0]?.value||0)>.4;
    const tr=edge(H+'t',(g.buttons[0]?.value||0)>.55),gr=edge(H+'g',(g.buttons[1]?.value||0)>.55),st=edge(H+'s',b(3)),a=edge(H+'a',b(4)),y=edge(H+'b',b(5));
    if(G.set.sticky&&h.hold&&h.hold.t>.35){h.grab=!(gr||tr&&!h.hold.lamp);if(gr)continue}else if(G.set.sticky&&h.hold)h.grab=true;
    h.raw=(g.buttons[1]?.value||0)>.5;if(tr||gr){h.press=true;h.trig=tr}
    if(H==='left'){inp.mx=dz(ax);inp.my=dz(ay);if(st)P.sprint=!P.sprint;if(a)inp.flash=true;if(y)inp.menu=true;for(let n=7;n<g.buttons.length;n++)if(edge('Lx'+n,b(n)))inp.menu=true}
    else{inp.turn=dz(ax);if(st)inp.crouch=true;if(a)inp.bag=true;if(y)inp.next=1}
  }
  inp.breath=P.hands.left.raw&&P.hands.right.raw;
}
export const rumble=(s,k=.5,ms=60)=>{if(!G.set.rumble)return;for(const n of s==='both'?['left','right']:[s]){const a=P.hands[n]?.src?.gamepad?.hapticActuators?.[0];try{a?.pulse?.(k,ms)}catch{}}};
export const mainHand=()=>P.hands[G.set.left?'left':'right'],offHand=()=>P.hands[G.set.left?'right':'left'];
// --- Kopflage
function headUpdate(){cam.updateWorldMatrix(true,false);if(G.vr){const x=ren.xr.getCamera();cam.matrixWorld.decompose(v,q,v2)}else cam.matrixWorld.decompose(v,q,v2);G.head.copy(v);G.headQ.copy(q);v2.set(0,0,-1).applyQuaternion(q);if(Math.abs(v2.y)>.97)v2.set(0,1,0).applyQuaternion(q).multiplyScalar(v2.y<0?1:-1);G.headYaw=Math.atan2(-v2.x,-v2.z)}
/** Spieler an eine Stelle setzen; yaw=Blickrichtung (0=-z). y = Boden */
export function warp(x,y,z,yaw){
  P.pos.set(x,y,z);if(yaw!==undefined){if(G.vr){headUpdate();rotRig(yaw-G.headYaw)}else{P.yaw=yaw;P.pitch=0}}
  if(G.vr){headUpdate();rig.position.x+=x-G.head.x;rig.position.z+=z-G.head.z}else rig.position.set(x,0,z);
  rigY(true);P.ty=y;headUpdate();P.pv=G.head.clone();P.warped=true;
}
function rotRig(a){headUpdate();v.set(G.head.x-rig.position.x,0,G.head.z-rig.position.z);const b=v.clone().applyAxisAngle(v3.set(0,1,0),a);rig.rotation.y+=a;rig.position.x+=v.x-b.x;rig.position.z+=v.z-b.z;rig.updateMatrixWorld(true)}
function rigY(now,dt=0){
  if(P.hidden){return}
  P.sy=now?P.pos.y:Math.abs(P.sy-P.pos.y)>1.2?P.pos.y:damp(P.sy,P.pos.y,14,dt);
  if(G.vr){P.co=now?(P.crouch?-.62:0):damp(P.co||0,P.crouch?-.62:0,9,dt);rig.position.y=P.sy+P.co+(G.set.seated?.45:0)+G.set.hgt*.05}
  else{P.ch=now?(P.crouch?.95:1.62):damp(P.ch,P.crouch?.95:1.62,9,dt);rig.position.y=P.sy;cam.position.set(0,P.ch,0)}
}
// --- Verstecken
export function hide(id){
  const h=A.level.hides[id];if(!h||P.busy)return;P.busy=true;fade(1,.22);const t=h[6];
  sfx(t==='schrank'||t==='sarg'?'door_open2':t==='heu'?'stepl1':'floorwalk3',G.head,{v:.5});emit('noise',{p:P.pos.clone(),r:3.2,k:'versteck'});
  setTimeout(()=>{P.hidden={id,h,t0:G.t,still:0,mv:0};P.back={x:h[5],z:h[6]};const type=h[7];P.hidden.type=type;P.crouch=type!=='schrank'&&type!=='sarg';
    const yaw=h[4]*Math.PI/180;if(G.vr){headUpdate();rotRig(yaw-G.headYaw);headUpdate();rig.position.add(v.set(h[1],h[2],h[3]).sub(G.head))}else{P.yaw=yaw;P.pitch=0;rig.position.set(h[1],h[2],h[3]);cam.position.set(0,0,0)}
    P.pos.set(h[1],floorY(h[1],h[3],h[2]),h[3]);slats(type,h,yaw);rig.updateMatrixWorld(true);headUpdate();P.hidden.p=G.head.clone();P.hidden.y=G.headYaw;P.warped=true;fade(0,.35);P.busy=false;emit('hide',id)},260);
}
export function unhide(){
  if(!P.hidden||P.busy)return;P.busy=true;fade(1,.2);const h=P.hidden;sfx(h.type==='heu'?'stepl2':'door_open',G.head,{v:.4});emit('noise',{p:P.pos.clone(),r:3,k:'versteck'});
  setTimeout(()=>{P.lastHide=h.id;P.hidden=null;noSlat();const y=floorY(P.back.x,P.back.z,h.h[2]);if(P.crouch&&h.type!=='bett')P.crouch=false;warp(P.back.x,y,P.back.z);fade(0,.3);P.busy=false;emit('unhide',h.id)},230);
}
let slat;
export const noSlat=()=>{if(slat)slat.visible=false;cam.near=.045;cam.updateProjectionMatrix()};
function slats(type,h,yaw){
  if(!slat){const t=canvasTex(512,512,(x)=>{x.fillStyle='#0a0705';x.fillRect(0,0,512,512);for(let i=0;i<9;i++){x.clearRect(96,70+i*44,320,13+(i%3)*3)}x.clearRect(252,40,7,430);for(let i=0;i<900;i++){x.fillStyle=`rgba(${30+Math.random()*25|0},20,10,.25)`;const X=Math.random()*512;x.globalCompositeOperation='source-atop';x.fillRect(X,Math.random()*512,1.5,40)}});
    slat=new T.Mesh(new T.PlaneGeometry(2.1,2.1),new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide}));slat.renderOrder=7;UI.scene.add(slat)}
  slat.visible=type==='schrank'||type==='sarg';cam.near=slat.visible?.5:.045;cam.updateProjectionMatrix();if(!slat.visible)return;slat.position.set(h[1]-Math.sin(yaw)*.56,h[2],h[3]-Math.cos(yaw)*.56);slat.rotation.y=yaw;
}
// --- Hauptschritt
const ray=[];
export function tickPlayer(dt){
  if(G.vr)vrInput();else pcInput();
  const lock=P.frozen||G.paused||G.reading;P.speed=0;
  headUpdate();
  if(!lock){
    turn(dt);
    if(inp.crouch&&!P.hidden){P.crouch=!P.crouch;if(P.crouch)P.sprint=false}
    if(!P.hidden)move(dt);else hidden(dt);
  }
  inp.crouch=false;
  rigY(false,dt);
  // Kamera-Schuetteln nur am Bildschirm
  P.shake=Math.max(0,P.shake-dt*1.6);
  if(!G.vr){cam.rotation.set(P.pitch+rnd(-1,1)*P.shake*.03,P.yaw+rnd(-1,1)*P.shake*.03,(P.roll||0)+rnd(-1,1)*P.shake*.02,'YXZ');const b=P.speed>.3?Math.sin(P.stepD*Math.PI/.72)*.018:0;cam.position.y+=P.hidden?0:Math.abs(b);P.camP=cam.position}
  rig.updateMatrixWorld(true);headUpdate();
  hands(dt);flash(dt);aim(dt);
  P.room=P.hidden?P.hidden.h[0]:roomAt(P.pos.x,P.pos.z,P.pos.y+.1);if(G.mode==='forest')P.room='yard';setEnv(G.mode==='forest'?'forest':P.room);
  for(const s in P.hands){const h=P.hands[s];h.m.userData.room=P.room;h.sl.userData.room=P.room}P.flm.userData.room=P.room;
  P.physCrouch=G.vr&&!G.set.seated&&!P.crouch&&G.head.y-P.pos.y<1.15;P.low=P.crouch||P.physCrouch;
  // Helligkeit am Spieler: wichtig fuer ihre Augen
  const c=ambOf(P.room,cc);P.lightLv=damp(P.lightLv,clamp((c.r+c.g+c.b)*2.2+.06)*1+(P.lightOn?.55:0)+(P.skullOn?.4:0)+(P.lamp?.3:0),6,dt);
}
const cc=new T.Color();
function pcInput(){inp.mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);inp.my=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);P.sprint=!!(keys.ShiftLeft||keys.ShiftRight);inp.breath=P.sprint}
let snap=false;
function turn(dt){if(!G.vr)return;const x=inp.turn;if(P.hidden)return;if(G.set.turn===2){if(Math.abs(x)>.15)rotRig(-x*dt*2.1)}else{if(Math.abs(x)>.6&&!snap){snap=true;rotRig(-Math.sign(x)*(G.set.turn?Math.PI/4:Math.PI/6))}else if(Math.abs(x)<.35)snap=false}}
function move(dt){
  const m=Math.hypot(inp.mx,inp.my),run=P.sprint&&m>.3&&!P.low&&P.stam>.02&&!P.tired;
  if(P.sprint&&m<.2&&G.vr)P.sprint=false;
  P.stam=clamp(P.stam+(run?-dt/10:dt/(P.low?6:8)));if(P.stam<=.02&&!P.tired){P.tired=true;sfx('breath_p',null,{v:.5})}if(P.stam>.25)P.tired=false;
  let s=(P.low?.95:run?3.35:1.75)*[.8,1,1.2][G.set.move]*(P.slow||1)*(P.hands.left.hold?.big||P.hands.right.hold?.big?.7:1);if(G.mode==='forest'&&run)s=3.9;
  P.running=run;
  if(m>.01){const yaw=G.vr?G.headYaw:P.yaw,k=Math.min(1,m)*s*dt/m,sx=Math.sin(yaw),cz=Math.cos(yaw);const dx=(inp.mx*cz+inp.my*sx)*k,dz=(-inp.mx*sx+inp.my*cz)*k;
    tmp.x=P.pos.x+dx;tmp.z=P.pos.z+dz;const ox=P.pos.x,oz=P.pos.z;P.collide?P.collide(tmp):collide(tmp,P.pos.y,.22);
    const y=P.floor?P.floor(tmp.x,tmp.z):floorY(tmp.x,tmp.z,P.pos.y);
    if(y>P.pos.y-1.1){const ax=tmp.x-ox,az=tmp.z-oz;P.pos.set(tmp.x,y,tmp.z);rig.position.x+=ax;rig.position.z+=az;const d=Math.hypot(ax,az);P.speed=d/dt;P.stepD+=d;if(P.stepD>(run?1.15:P.low?.62:.72)){P.stepD=0;step(run)}}}
  if(G.vr){ // echte Schritte im Zimmer
    headUpdate();const lx=G.head.x-P.pos.x,lz=G.head.z-P.pos.z,l=Math.hypot(lx,lz);
    if(l>.3){tmp.x=P.pos.x+lx*(1-.28/l);tmp.z=P.pos.z+lz*(1-.28/l);P.collide?P.collide(tmp):collide(tmp,P.pos.y,.2);const y=P.floor?P.floor(tmp.x,tmp.z):floorY(tmp.x,tmp.z,P.pos.y);if(y>P.pos.y-1.1){P.stepD+=Math.hypot(tmp.x-P.pos.x,tmp.z-P.pos.z);P.pos.set(tmp.x,y,tmp.z)}
      const rx=G.head.x-P.pos.x,rz=G.head.z-P.pos.z,r=Math.hypot(rx,rz);if(r>.45){rig.position.x-=rx*(1-.45/r);rig.position.z-=rz*(1-.45/r)}if(P.stepD>.72){P.stepD=0;step(false)}}
    if(!P.collide){tmp.x=G.head.x;tmp.z=G.head.z;if(collide(tmp,P.pos.y,.13,false)){rig.position.x+=tmp.x-G.head.x;rig.position.z+=tmp.z-G.head.z}}
  }
}
const CREAK=[[7.5,3,5.9],[3,3,6],[12,3,5.6],[6.6,3,3.4],[2.5,0,5.9],[9.6,0,6.1],[7.2,0,3.9],[2.2,3,8.2],[12.4,3,3.3],[13,.9,8.6],[13,3.9,8.8],[11,2.2,9],[4.6,6,4.3],[7,6,6.6]].map(a=>V3(...a));
function step(run){
  const r=P.room,o=G.mode==='forest'||r==='yard'?'l':/^cell|corrC|shed/.test(r)?'g':'w',n=o==='w'?5:o==='g'?5:4;const k=P.low?.28:run?1:.55;
  sfx('step'+o+(Math.random()*n|0),v.copy(P.pos).setY(P.pos.y+.05).clone(),{v:k*.6,r:rnd(.92,1.1),occ:false});
  let rad=P.low?1.4:run?10:3.2;if(o!=='w')rad*=.8;
  for(const c of CREAK)if(Math.abs(c.y-P.pos.y)<.5&&Math.hypot(c.x-P.pos.x,c.z-P.pos.z)<.55){sfx('floorwalk'+(Math.random()*8|0),P.pos.clone(),{v:P.low?.5:.95,r:rnd(.75,.95)});rad=Math.max(rad,P.low?4:8);rumble('both',.25,50)}
  emit('noise',{p:P.pos.clone(),r:rad,k:'schritt'});
}
let bt=0;
function hidden(dt){
  const h=P.hidden;const d=G.head.distanceTo(h.p)/dt,a=Math.abs(Math.atan2(Math.sin(G.headYaw-h.y),Math.cos(G.headYaw-h.y)))/dt;h.p.copy(G.head);h.y=G.headYaw;let hv=0;
  if(G.vr){for(const s in P.hands){const q=P.hands[s];v.copy(q.g.position);hv=Math.max(hv,v.distanceTo(q.prev)/dt);q.prev.copy(v)}}
  let m=G.vr?Math.max(0,d-.12)*1.1+Math.max(0,a-.7)*.35+Math.max(0,hv-.5)*.5:Math.max(0,a-.9)*.3;if(P.warped||G.t-h.t0<1){m=0;P.warped=false}
  if(inp.breath&&!(P.gasp>0)){P.held=(P.held||0)+dt;m*=.25;if(P.held>9){P.gasp=6;P.held=0;sfx('breath_p',null,{v:.9});emit('noise',{p:P.pos.clone(),r:4,k:'versteck'});message('Du schnappst nach Luft!',1.8)}}else{P.held=Math.max(0,(P.held||0)-dt*2);P.gasp=Math.max(0,(P.gasp||0)-dt)}
  h.mv=damp(h.mv,Math.min(1.5,m)+(P.mic||0),4,dt);if(h.mv>.35){if((bt-=dt)<0){bt=.7;emit('noise',{p:P.pos.clone(),r:1+h.mv*3.4,k:'versteck'});sfx('floorwalk'+(Math.random()*8|0),G.head.clone(),{v:.22,r:1.25})}}
}
// --- Haende, Werkzeuge
export const TOOLM={};
function hands(dt){
  const R=mainHand(),L=offHand();
  if(!G.vr){ // an die Kamera gebunden, mit Traegheit
    const b=P.speed>.2?1:0,s=P.stepD*Math.PI/.72;P.sw=damp(P.sw||0,P.swing||0,18,dt);
    for(const h of[R,L]){const sd=h===R?1:-1;e.set(P.pitch,P.yaw,0,'YXZ');h.lq=h.lq||new T.Quaternion().setFromEuler(e);h.lq.slerp(q.setFromEuler(e),1-Math.exp(-16*dt));const show=h===R?true:(P.has?.('flashlight'));v.set(sd*(.24+(show?0:.1))+Math.sin(s)*.008*b,-.27-(show?0:.35)+Math.abs(Math.cos(s))*.008*b,-.5);if(h===R&&P.sw>.01)v.add(v2.set(-.1*P.sw,.16*P.sw,-.12*P.sw));
      v.applyQuaternion(h.lq);h.g.position.copy(cam.position).add(v);h.g.quaternion.copy(h.lq);if(h===R&&P.sw>.01)h.g.quaternion.multiply(q.setFromEuler(e.set(-1.2*P.sw,.5*P.sw,0)));h.on=true}
    if(P.swing>0)P.swing=Math.max(0,P.swing-dt*3.2);
  }
  for(const s in P.hands){const h=P.hands[s];h.g.visible=!!h.on&&!P.hideHands&&!slat?.visible;const tool=h===R&&P.tool&&P.tool!=='none'||h===L&&P.has?.('flashlight');h.grip=h.hold?(h.hold.tp.y<0?.95:clamp(.95-h.hold.r*3.2,.42,.92)):h.drag||h.fl||h.sh?.8:tool?.92:h.grab?.9:.22;poseHand(h,dt);
    {const k=tremble();if(k){h.g.position.x+=Math.sin(G.t*31+(h===R?0:2))*k;h.g.position.y+=Math.sin(G.t*37+1)*k;h.g.rotateX(Math.sin(G.t*29)*k*2.5)}}
    h.g.updateMatrixWorld(true);h.ray.o.setFromMatrixPosition(h.g.matrixWorld);h.ray.d.set(0,0,-1).transformDirection(h.g.matrixWorld);
    if(!G.vr&&h===R){h.ray.o.copy(G.head);h.ray.d.set(0,0,-1).applyQuaternion(G.headQ);if(uiOpen()&&P.mouse&&!document.pointerLockElement){h.ray.d.set(P.mouse.x,P.mouse.y,.5).unproject(cam).sub(G.head).normalize()}}}
  for(const k in TOOLM){const m=TOOLM[k];const on=k===(P.show?.k||P.tool)&&!R.hold;if(m.parent!==R.g)R.g.add(m);m.visible=on;m.userData.room=P.room;if(P.show?.k===k){const t=1-P.show.t/P.show.d;m.rotation.z=-Math.sin(Math.min(1,t*1.6)*Math.PI/2)*1.4;m.position.z=-.06*Math.sin(t*Math.PI)}else if(m.rotation.z||m.position.z){m.rotation.z=0;m.position.z=0}}
  if(P.show&&(P.show.t-=dt)<=0)P.show=null;
  if(P.fl.parent!==L.g)L.g.add(P.fl);P.fl.visible=!!P.has?.('flashlight')&&!L.hold;
}
// --- Taschenlampe
let hit=V3(),ht=0,fk=1;
export const has=k=>(P.items[k]||0)>0;P.has=has;
function flash(dt){
  const on=has('flashlight')&&P.light&&P.bat>0&&!(P.hidden&&P.hidden.off)&&!P.dead;
  if(on){P.bat=Math.max(0,P.bat-dt/(G.diff===2?200:G.diff?270:360));if(P.bat===0){P.light=false;sfx('click',G.head.clone(),{v:.6});message(has('battery')?'Die Lampe ist leer. Batterien einlegen: '+(G.vr?'X halten oder erneut drücken':'R'):'Die Batterien sind leer.')}}
  P.lightOn=on;let k=on?1:0;if(on&&P.bat<.16)k*=Math.random()<.06?.15:.55+.45*P.bat/.16;if(P.jam>0){P.jam-=dt;k*=Math.random()<.4?.05:.7}
  fk=damp(fk,k,on?40:25,dt);const s=P.spot,L=offHand().g;s.visible=true;const near=clamp(.1+Math.min(hit.distanceTo(s.position),(G.yd||99)*1.1)*.13,.16,1);s.intensity=fk<.01?0:78*[.6,1,1.5][G.set.lamp]*near*fk*(P.bat<.3?.65+P.bat*1.17:1);s.castShadow=fk>.02&&G.set.quality>0;
  v.set(0,0,-.07).applyMatrix4(L.matrixWorld);v2.set(0,0,-1).transformDirection(L.matrixWorld);if(offHand().hold){v2.set(0,-.08,-1).applyQuaternion(G.headQ).normalize();v.copy(G.head).addScaledVector(v2,.12);v.y-=.2}s.position.copy(v);s.target.position.copy(v).add(v2);s.target.updateMatrixWorld();
  if((ht-=dt)<0){ht=.05;hit.copy(v).addScaledVector(v2,cast(v,v2,9))}
  const d=hit.distanceTo(v);bc.setRGB(1,.86,.66);point(0,v3.copy(hit).addScaledVector(v2,-.25),7,bc,s.intensity*.0052/(1+d*.06));
  dm.uniforms.c.value.copy(G.head);dm.uniforms.lp.value.copy(v);dm.uniforms.ld.value.copy(v2);dm.uniforms.k.value=fk*.5;P.dust.visible=fk>.02;
}
const bc=new T.Color();
/** grobe Strahlweite gegen Waende */
export function cast(o,d,max){
  let y=P.pos.y;for(let t=.2;t<max;t+=.18){const x=o.x+d.x*t,Y=o.y+d.y*t,z=o.z+d.z*t;const r=roomAt(x,z,Y);if(r!=='yard'){const R=A.level.rooms[r];if(r!=='stair'&&(Y<R[4]||Y>R[4]+R[5]))return t;if(r!=='stair'&&(x<R[0]+.1||x>R[2]-.1||z<R[1]+.1||z>R[3]-.1)){let open=false;for(const k in N.doors){const D=N.doors[k];if(!D.solid&&x>D.box[0]-.1&&x<D.box[2]+.1&&z>D.box[1]-.1&&z<D.box[3]+.1)open=true}if(!open)return t}}else if(Y<0)return t}return max}
// --- Zielen und Benutzen
P.target=null;
function aim(dt){
  const R=mainHand(),L=offHand();const press=G.vr?{r:R.press,l:L.press}:{r:inp.use,l:false};
  ray.length=0;for(const h of G.vr?[R,L]:[R]){h.ray.press=G.vr?!!h.press:!!inp.click;h.ray.len=0;if(h.on)ray.push(h.ray)}
  const ui=uiOpen()?pointer(ray):null;for(const h of[R,L]){h.beam.visible=G.vr&&!!ui&&h.on&&h.ray.len>0;h.beam.scale.z=h.ray.len||1}
  const busy=uiOpen()||G.paused||P.frozen||P.busy||G.reading;let done=false;
  if(!busy){
    if(P.hidden){P.target=HID;label(null);if(G.vr?(R.press&&R.trig||L.press&&L.trig):press.r){HID.use();done=true}}
    else{
      const HH=G.vr?[R,L]:[R],[best]=pickAt(HH);P.target=best;label(best&&G.set.hints?best.label():null,best?.pos);
      for(const h of HH){if(!(G.vr?h.press:press.r))continue;
        // Grifftaste fasst an, Abzug benutzt. Grosses wird nur gegriffen
        const o=G.vr?pickAt([h],h.trig?x=>!x.heavy:x=>!x.hideId,!h.trig)[0]:best;if(!o)continue;rumble(h.s,.35,35);const near=h.ray.o.distanceTo(o.pos)<.55;
        if(G.vr&&!h.trig&&near&&o.door&&!o.door.locked)dragDoor(o.door,h);else if(G.vr&&!h.trig&&near&&o.flap)dragFlap(o.flap,h);else o.use(h);h.press=false;done=true}
    }}
  else{P.target=null;label(null)}
  if(done){inp.use=false;inp.tool=false}
  // Etwas in der Hand: Abzug schaltet die Laterne, am Bildschirm wirft die linke Maustaste
  if(!busy&&!P.hidden){for(const h of[R,L])if(G.vr&&h.hold?.lamp&&h.press&&h.trig&&h.hold.t>.4)lamp(h.hold,!h.hold.on);if(!G.vr&&R.hold){if(inp.tool){toss(R);inp.tool=false}else if(inp.use&&R.hold.t>.2)toss(R,true)}}
  if(!busy&&G.vr&&R.press&&R.trig&&!P.hidden&&!R.hold)inp.tool=true;
  if(G.reading&&(press.r||(G.vr&&press.l))&&!(ui&&ui.done))closeNote();
  R.press=L.press=false;inp.use=false;inp.click=false;
}
/** Was meint diese Hand? [Ding, Hand] */
function pickAt(HH,ok,gr){let best=null,bs=1e9,bh=null;
  for(const o of INT){if(ok&&!ok(o)||o.on&&!o.on())continue;const p=o.pos,far=o.far||2.1;if(p.distanceTo(G.head)>far)continue;
    for(const h of HH){if(!h.on||o.loose&&h.hold||h.drag||h.fl||h.sh)continue;let s=1e9;
      if(o.hit)s=h.hold?1e9:o.hit(h.ray.o,h.ray.d);else{v.copy(p).sub(h.ray.o);const t=v.dot(h.ray.d),pd=Math.sqrt(Math.max(0,v.lengthSq()-t*t));if(t>0&&t<far&&pd<o.r*(1+.12*t))s=pd/o.r+t*.25;if(G.vr&&v.length()<Math.max(.2,o.r))s=Math.min(s,v.length());if(o.loose&&!gr&&s<1e8)s+=.3*(G.vr?.4:1);if(gr&&s<1e8&&(o.loose||o.flap||o.door))s-=.4}
      if(s<bs&&(o.wall?wallOk(o):seen(o))){bs=s;best=o;bh=h}}}
  return[best,bh]}
const wallOk=o=>!o.room||o.room===P.room||W.vis.has(o.room)&&los(G.head,o.pos);
const HID={use(){unhide()},pos:V3()};
function seen(o){if(!o.room||o.room===P.room)return true;const r=roomAt(G.head.x,G.head.z,P.pos.y+.1);if(o.room===r)return true;const d=o.door;return!!d||(W.vis.has(o.room)&&los(G.head,o.pos))}
