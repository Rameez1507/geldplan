// Stadt: Strassen, Fassaden, Hafen, Strassenmoebel und eingerichtete Erdgeschosse
import {T,G,V3,rng,lerp,clamp} from './core.js';
import {Geo,col} from './geo.js';
import {LAYERS as L,U,worldMat} from './gfx.js';
import {B,VX,HZ,PARKS,PIERS,COAST,HOME,FLOOR,DOOR_W,DOOR_H,WALLT,CITY_Y,WALK,ROAD_W,addBox,removeBox,ground,doorPos} from './map.js';
export const cityMat={};export const lamps=[];
const chunks=new Map();const CH=150;
const chunk=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);let c=chunks.get(k);if(!c)chunks.set(k,c=new Geo());return c};
const PAL=['#cfcac0','#b9b4aa','#d8d6d0','#9fa6a8','#c4b7a6','#8f9496','#dcd3c4','#a89a8c','#b6bfc0','#7f8488'];
// Boden liegt in eigenen Netzen: er wird zuletzt gezeichnet und markiert, wo sich Neon spiegeln darf
const gch=new Map(),gchunk=(x,z)=>{const k=Math.floor(x/CH)+','+Math.floor(z/CH);let c=gch.get(k);if(!c)gch.set(k,c=new Geo());return c};
export const NEON=[];const neon=(o)=>NEON.push(o);
const frontQuad=(g,b,x0,x1,y0,y1,out,o)=>{const z=b.z+b.side*(b.d/2+out);b.side>0?g.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],o):g.quad([x1,y0,z],[x0,y0,z],[x0,y1,z],[x1,y1,z],o)};
export function buildCity(scene){
  cityMat.world=worldMat({key:'city'});
  // Strassen und Gehwege
  const W=ROAD_W/2;
  for(let i=0;i<9;i++)for(let j=0;j<5;j++){const x=VX[i],z=HZ[j],g=gchunk(x,z),g1=chunk(x,z),y=CITY_Y+.02,a={l:L.asphalt,s:4,c:[.75,.75,.78]};
    g.quad([x-W,y,z+W],[x+W,y,z+W],[x+W,y,z-W],[x-W,y,z-W],a);
    if(i<8)road(g,x+W,VX[i+1]-W,z,true,a);if(j<4)road(g,z+W,HZ[j+1]-W,x,false,a);
    for(const[s,t]of[[-1,-1],[1,1]])lamp(g1,x+s*(W+.9),z+t*(W+.9),s);if(i<8)for(const t of[-1,1])if(z+t*8>24&&z+t*8<336)lamp(g1,x+37.5,z+t*(W+.9),0)}
  function road(g,a,b,c,hor,o){const y=CITY_Y+.02,P=(u,v,h=0)=>hor?[u,y+h,c+v]:[c+v,y+h,u],q=(u0,u1,v0,v1,h,k)=>hor?g.quad(P(u0,v1,h),P(u1,v1,h),P(u1,v0,h),P(u0,v0,h),k):g.quad(P(u0,v0,h),P(u1,v0,h),P(u1,v1,h),P(u0,v1,h),k);
    q(a,b,-W,W,0,o);const w={c:[.85,.83,.76],g:.1};for(let u=a+3;u<b-4;u+=7)q(u,u+3,-.09,.09,.012,w);
    for(const e of[a+1,b-3.4])for(let v=-W+.8;v<W-.6;v+=1.15)q(e,e+2.4,v,v+.6,.012,w)}
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){const x0=VX[i]+W,x1=VX[i+1]-W,z0=HZ[j]+W,z1=HZ[j+1]-W,g=gchunk((x0+x1)/2,(z0+z1)/2);g.box((x0+x1)/2,CITY_Y-.3,(z0+z1)/2,x1-x0,.3+WALK,z1-z0,{l:L.pave,s:2.2,skip:'d',c:[.88,.86,.83]})}
  // Kuestenstrasse
  for(let i=1;i<COAST.length;i++){const a=COAST[i-1],b=COAST[i],p=COAST[Math.max(0,i-2)],q=COAST[Math.min(COAST.length-1,i+1)],n=(u,v)=>{const x=v.x-u.x,z=v.z-u.z,l=Math.hypot(x,z);return[-z/l,x/l]},A=n(p,b),C=n(a,q),g=chunk(a.x,a.z),e=5.2,s=(P,N,k,h)=>[P.x+N[0]*k,P.y+h,P.z+N[1]*k],len=Math.hypot(b.x-a.x,b.z-a.z);
    const strip=(k0,k1,h,o)=>{const A0=s(a,A,k0,h),A1=s(a,A,k1,h),B0=s(b,C,k0,h),B1=s(b,C,k1,h);g.quad(A1,B1,B0,A0,o)};
    strip(-e,e,.03,{l:L.asphalt,uv:[0,0,len/4,2.6],c:[.72,.72,.74]});if(i%2)strip(-.08,.08,.045,{c:[.9,.75,.3]});for(const k of[-1,1])strip(k*4.8-.07,k*4.8+.07,.045,{c:[.85,.83,.76]})}
  // Haeuser
  for(const b of B)facade(chunk(b.x,b.z),b);
  // Plaetze und Hafen
  for(const p of PARKS){const g=chunk((p.x0+p.x1)/2,(p.z0+p.z1)/2),cx=(p.x0+p.x1)/2,cz=(p.z0+p.z1)/2;g.box(cx,CITY_Y,cz,p.x1-p.x0-4,.2,p.z1-p.z0-4,{l:L.grass,s:3,skip:'d',c:[.42,.56,.3]});g.box(cx,CITY_Y,cz,3,.23,p.z1-p.z0-2,{l:L.pave,s:2,skip:'d'});g.box(cx,CITY_Y,cz,p.x1-p.x0-2,.225,3,{l:L.pave,s:2,skip:'d'});
    if(p===PARKS[1]){shrine(g,cx,cz);continue}
    g.push(cx,CITY_Y,cz).tube([[0,0,0,3.6],[0,.75,0,3.6],[0,.75,0,3.2],[0,.45,0,3.1]],{m:20,l:L.marble,caps:false}).tube([[0,.4,0,.5],[0,1.6,0,.25],[0,1.7,0,1.2],[0,1.8,0,1.2]],{m:14,l:L.marble}).pop();g.quad([cx-2.2,CITY_Y+.6,cz+2.2],[cx+2.2,CITY_Y+.6,cz+2.2],[cx+2.2,CITY_Y+.6,cz-2.2],[cx-2.2,CITY_Y+.6,cz-2.2],{c:[.1,.35,.4],g:1});addBox(cx-3.2,cx+3.2,CITY_Y,CITY_Y+.8,cz-3.2,cz+3.2);
    for(const s of[-1,1])for(const t of[-1,1])bench(g,cx+s*2.6,cz+t*10,s>0?-Math.PI/2:Math.PI/2)}
  {const g=chunk(60,376);g.box(60,CITY_Y-6,364,300,6.05,32,{l:L.concrete,s:4});for(const p of PIERS){g.box(p.x,1.05,(p.z0+p.z1)/2+4,p.w,.2,p.z1-p.z0-8,{l:L.planks,s:2});g.quad([p.x-1.7,1.24,380.5],[p.x+1.7,1.24,380.5],[p.x+1.7,3.05,376],[p.x-1.7,3.05,376],{l:L.planks,s:2});for(let z=384;z<=432;z+=8)for(const s of[-1,1])g.tube([[p.x+s*1.75,-7,z,.16],[p.x+s*1.75,2,z,.16]],{l:L.bark,m:7})}
    const R=rng(5);for(let i=0;i<14;i++){const x=-70+i*19+R()*4,z=357+R()*3,c=col(['#a33b2a','#2c5f7a','#c8923a','#4b6b4a'][R()*4|0]);if(Math.abs(x%50)<5)continue;const n=1+(R()*2.4|0);for(let k=0;k<n;k++)g.box(x,CITY_Y+.05+k*2.6,z,6,2.55,2.45,{c,l:L.metal,s:1.5});addBox(x-3,x+3,CITY_Y,CITY_Y+n*2.6,z-1.23,z+1.23)}}
  const grp=new T.Group();for(const g of chunks.values()){const m=new T.Mesh(g.build(),cityMat.world);m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;grp.add(m)}const gm=worldMat({key:'city'});Object.assign(gm,{stencilWrite:true,stencilRef:1,stencilZPass:T.ReplaceStencilOp});for(const g of gch.values()){const m=new T.Mesh(g.build(),gm);m.receiveShadow=true;m.renderOrder=1;m.matrixAutoUpdate=false;grp.add(m)}scene.add(grp);
  inL=new T.PointLight(0xffe2b8,0,16,1.3);scene.add(inL);roots=scene;return grp;
}
function bench(g,x,z,r){g.push(x,CITY_Y+.2,z,r);for(let i=0;i<3;i++)g.box(0,.42,-.16+i*.16,1.8,.05,.13,{l:L.wood,s:1});for(let i=0;i<2;i++)g.box(0,.62+i*.18,-.27,1.8,.13,.04,{l:L.wood,s:1});for(const s of[-.75,.75])g.box(s,0,-.02,.06,.42,.45,{c:[.08,.08,.09],g:.3});g.pop()}
function lamp(g,x,z,s){const y=CITY_Y+WALK;g.tube([[x,y,z,.13],[x,y+.5,z,.09],[x,y+6,z,.06]],{c:[.09,.1,.11],g:.4,m:7});g.box(x-s*.8,y+5.95,z,1.8,.08,.12,{c:[.09,.1,.11],g:.4});g.box(x-s*1.45,y+5.88,z,.6,.06,.26,{c:[1,.8,.5],e:2.4});lamps.push({x:x-s*1.45,y:y+5.8,z});addBox(x-.12,x+.12,y-1,y+6,z-.12,z+.12,{thin:true})}
// --- Fassade
function facade(g,b){const R=rng(b.seed),x0=b.x-b.w/2,x1=b.x+b.w/2,z0=b.z-b.d/2,z1=b.z+b.d/2,y=b.y,t=WALLT,dx=b.x+b.door,shop=!['flat','office','home'].includes(b.type);
  const base=b.style===1?col(['#6f7d86','#8a8f8c','#59707a'][b.seed%3]):b.style===3?col('#f0ebe2'):col(PAL[b.tint*PAL.length|0]),wall={c:base,l:b.style===1?L.concrete:b.style===2?L.brick:L.plaster,s:b.style===2?2.4:3};if(b.style===2)wall.c=[1,.95,.9].map(v=>v*(.75+b.tint*.4));
  const top=y+b.h,g0=y+FLOOR,trim={c:base.map(v=>v*.62),l:L.concrete,s:2};
  // Aussenhaut: Seiten und Rueckwand ganz, Front mit Tuer- und Schaufensteroeffnung
  const side=(a,c)=>g.quad([a[0],y-.6,a[1]],[c[0],y-.6,c[1]],[c[0],top,c[1]],[a[0],top,a[1]],{...wall,ao:.72});
  const f=b.side;side([x1,z1],[x1,z0]);side([x0,z0],[x0,z1]);f>0?side([x1,z0],[x0,z0]):side([x0,z1],[x1,z1]);
  const gap=[[dx-DOOR_W/2,dx+DOOR_W/2,0,DOOR_H]],W=[];
  {let a=x0+.7;const wins=(l,r)=>{const n=Math.max(0,Math.floor((r-l)/2.9));for(let i=0;i<n;i++){const w=(r-l)/n;W.push([l+i*w+.35,l+(i+1)*w-.35,shop?.45:.9,shop?2.9:2.4])}};wins(a,dx-DOOR_W/2-.3);wins(dx+DOOR_W/2+.3,x1-.7)}
  const holes=[...gap,...W].sort((a,c)=>a[0]-c[0]);let a=x0;const fr={...wall,ao:.8};
  for(const[l,r,lo,hi]of holes){frontQuad(g,b,a,l,y-.6,g0,0,fr);if(lo>0)frontQuad(g,b,l,r,y-.6,y+lo,0,fr);frontQuad(g,b,l,r,y+hi,g0,0,wall);
    for(const[X,s]of[[l,1],[r,-1]]){const zf=b.z+f*b.d/2,zi=zf-f*t,p=[X,y+lo,zf],q=[X,y+lo,zi];const o={...trim};(s*f>0)?g.quad(p,q,[X,y+hi,zi],[X,y+hi,zf],o):g.quad(q,p,[X,y+hi,zf],[X,y+hi,zi],o)}
    if(lo>0){g.box((l+r)/2,y+lo-.06,b.z+f*(b.d/2+.02),r-l+.16,.07,.3,trim);for(const X of[l+.03,r-.03,(l+r)/2])g.box(X,y+lo,b.z+f*(b.d/2-.1),.05,hi-lo,.05,{c:[.12,.12,.13],g:.3});
      addBox(l,r,y,y+lo+.01,b.z+f*b.d/2-.12,b.z+f*b.d/2+.12)}
    a=r}
  frontQuad(g,b,a,x1,y-.6,g0,0,fr);if(top>g0)frontQuad(g,b,x0,x1,g0,top,0,wall);b.wins=W;
  g.box(dx,y-.02,b.z+f*(b.d/2+.35),DOOR_W+.6,.05,.9,{l:L.concrete,s:1});
  // Obergeschosse: Fenster mit Raeumen rechnet der Shader; Gesimse, Balkone, Klimageraete sind echt
  const faces=[[b.x,z1,1,0,b.w],[b.x,z0,-1,0,b.w],[x1,b.z,0,-1,b.d],[x0,b.z,0,1,b.d]],md=b.style===1?(b.seed%3?2:3):b.style===3?0:1;
  if(b.floors>1&&md){const y0=g0+.02,y1=y+b.floors*FLOOR,H=y1-y0;faces.forEach(([X,Z,ux,uz,w],fi)=>{const nx=-uz,nz=ux,P=(u,v)=>[X+ux*u+nx*.02,v,Z+uz*u+nz*.02],cw=md===1?2.6:md===2?3:4.2,n=Math.max(1,Math.round(w/cw)),off=(b.seed%40)*cw;
    const W2=w/2;g.quad(P(-W2,y0),P(W2,y0),P(W2,y1),P(-W2,y1),{c:wall.c,l:wall.l,e:-md,uv:[off,3.6,off+n*cw,3.6+H]});
    const front=(f>0)===(fi===0)&&fi<2,ry=Math.atan2(-uz,ux);g.push(X,0,Z,ry);
    if(md===1){for(let fl=1;fl<b.floors;fl++){const fy=y+fl*FLOOR;if(front&&b.floors<13&&b.tint>.3){g.box(0,fy-.06,.5,w-.3,.12,1,trim);g.box(0,fy+.06,.98,w-.3,.95,.05,{c:wall.c.map(v=>v*.92),l:wall.l,s:3});if(R()<.8)g.box((R()-.5)*(w-2),fy+.06,.5,.8,.6,.32,{c:[.75,.75,.72],l:L.metal,s:1});if(R()<.3)for(let k=0;k<5;k++)g.box(-w*.3+k*.42,fy+1.25,.8,.34,.55,.02,{c:col(['#d8d4cc','#6b8aa3','#a8443a','#e2c35b'][R()*4|0]),l:L.fabric})}else if(!front&&fl%2&&R()<.6)g.box((R()-.5)*(w-2),fy+.2,.2,.75,.55,.34,{c:[.72,.72,.7],l:L.metal,s:1})}
      if(fi>1&&R()<.5){const px=w/2-.5;g.tube([[px,y,.1,.06],[px,y1,.1,.06]],{c:[.45,.44,.42],m:6})}}
    else{for(let k=0;k<=n;k+=md===2?2:1)g.box(-w/2+k*w/n,y0,.06,.14,H,.18,{c:trim.c,g:.5,skip:'udb'});if(b.floors>16)for(let q=9;q<b.floors;q+=9)g.box(0,y+q*FLOOR-.35,.06,w+.1,.5,.2,{...trim,skip:'b'})}g.pop()});
    // Neon: senkrechte Schilder an der Front, Leuchtkanten an Tuermen, grosse Bildwaende
    const zf=b.z+f*b.d/2,cn=1+(R()*3.4|0);if(b.type!=='flat'||R()<.6)for(let k=0;k<cn;k++){const h=Math.min(4.5+R()*6,H-1.2);if(h<2.6)break;const sx=k%2?x0+.35:x1-.35,yy=y0+.7+(k>1?h+1:0);if(yy+h>y1)break;neon({x:sx,y:yy,z:zf+f*(.75),w:1.15,h,ax:'z',f,t:k===0&&b.type!=='flat'?b.jp:R()*99|0,c:R()*6|0});g.box(sx,yy-.05,zf+f*.75,.2,h+.1,1.25,{c:[.05,.05,.06],g:.4});g.box(sx,yy+h*.5,zf+f*.1,.07,.07,.4,{c:[.1,.1,.1]})}
    if(b.floors>14){const c=R()*6|0;for(const X of[x0,x1])for(const Z of[z0,z1])neon({x:X,y:y1-H*.5,z:Z,w:.12,h:H*.5+.6,bar:1,c});if(R()<.55){const w=Math.min(b.w-1.6,10),h=w*.62,yy=y0+7+R()*8;neon({x:b.x,y:yy,z:zf+f*.3,w,h,ax:'x',f,scr:1+(R()*4|0),c:R()*6|0});g.box(b.x,yy-.15,zf+f*.14,w+.3,h+.3,.26,{c:[.04,.04,.05],g:.4})}}
  }
  // Dach
  g.quad([x0,top-.45,z1],[x1,top-.45,z1],[x1,top-.45,z0],[x0,top-.45,z0],{l:L.concrete,s:4,c:[.6,.58,.55]});for(const[X,Z,ux,uz,w]of faces)g.push(X,top-.5,Z,Math.atan2(-uz,ux)).box(0,0,-.1,w+.2,.6,.3,trim).pop();
  if(b.floors>16){const h=6+R()*12;g.box(b.x,top-.4,b.z,b.w*.45,3.4,b.d*.45,{...trim,c:wall.c});g.tube([[b.x,top+3,b.z,.16],[b.x,top+3+h,b.z,.05]],{c:[.75,.2,.15],m:6});neon({x:b.x,y:top+3+h,z:b.z,w:.4,h:.4,bar:1,c:0})}
  if(b.floors>1){for(let i=0;i<3;i++){const X=lerp(x0+2,x1-2,R()),Z=lerp(z0+2,z1-2,R());g.box(X,top-.45,Z,1+R()*1.5,.8+R(),1+R(),{l:L.metal,s:1.5,c:[.7,.7,.7]})}if(R()<.4){const X=lerp(x0+3,x1-3,R()),Z=lerp(z0+3,z1-3,R());g.tube([[X,top-.4,Z,1.2],[X,top+2.4,Z,1.2],[X,top+3,Z,.1]],{l:L.metal,m:12,c:[.75,.6,.5]})}}
  if(shop){const c=['#ff5b3a','#21c7c1','#ffb52e','#ff4f8b','#7ee07a'][b.seed%5];b.sign=c;g.box(b.x,g0-.62,b.z+f*(b.d/2+.12),b.w*.72,.62,.2,{c:[.05,.05,.06],g:.3});
    const n=Math.floor(b.w*.72/1.1),q=col(c);for(let i=0;i<=n;i++)frontQuad(g,b,b.x-b.w*.36+i*b.w*.72/n-.5,b.x-b.w*.36+i*b.w*.72/n+.5,y+DOOR_H+.02,y+DOOR_H+.06,.9,{c:q});
    g.push(b.x,y+DOOR_H+.45,b.z+f*(b.d/2),f>0?0:Math.PI);const m=8;for(let i=0;i<m;i++){const w=b.w*.86/m,X=-b.w*.43+i*w,k=q.map(v=>v*.55);g.quad([X,-.42,1.15],[X+w,-.42,1.15],[X+w,.1,.03],[X,.1,.03],{c:k,l:L.fabric,s:1});g.quad([X,.09,.03],[X+w,.09,.03],[X+w,-.43,1.15],[X,-.43,1.15],{c:k.map(v=>v*.6)})}g.pop()}
  if(R()<.6&&b.type!=='home'){const ax=b.x+(b.door>0?-1:1)*(b.w/2-.8),az=b.z+f*(b.d/2+.42),n=1+(R()*2|0);for(let k=0;k<n;k++){const vx=ax+(b.door>0?1:-1)*k*1.08;if(Math.abs(vx-dx)<1.5)break;const c=col(['#c8261e','#e9e9e6','#1c4fa0'][R()*3|0]);g.box(vx,y,az,1,1.85,.7,{c,g:.45});g.push(vx,y,az,f>0?0:Math.PI);g.quad([-.42,.85,.36],[.42,.85,.36],[.42,1.7,.36],[-.42,1.7,.36],{c:[.75,.85,.95],e:1.6});for(let q=0;q<3;q++)for(let e=0;e<6;e++)g.box(-.33+e*.13,.92+q*.26,.37,.07,.17,.03,{c:col(['#d8442f','#2d8f57','#e8b83a','#2b6cb0','#f2f2f2'][R()*5|0]),e:.25});g.box(.1,.25,.36,.55,.16,.02,{c:[.05,.05,.05]});g.pop();addBox(vx-.5,vx+.5,y,y+1.85,az-.35,az+.35)}}
  if(['bar','cafe'].includes(b.type))for(const q of[-1,1]){const lx=dx+q*(DOOR_W/2+.28),lz=b.z+f*(b.d/2+.32);g.tube([[lx,y+1.75,lz,.08],[lx,y+1.8,lz,.2],[lx,y+2,lz,.24],[lx,y+2.2,lz,.2],[lx,y+2.26,lz,.08]],{c:[.9,.13,.06],e:1.1,m:12})}
  if(b.type==='home'){g.box(b.x,y-.12,b.z+11,b.w+8,.13,10,{l:L.planks,s:2});g.box(b.x+6,y,b.z+12,7,.04,4.2,{c:[.05,.4,.45],g:1});g.box(b.x+6,y,b.z+9.8,7.6,.12,.3,{l:L.marble});g.box(b.x+6,y,b.z+14.2,7.6,.12,.3,{l:L.marble})}
}
function shrine(g,cx,cz){const red={c:col('#b5301c'),l:L.wood,s:2},y=CITY_Y+.2,blk={c:[.06,.055,.06],l:L.wood,s:2},wh={c:[.9,.88,.82],l:L.plaster,s:2};
  for(const z of[cz+20,cz+13,cz+7]){for(const s of[-1,1]){g.tube([[cx+s*2,y,z,.24],[cx+s*2,y+.4,z,.24],[cx+s*1.86,y+4.6,z,.19]],{...red,m:12});g.tube([[cx+s*2,y,z,.29],[cx+s*2,y+.35,z,.29]],{...blk,m:12});addBox(cx+s*2-.25,cx+s*2+.25,y,y+4.6,z-.25,z+.25,{thin:true})}g.box(cx,y+3.7,z,4.6,.28,.2,red);const R=[];for(let i=0;i<=10;i++){const u=i/10*2-1,x=cx+u*3.1,h=y+4.55+u*u*.32;R.push([[x,h,z-.2],[x,h,z+.2],[x,h+.32,z+.24],[x,h+.32,z-.24]])}g.loft(R,red);g.loft(R.map(q=>q.map(([a,b,c],i)=>[a,(i<2?q[2][1]:q[2][1]+.12),c+(i===1||i===2?.06:-.06)])),blk)}
  const Z=cz-10;g.box(cx,y,Z,11,.7,8,{l:L.concrete,s:3,c:[.7,.69,.66]});for(let i=0;i<4;i++)g.box(cx,y,Z+4.2+i*.3,3.4,.7-i*.17,.34,{l:L.concrete,s:3,c:[.72,.7,.68]});g.box(cx,y+.7,Z-.8,7,3,4.6,wh);addBox(cx-3.5,cx+3.5,y,y+4,Z-3.1,Z+1.5);addBox(cx-5.5,cx+5.5,y-1,y+.7,Z-4,Z+4);
  for(const a of[-4.6,-1.7,1.7,4.6])for(const q of[-3.2,3.2]){g.tube([[cx+a,y+.7,Z+q,.17],[cx+a,y+3.9,Z+q,.16]],{...red,m:10});addBox(cx+a-.17,cx+a+.17,y,y+4,Z+q-.17,Z+q+.17,{thin:true})}g.box(cx,y+3.8,Z,10.4,.26,7.4,red);
  const roof=(w,d,h,yy,o)=>{for(const s of[-1,1]){const R=[];for(let i=0;i<=6;i++){const t=i/6,zz=d*(1-t),hh=yy+h*(t*t*.55+t*.45);R.push([-1,-.6,0,.6,1].map(u=>[cx+u*w*(1-.12*t),hh+Math.abs(u)**3*.42*(1-t),Z+s*zz]))}g.loft(R,{closed:false,caps:false,flip:s>0,...o});g.loft(R.map(r=>r.map(([a,b,c])=>[a,b-.16,c])),{closed:false,caps:false,flip:s<0,...red})}};roof(6.8,5.4,3.1,y+4.1,{l:L.metal,su:5,sv:3,c:[.13,.17,.17],g:.3});g.box(cx,y+7.12,Z,12.2,.36,.5,blk);
  for(const s of[-1,1])for(let i=0;i<4;i++){const lx=cx+s*3.4,lz=cz-3+i*6.5;g.box(lx,y,lz,.5,.2,.5,{l:L.concrete});g.tube([[lx,y+.2,lz,.13],[lx,y+1.1,lz,.12]],{l:L.concrete,m:8});g.box(lx,y+1.1,lz,.42,.36,.42,{c:[1,.72,.36],e:1.6});g.tube([[lx,y+1.45,lz,.44],[lx,y+1.62,lz,.3],[lx,y+1.8,lz,.03]],{l:L.concrete,m:8,c:[.6,.6,.58]})}
  g.tube([[cx-2.6,y+2.7,Z+3.3,.05],[cx-2.6,y+3.2,Z+3.3,.32],[cx-2.6,y+3.6,Z+3.3,.05]],{c:[.95,.85,.6],e:1.4,m:12});g.tube([[cx+2.6,y+2.7,Z+3.3,.05],[cx+2.6,y+3.2,Z+3.3,.32],[cx+2.6,y+3.6,Z+3.3,.05]],{c:[.95,.85,.6],e:1.4,m:12})}
