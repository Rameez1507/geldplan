// Haus, Tueren, Licht, Himmel, Flammen, Sichtbarkeit
import {T,G,V3,rnd,clamp,lerp,damp,pick,on,emit,after,rng} from './core.js';
import {A} from './assets.js';
import {U,M,NR,roomId,dynMesh,boxMesh,glowSprite,glowTex,canvasTex,tickAmb,tickSkins,ambOf} from './gfx.js';
import {N,roomAt,initNav,LV} from './nav.js';
import {sfx} from './audio.js';
import {plankDoor,dressRooms} from './rustic.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const W={rooms:{},doors:{},power:false,lamp:{},fire:{},flames:[],vis:new Set(),out:false};
export function initWorld(scene){
  W.scene=scene;W.root=new T.Group();scene.add(W.root);const L=A.level;
  for(const r of L.roomIndex){const g=new T.Group();g.name=r;W.rooms[r]=g;W.root.add(g);
    const s=new T.Mesh(A.geo['s_'+r],M.shell);s.castShadow=s.receiveShadow=true;g.add(s);
    const pg=A.geo['p_'+r];if(pg){pg.setAttribute('aRoom',new T.InstancedBufferAttribute(new Float32Array([roomId(r)]),1));const p=new T.Mesh(pg,M.prop);p.castShadow=p.receiveShadow=true;g.add(p);g.userData.p=p}
    W.lamp[r]={has:L.lamps.some(l=>l[0]===r),on:true,v:0,q:rnd(9),bad:0,k:1};W.fire[r]={v:1,q:rnd(9),k:1}}
  initNav();doors(L);lamps(L);fires(L);sky();glass(L);webs();details();dressRooms(W);
}
// --- Tueren
class Door{
  constructor(k,d){
    const[a,b,ax,ln,c,y,t]=d;Object.assign(this,{k,a,b,ax,ln,c,y,t,open:0,to:0,ang:0,dir:1,locked:null,spd:1});
    const arch=t==='arch';this.solid=!arch;if(arch){this.open=1;this.arch=true}
    const w=(arch?1.3:.95)/2,h=.07;this.box=ax==='z'?[c-w,ln-h,c+w,ln+h]:[ln-h,c-w,ln+h,c+w];this.pos=V3(ax==='z'?c:ln,y+1.02,ax==='z'?ln:c);N.doors[k]=this;
    if(arch)return;
    this.g=new T.Group();this.g.position.set(ax==='z'?c-.475:ln,y,ax==='z'?ln:c+.475);this.g.rotation.y=ax==='z'?0:Math.PI/2;
    this.m=plankDoor(k.length*7+c*31+ln*17+y*5,a==='yard'?b:a,t==='front');
    this.p=new T.Group();this.p.add(this.m);this.g.add(this.p);W.root.add(this.g);
  }
  // Oeffnen vom Betrachter weg
  set(o,from,spd=1,quiet=1){
    if(this.arch||(o===this.to))return;
    if(o>0&&this.open<.03&&from){const s=this.ax==='z'?from.z-this.ln:from.x-this.ln;this.dir=this.ax==='z'?(s>0?1:-1):(s>0?1:-1)}
    this.to=o;this.spd=spd;
    if(o>0)sfx(this.t==='front'?'door_heavy':pick(['door_open','door_open2','door_open3']),this.pos,{v:.75*quiet,r:quiet<.6?.8:rnd(.92,1.08)});
  }
  tick(dt){
    if(this.arch)return;const p=this.open;
    if(this.open!==this.to){const s=(this.to>this.open?1.15:1.7)*this.spd*dt;this.open=Math.abs(this.to-this.open)<=s?this.to:this.open+Math.sign(this.to-this.open)*s;
      if(this.open===0&&p>0){sfx('door_close',this.pos,{v:Math.min(1,.35+.4*this.spd)});emit('doorclosed',this)}}
    this.solid=this.open<.45;const e=1-(1-this.open)*(1-this.open);this.p.rotation.y=e*1.78*this.dir;
  }
}
function doors(L){for(const k in L.doors)W.doors[k]=new Door(k,L.doors[k]);W.doorList=Object.values(W.doors).filter(d=>!d.arch)}
// --- Lampen
const glows=[];
function lamps(L){
  for(const[r,x,y,z]of L.lamps){
    const g=W.rooms[r],s=dynMesh('lampshade',r);s.castShadow=false;const bb=s.geometry.boundingBox;s.position.set(x,y+.02-bb.min.y*.5,z);s.userData.bright=2.2;g.add(s);
    const ceil=r==='stair'?(y<4?2.95:5.95):L.rooms[r][4]+L.rooms[r][5];const c=new T.Mesh(new T.CylinderGeometry(.006,.006,Math.max(.05,ceil-y-.15),4),new T.MeshBasicMaterial({color:0x050404}));c.position.set(x,(ceil+y+.15)/2,z);g.add(c);
    const b=glowSprite(0xffc27a,.55,0);b.position.set(x,y-.02,z);g.add(b);const h=new T.Mesh(new T.SphereGeometry(.03,8,6),new T.MeshBasicMaterial({color:0x000000}));h.position.copy(b.position);g.add(h);glows.push({r,b,h});
  }
}
export const flick=(r,s=1.2,bad=1)=>{const l=W.lamp[r];if(l){l.bad=Math.max(l.bad,s);l.k2=bad}};
export const blackout=(on)=>{W.power=on;emit('power',on)};
// --- Feuer
const flameMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:U.uT},
  vertexShader:'attribute float seed;varying vec2 u;varying float s;void main(){u=uv;s=seed;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);vec2 k=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));gl_Position=projectionMatrix*(c+vec4(position.xy*k,0.,0.));}',
  fragmentShader:'uniform float t;varying vec2 u;varying float s;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=u*2.-1.;float y=u.y;float w=n(vec2(p.x*2.+s,y*3.-t*3.+s*7.))-.5;p.x+=w*.7*y;float r=length(vec2(p.x*(1.5+y*2.2),(y-.28)*1.5));float a=smoothstep(.62,.0,r);vec3 c=mix(vec3(1.,.25,.03),vec3(1.,.85,.45),a*a);gl_FragColor=vec4(c*a*1.6,1.);}'});
