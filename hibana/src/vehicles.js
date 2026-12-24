// Autos und Boote: Formen, Fahrphysik, Verkehr, parkende Wagen
import {seen,T,G,V3,clamp,lerp,damp,angDiff,rnd,pick,emit} from './core.js';
import {Geo,col} from './geo.js';
import {LAYERS as L,U,worldMat,waveY} from './gfx.js';
import {VX,HZ,CITY_Y,ROAD_W,ground,floorAt,collide,coastNear,COAST,PIERS,HOME,near,onStreet} from './map.js';
export const PAINT=['#b3261e','#1d4e89','#e8e6e1','#17191c','#c9a227','#2f6b4f','#8b9196','#d96c2c','#5d2a42'];
// len, breite, dach, guertel, motorhaube(z), heck(z), radstand, radius; Fahrwerte: vmax m/s, kraft, lenkung
export const KIND={
  kompakt:{n:'Lapilli 1.2',L:3.9,W:1.72,roof:1.47,belt:.93,cowl:-.95,rear:1.75,rake:.62,rr:.18,wb:1.25,r:.31,v:42,a:7,price:6500},
  sport:{n:'Caldera GT',L:4.5,W:1.92,roof:1.2,belt:.8,cowl:-.62,rear:1.3,rake:.85,rr:.75,wb:1.38,r:.34,v:68,a:14,price:58000},
  limo:{n:'Basalt S',L:4.8,W:1.84,roof:1.44,belt:.93,cowl:-.95,rear:1.35,rake:.7,rr:.6,wb:1.45,r:.33,v:52,a:8.5,price:21000},
  suv:{n:'Krater X',L:4.75,W:1.96,roof:1.8,belt:1.13,cowl:-1.0,rear:2.2,rake:.55,rr:.2,wb:1.42,r:.39,v:47,a:8,price:34000},
  pickup:{n:'Bims 4x4',L:5.2,W:1.96,roof:1.82,belt:1.1,cowl:-1.1,rear:.62,rake:.5,rr:.1,wb:1.65,r:.4,v:44,a:7.5,price:18000,bed:1},
  van:{n:'Tuff Transporter',L:5,W:1.98,roof:2.1,belt:1.12,cowl:-1.75,rear:2.4,rake:.5,rr:.06,wb:1.55,r:.35,v:38,a:5.5,price:15000},
  polizei:{n:'Streifenwagen',L:4.8,W:1.86,roof:1.46,belt:.93,cowl:-.95,rear:1.35,rake:.7,rr:.6,wb:1.45,r:.34,v:60,a:11,price:0,cop:1},
  boot:{n:'Schnellboot Riffhai',boat:1,L:6.4,W:2.2,v:24,a:6,price:27000}};
