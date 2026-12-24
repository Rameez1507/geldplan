// Menschen: Figuren aus der Microsoft-Rocketbox-Bibliothek (MIT) mit aufgenommenen Bewegungen.
// Jede Person hat ein eigenes Skelett; alle Knochen liegen in einer gemeinsamen Textur, gleiche Figuren teilen sich einen Zeichenaufruf.
import {T,G,V3,clamp,lerp,damp,angDiff,rnd,pick,rng} from './core.js';
import {U,LAMP,LAMPU,HH,LAYERS as L} from './gfx.js';
import {floorAt} from './map.js';
import {KTX2Loader} from '../vendor/addons/loaders/KTX2Loader.js';
const ROWS=56,BMAX=82,TW=BMAX*3;const data=new Float32Array(TW*ROWS*4),tex=new T.DataTexture(data,TW,ROWS,T.RGBAFormat,T.FloatType);tex.needsUpdate=true;
/** Besetzung. f: Frau, c: Rollen (s Strasse, b Buero, k Laden, p Polizei, g Gegner, l Lehrkraft, h Handwerk), hair: Haarschwung, cloth: Stoffschwung ab Hoehe */
export const CAST=[
  {id:'male-adult-07',c:'',hair:.3},{id:'female-adult-06',f:1,c:'',hair:0,cloth:.62,veil:1},
  {id:'business-male-01',c:'sb',hair:.3},{id:'business-male-02',c:'sbl',hair:.3},{id:'business-male-06',c:'sbk',hair:.3},{id:'business-female-03',f:1,c:'sbl',hair:1,cloth:.7},{id:'business-female-04',f:1,c:'sbl',hair:1},
  {id:'female-adult-02',f:1,c:'sbk',hair:1,cloth:.72},{id:'female-adult-05',f:1,c:'sk',hair:1},{id:'female-adult-07',f:1,c:'sk',hair:1},{id:'female-adult-09',f:1,c:'sbl',hair:1},{id:'female-adult-14',f:1,c:'sbk',hair:1},{id:'female-adult-10',f:1,c:'s',cloth:1.2},
  {id:'male-adult-02',c:'sbl',hair:.3},{id:'male-adult-05',c:'sh',hair:.3},{id:'male-adult-08',c:'sb',hair:.3},{id:'male-adult-11',c:'sk',hair:.3},{id:'male-adult-13',c:'sk',hair:.3},{id:'male-adult-20',c:'s',hair:.6},{id:'delivery-male-01',c:'sh'},
  {id:'male-adult-04',c:'sg',hair:.4},{id:'male-adult-09',c:'sg',hair:1},{id:'male-adult-18',c:'sg'},{id:'business-male-05',c:'g',hair:.2},
  {id:'police-male-01',c:'p'},{id:'police-male-07',c:'p',hair:.3},{id:'police-male-02',c:'P'},{id:'security-male-01',c:'w'},{id:'chef-female-01',f:1,c:'k2',cloth:.8},{id:'medical-female-02',f:1,c:'k3',hair:1,cloth:.6}];
const of=r=>CAST.map((c,i)=>c.c.includes(r)?i:-1).filter(i=>i>=0);
const ROLE={strasse:of('s'),buero:of('b'),laden:of('k'),polizei:of('p'),swat:of('P'),gegner:of('g'),wache:of('w'),lehrer:of('l'),koch:[CAST.findIndex(c=>c.c==='k2')],arzt:[CAST.findIndex(c=>c.c==='k3')],boss:[CAST.findIndex(c=>c.id==='business-male-05')]};
export const castOf=(r,x=Math.random())=>{const l=ROLE[r]||ROLE.strasse;return l[x*l.length|0]};
let clips,BN,CD,FPS,ktx,scene;const base=new URL('../ppl/',import.meta.url);
const fbin=async f=>{const r=await fetch(new URL(f,base));if(!r.ok)throw Error('Figur fehlt: '+f);const b=await r.arrayBuffer(),n=new Uint32Array(b,0,1)[0];return[JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),b,4+n]};
export async function loadPeople(ren,sc,step){scene=sc;ktx=new KTX2Loader().setTranscoderPath(new URL('../vendor/addons/libs/basis/',import.meta.url).href).detectSupport(ren);ktx.setWorkerLimit(3);
  const[h,b,o]=await fbin('clips.bin');clips=h.clips;BN=h.bones;FPS=h.fps;CD=new Int16Array(b,o);prep();let i=0;const go=async()=>{while(i<CAST.length){const c=CAST[i++];await body(c);step?.()}};await Promise.all([go(),go(),go(),go()])}