const FL=[];
export function addFlame(x,y,z,sz,room,on=true){const f={x,y,z,sz,room,on,k:1};FL.push(f);return f}
function fires(L){
  for(const[r,x,y,z]of L.fires){const big=r==='gorn'&&z>1||r==='parilka';if(r==='cell2'&&z<1){continue}addFlame(x,y+(big?.0:-.0),z,big?.42:.09,r)}
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1.6));const s=new Float32Array(64).map(()=>rnd(9));g.setAttribute('seed',new T.InstancedBufferAttribute(s,1));
  W.flameMesh=new T.InstancedMesh(g,flameMat,64);W.flameMesh.frustumCulled=false;W.flameMesh.renderOrder=5;W.root.add(W.flameMesh);
}
const mm=new T.Matrix4();
function tickFlames(){let n=0;for(const f of FL){if(!f.on||!W.vis.has(f.room)||n>=64)continue;const s=f.sz*f.k*(.9+.2*Math.sin(G.t*9+f.x*7));mm.makeScale(s,s,s).setPosition(f.x,f.y+s*.5,f.z);W.flameMesh.setMatrixAt(n++,mm)}W.flameMesh.count=n;W.flameMesh.instanceMatrix.needsUpdate=true}
// --- Himmel mit Mond, Wolken und Waldsaum
function sky(){
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{t:U.uT,moon:{value:V3(-.62,.62,-.55).normalize()},red:{value:0},dawn:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:'uniform float t,red,dawn;uniform vec3 moon;varying vec3 d;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.1)*.25+n(p*4.3)*.125+n(p*9.)*.06;}void main(){vec3 v=normalize(d);float e=v.y;vec3 c=mix(vec3(.012,.018,.03),vec3(.002,.003,.008),clamp(e*1.6,0.,1.));c=mix(c,mix(vec3(.55,.25,.13),vec3(.08,.1,.2),clamp(e*2.,0.,1.)),dawn);float m=max(0.,dot(v,moon));float disc=smoothstep(.99885,.9991,m);vec2 q=(v.xz/(abs(e)+.22))*1.3+t*.006;float cl=smoothstep(.38,.85,fb(q));vec3 mc=mix(vec3(.75,.82,.9),vec3(.9,.18,.08),red);c+=mc*(disc*(.75+.25*n(v.xy*90.))*(1.-cl*.85)+pow(m,60.)*.11+pow(m,8.)*.02);c+=cl*mc*(.012+pow(m,14.)*.10);float a=atan(v.z,v.x);float tr=.035+.05*n(vec2(a*9.,1.))+.055*n(vec2(a*42.,3.))+.03*h(vec2(floor(a*160.),1.))*n(vec2(a*70.,2.));c*=smoothstep(tr-.004,tr+.004,e)*.97+.03;float st=step(.9987,h(floor(v.xz/(e+.3)*160.)))*step(.12,e)*(1.-cl);c+=st*.25;gl_FragColor=vec4(pow(c,vec3(.4545)),1.);float g=h(gl_FragCoord.xy+t);gl_FragColor.rgb+=(g-.5)*.03;}'});
  W.sky=new T.Mesh(new T.SphereGeometry(1,32,20),m);W.sky.frustumCulled=false;W.sky.renderOrder=-10;W.root.add(W.sky);
}
// --- Fensterscheiben: innen leicht schmutzig, von aussen dunkel spiegelnd
function glass(L){
  const P=[],I=[],C=[];const sh=[],shc=[],si=[];
  for(const[r,ax,ln,c,y,w,h]of L.windows){const b=P.length/3,q=(u,v)=>ax==='z'?P.push(u,v,ln):P.push(ln,v,u);q(c-w/2,y);q(c+w/2,y);q(c+w/2,y+h);q(c-w/2,y+h);C.push(0,0,1,0,1,1,0,1);I.push(b,b+1,b+2,b,b+2,b+3);
    // Mondstrahlen: nur Fenster, auf die der Mond faellt (Lichtrichtung .62,-.62,.55)
    if(ln===0&&r!=='attic'){const D=[.62,-.62,.55],len=2.6;for(const[u0,v0,u1,v1]of[[-w/2,0,-w/2,h],[w/2,0,w/2,h],[-w/2,h,w/2,h],[0,0,0,h]]){const k=sh.length/3,z=(u,v,t)=>{const p=ax==='z'?[c+u,y+v,ln]:[ln,y+v,c+u];sh.push(p[0]+D[0]*t,p[1]+D[1]*t,p[2]+D[2]*t);shc.push(t?0:1)};z(u0,v0,0);z(u1,v1,0);z(u1,v1,len);z(u0,v0,len);si.push(k,k+1,k+2,k,k+2,k+3)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(C,2));g.setIndex(I);
  const t=canvasTex(256,256,(x)=>{x.fillStyle='rgba(120,130,130,.10)';x.fillRect(0,0,256,256);const R=rng(3);for(let i=0;i<500;i++){x.fillStyle=`rgba(${150+R()*50|0},150,140,${R()*.07})`;x.beginPath();x.ellipse(R()*256,R()*256,R()*22,R()*7,R()*3,0,7);x.fill()}for(let i=0;i<26;i++){const a=R()*256;x.strokeStyle='rgba(170,180,180,.10)';x.beginPath();x.moveTo(a,R()*150);x.lineTo(a+R()*4,256);x.stroke()}const e=x.createRadialGradient(128,128,60,128,128,185);e.addColorStop(0,'rgba(90,90,80,0)');e.addColorStop(1,'rgba(90,85,70,.65)');x.fillStyle=e;x.fillRect(0,0,256,256)});
  W.glassIn=new T.Mesh(g,new T.MeshLambertMaterial({map:t,transparent:true,side:T.DoubleSide,depthWrite:false,color:0x9aa4aa}));W.glassIn.renderOrder=3;W.root.add(W.glassIn);
  W.glassOut=new T.Mesh(g,new T.MeshBasicMaterial({color:0x05070a,side:T.DoubleSide}));W.root.add(W.glassOut);
  const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(sh,3));s.setAttribute('a',new T.Float32BufferAttribute(shc,1));s.setIndex(si);
  W.shafts=new T.Mesh(s,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:U.uT},vertexShader:'attribute float a;varying float v;varying vec3 w;void main(){v=a;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying float v;varying vec3 w;void main(){float n=.7+.3*sin(w.x*3.+t*.2+sin(w.y*4.+t*.13)*2.);gl_FragColor=vec4(vec3(.30,.42,.6)*v*v*.075*n,1.);}'}));W.shafts.renderOrder=4;W.root.add(W.shafts);
}
function webs(){
  const src=[];A.glb.cobweb.scene.updateMatrixWorld(true);A.glb.cobweb.scene.traverse(o=>{if(o.isMesh){const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();const c=g.boundingBox.getCenter(V3()),s=g.boundingBox.getSize(V3());g.translate(-c.x,-g.boundingBox.max.y,-c.z);g.scale(1/Math.max(s.x,s.z,s.y),1/Math.max(s.x,s.z,s.y),1/Math.max(s.x,s.z,s.y));src.push([g,o.material.map])}});
  const R=rng(11),map=src[0][1],mat=new T.MeshLambertMaterial({map,transparent:true,side:T.DoubleSide,depthWrite:false,opacity:.5,color:0x8a8f96,emissive:0x05060a});
  for(const k in A.level.rooms){const[x0,z0,x1,z1,y,h]=A.level.rooms[k];if(k==='stair')continue;const G0=[];const top=k==='attic'?y+1.7:y+h-.02;[[x0+.1,z0+.1,.785],[x1-.1,z0+.1,-.785],[x1-.1,z1-.1,-2.356],[x0+.1,z1-.1,2.356]].forEach(([x,z,a],i)=>{if(R()<.32)return;const m=new T.Mesh(src[R()*src.length|0][0]);const s=.45+R()*.6;m.scale.setScalar(s);m.position.set(x+Math.sin(a)*s*.3,top,z+Math.cos(a)*s*.3);m.rotation.set(R()*.3,a+(R()-.5)*.5,0);m.updateMatrix();G0.push(m.geometry.clone().applyMatrix4(m.matrix))});if(G0.length){const m=new T.Mesh(mergeGeometries(G0),mat);m.renderOrder=2;W.rooms[k].add(m)}}
}
function details(){
  // Gelaender oben am Dachboden, Hoftor, Vorhaengeschloss-Bretter kommen aus story.js
  const b=[[12.95,6.95,8.2,1.95,.07,.06,11],[12.95,6.5,8.2,1.95,.05,.04,11]];for(let i=0;i<7;i++)b.push([12.05+i*.3,6.45,8.2,.04,.95,.04,11]);W.rooms.stair.add(boxMesh(b,'stair'));
  W.gateL=new T.Group();W.gateR=new T.Group();
  for(const[g,s]of[[W.gateL,1],[W.gateR,-1]]){const l=[];for(let i=0;i<9;i++)l.push([s*(.12+i*.22),1.12+((i*37)%5)*.02,0,.2,2.2+((i*53)%7)*.03,.035,6,(((i*29)%5)-2)*.006]);l.push([s*1,.5,.05,1.95,.14,.05,11],[s*1,1.85,.05,1.95,.14,.05,11],[s*1,1.18,.05,2.1,.12,.045,11,s*.6]);const m=boxMesh(l,'yard');g.add(m);g.position.set(s>0?4:8,0,32);W.root.add(g)}
  const p=boxMesh([[3.88,1.5,32,.26,3.2,.26,11],[8.12,1.5,32,.26,3.2,.26,11],[6,3.05,32,4.9,.2,.22,11]],'yard');W.root.add(p);W.gatePosts=p;
}
// --- Sichtbarkeit: durch offene Tueren schauen
const HASWIN={};
export function visRooms(eye,yaw=null){
  const L=A.level,r0=roomAt(eye.x,eye.z,eye.y-1),S=new Set([r0]);if(!Object.keys(HASWIN).length)for(const w of L.windows)HASWIN[w[0]]=1;
  const go=(r,depth,lo,hi)=>{for(const k in L.doors){const d=L.doors[k];if(d[0]!==r&&d[1]!==r)continue;const D=W.doors[k];if(D.open<.02)continue;const o=d[0]===r?d[1]:d[0];
      if(r==='stair'&&r0!=='stair'&&Math.abs(D.pos.y-eye.y)>2&&Math.hypot(eye.x-12,eye.z-7.6)>3.6)continue; // andere Stockwerke nur nahe der Treppe
      if(r!=='stair'&&(o!=='stair'||r0!=='stair')&&r!=='yard'){ // Oeffnungswinkel verengen
        const w=D.arch?.7:.55,a=d[2]==='z'?[d[4]-w,d[3]]:[d[3],d[4]-w],b=d[2]==='z'?[d[4]+w,d[3]]:[d[3],d[4]+w],A1=Math.atan2(a[1]-eye.z,a[0]-eye.x),A2=Math.atan2(b[1]-eye.z,b[0]-eye.x);
        if(Math.hypot(D.pos.x-eye.x,D.pos.z-eye.z)<1){S.add(o);if(depth<4)go(o,depth+1,null,0);continue}
        let l=A1,h=A2,df=h-l;df=Math.atan2(Math.sin(df),Math.cos(df));if(df<0){l=A2;df=-df}h=l+df;
        if(lo!==null){const s=Math.atan2(Math.sin(l-lo),Math.cos(l-lo)),l2=Math.max(0,s),h2=Math.min(hi-lo,s+df);if(h2-l2<.012)continue;l=lo+l2;h=lo+h2}
        S.add(o);if(depth<5)go(o,depth+1,l,h)}
      else if(!S.has(o)||depth<1){S.add(o);if(depth<3&&(r!=='stair'||Math.abs(D.pos.y-eye.y)<2.2))go(o,depth+1,null,0)}}};
  if(yaw===null)go(r0,0,null,0);else{const m=Math.atan2(-Math.cos(yaw),-Math.sin(yaw));go(r0,0,m-1.35,m+1.35)}
  W.here=r0;W.out=r0==='yard';
  return S;
}
let vt=0,vy=0;
export function tickWorld(dt,eye){
  U.uT.value=G.t%1000;
  U.uBri.value=1/(1.14*2**((G.set.bright-5)*.14));{const b=(G.set.bright-5)*.42+[-1.6,0,1.3][G.set.dark];const lit=W.power&&W.lamp[W.here]?.v>.3||W.out;W.eye=damp(W.eye??1,lit?1:1.55,lit?2:.22,dt);const k=2**b*W.eye;U.uBase.value.setRGB(.05*k,.056*k,.072*k)}
  for(const d of W.doorList){d.tick(dt);d.m.userData.room=W.here===d.a||W.here===d.b?(W.here==='yard'?'yard':W.here):d.a==='yard'?d.b:d.a}
  for(const r in W.lamp){const l=W.lamp[r],v=U.uRL.value[roomId(r)];let t=W.power&&l.on&&l.has&&!l.dead?l.k:0;
    if(l.bad>0){l.bad-=dt;l.q-=dt;if(l.q<0){l.q=rnd(.03,.16);l.n=Math.random()<.5*(l.k2||1)?rnd(.0,.25):rnd(.6,1.15);if(l.n<.2&&W.vis.has(r)&&Math.random()<.4){const p=A.level.lamps.find(x=>x[0]===r);if(p)sfx('zap',V3(p[1],p[2],p[3]),{v:.25,r:rnd(.8,1.3)})}}t*=l.n??1}
    else if(t>0)t*=.93+.05*Math.sin(G.t*37+l.q)+.03*Math.sin(G.t*13.7+l.q*3)-(Math.sin(G.t*.9+l.q*5)>.985?.35:0);
    l.v=t;v.x=t;const f=W.fire[r];v.y=f.k*(.82+.12*Math.sin(G.t*8.1+f.q)+.09*Math.sin(G.t*13.3+f.q*2)+.06*Math.sin(G.t*23+f.q*5))}
  for(const g of glows){const v=W.lamp[g.r].v;g.b.material.opacity=v*.85;g.h.material.color.setRGB(v,v*.75,v*.45)}
  if((vt-=dt)<0||Math.abs(Math.atan2(Math.sin(G.headYaw-vy),Math.cos(G.headYaw-vy)))>.25){vt=.08;vy=G.headYaw;W.vis=W.showAll?new Set(A.level.roomIndex):visRooms(eye,vy);const s=W.vis;const wn=[...s].some(r=>HASWIN[r]);W.seeYard=s.has('yard')||wn;
    for(const r in W.rooms){const g=W.rooms[r];g.visible=s.has(r)||(r==='yard'&&W.seeYard);if(r==='yard'&&g.userData.p)g.userData.p.visible=s.has('yard')||wn}
    W.glassOut.visible=W.out;W.glassIn.visible=!W.out;W.shafts.visible=!W.out;W.sky.visible=W.seeYard;
    // Schatten nur aus der Naehe
    for(const r in A.level.rooms){const q=A.level.rooms[r],g=W.rooms[r];if(!g.visible)continue;const D=Math.hypot(Math.max(q[0]-eye.x,0,eye.x-q[2]),Math.max(q[1]-eye.z,0,eye.z-q[3])),c=D<3.2;if(g.userData.cs!==c){g.userData.cs=c;g.children[0].castShadow=c;if(g.userData.p)g.userData.p.castShadow=c}}
    for(const d of W.doorList){d.g.visible=s.has(d.a)||s.has(d.b);d.m.castShadow=d.pos.distanceTo(eye)<5}
    W.gateL.visible=W.gateR.visible=W.gatePosts.visible=W.seeYard}
  tickFlames();tickAmb();tickSkins();
}