function carGeo(k,cock){const g=new Geo().parts(),K=KIND[k],h=K.L/2,w=K.W/2,b=K.belt,pa=()=>g.part=1,raw=()=>g.part=0,BL=[.03,.03,.035],base=.2+(K.r-.31);
  const nose=b*(K.roof>1.7?.93:.84),z0=-h,zc=K.cowl,zr=K.rear,tail=K.bed?b*.62:b*(K.rr>.4?.98:.95);
  // Seitenlinie: z, Breite, Oberkante
  const st=[[z0,.8,nose*.72,.34],[z0+.07,.88,nose*.86,.27],[z0+.35,.96,nose*.95,base+.02],[-K.wb-.5,.985,nose,base],[-K.wb,1.0,nose+.01,base],[zc,1,b,base],[0,1,b+.01,base],[Math.min(zr,h-.6),1,b+.015,base],[K.wb,1.0,K.bed?b:b,base],[h-.35,.975,K.bed?b:tail,base+.02],[h-.06,.92,(K.bed?b:tail)*.97,.32],[h,.86,(K.bed?b:tail)*.86,.38]].sort((p,q)=>p[0]-q[0]);
  const sec=([z,m,y,lo])=>{const x=w*m,d=y-lo;return[[-x*.93,y,z],[-x*.985,y-d*.12,z],[-x,y-d*.33,z],[-x*.985,lo+d*.36,z],[-x*.97,lo+d*.1,z],[-x*.86,lo,z],[x*.86,lo,z],[x*.97,lo+d*.1,z],[x*.985,lo+d*.36,z],[x,y-d*.33,z],[x*.985,y-d*.12,z],[x*.93,y,z]]};
  pa();const o={g:.95,closed:false,caps:false};g.loft(st.map(sec),{...o,cf:(r,i)=>i===5||i===6?[.1,.1,.1]:[1,1,1]});
  const cap=(s,fl)=>{const p=sec(s),c=[0,(s[2]+s[3])/2,s[0]],n=fl?1:-1;for(let i=0;i<p.length-1;i++){const a=g.vert(...c,0,0,n,0,0,[1,1,1],0,0,.9),q=g.vert(...p[i],0,0,n,0,0,[1,1,1],0,0,.9),e=g.vert(...p[i+1],0,0,n,0,0,[1,1,1],0,0,.9);g.i.push(a,q,e)}const a=g.vert(...c,0,0,n,0,0,[1,1,1],0,0,.9),q=g.vert(...p[p.length-1],0,0,n,0,0,[1,1,1],0,0,.9),e=g.vert(...p[0],0,0,n,0,0,[1,1,1],0,0,.9);g.i.push(a,q,e)};cap(st[0]);cap(st[st.length-1],1);
  const deck=(za,zb)=>{const s=st.filter(q=>q[0]>=za-.01&&q[0]<=zb+.01);if(s.length<2)return;g.loft(s.map(([z,m,y])=>[-.93,-.55,0,.55,.93].map(f=>[w*m*f,y+(1-f*f)*.045,z])),{...o,flip:true})};
  deck(z0,zc);if(K.bed){raw();g.box(0,.62,(zr+h)/2,w*1.8,.05,h-zr-.1,{c:BL});for(const s of[-1,1])g.box(s*w*.9,.62,(zr+h)/2,.08,b-.6,h-zr-.05,{c:[.12,.12,.12]});g.box(0,.62,h-.09,w*1.75,b-.62,.08,{c:[.12,.12,.12]});pa()}else deck(Math.min(zr,h-.6),h);
  // Kabine: Dach, Saeulen, Scheiben
  const zf=zc+K.rake,ze=Math.min(zr,h-.12)-K.rr,rw=w*(K.roof>1.7?.84:.74),ry=K.roof,bz=Math.min(zr,h-.12);
  g.loft([[zf-.02,-.03],[zf+.15,.0],[(zf+ze)/2,.025],[ze-.15,.0],[ze+.02,-.03]].map(([z,d])=>[-1,-.88,-.4,.4,.88,1].map(f=>[rw*f,ry+d-(Math.abs(f)===1?.06:Math.abs(f)>.5?.012:0),z])),{...o,flip:true});
  if(cock){raw();g.quad([-rw,ry-.06,zf],[rw,ry-.06,zf],[rw,ry-.06,ze],[-rw,ry-.06,ze],{c:[.45,.43,.4],l:L.fabric,s:.3});pa()}
  const bar=(a,c,t,m=1)=>{const d=t/2;g.loft([a,c].map(p=>[[p[0]-d,p[1],p[2]-d*m],[p[0]+d,p[1],p[2]-d*m],[p[0]+d,p[1],p[2]+d*m],[p[0]-d,p[1],p[2]+d*m]]),{caps:false,g:.5,c:cock?[.12,.12,.12]:[1,1,1]})};
  for(const s of[-1,1]){const bx=s*w*.92,rx=s*rw*.985;bar([bx,b-.02,zc],[rx,ry-.05,zf],.055);bar([bx,b-.02,bz],[rx,ry-.05,ze],.08,1.6);if(K.L>3.8&&!K.bed){const m=(zf+ze)/2+.12;bar([bx,b-.02,m],[rx,ry-.05,m],.06,1.5)}}
  raw();if(!cock){const gl={c:[.035,.05,.06],g:1},x=w*.92,r=rw*.985,y=b,t=ry-.05;g.quad([x,y,zc],[-x,y,zc],[-r,t,zf],[r,t,zf],gl);g.quad([-x,y,bz],[x,y,bz],[r,t,ze],[-r,t,ze],gl);g.quad([-x,y,zc],[-x,y,bz],[-r,t,ze],[-r,t,zf],gl);g.quad([x,y,bz],[x,y,zc],[r,t,zf],[r,t,ze],gl);if(K.n.startsWith('Tuff')){g.part=1;for(const s of[-1,1])g.box(s*w*.88,b,(0+bz)/2+.15,.04,ry-b-.1,bz-.35,{g:.9})}raw()}
  // Leuchten, Grill, Stossfaenger, Spiegel, Griffe
  for(const s of[-1,1]){g.push(s*w*.62,nose*.7,z0-.012,s*-.12).box(0,-.05,0,w*.38,.13,.05,{c:[1,.96,.86],g:.8,e:1.1}).box(0,-.075,.01,w*.42,.18,.05,{c:BL,g:.8}).pop();const ty=(K.bed?b:tail)*.74;g.push(s*w*.68,ty,h+.01).box(0,-.06,0,w*.36,.13,.05,{c:[.85,.03,.02],g:.8,e:.9}).pop();
    g.part=1;g.box(s*(w+.1),b+.01,zc+.32,.18,.13,.09,{g:.9});raw();g.box(s*(w+.1),b+.025,zc+.37,.15,.1,.01,{c:[.6,.65,.7],g:1});g.box(s*w*1.0,b-.17,.55,.025,.03,.17,{c:[.5,.5,.5],g:.9});
    for(const z of[-K.wb,K.wb])g.push(s*w*.96,K.r,z,0,0,Math.PI/2).tube([[0,-.05,0,K.r*1.2],[0,.052,0,K.r*1.2]],{c:[.015,.015,.015],m:20}).pop();g.box(s*w*.985,base-.02,0,.05,.09,K.wb*1.3,{c:BL})}
  g.box(0,nose*.42,z0-.02,w*1.0,nose*.3,.05,{c:BL,g:.4});g.box(0,.27,z0+.02,w*1.65,.12,.1,{c:BL});g.box(0,.32,h-.04,w*1.65,.14,.1,{c:BL});g.box(0,nose*.33,z0-.05,.46,.1,.01,{c:[.85,.85,.8]});g.box(0,.5,h+.02,.46,.1,.01,{c:[.85,.85,.8]});
  if(K.cop){for(const s of[-1,1])g.box(s*w*1.005,b-.42,.1,.02,.2,2.2,{c:[.05,.2,.55],g:.7});g.part=2;g.box(-.32,ry+.02,.1,.5,.11,.26,{c:[1,.05,.03],e:2.2});g.part=3;g.box(.32,ry+.02,.1,.5,.11,.26,{c:[.05,.2,1],e:2.2});raw()}
  if(k==='sport'){pa();g.box(0,b+.13,h-.2,w*1.7,.035,.26,{g:.9});for(const s of[-.6,.6])g.box(s*w,b-.02,h-.18,.05,.16,.14,{g:.9});raw()}
  if(cock){const dk={c:[.055,.055,.06]},se={c:[.13,.12,.12],l:L.fabric,s:.3},sx=-.38;g.box(0,b-.32,zc+.1,w*1.8,.3,.42,dk);g.box(0,b-.06,zc+.02,w*1.8,.05,.5,{c:[.09,.09,.095]});g.box(0,.26,.2,w*1.7,.05,2.6,{c:[.07,.07,.07],l:L.fabric,s:.3});g.box(0,.3,.35,.24,.28,1.3,dk);
    for(const s of[-1,1]){g.box(s*.38,.32,.35,.5,.2,.52,se);g.push(s*.38,.5,.62,0,.2).box(0,0,0,.48,.58,.13,se).box(0,.61,0,.26,.18,.1,se).pop();g.box(s*w*.9,.32,.2,.05,b-.3,K.wb*1.9,{c:[.12,.11,.11],l:L.fabric,s:.3})}
    g.quad([sx-.16,b-.2,zc+.315],[sx+.16,b-.2,zc+.315],[sx+.16,b-.05,zc+.3],[sx-.16,b-.05,zc+.3],{c:[.1,.35,.4],e:1.8});g.quad([-.1,b-.24,zc+.315],[.14,b-.24,zc+.315],[.14,b-.07,zc+.3],[-.1,b-.07,zc+.3],{c:[.25,.2,.45],e:1.8});g.box(0,ry-.2,zf+.05,.24,.07,.02,{c:[.5,.55,.6],g:1})}
  return g.build()}