// Strommasten mit durchhaengenden Kabeln entlang der Seitenstrassen
export function buildWires(scene){const g=new Geo(),ln=[];const wire=(a,b,sag)=>{let p=a;for(let i=1;i<=8;i++){const t=i/8,q=[lerp(a[0],b[0],t),lerp(a[1],b[1],t)-sag*4*t*(1-t),lerp(a[2],b[2],t)];ln.push(...p,...q);p=q}};
  for(const j of[0,1,3,4])for(const s of[1]){let prev=null;for(let x=-292;x<=292;x+=26){if(VX.some(v=>Math.abs(v-x)<8.5)){prev=null;continue}const z=HZ[j]+s*(j===4?-7.7:7.7),y=CITY_Y+WALK;g.tube([[x,y,z,.17],[x,y+9.4,z,.11]],{l:L.concrete,m:8,sv:4,c:[.62,.6,.57]});for(const h of[8.2,8.9])g.box(x,y+h,z,.1,.1,1.9,{c:[.3,.3,.3]});g.tube([[x+.36,y+6.5,z,.25],[x+.36,y+7.4,z,.25]],{c:[.5,.52,.52],m:10});addBox(x-.18,x+.18,y,y+9,z-.18,z+.18,{thin:true});const P=[[x,y+8.95,z-.85],[x,y+8.95,z],[x,y+8.95,z+.85],[x,y+8.25,z-.6],[x,y+8.25,z+.6],[x,y+6.2,z]];if(prev)P.forEach((p,i)=>wire(prev[i],p,.35+i*.07));wire([x,y+8.2,z],[x+3,y+6.4,HZ[j]+s*(j===4?-10.1:10.1)],.2);prev=P}}
  const m=new T.Mesh(g.build(),cityMat.world);m.castShadow=true;scene.add(m);const lg=new T.BufferGeometry();lg.setAttribute('position',new T.Float32BufferAttribute(ln,3));scene.add(new T.LineSegments(lg,new T.LineBasicMaterial({color:0x0c0c0e})))}
