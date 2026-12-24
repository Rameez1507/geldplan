// Materialien: vorberechnetes Licht in drei Kanaelen (Mond, Lampen, Feuer), je Raum schaltbar, dazu Koernung
import {T,G,V3,clamp} from './core.js';
import {A} from './assets.js';
export const NR=24;
export const U={
  uRL:{value:Array.from({length:NR},()=>new T.Vector2(0,1))},
  uMoon:{value:new T.Color(.42,.6,1)},uLamp:{value:new T.Color(1,.62,.27)},uFire:{value:new T.Color(1,.42,.12)},uGain:{value:1.55},
  uPP:{value:[new T.Vector4(0,-99,0,1),new T.Vector4(0,-99,0,1),new T.Vector4(0,-99,0,1)]},uPC:{value:[V3(),V3(),V3()]},
  uT:{value:0},uGrain:{value:.05},uSat:{value:.72},uLev:{value:64},uPx:{value:2},tMC:{value:null},tMN:{value:null},tLM:{value:null},uScale:{value:1.6},uRed:{value:0},uBase:{value:new T.Color(.03,.035,.045)},uBri:{value:.83},
};
export const SCALE=[.42,.4,.5,.5,.45,.45,.45,.42,.4,.3,.35,.6];
const VDEC=`
varying vec3 vWP;varying vec3 vAmb;uniform vec2 uRL[${NR}];uniform vec3 uMoon,uLamp,uFire;uniform float uScale,uGain;
#if defined(K_SHELL)
attribute vec4 mr;attribute vec2 uv1;varying vec2 vTU,vLU,vRL;flat varying float vLay;
#elif defined(K_PROP)
attribute vec4 rm;attribute vec4 vl;attribute float aRoom;varying vec2 vRM;
#elif defined(K_DYN)
attribute vec4 rm;attribute vec3 aAmb;varying vec2 vRM;
#elif defined(K_SKIN)
uniform vec3 uAmb;
#endif
`;
const VMAIN=`#include <project_vertex>
vec4 wp4=vec4(transformed,1.);
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;
#endif
vWP=(modelMatrix*wp4).xyz;
#if defined(K_SHELL)
vTU=uv;vLU=uv1;vLay=floor(mr.x+.5);vRL=uRL[int(mr.y+.5)];vAmb=vec3(0.);
#elif defined(K_PROP)
{vec3 c=vl.rgb*vl.rgb*uScale;vec2 r=uRL[int(aRoom+.5)];vAmb=(uMoon*c.r+uLamp*r.x*c.g+uFire*r.y*c.b)*uGain;vRM=rm.xy;}
#elif defined(K_DYN)
vAmb=aAmb;vRM=rm.xy;
#elif defined(K_SKIN)
vAmb=uAmb;
#endif
`;
const FDEC=`
varying vec3 vWP;varying vec3 vAmb;uniform vec4 uPP[3];uniform vec3 uPC[3];uniform vec3 uMoon,uLamp,uFire;uniform vec3 uBase;uniform float uBri,uT,uGrain,uSat,uLev,uPx,uScale,uGain,uRed;
#if defined(K_SHELL)
varying vec2 vTU,vLU,vRL;flat varying float vLay;uniform mediump sampler2DArray tMC,tMN;uniform sampler2D tLM;
const float SC[12]=float[12](${SCALE.map(x=>x.toFixed(2)).join(',')});
const float RG[12]=float[12](.8,.93,.9,.9,.85,.5,.62,.8,.95,.8,.8,.7);
#elif defined(K_PROP)||defined(K_DYN)
varying vec2 vRM;
#endif
mat3 tbnD(vec3 p,vec3 n,vec2 uv){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 q=cross(b,n),r=cross(n,a);vec3 tt=q*s.x+r*t.x,bb=q*s.y+r*t.y;float d=max(dot(tt,tt),dot(bb,bb));float k=d==0.?0.:inversesqrt(d);return mat3(tt*k,bb*k,n);}
`;
const LIGHT=`#include <lights_fragment_maps>
{
#if defined(K_SHELL)
vec3 lm=texture2D(tLM,vLU).rgb;lm*=lm*uScale;irradiance+=PI*(uGain*(uMoon*lm.r+uLamp*vRL.x*lm.g+uFire*vRL.y*lm.b));
#else
irradiance+=PI*vAmb;
#endif
vec3 wn=inverseTransformDirection(normal,viewMatrix);irradiance+=PI*uBase*(.85+.3*wn.y+.2*wn.x+.1*wn.z);
for(int i=0;i<3;i++){vec3 d=uPP[i].xyz-vWP;float q=max(0.,1.-dot(d,d)/(uPP[i].w*uPP[i].w));irradiance+=PI*uPC[i]*q*q*(.4+.6*max(0.,dot(wn,normalize(d))));}
}`;
const POST=`{
vec3 c=pow(max(gl_FragColor.rgb,0.),vec3(uBri));float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,uSat);c=mix(c,vec3(l*1.25,l*.3,l*.25),uRed);
vec2 p=floor(gl_FragCoord.xy/uPx);float n=fract(sin(dot(p+mod(uT*61.,97.),vec2(12.9898,78.233)))*43758.5453);
vec2 b=mod(gl_FragCoord.xy,2.);float by=(b.x==b.y?(b.x<.5?.0:.5):(b.x<.5?.75:.25));
c+=(n-.5)*uGrain*(.25+sqrt(max(l,0.))*1.6);c=floor(max(c,0.)*uLev+by)/uLev;gl_FragColor.rgb=c;}
`;
export function patch(m,kind,extra={}){
  m.defines={...(m.defines||{}),['K_'+kind]:1};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U,extra);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDEC).replace('#include <project_vertex>',VMAIN);
    let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+FDEC).replace('#include <lights_fragment_maps>',LIGHT).replace('#include <dithering_fragment>',POST);
    if(kind==='SHELL')f=f.replace('#include <map_fragment>','int L=int(vLay+.5);vec3 tuv=vec3(vTU*SC[L],vLay);diffuseColor*=texture(tMC,tuv);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=RG[L]*(.8+.4*(1.-diffuseColor.r));')
      .replace('#include <normal_fragment_maps>','{vec3 nn=texture(tMN,tuv).xyz*2.-1.;nn.xy*=1.15;normal=normalize(tbnD(-vViewPosition,normal,vTU)*nn);}');
    if(kind==='PROP'||kind==='DYN')f=f.replace('#include <roughnessmap_fragment>','float roughnessFactor=max(.25,vRM.x);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vRM.y*.55;');
    s.fragmentShader=f;
  };
  m.customProgramCacheKey=()=>kind;return m;
}
export const M={};
export function initMats(){
  U.tMC.value=A.tex.mc;U.tMN.value=A.tex.mn;U.tLM.value=A.tex.light;U.uScale.value=A.extra.scale;
  M.shell=patch(new T.MeshStandardMaterial({metalness:0}),'SHELL');
  const p={map:A.tex.pc,normalMap:A.tex.pn,side:T.DoubleSide,shadowSide:T.DoubleSide};
  M.prop=patch(new T.MeshStandardMaterial(p),'PROP');M.dyn=patch(new T.MeshStandardMaterial(p),'DYN');
}
// --- Umgebungslicht fuer Bewegliches
const RI=()=>A.level.roomIndex;
export const roomId=r=>RI().indexOf(r);
export function ambOf(room,out=new T.Color(),y=0){
  const a=A.extra.ambient[room]||[.05,0,0],L=U.uRL.value[roomId(room)]||{x:0,y:1},m=U.uMoon.value,l=U.uLamp.value,f=U.uFire.value,g=U.uGain.value;
  return out.setRGB((m.r*a[0]+l.r*a[1]*L.x+f.r*a[2]*L.y)*g,(m.g*a[0]+l.g*a[1]*L.x+f.g*a[2]*L.y)*g,(m.b*a[0]+l.b*a[1]*L.x+f.b*a[2]*L.y)*g);
}
const tc=new T.Color();const DY=new Set();
/** Bewegliches Einzelstueck aus dem Requisiten-Atlas */
export function dynMesh(name,room,mat=M.dyn){
  const s=typeof name==='string'?A.geo['i_'+name]:name;if(!s)throw Error('Modell fehlt: '+name);
  const g=new T.BufferGeometry();for(const k in s.attributes)g.setAttribute(k,s.attributes[k]);g.setIndex(s.index);g.boundingSphere=s.boundingSphere;g.boundingBox=s.boundingBox;
  const a=new T.InstancedBufferAttribute(new Float32Array(3),3);a.setUsage(T.DynamicDrawUsage);g.setAttribute('aAmb',a);
  const m=new T.Mesh(g,mat);m.userData.room=room;m.userData.amb=a;m.castShadow=true;m.receiveShadow=true;DY.add(m);return m;
}
export const dropDyn=m=>{DY.delete(m);m.removeFromParent()};
export function tickAmb(){
  for(const m of DY){if(!m.visible||!m.parent)continue;ambOf(m.userData.room,tc);const k=m.userData.bright||1,a=m.userData.amb,x=a.array;if(Math.abs(x[0]-tc.r*k)+Math.abs(x[2]-tc.b*k)>.0004){x[0]=tc.r*k;x[1]=tc.g*k;x[2]=tc.b*k;a.needsUpdate=true}}
}
/** Kasten aus Wandmaterial fuer nachtraegliche Bauteile. b: [cx,cy,cz,w,h,d,layer,(rotZ),(rotY)] */
export function boxes(list){
  const P=[],N=[],UV=[],MR=[],I=[],LU=[];const e=new T.Euler(),m=new T.Matrix4(),v=V3();
  for(const[cx,cy,cz,w,h,d,lay,rz=0,ry=0,rx=0,dk=0,ir=0]of list){
    const g=new T.BoxGeometry(w,h,d),p=g.attributes.position,n=g.attributes.normal,b=P.length/3;m.makeRotationFromEuler(e.set(rx,ry,rz));
    for(let i=0;i<24;i++){v.fromBufferAttribute(n,i);const ax=Math.abs(v.x)>.5?0:Math.abs(v.y)>.5?1:2;v.applyMatrix4(m);N.push(v.x,v.y,v.z);v.fromBufferAttribute(p,i);const u=ax===0?[v.z,v.y]:ax===1?[v.x,v.z]:[v.x,v.y];if((w<h&&ax!==1)!==(lay===6&&ax!==1)&&!(ax===0&&d>h&&d>w&&lay===6))u.reverse();UV.push(u[0]+cx*.7,u[1]+cy*.7+cz);v.applyMatrix4(m);P.push(v.x+cx,v.y+cy,v.z+cz);MR.push(lay,0,dk*255,ir*255);LU.push(0,0)}
    for(const k of g.index.array)I.push(k+b);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('uv1',new T.Float32BufferAttribute(LU,2));g.setAttribute('mr',new T.Uint8BufferAttribute(MR,4));g.setIndex(I);g.computeBoundingSphere();return g;
}
// Kaesten: Abdunkeln (mr.z) und Eisen/Rost (mr.w)
function boxTint(m){const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.vertexShader=s.vertexShader.replace('varying vec2 vTU,','varying vec2 vTi;varying vec2 vTU,').replace('vTU=uv;','vTU=uv;vTi=mr.zw/255.;');
  s.fragmentShader=s.fragmentShader.replace('varying vec2 vTU,','varying vec2 vTi;varying vec2 vTU,').replace('diffuseColor*=texture(tMC,tuv);','{vec4 q=texture(tMC,tuv);float l=dot(q.rgb,vec3(.33));q.rgb=mix(q.rgb*(1.-vTi.x),mix(vec3(.035,.032,.03),vec3(.16,.06,.025),smoothstep(.08,.3,l)),vTi.y);diffuseColor*=q;}')}}