function wheelGeo(){const g=new Geo().parts();g.push(0,0,0,0,0,Math.PI/2);g.tube([[0,-.12,0,.86],[0,-.1,0,1],[0,.1,0,1],[0,.12,0,.86],[0,.1,0,.66]],{c:[.03,.03,.03],m:20,caps:false});g.tube([[0,-.12,0,.86],[0,-.1,0,.66]],{c:[.03,.03,.03],m:20,caps:false});for(const s of[-1,1]){g.tube([[0,s*.06,0,.67],[0,s*.061,0,.67]],{c:[.1,.1,.1],m:16});for(let i=0;i<5;i++)g.push(0,0,0,i*1.2566).box(.34,s*.085-.015,0,.62,.03,.15,{c:[.62,.63,.66],g:.95}).pop();g.tube([[0,s*.08,0,.14],[0,s*.115,0,.12]].sort((a,b)=>a[1]-b[1]),{c:[.4,.4,.42],g:.9,m:10})}return g.pop().build()}
function boatGeo(){const g=new Geo().parts();const st=[[-3.2,.05,1.05,.75],[-2.7,.42,1.02,.35],[-1.9,.78,.98,.02],[-.8,1.02,.93,-.22],[.8,1.1,.88,-.28],[2.4,1.08,.86,-.26],[3,1.02,.86,-.2]];
  g.part=1;g.loft(st.map(([z,w,y,lo])=>[[-w,y,z],[-w*1.01,lerp(lo,y,.55),z],[-w*.8,lerp(lo,y,.2),z],[0,lo,z],[w*.8,lerp(lo,y,.2),z],[w*1.01,lerp(lo,y,.55),z],[w,y,z]]),{g:.9,closed:false,cf:(r,i)=>i>1&&i<5?[.25,.25,.25]:[1,1,1]});g.part=0;
  g.loft(st.slice(0,4).map(([z,w,y])=>[-1,0,1].map(f=>[w*f,y+(1-f*f)*.07,z])),{g:.7,closed:false,caps:false,flip:true,c:[.9,.88,.84]});g.box(0,.28,1.1,2,.05,3.8,{l:L.planks,s:1,c:[1.6,1.5,1.4]});for(const s of[-1,1])g.box(s*1.02,.3,1.1,.1,.6,3.8,{c:[.86,.84,.8],g:.4});g.box(0,.3,2.95,2.1,.58,.12,{c:[.86,.84,.8]});
  g.box(0,.3,-.65,2,.72,.35,{c:[.86,.84,.8]});g.quad([1,.98,-.75],[-1,.98,-.75],[-.8,1.42,-.45],[.8,1.42,-.45],{c:[.3,.42,.46],g:1});for(const x of[-.45,.45]){g.box(x,.3,.55,.55,.32,.5,{c:[.75,.7,.62],l:L.fabric});g.box(x,.6,.8,.55,.48,.12,{c:[.75,.7,.62],l:L.fabric})}g.box(0,.3,2.4,1.9,.35,.55,{c:[.75,.7,.62],l:L.fabric});g.box(0,-.35,3.3,.4,1.6,.45,{c:[.08,.08,.09],g:.6});return g.build()}
