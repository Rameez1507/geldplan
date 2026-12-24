// Ihr Gesicht: blutunterlaufene Augen, Blut um Mund und an den Haenden, eingefallene Hoehlen
import {T,V3} from './core.js';
import {canvasTex,glowSprite} from './gfx.js';
export const EYE={x:{value:0},y:{value:0},k:{value:1}};
const EC=[[.0358,1.8655,.0888],[-.0325,1.8655,.0888]];
let eyeT,eyeE;
function eyeTex(){
  const R=(a,b)=>a+Math.random()*(b-a);
  eyeT=canvasTex(512,512,x=>{let g=x.createRadialGradient(256,256,40,256,256,256);g.addColorStop(0,'#c9a878');g.addColorStop(.45,'#b07a52');g.addColorStop(.75,'#7a1c12');g.addColorStop(1,'#2a0503');x.fillStyle=g;x.fillRect(0,0,512,512);
    // geplatzte Adern
    x.lineCap='round';const br=(X,Y,a,l,w)=>{for(let i=0;i<l;i++){x.strokeStyle=`rgba(${R(110,150)|0},${R(0,12)|0},8,.9)`;x.lineWidth=Math.max(.7,w*(1-i/l));x.beginPath();x.moveTo(X,Y);a+=R(-.42,.42);X+=Math.cos(a)*8;Y+=Math.sin(a)*8;x.lineTo(X,Y);x.stroke();if(Math.random()<.2&&w>1)br(X,Y,a+R(-1,1),l*.5|0,w*.6)}};
    for(let i=0;i<30;i++){const a=i/30*6.283+R(-.1,.1);br(256+Math.cos(a)*250,256+Math.sin(a)*250,a+Math.PI+R(-.3,.3),R(9,19)|0,R(2,5))}
    for(let i=0;i<5;i++){const a=R(0,6.3),d=R(120,200);g=x.createRadialGradient(256+Math.cos(a)*d,256+Math.sin(a)*d,2,256+Math.cos(a)*d,256+Math.sin(a)*d,R(30,60));g.addColorStop(0,'rgba(110,4,2,.85)');g.addColorStop(1,'rgba(110,4,2,0)');x.fillStyle=g;x.fillRect(0,0,512,512)}
    iris(x,false)});
  eyeE=canvasTex(512,512,x=>{x.fillStyle='#050000';x.fillRect(0,0,512,512);iris(x,true)});
}
function iris(x,em){const r=98;let g=x.createRadialGradient(256,256,14,256,256,r);if(em){g.addColorStop(0,'#000');g.addColorStop(.3,'#ff5a14');g.addColorStop(.62,'#d01404');g.addColorStop(.92,'#5a0301');g.addColorStop(1,'rgba(20,0,0,0)')}else{g.addColorStop(0,'#100');g.addColorStop(.35,'#d8420e');g.addColorStop(.75,'#8a0d04');g.addColorStop(1,'#160101')}
  x.fillStyle=g;x.beginPath();x.arc(256,256,r,0,7);x.fill();for(let i=0;i<110;i++){const a=Math.random()*6.283,b=30+Math.random()*20,c=60+Math.random()*34;x.strokeStyle=Math.random()<.5?'rgba(20,0,0,.5)':'rgba(255,150,40,.3)';x.lineWidth=1+Math.random()*2;x.beginPath();x.moveTo(256+Math.cos(a)*b,256+Math.sin(a)*b);x.lineTo(256+Math.cos(a)*c,256+Math.sin(a)*c);x.stroke()}
  x.fillStyle='#000';x.beginPath();x.ellipse(256,256,17,52,0,0,7);x.fill()} // geschlitzt wie bei einem Tier
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
/** Einmal am Original: Augen-UV und Blutgewichte je Ecke */
export function gorePrep(root){
  eyeTex();
  root.traverse(m=>{if(!m.isMesh)return;const n=m.material.name,p=m.geometry.attributes.position,N=p.count;
    if(n==='eye'){const uv=new Float32Array(N*2);for(let i=0;i<N;i++){const c=EC[p.getX(i)>0?0:1],x=p.getX(i)-c[0],y=p.getY(i)-c[1],z=p.getZ(i)-c[2],h=Math.hypot(x,y)||1e-6,t=Math.atan2(h,z)/2.6;uv[i*2]=.5+x/h*t;uv[i*2+1]=.5+y/h*t}
      m.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));Object.assign(m.material,{map:eyeT,emissiveMap:eyeE,emissive:new T.Color(1,1,1),emissiveIntensity:.8,color:new T.Color(1,1,1),roughness:.12});m.material.needsUpdate=true;return}
    const a=new Float32Array(N*2);
    for(let i=0;i<N;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let b=0,d=0;
      if(n==='skinhead'){const mo=Math.hypot(x*.85,(y-1.775)*1.1);b=(1-ss(.012,.04,mo))*ss(.05,.09,z)*.78;
        b=Math.max(b,(1-ss(.004,.03,Math.abs(x-Math.sin(y*90)*.006)))*ss(.04,.08,z)*ss(1.69,1.73,y)*(1-ss(1.765,1.79,y))*.8); // Kinn
        for(const c of EC){const u=x-c[0],v=y-c[1];const e=Math.hypot(u,v*1.15);d=Math.max(d,(1-ss(.011,.036,e))*ss(.05,.075,z));if(z>.07&&v<0&&v>-.075)b=Math.max(b,(1-ss(.002,.0075,Math.abs(u-Math.sin(v*70)*.003)))*(.74+v*4.5))} // blutige Traenen
        d=Math.max(d,(1-ss(.01,.03,Math.abs(y-1.815)))*ss(.022,.045,Math.abs(x))*(1-ss(.055,.075,Math.abs(x)))*.55*ss(.03,.07,z))}
      else if(n==='skinbody'){const h=ss(.56,.74,Math.abs(x));b=h*.9;d=ss(.7,.79,Math.abs(x))*.6}
      else if(n==='teeth'){b=.55;d=.1}
      a[i*2]=b;a[i*2+1]=d}
    m.geometry.setAttribute('aBl',new T.BufferAttribute(a,2))});
}
/** Nach skinned(): Blut in den Schattierer einsetzen */
export function goreMat(root){root.traverse(m=>{if(!m.isMesh)return;const t=m.material,o=t.onBeforeCompile;
  if(t.name==='eye'){t.onBeforeCompile=s=>{o(s);s.uniforms.eX=EYE.x;s.uniforms.eY=EYE.y;s.uniforms.eK=EYE.k;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float eX,eY,eK;').replace('#include <map_fragment>','vec2 euv=clamp(vMapUv-vec2(eX,eY)*.5,.02,.98);diffuseColor*=texture2D(map,euv);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=texture2D(emissiveMap,euv).rgb*min(eK,1.3);').replace('#include <opaque_fragment>','{vec3 ec=texture2D(map,euv).rgb;outgoingLight=min(outgoingLight,ec*1.1+totalEmissiveRadiance*.8);}\n#include <opaque_fragment>')};t.customProgramCacheKey=()=>'EYE';return}
  if(!m.geometry.attributes.aBl||!/skin|teeth/.test(t.name))return;
  t.onBeforeCompile=s=>{o(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aBl;varying vec2 vBl;varying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvBl=aBl;vRP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vBl;varying vec3 vRP;float gB;float gh(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}')
    .replace('#include <map_fragment>','#include <map_fragment>\n{float n=gn(vRP*vec3(210.,70.,210.))*.6+gn(vRP*420.)*.4;gB=smoothstep(.42,.6,vBl.x+(n-.5)*.75);diffuseColor.rgb*=1.-.88*vBl.y;diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.86,.82,.80),mix(vec3(.055,.003,.002),vec3(.012,.0006,.0005),n),gB*.9);}')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.22,gB);')};
  const k='GORE'+(t.map?1:0);t.customProgramCacheKey=()=>k})}
/** Schwacher Augenschein: im Dunkeln sieht man zuerst nur die Augen */
export function eyeGlow(root,Y){const E=[];for(const[k,s]of[['LEye',1],['HeadREye',-1]]){const b=Y.bones?.[k];if(!b)continue;const g=glowSprite(0xff2408,.06,.22);root.updateMatrixWorld(true);const w=new T.Vector3();b.getWorldScale(w);g.scale.setScalar(.075/w.x);g.userData.s=.075/w.x;b.add(g);const c=b.getWorldPosition(V3());c.z+=.034;g.position.copy(b.worldToLocal(root.localToWorld(root.worldToLocal(c))));E.push(g)}Y.eg=E}
