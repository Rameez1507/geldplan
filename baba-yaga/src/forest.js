// Kapitel IV: Flucht durch den Wald, das Haus auf Huehnerbeinen, Enden
import {T,G,V3,rnd,clamp,lerp,pick,rng,script,after,cancel,on,emit,damp,angDiff,smooth} from './core.js';
import {A} from './assets.js';
import {patch,ambOf,boxMesh,canvasTex,glowSprite,point,U,M} from './gfx.js';
import {W} from './world.js';
import {P,warp,rumble,inp,has} from './player.js';
import {Y,spawn,voice,away,startChase,caught} from './yaga.js';
import {sfx,layer} from './audio.js';
import {say,message,fade,UI} from './ui.js';
import {chapterCard,textCard,save,takeAway,birchTree,clearSave} from './story.js';
import {roomAt} from './nav.js';
export const FO={on:false,z1:272};
const px=z=>6+Math.sin((z-32)*.045)*7*smooth(32,60,z)+Math.sin((z-32)*.017+1)*6*smooth(40,90,z);
const HW=2.3,LOGS=[74,118,163,214];
let grp,amb={value:new T.Color()},legs,house,ground,trees=[],car,items=[];
export const pathX=px;
function build(){
  grp=new T.Group();grp.visible=false;UI.scene.add(grp);
  // Boden folgt dem Weg
  const n=130,w=22,P0=[],N0=[],UV=[],MR=[],LU=[],I=[];for(let j=0;j<=n;j++){const z=31.8+j*2;for(let i=0;i<=w;i++){const s=(i/w-.5)*2,x=px(z)+s*Math.abs(s)*34;const d=Math.abs(x-px(z));const y=d<HW?-.03+.04*Math.sin(x*3+z):Math.min(1.6,(d-HW)*.16)+.12*Math.sin(x*1.3)*Math.cos(z*.9);P0.push(x,y,z);N0.push(0,1,0);UV.push(x,z);MR.push(9,0,0,0);LU.push(0,0)}}
  for(let j=0;j<n;j++)for(let i=0;i<w;i++){const a=j*(w+1)+i;I.push(a,a+w+1,a+1,a+1,a+w+1,a+w+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P0,3));g.setAttribute('normal',new T.Float32BufferAttribute(N0,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('uv1',new T.Float32BufferAttribute(LU,2));g.setAttribute('mr',new T.Uint8BufferAttribute(MR,4));g.setIndex(I);g.computeVertexNormals();
  ground=boxMesh([[0,-99,0,.1,.1,.1,9]],'yard');ground.geometry=g;ground.castShadow=false;grp.add(ground);
  // Baeume je Abschnitt instanziert
  const R=rng(77),bm=patch(new T.MeshStandardMaterial({map:A.tex.birch,roughness:.9}),'SKIN',{uAmb:amb}),km=patch(new T.MeshStandardMaterial({map:A.tex.bark,roughness:.95}),'SKIN',{uAmb:amb});
  const nt=canvasTex(256,256,(x)=>{x.clearRect(0,0,256,256);x.lineCap='round';for(let b=0;b<9;b++){const y0=20+b*26;for(let s=-1;s<=1;s+=2)for(let k=0;k<26;k++){const t=k/26,X=128+s*t*118*(1-b*.02),Y=y0+t*34;x.strokeStyle=`rgb(${14+Math.random()*18|0},${26+Math.random()*24|0},${18+Math.random()*12|0})`;x.lineWidth=2.4;x.beginPath();x.moveTo(X,Y);x.lineTo(X+s*(6+Math.random()*9),Y+9+Math.random()*13);x.stroke();x.beginPath();x.moveTo(X,Y);x.lineTo(X+s*(4+Math.random()*9),Y-6-Math.random()*7);x.stroke()}}});
  const nm=patch(new T.MeshStandardMaterial({map:nt,alphaTest:.4,side:T.DoubleSide,roughness:1}),'SKIN',{uAmb:amb});
  const sg=new T.CylinderGeometry(.05,.2,8,6).translate(0,3.8,0);{const u=sg.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*4)}
  const cards=[];{const p=[],nn=[],uv=[],ix=[];for(let l=0;l<7;l++){const y=1.5+l*.95,r=2.0*(1-l/8.2);for(let a=0;a<4;a++){const t=a*Math.PI/2+l*.9,k=p.length/3,c=Math.cos(t),s=Math.sin(t),q=(d,h,o)=>{p.push(c*d-s*o,h,s*d+c*o);nn.push(c*.4,.9,s*.4)};q(0,y+.35,-r*.55);q(0,y+.35,r*.55);q(r,y-.55,r*.55);q(r,y-.55,-r*.55);uv.push(0,1,1,1,1,0,0,0);ix.push(k,k+1,k+2,k,k+2,k+3)}}const c=new T.BufferGeometry();c.setAttribute('position',new T.Float32BufferAttribute(p,3));c.setAttribute('normal',new T.Float32BufferAttribute(nn,3));c.setAttribute('uv',new T.Float32BufferAttribute(uv,2));c.setIndex(ix);cards.push(c)}
  const bg=birchTree(7.5,5),bg2=birchTree(8.5,9);
  for(let c=0;c<10;c++){const z0=32+c*25,B=[[],[],[]];for(let i=0;i<46;i++){const z=z0+R()*25,s=R()<.5?-1:1,d=HW+.45+Math.pow(R(),1.6)*13,x=px(z)+s*d;if(z<34&&Math.abs(x-6)<4)continue;const k=.75+R()*.6;const m=new T.Matrix4().compose(V3(x,Math.min(1.5,Math.max(0,(d-HW)*.15))-.1,z),new T.Quaternion().setFromEuler(new T.Euler((R()-.5)*.1,R()*6.3,(R()-.5)*.1)),V3(k,k,k));B[R()<.36?0:R()<.5?1:2].push(m);if(d<5)trees.push({x,z,r:.2*k})}
    const mk=(g,m,L)=>{if(!L.length)return;const o=new T.InstancedMesh(g,m,L.length);L.forEach((x,i)=>o.setMatrixAt(i,x));o.computeBoundingSphere();o.receiveShadow=true;o.castShadow=false;o.userData.z=z0;grp.add(o);items.push(o)};mk(bg,bm,B[0]);mk(bg2,bm,B[1]);mk(sg,km,B[2]);mk(cards[0],nm,B[2])}
  // Umgestuerzte Staemme: ducken
  for(const z of LOGS){const m=new T.Mesh(new T.CylinderGeometry(.2,.26,9,9),km);m.rotation.set(0,.12,Math.PI/2+.05);m.position.set(px(z),1.52,z);grp.add(m);items.push(Object.assign(m,{}));m.userData.z=z}
  // Auto an der Strasse
  car=new T.Group();const cb=boxMesh([[0,.62,0,1.75,.55,4.1,1],[0,1.12,-.25,1.5,.5,2.1,1],[-.8,.32,1.3,.2,.62,.62,8],[.8,.32,1.3,.2,.62,.62,8],[-.8,.32,-1.3,.2,.62,.62,8],[.8,.32,-1.3,.2,.62,.62,8]],'yard');cb.material.color=new T.Color(.05,.055,.06);car.add(cb);for(const s of[-.6,.6]){const g=glowSprite(0xfff0c8,1.5,.9);g.position.set(s,.7,-2.1);car.add(g)}car.position.set(px(FO.z1)+.4,0,FO.z1+3.5);grp.add(car);
  const rd=boxMesh([[px(FO.z1),-.02,FO.z1+4,70,.1,5.5,8]],'yard');rd.material.color.setScalar(.5);grp.add(rd);
  splitHouse();
}
/** Haus vom Hof trennen, damit es aufstehen kann */
function splitHouse(){
  const y=W.rooms.yard.children[0],g=y.geometry,I=g.index.array,p=g.attributes.position,mr=g.attributes.mr,h=[],r=[];
  for(let i=0;i<I.length;i+=3){const a=I[i],x=p.getX(a),z=p.getZ(a);(mr.getX(a)!==9&&x>-1.2&&x<15.2&&z>-1.2&&z<12.4?h:r).push(I[i],I[i+1],I[i+2])}
  const mk=ix=>{const q=new T.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(ix);q.boundingSphere=g.boundingSphere;return q};
  y.geometry=mk(r);house=new T.Mesh(mk(h),M.shell);house.castShadow=house.receiveShadow=true;W.rooms.yard.add(house);
  legs=new T.Group();const m=patch(new T.MeshStandardMaterial({map:A.tex.bark,color:0xb09868,roughness:.8}),'SKIN',{uAmb:amb});
  for(const s of[-1,1]){const L=new T.Group(),c=(a,b,r0,r1)=>{const d=b.clone().sub(a),o=new T.Mesh(new T.CylinderGeometry(r1,r0,d.length(),9),m);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());L.add(o)};c(V3(0,7,0),V3(0,3.6,1.1),1.0,.42);c(V3(0,3.7,1.1),V3(0,.35,-.3),.40,.24);for(const a of[-.6,0,.6]){c(V3(0,.35,-.3),V3(Math.sin(a)*1.4,.22,-.3+Math.cos(a)*1.4),.24,.16);c(V3(Math.sin(a)*1.4,.22,-.3+Math.cos(a)*1.4),V3(Math.sin(a)*2.0,-.05,-.3+Math.cos(a)*2.0),.16,.02)}c(V3(0,.35,-.3),V3(0,0,-1.3),.2,.03);L.position.set(7+s*3.4,0,5.5);L.userData.s=s;legs.add(L)}
  legs.visible=false;W.root.add(legs);
}
export const initForest=()=>build();
export function startForest(again){
  if(FO.on&&!again)return;FO.on=true;FO.t=0;G.chapter=4;G.mode='forest';cancel('story');cancel('scare');P.safe=false;
  grp.visible=true;W.showAll=false;W.rooms.yard.visible=true;P.stam=1;P.sprint=true;
  P.collide=p=>{const q=px(p.z);if(p.z<33){if(p.z>31){p.x=clamp(p.x,4.4,7.6)}else return;}
    const H=HW+.5;if(p.z>=33)p.x=clamp(p.x,Math.min(q-H,p.z<38?4.4:99),Math.max(q+H,p.z<38?7.6:-99));p.z=Math.max(FO.min||31.5,p.z);for(const t of trees){const dx=p.x-t.x,dz=p.z-t.z,d=Math.hypot(dx,dz),r=t.r+.22;if(d<r&&d>1e-4){p.x=t.x+dx/d*r;p.z=t.z+dz/d*r}}
    if(!P.low)for(const z of LOGS){if(Math.abs(p.z-z)<.42){p.z=p.z<z?z-.42:z+.42;if(!FO.hit||G.t-FO.hit>1.5){FO.hit=G.t;sfx('thump2',G.head,{v:.8});P.shake=.5;rumble('both',.7,90);message('Ducken!',1.2)}}}};
  P.floor=()=>0;FO.min=31;warp(6,0,33.2,Math.PI);FO.hold=0;FO.used={};FO.done=false;UI.scene.fog.density=.055;
  sfx('gate',V3(6,1,32),{v:1.2,ref:4});voice('gate',true);
  Y.on=true;Y.g.visible=true;Y.pos.set(7.5,0,again?13:16);Y.yaw=0;Y.state='forest';FO.gap=0;chapterCard(4);if(!again)save();
  script(function*(){
    yield 1.4;say('d_run',null,{v:1});sfx('scream3',Y.pos.clone(),{v:1,ref:6});yield 1;
    // Das Haus steht auf
    legs.visible=true;for(let t=0;t<7;t+=G.dt){const k=smooth(0,7,t);rise(k*6.2);if(Math.random()<G.dt*5)sfx('crack',V3(7,4,8),{v:1,ref:8,occ:false});P.shake=Math.max(P.shake,.25*(1-k));if(Math.random()<G.dt*3)rumble('both',.4,80);yield 0}
    sfx('door_heavy',V3(7,8,10),{v:1.2,ref:9,r:.6});let st=0;while(FO.on&&!P.dead){st++;const s=st%2;const z0=W.root.position.z;for(let t=0;t<1.7;t+=G.dt){W.root.position.z=Math.min(P.pos.z-34,z0+t*1.7);W.root.rotation.z=Math.sin(t/1.7*Math.PI)*(s?.03:-.03);legs.children[s].position.y=Math.sin(t/1.7*Math.PI)*1.2-6.2;yield 0}if(P.dead)return;sfx('thump1',V3(px(P.pos.z-20),1,P.pos.z-24),{v:1.4,ref:9,r:.55});P.shake=Math.max(P.shake,.22);rumble('both',.35,120)}
  },'forest');
}
function rise(h){W.root.position.y=0;for(const r in W.rooms)if(r!=='yard'&&r!=='banya'&&r!=='parilka'&&r!=='shed')W.rooms[r].position.y=h;house.position.y=h;legs.position.y=0;W.houseH=h;for(const d of W.doorList)if(d.a!=='banya'&&d.a!=='shed'&&d.b!=='parilka')d.g.position.y=d.y+h;for(const l of legs.children)l.position.y=h-6.2;W.glassOut.position.y=h;W.shafts.visible=false}
function resetHouse(){rise(0);legs.visible=false;W.root.position.set(0,0,0);W.root.rotation.z=0}
export function stopForest(){if(!FO.on&&!grp?.visible)return;FO.on=false;grp.visible=false;resetHouse();P.collide=P.floor=null;UI.scene.fog.density=.028;wall&&(wall.visible=false);river&&(river.visible=false);cancel('forest')}
let wall,river;
function magic(k){
  if(!FO.on||FO.used[k])return;FO.used[k]=1;const z=P.pos.z-2.2,x=px(z);
  if(k==='comb'){if(!wall){wall=new T.Group();const m=items.find(o=>o.isInstancedMesh)?.material,g=birchTree(3.4,21),im=new T.InstancedMesh(g,m,70);for(let i=0;i<70;i++)im.setMatrixAt(i,new T.Matrix4().compose(V3(rnd(-6,6),-.3,rnd(-.8,.8)),new T.Quaternion().setFromEuler(new T.Euler(rnd(-.7,.7),rnd(6),rnd(-.7,.7))),V3(1,rnd(.7,1.2),1)));im.computeBoundingSphere();wall.add(im);grp.add(wall)}wall.visible=true;wall.position.set(x,-3,z);sfx('crack',V3(x,1,z),{v:1.3,ref:5});sfx('whoosh',V3(x,1,z),{v:1.2,ref:4});script(function*(){for(let t=0;t<.8;t+=G.dt){wall.position.y=-3+3*smooth(0,.8,t);yield 0}});FO.hold=13;message('Hinter dir schießt ein Dickicht aus dem Boden.',3)}
  else{if(!river){river=new T.Mesh(new T.PlaneGeometry(34,5,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,uniforms:{t:U.uT},vertexShader:'varying vec3 w;varying vec4 m;void main(){m=modelViewMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform float t;varying vec3 w;varying vec4 m;void main(){float a=sin(w.x*2.-t*5.+sin(w.z*3.))*sin(w.z*5.+t*2.+w.x);float s=smoothstep(.75,1.,a);vec3 c=vec3(.01,.02,.03)+s*vec3(.18,.24,.32);float f=exp(-.045*length(m.xyz));gl_FragColor=vec4(c*f,.95);}'}));grp.add(river)}river.visible=true;river.position.set(x,.03,z-1.5);sfx('splash',V3(x,1,z),{v:1.4,ref:6});FO.hold=15;message('Ein schwarzer Fluss reißt den Weg entzwei.',3)}
  FO.wz=z;Y.pos.z=Math.min(Y.pos.z,z-2.5);takeAway(k);voice('run',true);rumble('both',.8,300);
}
export function tickForest(dt){
  if(!FO.on||FO.done)return;FO.t+=dt;ambOf('yard',amb.value);
  for(const o of items)o.visible=o.userData.z>P.pos.z-34&&o.userData.z<P.pos.z+32;
  if(P.dead)return;
  const d=G.diff,sp=[2.75,3.25,3.55][d]*(1+Math.min(4,G.night-1)*.02);const z=Y.pos.z;let v=sp;const gap=P.pos.z-Y.pos.z;
  if(gap>20)v=sp*1.75;else if(gap>12)v=sp*1.25;
  if(FO.t<2.5)v=0;if(FO.hold>0){FO.hold-=dt;v=0;if(FO.hold<=0){voice('forest',true)}}
  Y.pos.z+=v*dt;const tx=Y.pos.z<33?6:lerp(px(Y.pos.z),P.pos.x,clamp(1-gap/5));Y.pos.x=damp(Y.pos.x,tx,4,dt);Y.pos.y=0;Y.yaw=Math.atan2(P.pos.x-Y.pos.x,P.pos.z-Y.pos.z);Y.dist=Math.hypot(gap,P.pos.x-Y.pos.x);Y.room='yard';Y.state='chase';Y.vis=true;Y.lost=0;
  FO.sd=(FO.sd||0)+v*dt;if(FO.sd>1.05){FO.sd=0;sfx('stepl'+(Math.random()*4|0),Y.pos.clone(),{v:1.2,ref:3})}
  if(!FO.v&&gap<6||Math.random()<dt*.08){FO.v=1;voice(pick(['come','bones','run','forest']))}
  P.stam=Math.min(1,P.stam+(P.running?dt/12:dt/14)); // die Angst traegt
  if(!FO.tip&&FO.t>7&&(has('comb')||has('towel'))){FO.tip=1;message('Wirf Kamm oder Handtuch hinter dich!\n'+(G.vr?'B: wechseln, Abzug: werfen':'Mausrad: wechseln, Linksklick: werfen'),4);P.tool=has('comb')?'comb':'towel'}
  if(Y.dist<1.05&&FO.hold<=0){caught();return}
  if(P.pos.z>FO.z1-1){FO.done=true;ending(P.pages>=7?'good':'road')}
}
on('magic',magic);
function ending(k){
  P.frozen=true;P.safe=true;P.tool='none';cancel('forest');clearSave();
  script(function*(){
    if(k==='good'){
      Y.g.visible=true;say('d_hello',null,{v:.0});message('Du hältst das Püppchen hoch und nennst seinen Namen.',4);yield 3.5;textCard('„Wassilissa.“','',4);sfx('chime',null,{v:.6});yield 2.5;sfx('scream1',Y.pos.clone(),{v:1.1,ref:8});for(let t=0;t<7;t+=G.dt){const q=t/7;W.sky.material.uniforms.dawn.value=q;U.uMoon.value.setRGB(lerp(.42,1.1,q),lerp(.6,.8,q),lerp(1,.62,q));U.uGain.value=1.55+q*2.2;UI.scene.fog.color.setRGB(.02+q*.12,.02+q*.07,.03+q*.06);if(t>2.4)Y.g.visible=false;yield 0}Y.on=false;layer('chase',0);say('d_good',null,{v:1});yield 3;
      textCard('Morgen','Hinter dir kräht zum ersten Mal ein Hahn. Neben dir auf der Straße steht ein Mädchen mit rotem Band im Haar.',8);yield 8;fade(1,3);yield 3.5}
    else{message('Ein Auto. Jemand hält an.',3);sfx('door_close',car.position.clone(),{v:.8});yield 2.5;fade(1,1.6);yield 2.2;Y.on=false;Y.g.visible=false;layer('chase',0);textCard('Die Straße','Der Fahrer sagt lange nichts. Der Wagen ist warm. Du schläfst fast ein.',6);yield 7;sfx('swell',null,{v:.8});yield 2.6;say('y_end',null,{v:1});yield 4.2;sfx('laugh2',null,{v:.9});yield 3;textCard('Du bist entkommen.','Aber du hast nur '+P.pages+' von 7 Tagebuchseiten gelesen. Jemand ist noch dort.',7);yield 7.5}
    emit('won',k);
  },'end');
}
export const resetSky=()=>{W.sky.material.uniforms.dawn.value=0;U.uMoon.value.setRGB(.42,.6,1);U.uGain.value=1.55};