const V=[],MX=36;export const vehicles=V;let inst={},wheel,cock,wheelMesh,cmat,sc;
const VH='attribute float part;attribute vec3 iC;varying vec3 vPC;uniform float uBl;',VV='float sl=floor(part+.5);vPC=sl<.5?vec3(1.):sl<1.5?iC:sl<2.5?vec3(.15+uBl):vec3(1.15-uBl);';export const blink={value:0};
export function initVehicles(scene){sc=scene;cmat=worldMat({key:'car',side:T.DoubleSide,env:1.25,metal:.35,head:VH,vert:VV,uniforms:{uBl:blink},fhead:'varying vec3 vPC;',frag:'diffuseColor.rgb*=tx.rgb*vPC;'});
  const mk=(g,n)=>{const c=new T.InstancedBufferAttribute(new Float32Array(n*3),3);c.setUsage(T.DynamicDrawUsage);g.setAttribute('iC',c);const m=new T.InstancedMesh(g,cmat,n);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.c=c;scene.add(m);return m};
  for(const k in KIND)inst[k]=mk(KIND[k].boat?boatGeo():carGeo(k),MX);wheel=mk(wheelGeo(),MX*4+40);cock={};cock.mk=k=>cock[k]||=mk(carGeo(k,true),1);
  const g=new Geo().parts();{const r=.17,R=[];for(let i=0;i<=22;i++){const a=i/22*6.2832;R.push(Array.from({length:7},(_,j)=>{const b=j/7*6.2832;return[Math.cos(a)*(r+Math.cos(b)*.015),Math.sin(a)*(r+Math.cos(b)*.015),Math.sin(b)*.015]}))}g.loft(R,{c:[.07,.07,.07],caps:false,l:L.fabric});g.box(0,-.035,0,.3,.07,.025,{c:[.1,.1,.1]});g.box(0,-.17,0,.05,.15,.02,{c:[.1,.1,.1]})}wheelMesh=mk(g.build(),1);
  for(const p of PIERS)spawn('boot',p.x+3.2,p.z0+34,Math.PI,{parked:true,keep:true,c:pick(PAINT)})}