// --- Figur laden: Netz in vier Feinheiten, Haaransatz und Stoffsaum je Ecke
async function body(c){const[[h,b,o],col,nrm]=await Promise.all([fbin(c.id+'.bin'),ktx.loadAsync(new URL(c.id+'_c.ktx2',base).href),ktx.loadAsync(new URL(c.id+'_n.ktx2',base).href)]);const n=h.n;let p=o;const take=(A,k)=>{const a=new A(b,p,k);p+=a.byteLength;p+=(4-p%4)%4;return a};
  const pos=take(Int16Array,n*4),nor=take(Int8Array,n*4),uv=take(Uint16Array,n*2),ji=take(Uint8Array,n*4),jw=take(Uint8Array,n*4),ix=h.lod.map(k=>take(n<65536?Uint16Array:Uint32Array,k));
  col.colorSpace=T.SRGBColorSpace;col.anisotropy=4;nrm.anisotropy=2;for(const t of[col,nrm]){t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping}
  // Schwung: Haare sind am naechsten Kopfhautpunkt fest und werden zu den Spitzen lose; Rock und Mantel ab Huefte
  const sw=new Uint8Array(n*2),X=i=>pos[i*4]/12000,Y=i=>pos[i*4+1]/12000,Z=i=>pos[i*4+2]/12000,hj=h.joints.findIndex(j=>j.n==='Head'),sk=[];for(let i=0;i<n;i++)if(uv[i*2]>32768&&uv[i*2+1]<43690)sk.push(i);
  for(let i=0;i<n;i++){const v=uv[i*2+1]/65535,u=uv[i*2]/65535;if(v>.667&&c.hair){let d=1;for(let k=0;k<sk.length;k+=2){const s=sk[k],q=(X(i)-X(s))**2+(Y(i)-Y(s))**2+(Z(i)-Z(s))**2;if(q<d)d=q}sw[i*2]=255*clamp((Math.sqrt(d)-.006)/.11)*c.hair}
    if(c.cloth&&u<.5&&v<.667&&Y(i)<c.cloth){const r=Math.hypot(X(i),Z(i));sw[i*2+1]=255*clamp((c.cloth-Y(i))/.5)*clamp((Math.abs(Z(i))+Math.max(0,.06-Math.abs(X(i))))*7)}}
  const at=(a,s,nn)=>new T.BufferAttribute(a,s,nn),A={position:at(pos,4,false),normal:at(nor,4,true),uv:at(uv,2,true),ji:at(ji,4,false),jw:at(jw,4,true),sw:at(sw,2,true)};
  // Grundhaltung in Metern, ohne Massstab
  const J=h.joints,m=J.length,rq=[],rp=[];for(let i=0;i<m;i++){const j=J[i],q=new T.Quaternion(...j.r),t=V3(...j.t);if(j.p>=0){t.multiplyScalar(.01).applyQuaternion(rq[j.p]).add(rp[j.p]);q.premultiply(rq[j.p])}rq.push(q);rp.push(t)}
  c.J=J;c.name=J.map(j=>j.n);c.ix={};J.forEach((j,i)=>c.ix[j.n]=i);c.iq=rq.map(q=>q.clone().invert());c.rq=rq;c.rp=rp;c.lt=J.map(j=>j.p<0?V3(...j.t):V3(...j.t).multiplyScalar(.01));c.lr=J.map(j=>new T.Quaternion(...j.r));c.map=BN.map(b=>c.ix[b]??-1);c.h=h.h;
  // Reihenfolge Eltern vor Kindern
  const dep=i=>J[i].p<0?0:1+dep(J[i].p);c.ord=J.map((_,i)=>i).sort((a,b)=>dep(a)-dep(b));
  c.mat=skinMat(col,nrm,c);c.dm=depMat(col);c.lods=[];const HMAX=7;
  c.lods=ix.map((I,k)=>{const g=new T.InstancedBufferGeometry();for(const a in A)g.setAttribute(a,A[a]);g.setIndex(new T.BufferAttribute(I,1));const r=new T.InstancedBufferAttribute(new Float32Array(HMAX*2),2);r.setUsage(T.DynamicDrawUsage);g.setAttribute('row',r);g.instanceCount=0;const ms=new T.Mesh(g,c.mat);ms.frustumCulled=false;ms.castShadow=k<3;ms.receiveShadow=true;ms.customDepthMaterial=c.dm;ms.visible=false;ms.matrixAutoUpdate=false;scene.add(ms);return{ms,g,r,n:0,max:HMAX}});c.ok=true;c.raw={pos,nor,uv,ji,jw,ix}}