// --- Leuchtschrift: eine Karte mit allen Schildern, bewegte Bildwaende im Shader, dazu das Spiegelbild im nassen Asphalt
const WORDS=['電気','薬局','カラオケ','珈琲','寿司','本','酒場','麺','火花','写真','時計','占い','花屋','天ぷら','焼鳥','銭湯','音楽','映画館','眼鏡','歯科','旅館','玩具','豆腐','茶房','ゲーム','駐車場','古着','花火','雷','夜'];
const NC=['#ff3b4e','#22d3ee','#ffb02e','#ff4fd8','#6dff8a','#f4f4ff'];
export function buildSigns(scene){const cv=document.createElement('canvas');cv.width=cv.height=2048;const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,2048,2048);x.textAlign='center';x.textBaseline='middle';const F='"Noto Sans CJK JP","Noto Sans JP","Hiragino Sans","Yu Gothic","Droid Sans Fallback",sans-serif';
  const shops=[...new Map(B.filter(b=>b.sign).map(b=>[b.type,b])).values()],H=96;shops.forEach((b,i)=>{const X=(i%2)*1024,Y=(i>>1)*H;x.font=`700 60px ${F}`;x.fillStyle='#fff';x.fillText(b.jp,X+270,Y+H/2,480);x.font='600 36px "Trebuchet MS",sans-serif';x.fillText(b.name.toUpperCase(),X+740,Y+H/2,500)});
  // senkrechte Schilder: 16 Spalten ab y=768
  const vert=[...WORDS,...shops.map(b=>b.jp.replace(' ',''))],cw=128,ch=426;vert.slice(0,48).forEach((t,i)=>{const X=(i%16)*cw,Y=768+(i>>4)*ch,L_=[...t].slice(0,6),s=Math.min(104,(ch-40)/L_.length);const inv=i%3===0;x.fillStyle=inv?'#fff':'#000';x.fillRect(X+4,Y+4,cw-8,ch-8);if(!inv){x.strokeStyle='#fff';x.lineWidth=7;x.strokeRect(X+12,Y+12,cw-24,ch-24)}x.fillStyle=inv?'#111':'#fff';x.font=`700 ${s*.86}px ${F}`;L_.forEach((c,k)=>{x.save();x.translate(X+cw/2,Y+ch/2+(k-(L_.length-1)/2)*s);if(c==='ー')x.rotate(Math.PI/2);x.fillText(c,0,0);x.restore()})});
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;const g=new Geo();
  for(const b of B)if(b.sign){const i=shops.findIndex(s=>s.type===b.type),u=(i%2)*.5,v=1-((i>>1)+1)*H/2048,w=Math.min(b.w*.7,5.6)/2;frontQuad(g,b,b.x-w,b.x+w,b.y+FLOOR-.6,b.y+FLOOR-.02,.235,{uv:[u,v,u+.5,v+H/2048],c:col(b.sign)})}
  for(const n of NEON){const c=col(NC[n.c]);if(n.bar){g.box(n.x,n.y,n.z,n.w,n.h,n.w,{c,l:1});continue}if(n.scr){const a=n.x-n.w/2,b=n.x+n.w/2,o={c,l:1+n.scr,uv:[0,0,1,1]};n.f>0?g.quad([a,n.y,n.z],[b,n.y,n.z],[b,n.y+n.h,n.z],[a,n.y+n.h,n.z],o):g.quad([b,n.y,n.z],[a,n.y,n.z],[a,n.y+n.h,n.z],[b,n.y+n.h,n.z],o);continue}
    let k=typeof n.t==='string'?vert.indexOf(n.t.replace(' ','')):n.t%WORDS.length;if(k<0||k>47)k=0;const u=(k%16)/16,v=1-(768+((k>>4)+1)*ch)/2048,uv=[u,v,u+1/16,v+ch/2048],h=n.h,w=n.w/2,y=n.y;for(const s of[-1,1]){const X=n.x+s*.11;s>0?g.quad([X,y,n.z+w],[X,y,n.z-w],[X,y+h,n.z-w],[X,y+h,n.z+w],{uv,c}):g.quad([X,y,n.z-w],[X,y,n.z+w],[X,y+h,n.z+w],[X,y+h,n.z-w],{uv,c})}}
  const un={map:{value:tex},t:U.t,night:U.night,wet:U.wet,fogD:{value:.0014}},fs=(m,bias='0.')=>`uniform sampler2D map;uniform float t,night,wet,fogD;varying vec2 u;varying vec3 c,w;varying float m;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec3 o;if(m<.5){float a=texture2D(map,u,${bias}).r;o=mix(c*1.05,vec3(1.),smoothstep(.75,1.,a)*.35)*a;float f=h(floor(c.rg*97.)+floor(w.xz*.2));if(f>.93)o*=.35+.65*step(.25,fract(sin(floor(t*11.)*f*7.)*91.));}else if(m<1.5)o=c;else{vec2 p=u;float k=m-2.;vec2 q=floor(p*vec2(96.,60.))/vec2(96.,60.);vec3 z;if(k<.5){float r=length((q-vec2(.5,.48))*vec2(1.6,1.));z=mix(vec3(.02,.05,.25),vec3(1.,.25,.12),smoothstep(.31,.3,r));z=mix(z,vec3(.95),step(.0,sin(q.x*14.+t)*.06+.26-q.y)*step(q.y,.4));}else if(k<1.5){z=.5+.5*cos(6.283*(q.x*.6+q.y*.4+t*.12+vec3(0.,.33,.67)));z*=.35+.65*step(.5,fract(q.x*8.+sin(q.y*9.+t*2.)*.3));}else if(k<2.5){float b=h(vec2(floor(q.x*16.),floor(t*5.)));z=mix(vec3(.02,.02,.06),mix(vec3(.1,1.,.8),vec3(1.,.1,.6),q.y),step(q.y,.12+b*.75));}else{float s=smoothstep(.02,.0,abs(fract(length(q-.5)*5.-t*.5)-.5)-.2);z=mix(vec3(.16,.0,.2),vec3(1.,.72,.2),s);}o=z*c*0.+z*(.75+.25*step(.3,fract(u.y*60.)));}
o*=mix(.55,1.35,night);${m}gl_FragColor=vec4(o,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`;
  const geo=g.build(),M1=new T.ShaderMaterial({uniforms:un,blending:T.AdditiveBlending,transparent:true,depthWrite:false,vertexShader:'attribute vec3 lay;varying vec2 u;varying vec3 c,w;varying float m;void main(){u=uv;c=color;m=lay.x;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',vertexColors:true,fragmentShader:fs('o*=exp(-distance(w,cameraPosition)*fogD);')});
  const s1=new T.Mesh(geo,M1);s1.renderOrder=3;s1.frustumCulled=false;scene.add(s1);
  // Spiegelbild: an der Strasse gekippt, nur dort sichtbar, wo der Boden markiert ist; Laenge zieht sich mit der Naesse
  const M2=new T.ShaderMaterial({uniforms:un,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,vertexColors:true,stencilWrite:true,stencilRef:1,stencilFunc:T.EqualStencilFunc,vertexShader:`attribute vec3 lay;uniform float t;varying vec2 u;varying vec3 c,w;varying float m;void main(){u=uv;c=color;m=lay.x;vec3 p=position;p.y=${(2*(CITY_Y+.03)).toFixed(2)}-p.y;w=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_Position.x+=sin(p.y*2.+t)*.002*gl_Position.w;}`,fragmentShader:fs('float dp=max(0.,3.-w.y);o*=wet*.6*exp(-dp*.03)*exp(-distance(w,cameraPosition)*fogD*3.);vec3 hit=mix(cameraPosition,w,clamp((cameraPosition.y-3.03)/max(.01,cameraPosition.y-w.y),0.,1.));o*=.35+.65*smoothstep(.2,.8,h(floor(hit.xz*7.))*.35+.5+.3*sin(hit.x*1.7+sin(hit.z*1.1)*2.));','3.2')});
  const s2=new T.Mesh(geo,M2);s2.renderOrder=1.5;s2.frustumCulled=false;s2.onBeforeRender=()=>{};scene.add(s2);buildSigns.mirror=s2}