export function spawn(k,x,z,yaw,o={}){const v={k,K:KIND[k],x,z,y:KIND[k].boat?0:floorAt(x,z,60),yaw,v:0,st:0,pitch:0,roll:0,wr:0,hp:100,col:col(k==='polizei'?'#e8eaec':o.c||pick(PAINT)),vy:0,slip:0,...o};v.hex=o.c;V.push(v);return v}
export const remove=v=>{const i=V.indexOf(v);if(i>=0)V.splice(i,1);v.gone=true};
export const fwd=(yaw)=>[-Math.sin(yaw),-Math.cos(yaw)];
/** Fahrphysik fuer Spieler, Polizei und geworfene Wagen. gas -1..1, st -1..1 (rechts +) */
export function drive(v,gas,st,brake,dt){const K=v.K;v.st=damp(v.st,st,9,dt);const[fx,fz]=fwd(v.yaw);
  if(K.boat){const dep=-ground(v.x,v.z);v.v+=(gas*K.a*(gas<0?.5:1)-v.v*Math.abs(v.v)*K.a/(K.v*K.v)-v.v*.12)*dt;v.yaw-=v.st*dt*clamp(Math.abs(v.v)/6,.12,1)*1.1*Math.sign(v.v||1);const nx=v.x+fx*v.v*dt,nz=v.z+fz*v.v*dt,bow=-ground(nx+fx*2.6*Math.sign(v.v),nz+fz*2.6*Math.sign(v.v));if(bow<.7&&bow<dep){v.v*=-.25}else{v.x=nx;v.z=nz}
    const p={x:v.x,z:v.z};if(collide(p,1.15,-.3,1.6)>.01){v.x=p.x;v.z=p.z;v.v*=.8}const h=waveY(v.x,v.z),hf=waveY(v.x+fx*3,v.z+fz*3);v.y=damp(v.y,h-.12,6,dt);v.pitch=damp(v.pitch,(hf-h)/3+clamp(v.v/K.v,0,1)*.11,5,dt);v.roll=damp(v.roll,-v.st*clamp(v.v/12,0,1)*.28+Math.sin(G.t*1.3+v.x)*.025,4,dt);return}
  const off=!onStreet(v.x,v.z)&&coastNear(v.x,v.z).d>6,vm=K.v*(off&&!['suv','pickup'].includes(v.k)?.5:1),dead=v.hp<=0;
  let a=dead?0:gas>0?(v.v<0?16:K.a*(1-Math.pow(clamp(v.v/vm),2))):gas<0?(v.v>0?16:K.a*.6*(1-clamp(-v.v/11))):0;v.v+=a*gas*dt;v.v-=v.v*(gas?.05:.32)*dt;if(brake)v.v-=Math.sign(v.v)*Math.min(Math.abs(v.v),19*dt);if(v.v>vm)v.v=damp(v.v,vm,2,dt);
  const sp=Math.abs(v.v),mx=.62/(1+sp*sp*.0042),tr=v.v/(K.wb*2)*Math.tan(v.st*mx);v.slip=damp(v.slip,(brake&&sp>7?v.st*.5:v.st*clamp((sp-22)/60,0,.16)),4,dt);v.yaw-=tr*(1+(brake&&sp>7?.7:0))*dt;
  const mv=v.yaw+v.slip,[mx1,mz1]=fwd(mv);v.x+=mx1*v.v*dt;v.z+=mz1*v.v*dt;v.wr-=v.v*dt/K.r;hitWorld(v);
  const f=K.wb,gf=floorAt(v.x+fx*f,v.z+fz*f,v.y+.7),gb=floorAt(v.x-fx*f,v.z-fz*f,v.y+.7),s=K.W/2,gl=floorAt(v.x+fz*s,v.z-fx*s,v.y+.7),gr=floorAt(v.x-fz*s,v.z+fx*s,v.y+.7),gy=(gf+gb)/2;
  if(v.y>gy+.06){v.vy-=14*dt;v.y+=v.vy*dt;if(v.y<gy){if(v.vy<-6){emit('thump',v,-v.vy);hurt(v,-v.vy*2)}v.y=gy;v.vy=0}}else{const ny=damp(v.y,gy,18,dt);v.vy=clamp((ny-v.y)/dt,-3,9)*(sp>14?.8:0);v.y=ny}
  v.pitch=damp(v.pitch,Math.atan2(gf-gb,2*f)+clamp(a*gas*.0035,-.04,.04),9,dt);v.roll=damp(v.roll,Math.atan2(gl-gr,2*s)*-1+v.st*clamp(sp/40,0,1)*.045,8,dt);
  if(v.y<-1.1&&!dead){v.v*=Math.exp(-3*dt);v.hp=Math.max(0,v.hp-40*dt);if(v.hp<=0){v.sunk=true;emit('sunk',v)}}}