const SK_HEAD=`attribute vec4 ji,jw;attribute vec2 row,sw;uniform sampler2D uBones;uniform float uT;varying float vSeed;
mat4 bone(float i){int x=int(i+.5)*3,y=int(row.x+.5);return transpose(mat4(texelFetch(uBones,ivec2(x,y),0),texelFetch(uBones,ivec2(x+1,y),0),texelFetch(uBones,ivec2(x+2,y),0),vec4(0,0,0,1)));}
void skin(inout vec3 p,inout vec3 n){p/=12000.;mat4 m=bone(ji.x)*jw.x+bone(ji.y)*jw.y+bone(ji.z)*jw.z+bone(ji.w)*jw.w;vec3 p0=p;p=(m*vec4(p,1.)).xyz;n=normalize(mat3(m)*n);vec4 w=texelFetch(uBones,ivec2(${TW-3},int(row.x+.5)),0);
float a=sw.x*sw.x;vec3 h=w.xyz+vec3(sin(uT*2.3+p0.y*19.+p0.x*31.),0.,cos(uT*1.9+p0.y*23.+p0.z*27.))*(.006+.05*w.w);p+=h*a*vec3(1.,.55,1.);p.y+=dot(h.xz,h.xz)*a*2.2;
vec3 c=w.xyz*.75+vec3(sin(uT*5.1+p0.y*9.+p0.x*14.),0.,cos(uT*4.3+p0.x*11.))*(.004+.05*w.w);p+=c*sw.y*vec3(1.,.25,1.);}`;
function skinMat(col,nrm,c){const m=new T.MeshStandardMaterial({map:col,normalMap:nrm,roughness:1,metalness:0,envMapIntensity:.55,alphaTest:.42,alphaToCoverage:true,side:T.DoubleSide});m.normalScale.set(1.15,1.15);
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uBones:{value:tex},uT:U.t,uNight:U.night,uWet:U.wet,uTex:U.tex,uNrm:U.nrm,uLM:U.lm,uLO:U.lo});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SK_HEAD+'varying vec3 vW;').replace('#include <beginnormal_vertex>','vec3 pp=position,objectNormal=normal;skin(pp,objectNormal);vSeed=row.y;').replace('#include <begin_vertex>','vec3 transformed=pp;').replace('#include <project_vertex>','#include <project_vertex>\nvW=transformed;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray uTex,uNrm;uniform float uNight,uT,uWet;varying vec3 vW;varying float vSeed;float gPud=0.;'+LAMPU+HH+`float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(vec3(i,1.)),hh(vec3(i+vec2(1,0),1.)),f.x),mix(hh(vec3(i+vec2(0,1),1.)),hh(vec3(i+1.,1.)),f.x),f.y);}`)
      .replace('#include <map_fragment>',`vec4 tc=texture2D(map,vMapUv);bool hairA=vMapUv.y>.667;bool headA=vMapUv.x>.5&&!hairA;if(!hairA)tc.a=1.;else tc.a=clamp((tc.a-.42)/max(fwidth(tc.a),.02)+.5,0.,1.);
float sr=smoothstep(.015,.09,tc.r-tc.g)*smoothstep(-.02,.05,tc.g-tc.b)*smoothstep(.62,.35,(tc.r-tc.b)/max(tc.r,.05))*smoothstep(.09,.2,tc.r);float skinK=headA?max(sr,.25*step(.1,tc.r)):sr*.7;
if(!headA&&!hairA){float w=texture(uTex,vec3(vMapUv*26.,${L.fabric||16}.)).g;tc.rgb*=mix(1.,.72+.56*w,.5*(1.-skinK));if(vSeed>.01){float l=dot(tc.rgb,vec3(.3,.59,.11));vec3 dy=.5+.5*cos(6.283*(vSeed*3.7+vec3(0.,.33,.67)));tc.rgb=mix(tc.rgb,l*mix(vec3(1.),dy,.55)*1.15,(1.-smoothstep(0.,.25,sr))*.6);}}
diffuseColor*=tc;`)
      .replace('#include <alphatest_fragment>','if(hairA&&diffuseColor.a<.3)discard;')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
{float dc=length(vW-cameraPosition);float k=smoothstep(4.,.7,dc);if(k>0.){vec2 q=vMapUv*(headA?vec2(560.,420.):vec2(900.,680.));float a=vn2(q),b=vn2(q+vec2(.5,0.)),c=vn2(q+vec2(0.,.5));vec2 g=vec2(a-b,a-c)*(headA?.42:.24)*k*(headA?1.:skinK);normal=normalize(normal+vec3(g,0.));}}`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=hairA?.62:mix(.86,headA?.5:.56,skinK);roughnessFactor=mix(roughnessFactor,.22,uWet*(hairA?.6:.35)*step(.5,uWet));')
      .replace('#include <emissivemap_fragment>',LAMP+`if(skinK>.05){vec3 V=normalize(vViewPosition);float f=pow(1.-clamp(dot(normal,V),0.,1.),2.5);totalEmissiveRadiance+=diffuseColor.rgb*vec3(.34,.09,.05)*(.18+.55*f)*skinK*(1.-uNight*.7);}`);
    if(!s.fragmentShader.includes('bool hairA'))throw Error('Figurenmaterial passt nicht zu three.js')};m.customProgramCacheKey=()=>'mensch';return m}
let depM;const depMat=col=>{const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:col,side:T.DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uBones:{value:tex},uT:U.t});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SK_HEAD).replace('#include <begin_vertex>','vec3 transformed=position,nn=normal;skin(transformed,nn);vSeed=row.y;');s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','if(vMapUv.y>.667&&texture2D(map,vMapUv).a<.4)discard;')};m.customProgramCacheKey=()=>'menschtief';return m};
// --- Bewegung
let NB,iPel,mArmR,mArmL,mUp;const prep=()=>{NB=BN.length;iPel=BN.indexOf('Pelvis');const arm=s=>BN.map(b=>new RegExp(`^${s} (Clavicle|UpperArm|Forearm|Hand|Finger)`).test(b)?1:0);mArmR=arm('R');mArmL=arm('L');mUp=BN.map(b=>/Spine1|Spine2|Neck|Head|Clavicle|UpperArm|Forearm|Hand|Finger/.test(b)?1:0)};
const qa=new Float32Array(4);
function sample(out,nm,t,w,mask){const c=clips[nm],ST=NB*4+4;let f=t*FPS;f=((f%c.n)+c.n)%c.n;const i=f|0,j=(i+1)%c.n,k=f-i,a=c.o+i*ST,b=c.o+j*ST;for(let n=0;n<NB;n++){const ww=mask?w*mask[n]:w;if(ww<=0)continue;const p=a+n*4,q=b+n*4;let x=CD[p],y=CD[p+1],z=CD[p+2],s=CD[p+3];const d=x*CD[q]+y*CD[q+1]+z*CD[q+2]+s*CD[q+3],m=d<0?-k:k,e=1-k;x=x*e+CD[q]*m;y=y*e+CD[q+1]*m;z=z*e+CD[q+2]*m;s=s*e+CD[q+3]*m;mixq(out,n*4,x,y,z,s,ww)}
  if(!mask){const p=a+NB*4,q=b+NB*4;for(let n=0;n<3;n++)out[NB*4+n]=lerp(out[NB*4+n],lerp(CD[p+n],CD[q+n],k)/8000,w)}}
function mixq(o,i,x,y,z,s,w){const l=1/Math.sqrt(x*x+y*y+z*z+s*s||1);x*=l;y*=l;z*=l;s*=l;if(w>=1){o[i]=x;o[i+1]=y;o[i+2]=z;o[i+3]=s;return}const d=o[i]*x+o[i+1]*y+o[i+2]*z+o[i+3]*s,m=d<0?-w:w,e=1-w;x=o[i]*e+x*m;y=o[i+1]*e+y*m;z=o[i+2]*e+z*m;s=o[i+3]*e+s*m;l2(o,i,x,y,z,s)}
const l2=(o,i,x,y,z,s)=>{const l=1/Math.sqrt(x*x+y*y+z*z+s*s||1);o[i]=x*l;o[i+1]=y*l;o[i+2]=z*l;o[i+3]=s*l};
const Q=()=>new T.Quaternion(),UP=V3(0,1,0),t1=V3(),t2=V3(),t3=V3(),t4=V3(),q1=Q(),q2=Q(),q3=Q(),E=new T.Euler();
const IDLE_M=['idle_m1','idle_m2','look_m','idle_m1','nervous'],IDLE_F=['idle_f1','idle_f2','idle_f3','hair'],WALK_M=['walk_m','walk_m2','walk_m','walk_cool'],WALK_F=['walk_m2','walk_m2','walk_m'];
/** Laufzeitskelett einer Person */
class Rig{constructor(){this.p=new Float32Array(NB*4+4);for(let i=0;i<NB;i++)this.p[i*4+3]=1;this.q=Array.from({length:BMAX},Q);this.o=Array.from({length:BMAX},()=>V3());this.clip=null;this.ct=rnd(20);this.k=1;this.sw=V3();this.sv=V3();this.lh=V3();this.bl=rnd(4);this.gt=rnd(9);this.lk=0;this.lp=0;this.arm=0;this.age=0;this.row=-1;this.seed=Math.random();this.pr={}}
  bone(c,n){return this.q[c.ix[n]]}}
const rigs=new WeakMap();export const rigOf=n=>{let r=rigs.get(n);if(!r)rigs.set(n,r=new Rig());return r};
/** Zwei-Knochen-Gelenkkette zum Zielpunkt ziehen (Weltkoordinaten) */
function reach(r,c,s,tgt,pole,w=1){const a=c.ix[s+' UpperArm'],b=c.ix[s+' Forearm'],h=c.ix[s+' Hand'],A=r.o[a],B=r.o[b],H=r.o[h],l1=A.distanceTo(B),l2_=B.distanceTo(H);t1.lerpVectors(H,tgt,w).sub(A);let d=clamp(t1.length(),.08,(l1+l2_)*.995);t1.normalize();const ca=clamp((l1*l1+d*d-l2_*l2_)/(2*l1*d),-1,1),sa=Math.sqrt(1-ca*ca);t2.copy(pole).addScaledVector(t1,-pole.dot(t1)).normalize();t3.copy(t1).multiplyScalar(ca).addScaledVector(t2,sa).normalize();
  q1.setFromUnitVectors(t4.subVectors(B,A).normalize(),t3);turnSub(r,c,a,q1,A);t4.copy(A).addScaledVector(t1,d);q1.setFromUnitVectors(t3.subVectors(r.o[h],r.o[b]).normalize(),t4.sub(r.o[b]).normalize());turnSub(r,c,b,q1,t2.copy(r.o[b]))}
function turnSub(r,c,b,q,piv){const P=c.piv||=V3();P.copy(piv);const sub=(c.sub||={})[b]||=c.ord.filter(i=>{let k=i;while(k>=0){if(k===b)return true;k=c.J[k].p}return false});for(const i of sub){r.q[i].premultiply(q);r.o[i].sub(P).applyQuaternion(q).add(P)}}
const setHand=(r,c,s,q)=>{const i=c.ix[s+' Hand'];q3.copy(r.q[i]).invert().premultiply(q);turnSub(r,c,i,q3,t2.copy(r.o[i]))};
function fist(r,c,s,k){for(const f of['1','2','3','4'])for(const[e,a]of[['',1],['1',1.35],['2',.9]]){const i=c.ix[`${s} Finger${f}${e}`];if(i>=0)r.loc[i]=k*a}}
/** Pose berechnen. n: x,y,z,yaw,v,ph,pose,s,skin,st... */
function animate(n,r,c,dt){const f=c.f,v=n.v||0;r.age+=dt;if(r.rag){ragTick(n,r,c,dt);return}
  r.idle||=pick(f?IDLE_F:IDLE_M);r.walk||=n.gait||pick(f?WALK_F:WALK_M);let cl=n.act||r.idle,ov=null,ovm=null;const po=n.pose||0;
  if(po===5)cl=f?'cower':'cower_m';else if(po===4)cl='sit';else if(po===6)cl='box';else if(po===1)cl=r.idle;else if(po===2)cl='idle_m1';
  if(cl!==r.clip){r.from=r.clip?r.p.slice():null;r.clip=cl;r.k=r.from?0:1;if(po===6)r.ct=0}r.ct+=dt;r.k=Math.min(1,r.k+dt*3.2);
  const P=r.p;sample(P,cl,r.ct,1);if(r.k<1&&r.from){const k=1-r.k*r.k*(3-2*r.k);for(let i=0;i<NB;i++)mixq(P,i*4,r.from[i*4],r.from[i*4+1],r.from[i*4+2],r.from[i*4+3],k);for(let i=0;i<3;i++)P[NB*4+i]=lerp(P[NB*4+i],r.from[NB*4+i],k)}
  r.mv=damp(r.mv||0,clamp(v/.55),9,dt);if(r.mv>.01&&po!==4&&po!==5){const wk=v>5.2?'run_m':v>2.15?'jog':v>1.72?'walk_hurry':r.walk,C=clips[wk],Rn=clips.run_m,s=(n.s||1);if(wk!==r.gc){r.gp=r.gc;r.gc=wk;r.gk=r.gp?0:1}r.gk=Math.min(1,(r.gk??1)+dt*4);r.gt+=dt*Math.max(v,.25)/(C.sp*s)*(C.cy/(C.n/FPS));const ph=r.gt/C.cy*(C.n/FPS);if(r.gk<1){const O=clips[r.gp];sample(P,r.gp,r.gt/O.cy*(O.n/FPS),r.mv)}sample(P,wk,ph,r.mv*(r.gk<1?r.gk:1))}
  if(n.hold){const h=n.hold,s=h==='umbrella'?'umbrella':h==='phone'?(f?'text_f':'text_m'):h==='call'?'call_m':h==='bag'?'bag':h==='paper'?'paper':'drink';sample(P,s,r.ct,.96,h==='phone'||h==='paper'?mUp:h==='bag'?mArmL:mArmR)}
  if(n.talk>0&&!n.act)sample(P,f?'talk_f':'talk_m1',r.ct,.9,mUp);if(po===7)sample(P,'nervous',r.ct,.8,mUp);
  // Welt: Vorwaertskinematik in Metern
  const Y=n.yaw+Math.PI,s=n.s||1,loc=r.loc||={};for(const k in loc)delete loc[k];if(po===2||n.gunIn){fist(r,c,'R',-.55);fist(r,c,'L',-.45)}if(n.wheel){fist(r,c,'L',-.6);fist(r,c,'R',-.6)}
  q2.setFromAxisAngle(UP,Y);const map=c.map;r.has||=c.name.map(k=>BN.indexOf(k));
  // Kopf: Blick zu dir oder zum Ziel
  let ly=0,lp=0;if(n.look){const dx=n.look.x-n.x,dz=n.look.z-n.z,d=Math.hypot(dx,dz);ly=angDiff(Math.atan2(-dx,-dz),n.yaw);if(Math.abs(ly)>1.9)ly=0;ly=clamp(ly,-1.15,1.15);lp=clamp(Math.atan2((n.look.y??n.y+1.6)-(n.y+1.6*s),d),-.5,.5)}r.lk=damp(r.lk,ly,5,dt);r.lp=damp(r.lp,lp,5,dt);
  for(const i of c.ord){const j=c.J[i],k=r.has[i],q=r.q[i],o=r.o[i];if(k>=0)q.set(P[k*4],P[k*4+1],P[k*4+2],P[k*4+3]);else q.copy(c.lr[i]);if(loc[i])q.multiply(q1.setFromAxisAngle(t1.set(0,0,1),loc[i]));
    if(j.p<0){q.premultiply(q2);o.copy(c.lt[i]);o.x+=P[NB*4];o.y+=P[NB*4+1]*(c.lt[i].y);o.z+=P[NB*4+2];o.multiplyScalar(s).applyQuaternion(q2);o.x+=n.x;o.y+=n.y;o.z+=n.z}
    else{const pq=r.q[j.p];o.copy(c.lt[i]).multiplyScalar(s).applyQuaternion(pq).add(r.o[j.p]);q.premultiply(pq)}
    if(j.n==='Neck'||j.n==='Head'){q.premultiply(q1.setFromAxisAngle(UP,r.lk*.48));if(r.lp){t1.set(Math.cos(n.yaw),0,-Math.sin(n.yaw));q.premultiply(q1.setFromAxisAngle(t1,r.lp*.5))}}
    if(n.fl>.02&&(j.n==='Spine1'||j.n==='Spine2')){t1.set(Math.cos(n.yaw),0,-Math.sin(n.yaw));q.premultiply(q1.setFromAxisAngle(t1,n.fl*.3)).premultiply(q1.setFromAxisAngle(UP,n.fl*.35*(r.seed>.5?1:-1)))}}
  // Fuesse nicht im Boden
  const F=(x,y,z)=>t4.set(x,y,z);const cs=Math.cos(n.yaw),sn=Math.sin(n.yaw),loc2=(x,y,z,o)=>o.set(n.x+(x*cs+z*sn)*s,n.y+y*s,n.z+(-x*sn+z*cs)*s);
  r.arm=damp(r.arm,po===2||po===1?1:0,8,dt);if(r.arm>.02){const w=r.arm;if(po===1||r.pm===1&&po!==2){r.pm=1;const w1=Math.sin(G.t*7+r.seed*9)*.008;reach(r,c,'R',loc2(.3,1.66+w1,-.12,A1),A2.set(cs,-.6,-sn),w);reach(r,c,'L',loc2(-.3,1.67-w1,-.12,A1),A2.set(-cs,-.6,sn),w)}
    else{r.pm=2;const pi=n.aimP||0;D1.set(-sn*Math.cos(pi),Math.sin(pi),-cs*Math.cos(pi));loc2(.06,1.44,-.04,A3);A1.copy(A3).addScaledVector(D1,.52*s);reach(r,c,'R',A1,A2.set(cs*.4,-1,-sn*.4),w);A1.addScaledVector(D1,-.02).add(F(-cs*.05,-.03,sn*.05));reach(r,c,'L',A1,A2.set(-cs*.7,-1,sn*.7),w);grip(r,c,'R',D1,w);grip(r,c,'L',D1,w)}}
  if(n.wheel){for(const h of['L','R']){const k=h==='L'?-1:1;loc2(k*.17,.98,-.42,A1);reach(r,c,h,A1,A2.set(k*cs,-.8,-k*sn),1)}}
  // Mimik: Lidschlag, Sprechen
  if((r.bl-=dt)<-.13)r.bl=rnd(1.4,5);const lid=r.bl<0?Math.sin(-r.bl/.13*Math.PI):0,shut=n.st==='dead'?.8:lid;const tk=n.talk>0?Math.max(0,Math.sin(G.t*17+r.seed*9)*.5+Math.sin(G.t*11.3)*.5):n.shout?.8:0;const hq=c.ix.Head,fw=t3.set(0,0,1);
  if(r.near){const ax=t1.set(1,0,0).applyQuaternion(q1.copy(c.rq[hq]).invert().premultiply(r.q[hq])).normalize().clone();if(shut>.02)for(const e of['LEyeBlinkTop','REyeBlinkTop']){const i=c.ix[e];if(i>=0){r.o[i].addScaledVector(UP,-.0085*shut*s)}}if(tk>.02)for(const e of['MJaw','MBottomLip','LMouthBottom','RMouthBottom']){const i=c.ix[e];if(i===c.ix.MJaw){q1.setFromAxisAngle(ax,tk*.17);turnSub(r,c,i,q1,t2.copy(r.o[i]))}}}}
const A1=V3(),A2=V3(),A3=V3(),D1=V3(),X1=V3(),Y1=V3(),MX=new T.Matrix4();
/** Hand so drehen, dass Unterarmachse in Zielrichtung zeigt, Handflaeche nach innen */
function grip(r,c,s,d,w){const i=c.ix[s+' Hand'],m=c.ix[s+' Finger2'];t1.subVectors(r.o[m],r.o[i]).normalize();q1.setFromUnitVectors(t1,d);if(w<1)q1.slerp(q2.identity(),1-w);turnSub(r,c,i,q1,A2.copy(r.o[i]))}
// --- Sturz: Verlet-Gelenkpuppe
const RP=['Pelvis','Spine2','Head','L UpperArm','L Forearm','L Hand','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','R Thigh','R Calf','R Foot'],RC=[[0,1],[1,2],[1,3],[3,4],[4,5],[1,6],[6,7],[7,8],[0,9],[9,10],[10,11],[0,12],[12,13],[13,14],[3,6],[9,12],[3,9],[6,12],[3,12],[6,9],[0,3],[0,6],[2,3],[2,6]],RAD=[.13,.13,.1,.08,.05,.045,.08,.05,.045,.1,.07,.06,.1,.07,.06];
export function ragdoll(n,kx,ky,kz,part){const r=rigOf(n),c=CAST[n.skin];if(r.rag||!c?.ok||!r.age)return;const g={t:0,p:RP.map(b=>r.o[c.ix[b]].clone()),q0:r.q.map(q=>q.clone()),o0:r.o.map(o=>o.clone())};g.p0=g.p.map(x=>x.clone());const vy=n.yaw,v=n.v||0;g.o=g.p.map((x,i)=>{const h=(x.y-n.y)/1.6,hit=part==='kopf'?(i===2?2.3:i<9?.8:.1):part==='bein'?(i>8?1.6:.4):(i<9?1.25:.35);return x.clone().sub(V3((-Math.sin(vy)*v+kx*hit*1.3+rnd(-.3,.3))/60,(ky*hit*.5)/60,(-Math.cos(vy)*v+kz*hit*1.3+rnd(-.3,.3))/60))});g.l=RC.map(([a,b])=>g.p[a].distanceTo(g.p[b]));g.y=RP.map(()=>n.y);r.rag=g}
function ragTick(n,r,c,dt){const g=r.rag;if(g.done)return;g.t+=dt;g.ac=(g.ac||0)+Math.min(dt,.05);if(g.t>.0&&!g.fl){g.fl=1}while(g.ac>=1/60){g.ac-=1/60;const st=g.t<.22?.965:.992;
    for(let i=0;i<15;i++){const p=g.p[i],o=g.o[i],vx=(p.x-o.x)*st,vy=(p.y-o.y)*.995,vz=(p.z-o.z)*st;o.copy(p);p.x+=vx;p.y+=vy-9.8/3600;p.z+=vz}
    for(let k=0;k<7;k++){RC.forEach(([a,b],i)=>{const A=g.p[a],B=g.p[b],d=t1.subVectors(B,A),l=d.length()||1e-4,e=(l-g.l[i])/l*.5;A.addScaledVector(d,e);B.addScaledVector(d,-e)});
      // Knie und Ellbogen knicken nur in die richtige Richtung, Gliedmassen nicht durch den Rumpf
      X1.subVectors(g.p[6],g.p[3]).normalize();Y1.subVectors(g.p[1],g.p[0]).normalize();t3.crossVectors(X1,Y1).normalize();for(const[a,b,e,sg]of[[9,10,11,1],[12,13,14,1]]){t1.addVectors(g.p[a],g.p[e]).multiplyScalar(.5);t2.subVectors(g.p[b],t1);const q=t2.dot(t3)*-1;if(q>0){g.p[b].addScaledVector(t3,q*.5)}}
      const w=t1.subVectors(g.p[14],g.p[11]),l=w.length()||1e-4;if(l<.16){w.multiplyScalar((.16-l)/l*.5);g.p[14].add(w);g.p[11].sub(w)}
      for(let i=0;i<15;i++){const p=g.p[i],o=g.o[i];if(k===0&&(g.n=(g.n||0)+1)%4===0)g.y[i]=floorAt(p.x,p.z,p.y+.5);const m=g.y[i]+RAD[i];if(p.y<m){p.y=m;const fr=.35;o.x+=(p.x-o.x)*fr;o.z+=(p.z-o.z)*fr}}}}
  // Knochen an die Punkte haengen
  const P=k=>g.p[RP.indexOf(k)],P0=k=>g.p0[RP.indexOf(k)],frame=(a,b,l,rr,o)=>{Y1.subVectors(b,a).normalize();X1.subVectors(rr,l);X1.addScaledVector(Y1,-X1.dot(Y1)).normalize();t3.crossVectors(X1,Y1);return o.setFromRotationMatrix(MX.makeBasis(X1,Y1,t3))};
  frame(P0('Pelvis'),P0('Spine2'),P0('L Thigh'),P0('R Thigh'),q1).invert();const qp=frame(P('Pelvis'),P('Spine2'),P('L Thigh'),P('R Thigh'),q2).multiply(q1).clone();frame(P0('Pelvis'),P0('Spine2'),P0('L UpperArm'),P0('R UpperArm'),q1).invert();const qc=frame(P('Pelvis'),P('Spine2'),P('L UpperArm'),P('R UpperArm'),q2).multiply(q1).clone();
  const dq={Pelvis:qp,Spine:qp.clone().slerp(qc,.35),Spine1:qp.clone().slerp(qc,.7),Spine2:qc,Neck:null};const seg=(a,b,pr)=>{t1.subVectors(P0(b),P0(a)).normalize().applyQuaternion(pr);t2.subVectors(P(b),P(a)).normalize();return Q().setFromUnitVectors(t1,t2).multiply(pr)};dq.Neck=dq.Head=seg('Spine2','Head',qc);for(const s of['L','R']){dq[s+' UpperArm']=seg(s+' UpperArm',s+' Forearm',qc);dq[s+' Forearm']=seg(s+' Forearm',s+' Hand',dq[s+' UpperArm']);dq[s+' Thigh']=seg(s+' Thigh',s+' Calf',qp);dq[s+' Calf']=seg(s+' Calf',s+' Foot',dq[s+' Thigh'])}
  for(const i of c.ord){const j=c.J[i],pa=j.p;let d=dq[j.n];if(!d){d=r.dq[pa]}(r.dq||={})[i]=d;r.q[i].copy(g.q0[i]).premultiply(d);if(pa<0)r.o[i].copy(P('Pelvis'));else r.o[i].copy(g.o0[i]).sub(g.o0[pa]).applyQuaternion(r.dq[pa]).add(r.o[pa])}
  n.px=g.p[1].x;n.pz=g.p[1].z;n.x=g.p[0].x;n.z=g.p[0].z;if(g.t>4.5)g.done=true}
Rig.prototype.dq=null;
// --- Zeichnen: Reihen vergeben, passende Feinheit waehlen
let row=0,frameN=0;const ms=V3(),mq=Q();export const hands=[];
export function beginPeople(){row=0;frameN++;hands.length=0;for(const c of CAST)if(c.ok)for(const l of c.lods)l.n=0}
export function putPerson(n,dt,o={}){const c=CAST[n.skin];if(!c?.ok||row>=ROWS)return;const r=rigOf(n),e=G.head,d=e?Math.hypot(n.x-e.x,n.z-e.z,(n.y+1-e.y)):5;r.near=d<9;r.ad=(r.ad||0)+dt;const ev=o.all||d<18?1:d<40?2:4;if(r.age===0||(frameN+(r.seed*8|0))%ev===0){if(!r.rag)r.dq=null;else r.dq||={};animate(n,r,c,Math.min(.25,r.ad));r.ad=0;springs(n,r,c,dt*ev);r.dirty=true}
  const y=row++;let k=y*TW*4;const m=c.J.length;for(let i=0;i<m;i++){mq.copy(r.q[i]).multiply(c.iq[i]);const x=mq.x,yy=mq.y,z=mq.z,w=mq.w,s=n.s||1,p=r.o[i],q=c.rp[i];const a=(1-2*(yy*yy+z*z))*s,b=2*(x*yy-z*w)*s,cc=2*(x*z+yy*w)*s,d0=2*(x*yy+z*w)*s,e0=(1-2*(x*x+z*z))*s,f0=2*(yy*z-x*w)*s,g0=2*(x*z-yy*w)*s,h0=2*(yy*z+x*w)*s,i0=(1-2*(x*x+yy*yy))*s;data[k++]=a;data[k++]=b;data[k++]=cc;data[k++]=p.x-(a*q.x+b*q.y+cc*q.z);data[k++]=d0;data[k++]=e0;data[k++]=f0;data[k++]=p.y-(d0*q.x+e0*q.y+f0*q.z);data[k++]=g0;data[k++]=h0;data[k++]=i0;data[k++]=p.z-(g0*q.x+h0*q.y+i0*q.z)}
  k=(y*TW+TW-3)*4;data[k]=r.sw.x;data[k+1]=r.sw.y;data[k+2]=r.sw.z;data[k+3]=clamp((n.v||0)/7)*.6+U.rain.value*.15;
  const Z=[1.5,1,.75][G.set.quality]||1,D=d*Z*(o.hero?.4:1);let l=D<5?0:D<15?1:D<42?2:3;const L_=c.lods[l];if(L_.n<L_.max){L_.r.setXY(L_.n++,y,n.dye||0)}
  if(n.gunIn||n.hold)hands.push({n,r,c})}
function springs(n,r,c,dt){const h=r.o[c.ix.Head];if(r.age<.2||h.distanceTo(r.lh)>3){r.lh.copy(h);r.sw.set(0,0,0);r.sv.set(0,0,0);return}dt=Math.max(dt,.004);t1.subVectors(h,r.lh).divideScalar(dt);r.lh.copy(h);(r.hv||=V3()).lerp(t1,1-Math.exp(-14*dt));// Haare und Stoff haengen der Kopfbewegung nach
  t2.copy(r.hv).multiplyScalar(-.03);t2.y*=1.6;t2.clampLength(0,.13);const st=Math.min(dt,.05);for(let i=0;i<2;i++){r.sv.addScaledVector(t3.subVectors(t2,r.sw),st*.5*95).multiplyScalar(Math.exp(-7*st*.5));r.sw.addScaledVector(r.sv,st*.5)}r.sw.clampLength(0,.16)}
export function endPeople(){for(const c of CAST)if(c.ok)for(const l of c.lods){l.g.instanceCount=l.n;l.ms.visible=l.n>0;if(l.n)l.r.needsUpdate=true}if(row)tex.needsUpdate=true}
/** Handlage fuer Gegenstaende */
export function handAt(h,s,p,q){const i=h.c.ix[s+' Hand'],m=h.c.ix[s+' Finger2'],t=h.c.ix[s+' Finger0'];p.copy(h.r.o[i]).lerp(h.r.o[m],.75);Y1.subVectors(h.r.o[m],h.r.o[i]).normalize();X1.subVectors(h.r.o[t],h.r.o[i]);X1.addScaledVector(Y1,-X1.dot(Y1)).normalize();t3.crossVectors(X1,Y1);return q.setFromRotationMatrix(MX.makeBasis(t3.clone().negate(),X1.clone(),Y1.clone().negate()))}
// --- Hauptfiguren
export const HEROES={rameez:{name:'Rameez',skin:0,f:0,s:1,dye:0},diana:{name:'Diana',skin:1,f:1,s:.97,dye:0}};
export const lookOf=h=>({skin:h.skin,s:h.s,dye:h.dye||0});
export const randomLook=()=>{const skin=castOf('strasse'),c=CAST[skin];return{skin,body:skin,f:c.f,s:c.f?rnd(.9,.98):rnd(.95,1.05),dye:Math.random()<.55?rnd(.05,1):0}};
export const names=['Rameez','Diana','Anzug schwarz','Anzug grau','Weißes Hemd','Kostüm','Hosenanzug','Bluse und Rock','Bluse rosa','Lederjacke','Blazer','Weste und Bluse','Schwarzer Umhang','Pullover','Weste','Hellblaues Hemd','Dunkles Hemd','Karopullunder','Kapuzenshirt','Holzfällerhemd','Offene Jacke','Schwarzes Shirt','Kapuzenjacke'];
/** Haende der eigenen Figur als starres Netz (Faust um einen Griff), im Griffraum: Unterarm zeigt nach +z */
const POSE={faust:[[-.95,-1.28,-.86],-.95,[0,-.45,-.6]],offen:[[-.16,-.3,-.18],-.3,[.12,-.12,-.1]],griff:[[-.3,-.62,-.3],-.8,[.05,-.3,-.35]],stab:[[-.86,-1.0,-.7],-.92,[0,-.4,-.5]],zeige:[[.02,-.05,-.03],-.95,[0,-.45,-.6]],vorder:[[-.62,-.72,-.45],-.62,[.25,-.1,-.1]],ding:[[-.5,-.62,-.4],-.55,[.1,-.25,-.3]]};
export function handGeo(skin,right,pose='faust'){const c=CAST[skin],{pos,nor,uv,ji,jw,ix}=c.raw,s=right?'R':'L',keep=new Set(c.name.map((n,i)=>n.startsWith(s+' Hand')||n.startsWith(s+' Finger')||n===s+' Forearm'?i:-1));keep.delete(-1);const r=new Rig();r.loc={};const loc=r.loc;const[PI,PF,PT]=POSE[pose];fist(r,c,s,PF);['','1','2'].forEach((e,k)=>{loc[c.ix[`${s} Finger1${e}`]]=PI[k];loc[c.ix[`${s} Finger0${e}`]]=PT[k]});
  for(const i of c.ord){const j=c.J[i];r.q[i].copy(c.lr[i]);if(loc[i])r.q[i].multiply(q1.setFromAxisAngle(t1.set(0,0,1),loc[i]));if(j.p<0)r.o[i].copy(c.lt[i]);else{r.o[i].copy(c.lt[i]).applyQuaternion(r.q[j.p]).add(r.o[j.p]);r.q[i].premultiply(r.q[j.p])}}
  const hq=Q(),hp=V3();handAt({r,c},s,hp,hq);const inv=hq.clone().invert(),P=[],N=[],UVs=[],id=new Map(),I=[];const v=V3(),w=V3(),ac=V3(),an=V3();
  const get=i=>{let k=id.get(i);if(k!==undefined)return k;ac.set(0,0,0);an.set(0,0,0);for(let e=0;e<4;e++){const W=jw[i*4+e]/255;if(!W)continue;const j=ji[i*4+e];mq.copy(r.q[j]).multiply(c.iq[j]);v.set(pos[i*4]/12000,pos[i*4+1]/12000,pos[i*4+2]/12000).sub(c.rp[j]).applyQuaternion(mq).add(r.o[j]);ac.addScaledVector(v,W);w.set(nor[i*4],nor[i*4+1],nor[i*4+2]).divideScalar(127).applyQuaternion(mq);an.addScaledVector(w,W)}ac.sub(hp).applyQuaternion(inv);an.applyQuaternion(inv).normalize();id.set(i,k=P.length/3);if(!G.vr&&ac.z>.1)ac.z=.1+(ac.z-.1)*2.6;P.push(ac.x,ac.y,ac.z);N.push(an.x,an.y,an.z);UVs.push(uv[i*2]/65535,uv[i*2+1]/65535);return k};
  const A=ix[0],ok=i=>{let s=0;for(let e=0;e<4;e++)if(keep.has(ji[i*4+e]))s+=jw[i*4+e];return s>150};for(let i=0;i<A.length;i+=3)if(ok(A[i])&&ok(A[i+1])&&ok(A[i+2]))I.push(get(A[i]),get(A[i+1]),get(A[i+2]));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(UVs,2));g.setIndex(I);{const m=['','1','2'].map(e=>r.o[c.ix[`${s} Finger2${e}`]]),n=['','1','2'].map(e=>r.o[c.ix[`${s} Finger3${e}`]]);const o=V3();for(const x of[...m,...n])o.add(x);o.divideScalar(6).sub(hp).applyQuaternion(inv);g.userData.c=o}return g}
export function handMat(skin){const c=CAST[skin],m=new T.MeshStandardMaterial({map:c.mat.map,normalMap:c.mat.normalMap,roughness:.62,envMapIntensity:.6,side:T.DoubleSide});m.normalScale.set(1.4,1.4);return m}