// --- Innenraeume: werden gebaut, wenn man in die Naehe kommt
const live=new Map();let inL,roots;export const loot=new Set();
const TILE={bank:'marble',jewel:'marble',clinic:'tiles',barber:'tiles',market:'tiles',gym:'concrete',cardealer:'tiles',pawn:'planks',guns:'planks',police:'tiles'};
export function tickInteriors(p,inside){for(const b of B){const d=Math.max(Math.abs(p.x-b.x)-b.w/2,Math.abs(p.z-b.z)-b.d/2);if(d<26&&!live.has(b)&&p.y<b.y+9){live.set(b,interior(b));break}if(d>36&&live.has(b)){const r=live.get(b);roots.remove(r.m);r.m.geometry.dispose();r.boxes.forEach(removeBox);r.loot.forEach(l=>loot.delete(l));live.delete(b)}}
  if(inside&&inside.type){inL.position.set(inside.x,inside.y+2.9,inside.z);inL.intensity=9}else inL.intensity=0}
export const interiorOf=b=>live.get(b);
export const taken=new Map(); // Beute kommt nach einem Spieltag wieder
function interior(b){const g=new Geo(),R=rng(b.seed+1),boxes=[],lo=[],t=WALLT+.01,w=b.w-2*t,d=b.d-2*t,s=b.side,ty=b.type,c=FLOOR-.2;
  // lokal: Tuer bei +z, Rueckwand bei -z
  const X=x=>b.x+x*s,Z=z=>b.z+z*s;g.push(b.x,b.y+.012,b.z,s>0?0:Math.PI);const dx=b.door*s,hw=w/2,hd=d/2;
  const solid=(x,z,ww,dd,h,y=0)=>{const ax=X(x),az=Z(z);boxes.push(addBox(ax-ww/2,ax+ww/2,b.y+y,b.y+h,az-dd/2,az+dd/2))};
  const fl=L[TILE[ty]||'parquet'],wc=col({bank:'#d9d2c3',jewel:'#23262b',clinic:'#dfe9e8',police:'#b8c2c9',bar:'#5a2e2a',guns:'#6d6a5c',gym:'#3d4247',clothes:'#efe3dc',home:'#ece6db'}[ty]||['#d8cdb8','#b9c4b4','#c9b2a0','#aebbc6','#dcc9a4'][R()*5|0]),wo={c:wc,l:L.plaster,s:3};
  g.quad([-hw,0,hd],[hw,0,hd],[hw,0,-hd],[-hw,0,-hd],{l:fl,s:2.2});g.quad([-hw,c,-hd],[hw,c,-hd],[hw,c,hd],[-hw,c,hd],{c:[.85,.84,.8],l:L.plaster,s:3});
  g.quad([-hw,0,-hd],[hw,0,-hd],[hw,c,-hd],[-hw,c,-hd],wo);g.quad([-hw,0,hd],[-hw,0,-hd],[-hw,c,-hd],[-hw,c,hd],wo);g.quad([hw,0,-hd],[hw,0,hd],[hw,c,hd],[hw,c,-hd],wo);
  {const hs=[[dx-DOOR_W/2,dx+DOOR_W/2,0,DOOR_H],...b.wins.map(v=>{const a=(v[0]-b.x)*s,e=(v[1]-b.x)*s;return[Math.min(a,e),Math.max(a,e),v[2],v[3]]})].sort((p,q)=>p[0]-q[0]);let a=-hw;const q=(l,r,y0,y1)=>r-l>.01&&y1-y0>.01&&g.quad([r,y0,hd],[l,y0,hd],[l,y1,hd],[r,y1,hd],wo);for(const[l,r,l0,h0]of hs){q(a,l,0,c);q(l,r,0,l0);q(l,r,h0,c);a=r}q(a,hw,0,c)}
  for(const[a,e]of[[-hw/2,-hd/2],[hw/2,-hd/2],[-hw/2,hd/2],[hw/2,hd/2]])g.box(a,c-.06,e,1.2,.05,.3,{c:[1,.93,.8],e:2.2});
  // Bausteine
  const wood={l:L.wood,s:1.4},dark={c:[.1,.1,.11],g:.35},steel={l:L.metal,s:1,c:[.7,.72,.75],g:.35};
  const F={
    table(x,z,r=.5){g.tube([[x,.72,z,r],[x,.76,z,r]],{...wood,m:16});g.tube([[x,0,z,r*.6],[x,.03,z,r*.6],[x,.05,z,.04],[x,.72,z,.04]],{...dark,m:10});solid(x,z,r*1.5,r*1.5,.77)},
    chair(x,z,r){g.push(x,0,z,r);g.box(0,.44,0,.42,.05,.42,wood);g.box(0,.55,-.2,.42,.42,.04,wood);for(const a of[-.18,.18])for(const e of[-.18,.18])g.box(a,0,e,.04,.44,.04,wood);g.pop()},
    counter(x,z,ww,o={}){g.box(x,0,z,ww,1,.6,o.o||wood);g.box(x,1,z,ww+.1,.05,.72,{l:L.marble,s:1.5,c:o.top||[.8,.8,.8]});solid(x,z,ww,.7,1.05)},
    shelf(x,z,ww,r,kind){g.push(x,0,z,r);const cs=['#b8412f','#2f6fa3','#d9a43a','#4c8a52','#e6dfd0','#7a4b8f'].map(col);g.box(0,0,-.2,ww,2,.04,wood);for(let k=0;k<4;k++){g.box(0,.12+k*.5,0,ww,.035,.42,wood);for(let q=-ww/2+.12;q<ww/2-.08;q+=.13+R()*.1)if(R()<.88){const h=.13+R()*.2;kind==='bottle'?g.tube([[q,.155+k*.5,0,.04],[q,.155+k*.5+.18,0,.04],[q,.155+k*.5+.24,0,.015],[q,.155+k*.5+.31,0,.015]],{c:[col('#3b7a3f'),col('#9a5a1e'),col('#c9d8d8')][R()*3|0],g:.85,m:6}):g.box(q,.155+k*.5,.03,.1,h,.2+R()*.1,{c:cs[R()*6|0]})}}g.pop();const a=Math.abs(Math.sin(r))>.5;solid(x,z,a?.46:ww,a?ww:.46,2)},
    sofa(x,z,r,cc='#4a5a63'){const o={c:col(cc),l:L.fabric,s:1};g.push(x,0,z,r);g.box(0,.12,0,2,.3,.85,o);g.box(0,.42,-.33,2,.45,.2,o);for(const a of[-.92,.92])g.box(a,.12,0,.2,.5,.85,o);for(const a of[-.42,.42])g.box(a,.42,.06,.8,.12,.62,o);g.pop();const a=Math.abs(Math.sin(r))>.5;solid(x,z,a?.9:2,a?2:.9,.5)},
    bed(x,z){g.box(x,.1,z,1.6,.25,2.1,wood);g.box(x,.35,z,1.55,.22,2,{c:[.9,.9,.88],l:L.fabric});g.box(x,.5,z+.3,1.62,.1,1.4,{c:col('#7c3b34'),l:L.fabric});for(const a of[-.38,.38])g.box(x+a,.57,z-.75,.6,.12,.36,{c:[.95,.95,.93],l:L.fabric});g.box(x,.1,z-1.05,1.7,1,.07,wood);solid(x,z,1.6,2.1,.55)},
    kitchen(x,z,ww){F.counter(x,z,ww);g.box(x-ww/2+.4,0,z-.02,.65,1.95,.62,steel);solid(x-ww/2+.4,z,.65,.65,1.95);g.box(x+.3,1.55,z-.12,ww-1.4,.65,.32,wood)},
    tv(x,z,r){g.push(x,0,z,r);g.box(0,0,0,1.7,.45,.4,wood);g.box(0,.55,0,1.5,.86,.05,dark);g.quad([-.71,.59,.03],[.71,.59,.03],[.71,1.37,.03],[-.71,1.37,.03],{c:[.12,.3,.5],e:1.9});g.pop()},
    desk(x,z,r){g.push(x,0,z,r);g.box(0,.7,0,1.5,.05,.75,wood);for(const a of[-.7,.7])g.box(a,0,0,.05,.7,.7,dark);g.box(0,.76,-.12,.62,.38,.04,dark);g.quad([-.28,.8,-.09],[.28,.8,-.09],[.28,1.1,-.09],[-.28,1.1,-.09],{c:[.2,.45,.65],e:1.8});g.box(0,.75,.16,.42,.02,.14,dark);g.pop();solid(x,z,1.5,1.5,.76);F.chair(x+Math.sin(r)*.75,z+Math.cos(r)*.75,r+Math.PI)},
    plant(x,z){g.tube([[x,0,z,.2],[x,.4,z,.26]],{c:col('#a75d3c'),m:10});for(let i=0;i<9;i++){const a=i*2.4,q=.5+R()*.4;g.quad([x,.4,z],[x+Math.cos(a)*q-.08,.9+R()*.5,z+Math.sin(a)*q],[x+Math.cos(a)*q*1.3,.8+R()*.5,z+Math.sin(a)*q*1.3],[x+Math.cos(a)*q+.08,.85+R()*.4,z+Math.sin(a)*q],{c:[.12,.34,.12]})}},
    rug(x,z,a,e){g.box(x,.004,z,a,.012,e,{c:col(['#7c3b34','#38566a','#8a6a3a'][R()*3|0]),l:L.fabric,s:1})},
    art(x){g.box(x,1.35,-hd+.03,1.1,.8,.05,dark);g.box(x,1.41,-hd+.06,.98,.68,.02,{c:[R(),R()*.7,R()*.6]});},
    safe(x,z){g.box(x,0,z,.8,1.1,.7,steel);g.tube([[x,.55,z+.36,.001],[x,.56,z+.36,.12]],{m:10,...dark});solid(x,z,.8,.7,1.1)}};
  const L_=(x,z,y,name,cash,o={})=>{const id=b.id+':'+lo.length;const l={id,b,pos:V3(X(x),b.y+y,Z(z)),name,cash,...o};lo.push(l);loot.add(l)};
  let clerk=null;const back=-hd+.35,cz=-hd+1.9;
  if(['market','cafe','bar','pawn','guns','jewel','clothes','barber','bank','clinic','police','cardealer','gym'].includes(ty)){clerk={x:X(0),z:Z(-hd+1.1),r:s>0?0:Math.PI};
    F.counter(0,cz,Math.min(w-3.2,ty==='bank'?9:5),ty==='jewel'||ty==='bank'?{o:{l:L.marble,s:2}}:{});g.box(1.2,1.05,cz,.42,.3,.36,dark);L_(1.2,cz,1.2,'Kasse',ty==='jewel'?900:ty==='bank'?1200:180+R()*160|0,{crime:true})}
  if(ty==='flat'||ty==='home'){const m=ty==='home';F.kitchen(-hw+2,back,3.4);F.bed(hw-1.3,-hd+1.3);F.sofa(-hw+1.9,1.2,0,m?'#2f5d62':undefined);F.tv(-hw+1.9,hd-1,Math.PI);F.rug(-hw+1.9,.2+1.6,2.6,1.8);F.table(hw-1.8,hd-2.6);F.chair(hw-1.8,hd-3.3,0);F.chair(hw-2.5,hd-2.6,Math.PI/2);F.plant(hw-.5,.4);F.art(0);g.box(hw-3,0,back,1.3,2,.6,wood);solid(hw-3,back,1.3,.6,2);
    if(!m){L_(hw-3,back+.35,1.2,'Schrank',30+R()*90|0,{crime:true});L_(-hw+2.2,back+.3,1.1,'Küchenschublade',10+R()*40|0,{crime:true});if(R()<.35)L_(hw-1.3,-hd+2.4,.6,'Schmuck unter der Matratze',220,{crime:true})}else{b.bed=V3(X(hw-1.3),b.y+.6,Z(-hd+1.8));b.ward=V3(X(hw-3),b.y+1.2,Z(back+.35));F.safe(0,back);b.safe=V3(X(0),b.y+.8,Z(back+.4))}}
  else if(ty==='office'){for(let a=-hw+1.6;a<hw-1.2;a+=2.8)for(let e=-hd+2;e<hd-3;e+=3)F.desk(a,e,0);F.plant(-hw+.5,hd-.5);F.art(1);F.safe(hw-.6,back);L_(hw-.6,back+.4,.8,'Bürosafe',260+R()*300|0,{crime:true,time:4})}
  else if(ty==='market'){F.shelf(0,-hd+.3,Math.min(w-3,6),0);for(let a=-hw+1.5;a<hw-1;a+=2.1)if(Math.abs(a-dx)>1.5)F.shelf(a,1,3.4,Math.PI/2);b.food=true;L_(-1,cz,1.2,'Snacks',0,{food:1,price:12})}
  else if(ty==='bar'||ty==='cafe'){F.shelf(0,-hd+.3,Math.min(w-3,5),0,'bottle');for(let a=-hw+1.3;a<hw-1;a+=2.4)for(let e=0;e<hd-1.4;e+=2.5)if(Math.abs(a-dx)>1.4){F.table(a,e,.42);F.chair(a-.65,e,Math.PI/2);F.chair(a+.65,e,-Math.PI/2)}if(ty==='bar'){g.box(-hw+.06,2.3,0,.06,.1,d*.8,{c:[1,.15,.45],e:2.6});g.box(hw-.06,2.3,0,.06,.1,d*.8,{c:[.1,.8,1],e:2.6})}L_(-1,cz,1.2,ty==='bar'?'Limonade':'Kaffee und Kuchen',0,{food:1,price:9})}
  else if(ty==='bank'){for(const a of[-3,3])g.tube([[a,0,1.5,.35],[a,c,1.5,.3]],{l:L.marble,m:14}),solid(a,1.5,.6,.6,c);g.box(hw-1.4,0,back-.1,2.3,2.5,.3,steel);g.tube([[hw-1.4,1.25,back+.06,.001],[hw-1.4,1.251,back+.06,.001]],{...dark});solid(hw-1.4,back-.1,2.3,.4,2.5);L_(hw-1.4,back+.15,1.2,'Tresor',14000,{crime:true,time:14,vault:true});F.plant(-hw+.6,hd-.6);F.sofa(-hw+1.3,2.6,0,'#6a2f2a')}
  else if(ty==='jewel'){for(const a of[-hw+1.3,hw-1.3])for(let e=-1.5;e<hd-1.5;e+=2){g.box(a,0,e,.8,.85,1.4,{l:L.marble,s:1.5});g.box(a,.85,e,.76,.22,1.36,{c:[.35,.45,.5],g:1});for(let k=0;k<5;k++)g.ball(a,.9,e-.5+k*.25,.035,.025,.035,{c:k%2?[1,.75,.2]:[.6,.9,1],g:1,h:3,m:6});solid(a,e,.8,1.4,1.07);L_(a,e,1.1,'Vitrine',700+R()*600|0,{crime:true,time:1.5})}}
  else if(ty==='guns'){b.wall=true;g.box(0,.9,-hd+.05,Math.min(w-2,7),1.7,.06,wood);b.rack=V3(X(0),b.y+1.6,Z(-hd+.2));F.shelf(-hw+.35,1,3.5,Math.PI/2)}
  else if(ty==='clothes'){const cs=['#d9553f','#2d6d8c','#e9e2d3','#1f2326','#7f9a63','#c98bb0'].map(col);for(const a of[-hw+1.6,hw-1.6])for(let e=-1;e<hd-1.3;e+=2.2){g.box(a,1.45,e,1.7,.04,.04,steel);for(const q of[-.82,.82])g.box(a+q,0,e,.04,1.45,.04,steel);for(let k=0;k<10;k++)g.box(a-.7+k*.155,.65,e,.05,.78,.42,{c:cs[R()*6|0],l:L.fabric});solid(a,e,1.7,.45,1.5)}g.box(-2.4,.2,-hd+.05,1.1,2,.05,{c:[.7,.75,.78],g:1});b.mirror=V3(X(-2.4),b.y+1.2,Z(-hd+.4))}
  else if(ty==='barber'){for(let a=-hw+1.2;a<hw-1;a+=2)if(Math.abs(a-dx)>1.3){g.tube([[a,0,.8,.3],[a,.06,.8,.3],[a,.08,.8,.06],[a,.45,.8,.06]],{...steel,m:12});g.box(a,.45,.8,.6,.12,.6,{c:col('#8c2f2a'),l:L.fabric});g.box(a,.57,1.08,.55,.65,.12,{c:col('#8c2f2a'),l:L.fabric});solid(a,.8,.6,.6,.6)}g.box(-2.2,.9,-hd+.05,1.1,1.2,.05,{c:[.7,.75,.78],g:1});b.mirror=V3(X(-2.2),b.y+1.2,Z(-hd+.4))}
  else if(ty==='gym'){for(let a=-hw+1.4;a<hw-1.2;a+=2.4)for(let e=0;e<hd-2;e+=2.8){g.box(a,.35,e,.4,.1,1.4,{c:[.08,.08,.08],l:L.fabric});g.box(a,0,e,.1,.35,1,steel);g.box(a,1,e-.55,1.7,.035,.035,steel);for(const q of[-.7,.7])g.push(a+q,1.02,e-.55,0,0,Math.PI/2).tube([[0,-.05,0,.2],[0,.05,0,.2]],{...dark,m:14}).pop();solid(a,e,.5,1.4,.5)}}
  else if(ty==='clinic'){for(const a of[-hw+1.3,hw-1.3])F.bed(a,1.5);F.shelf(0,-hd+.3,4,0)}
  else if(ty==='police'){for(let k=0;k<12;k++)g.box(hw-2.6,0,-hd+.1+k*.24,.04,c,.04,dark);solid(hw-2.6,-hd+1.5,.1,2.9,c);F.desk(-hw+1.6,1,0);F.shelf(-1.5,-hd+.3,2.4,0)}
  else if(ty==='cardealer'){b.show=V3(X(-hw+3.2),b.y,Z(2.2));F.plant(hw-.6,hd-.6);F.sofa(hw-1.4,1.5,-Math.PI/2)}
  else if(ty==='pawn'){F.shelf(0,-hd+.3,4,0);F.shelf(-hw+.35,1,3.2,Math.PI/2);F.tv(hw-1.2,1,-Math.PI/2)}
  const m=new T.Mesh(g.build(),cityMat.world);m.receiveShadow=true;m.castShadow=false;roots.add(m);return{m,boxes,loot:lo,clerk,b};
}