function hitWorld(v){const[fx,fz]=fwd(v.yaw),K=v.K,r=K.W/2+.02;let sum=0;for(const f of[K.L/2-r,0,r-K.L/2]){const p={x:v.x+fx*f,z:v.z+fz*f},ox=p.x,oz=p.z;if(collide(p,r,v.y+.1,v.y+1.4)>.003){const dx=p.x-ox,dz=p.z-oz;v.x+=dx;v.z+=dz;const l=Math.hypot(dx,dz)||1,im=Math.max(0,-(fx*dx+fz*dz)/l*v.v*(f>=0?1:1));const inw=Math.abs((fx*dx+fz*dz)/l);sum=Math.max(sum,Math.abs(v.v)*inw);v.v*=1-inw*.85*(im>0||v.v<0?1:.2);v.yaw+=(fx*dz-fz*dx)/l*Math.sign(f)*-.02*Math.min(6,Math.abs(v.v))*.3}}
  if(sum>4&&G.t-(v.ht||0)>.25){v.ht=G.t;hurt(v,sum*sum*.07);emit('crash',v,sum)}}
export function hurt(v,d,by){if(v.hp<=0||v.god)return;v.hp-=d;if(v.hp<=0){v.hp=0;v.burn=4;emit('wreck',v,by)}}
export function carsCollide(dt){for(let i=0;i<V.length;i++)for(let j=i+1;j<V.length;j++){const a=V[i],b=V[j],dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>36||Math.abs(a.y-b.y)>1.6)continue;const A=fwd(a.yaw),Bf=fwd(b.yaw);for(const p of[-1,0,1])for(const q of[-1,0,1]){const ra=a.K.W/2,rb=b.K.W/2,la=a.K.L/2-ra,lb=b.K.L/2-rb,x=b.x+Bf[0]*lb*q-a.x-A[0]*la*p,z=b.z+Bf[1]*lb*q-a.z-A[1]*la*p,d=Math.hypot(x,z);if(d>=ra+rb||d<1e-4)continue;const o=(ra+rb-d)/d,wa=a.ai==='lane'||a.keep?0:b.ai==='lane'?1:.5;a.x-=x*o*wa;a.z-=z*o*wa;if(b.ai!=='lane'&&!b.keep){b.x+=x*o*(1-wa);b.z+=z*o*(1-wa)}
      const rel=((A[0]*a.v-Bf[0]*b.v)*x+(A[1]*a.v-Bf[1]*b.v)*z)/d;if(rel>1.5){if(G.t-(a.ct||0)>.3){a.ct=G.t;emit('crash',a,rel,b);hurt(a,rel*rel*.05,b);hurt(b,rel*rel*.05,a)}a.v-=rel*.6*(A[0]*x+A[1]*z)/d;b.v+=rel*.6*(Bf[0]*x+Bf[1]*z)/d;for(const c of[a,b])if(c.ai==='lane'&&rel>5){c.ai=null;c.panic=6}}}}}