/** Beliebige Geometrie mit Textur, Grundlicht nach Raum */
export function litMesh(geo,par,room,k=1){const u={value:new T.Color()},m=patch(new T.MeshStandardMaterial(par),'SKIN',{uAmb:u});const o=new T.Mesh(geo,m);o.receiveShadow=true;o.userData.room=room;skins.add({m:o,u,k});return o}
let mBox;const skins=new Set();
/** Material fuer Kaesten: Wandtextur, aber Umgebungslicht je Objekt */
export function boxMesh(list,room){
  const u={value:new T.Color()};const m=new T.MeshStandardMaterial({metalness:0});patch(m,'SHELL',{uAmbB:u});
  const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.fragmentShader=s.fragmentShader.replace('uniform sampler2D tLM;','uniform sampler2D tLM;uniform vec3 uAmbB;').replace(/vec3 lm=texture2D[^\n]*/,'irradiance+=PI*uAmbB;')};m.customProgramCacheKey=()=>'BOX';boxTint(m);
  const me=new T.Mesh(boxes(list),m);me.castShadow=me.receiveShadow=true;me.userData.room=room;skins.add({m:me,u,k:1});return me;
}
/** glTF-Figur: Materialien anpassen, Licht je Figur */
export function skinned(root,room,o={}){
  const u={value:new T.Color()};
  root.traverse(x=>{if(x.isMesh){
    const s=x.material,m=new T.MeshStandardMaterial({map:s.map||null,normalMap:s.normalMap||null,color:s.color,roughness:o.rough??Math.max(.45,s.roughness??.8),metalness:0,side:s.side,alphaTest:s.transparent||s.alphaTest?.5:0,emissive:s.emissive&&!o.noemit?s.emissive:0,emissiveMap:o.noemit?null:s.emissiveMap||null,emissiveIntensity:s.emissiveIntensity??1});
    m.name=s.name;if(o.tint)m.color.multiply(new T.Color(o.tint));if(m.map)m.map.anisotropy=2;patch(m,'SKIN',{uAmb:u});x.material=m;x.castShadow=o.shadow??true;x.receiveShadow=true;x.frustumCulled=false;
  }});
  root.userData.room=room;const e={m:root,u,k:o.bright||1};skins.add(e);root.userData.lit=e;return root;
}
export const tickSkins=()=>{for(const e of skins)if(e.m.visible)ambOf(e.m.userData.room,e.u.value).multiplyScalar(e.k)};
// --- Zusatzlichter ohne Schatten (0: Rueckstrahlung der Taschenlampe, 1: Fackel/Schaedel/Streichholz, 2: Blitz/Effekt)
export function point(i,p,r,c,k){if(p)U.uPP.value[i].set(p.x,p.y,p.z,r);U.uPC.value[i].set(c.r*k,c.g*k,c.b*k)}
export const canvasTex=(w,h,f,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
let glow;export const glowTex=()=>glow||=canvasTex(64,64,(x)=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)});
export function glowSprite(col,size,op=1){const s=new T.Sprite(new T.SpriteMaterial({map:glowTex(),color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(size);return s}