// --- Verkehr auf dem Raster
const DIR=[[1,0],[0,1],[-1,0],[0,-1]];const ok=(i,j)=>i>=0&&i<9&&j>=0&&j<5;
const lane=(i,j,d)=>{const[dx,dz]=DIR[d],rx=-dz*2.5,rz=dx*2.5;return{a:[VX[i]+dx*9+rx,HZ[j]+dz*9+rz],b:[VX[i+dx]-dx*9+rx,HZ[j+dz]-dz*9+rz]}};
function route(v){const c=v.seg,n=[c.i+DIR[c.d][0],c.j+DIR[c.d][1]],op=[0,1,2,3].filter(d=>d!==(c.d+2)%4&&ok(n[0]+DIR[d][0],n[1]+DIR[d][1])),d=pick(op);v.next={i:n[0],j:n[1],d}}
export function laneCar(k,i,j,d,s){const l=lane(i,j,d),v=spawn(k,lerp(l.a[0],l.b[0],s),lerp(l.a[1],l.b[1],s),Math.atan2(-DIR[d][0],-DIR[d][1]),{ai:'lane'});v.seg={i,j,d};v.s=s*57;v.v=9;v.driver=true;v.want=rnd(8.5,12.5);route(v);return v}
const box=new Map();
function tickLane(v,dt,eye){let gap=1e9;const[fx,fz]=fwd(v.yaw);const see=(x,z,r)=>{const dx=x-v.x,dz=z-v.z,f=dx*fx+dz*fz,s=Math.abs(dx*fz-dz*fx);if(f>0&&f<16&&s<r)gap=Math.min(gap,f)};for(const o of V)if(o!==v&&Math.abs(o.x-v.x)<18&&Math.abs(o.z-v.z)<18)see(o.x,o.z,o.parked?1.6:1.75);for(const p of G.feet||[])if(Math.abs(p.x-v.x)<14&&Math.abs(p.z-v.z)<14)see(p.x,p.z,1.5);
  const nk=v.next.i*16+v.next.j;if(!v.turn&&57-v.s<9){const o=box.get(nk);if(o&&o!==v&&!o.gone&&o.ai==='lane'&&Math.hypot(o.x-VX[v.next.i],o.z-HZ[v.next.j])<13)gap=Math.min(gap,57-v.s+4.6);else box.set(nk,v)}
  let tv=v.want;if(gap<13)tv=clamp((gap-5.2)*1.4,0,tv);if(v.turn&&v.next2!==0)tv=Math.min(tv,6.5);if(gap<7&&v.v<.4){v.wait=(v.wait||0)+dt;if(v.wait>5&&Math.random()<dt*.4)emit('honk',v)}else v.wait=0;v.v+=clamp(tv-v.v,-14*dt,4*dt);if(v.scared>0){v.scared-=dt;v.want=19}
  v.s+=v.v*dt;v.wr-=v.v*dt/v.K.r;let x,z,yaw;if(!v.turn){const l=lane(v.seg.i,v.seg.j,v.seg.d),t=Math.min(1,v.s/57);x=lerp(l.a[0],l.b[0],t);z=lerp(l.a[1],l.b[1],t);yaw=Math.atan2(-DIR[v.seg.d][0],-DIR[v.seg.d][1]);if(v.s>=57){v.s-=57;const m=lane(v.next.i,v.next.j,v.next.d),str=v.next.d===v.seg.d;v.turn={p:l.b,q:m.a,c:str?[(l.b[0]+m.a[0])/2,(l.b[1]+m.a[1])/2]:DIR[v.seg.d][0]?[m.a[0],l.b[1]]:[l.b[0],m.a[1]]};v.turn.L=str?18:Math.hypot(m.a[0]-l.b[0],m.a[1]-l.b[1])*1.12;v.next2=str?0:1}}
  else{const T_=v.turn,t=clamp(v.s/T_.L),u=1-t;x=u*u*T_.p[0]+2*u*t*T_.c[0]+t*t*T_.q[0];z=u*u*T_.p[1]+2*u*t*T_.c[1]+t*t*T_.q[1];yaw=Math.atan2(-(u*(T_.c[0]-T_.p[0])+t*(T_.q[0]-T_.c[0])),-(u*(T_.c[1]-T_.p[1])+t*(T_.q[1]-T_.c[1])));if(v.s>=T_.L){v.s-=T_.L;v.turn=null;v.seg=v.next;route(v);const k=v.seg.i*16+v.seg.j;if(box.get(k)===v)box.delete(k)}}
  v.st=damp(v.st,clamp(-angDiff(yaw,v.yaw)*8,-1,1),6,dt);v.x=x;v.z=z;v.yaw=yaw;v.y=CITY_Y+.02;v.pitch=v.roll=0}
let pop=0;export const density={cars:14,parked:16};
export function tickTraffic(dt,eye){if((pop-=dt)<0){pop=.35;const inC=Math.abs(eye.x)<360&&eye.z>-30&&eye.z<400;let nl=0,np=0;for(const v of V.slice()){const d=Math.hypot(v.x-eye.x,v.z-eye.z);if(d>(v.K.cop?230:175)&&!v.keep&&!v.mine&&!v.player){remove(v);continue}if(v.hp<=0&&!v.burn&&d>40&&!v.player&&!v.mine)remove(v);if(v.ai==='lane')nl++;else if(v.parked&&!v.keep)np++}
    const far=(x,z)=>{const d=Math.hypot(x-eye.x,z-eye.z);return d>70&&d<165&&!V.some(o=>Math.hypot(o.x-x,o.z-z)<8)};
    if(inC&&nl<density.cars)for(let t=0;t<12;t++){const i=Math.random()*9|0,j=Math.random()*5|0,d=Math.random()*4|0;if(!ok(i+DIR[d][0],j+DIR[d][1]))continue;const l=lane(i,j,d),s=Math.random()*.8,x=lerp(l.a[0],l.b[0],s),z=lerp(l.a[1],l.b[1],s);if(!far(x,z)&&G.t>4)continue;laneCar(pick(['kompakt','kompakt','limo','limo','suv','pickup','van','sport']),i,j,d,s);break}
    if(inC&&np<density.parked)for(let t=0;t<14;t++){const i=Math.random()*8|0,j=Math.random()*5|0,s=Math.random()<.5?-1:1,x=VX[i]+18+(Math.random()*7|0)*6.4,z=HZ[j]+s*5.75;const d=Math.hypot(x-eye.x,z-eye.z);if(d<(G.t<4?8:55)||d>150||V.some(o=>Math.hypot(o.x-x,o.z-z)<6))continue;spawn(pick(['kompakt','limo','suv','sport','pickup','van','kompakt']),x,z,s>0?-Math.PI/2:Math.PI/2,{parked:true});break}}
  for(const v of V){if(v.ai==='lane'&&v.hp>0)tickLane(v,dt,eye);else if(!v.player&&v.ai!=='cop'){if(Math.abs(v.v)>.05||v.K.boat||v.y>ground(v.x,v.z)+.4||v.panic>0){if(v.panic>0)v.panic-=dt;drive(v,0,0,!v.K.boat,dt)}}if(v.burn>0){v.burn-=dt;if(v.burn<=0){v.burn=0;v.boom=true;v.col=[.03,.03,.03];emit('explode',V3(v.x,v.y+.6,v.z),v)}}}
  carsCollide(dt)}
// --- Zeichnen
const M=new T.Matrix4(),N=new T.Matrix4(),E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),O=V3(),S=V3(1,1,1),X1=V3(1,1,1);
export const matOf=(v,m=M)=>m.compose(O.set(v.x,v.y,v.z),Q.setFromEuler(E.set(v.pitch,v.yaw,v.roll)),X1);
export function drawVehicles(mine){const n={};let w=0;blink.value=Math.sin(G.t*17)>0?1:0;for(const k in inst)n[k]=0;for(const k in cock)if(cock[k].isMesh)cock[k].count=0;wheelMesh.count=0;
  for(const v of V){const K=v.K,me=v===mine;if(!me&&!seen(v.x,v.z,230,12))continue;const fr=me||seen(v.x,v.z,95,12);matOf(v);const _=0,m=me&&!K.boat?cock.mk(v.k):inst[v.k],i=me&&!K.boat?0:n[v.k]++;if(i>=MX)continue;m.setMatrixAt(i,M);m.c.setXYZ(i,...v.col);if(me&&!K.boat){m.count=1;m.instanceMatrix.needsUpdate=m.c.needsUpdate=true}
    if(me){E.set(-.42,0,0);N.compose(O.set(K.boat?-.45:-.38,K.boat?1.02:K.belt-.03,K.boat?-.35:K.cowl+.42),Q.setFromEuler(E),X1);N.premultiply(M);N.multiply(new T.Matrix4().makeRotationZ(-v.st*1.9));wheelMesh.setMatrixAt(0,N);wheelMesh.instanceMatrix.needsUpdate=true;wheelMesh.count=1;wheelMesh.c.setXYZ(0,1,1,1);wheelMesh.c.needsUpdate=true}
    if(!K.boat&&fr)for(const sx of[-1,1])for(const sz of[-1,1]){if(w>=wheel.instanceMatrix.count)break;E.set(v.wr,sz<0?-v.st*.5:0,0);N.compose(O.set(sx*(K.W/2-.09),K.r,sz*K.wb),Q.setFromEuler(E),S.set(1,K.r,K.r)).premultiply(M);wheel.setMatrixAt(w,N);wheel.c.setXYZ(w,1,1,1);w++}}
  for(const k in inst){inst[k].count=Math.min(MX,n[k]);inst[k].visible=n[k]>0;inst[k].instanceMatrix.needsUpdate=inst[k].c.needsUpdate=true}wheel.count=w;wheel.instanceMatrix.needsUpdate=wheel.c.needsUpdate=true}
/** Punkt aus Wagenkoordinaten in die Welt */
export const local=(v,x,y,z)=>V3(x,y,z).applyMatrix4(matOf(v,new T.Matrix4()));
