// Effekte: Blut, Rauch, Funken, Feuer, Leuchtspuren, Flecken auf Boden und Wand
import {T,G,V3,rnd,clamp} from './core.js';
import {U} from './gfx.js';
import {ray,floorAt} from './map.js';
const N=420,P=[];let pm,dm,tr,fl,di=0;const DN=90,D=[];
export function initFx(scene){
  const q=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);const a=(k,s)=>{const b=new T.InstancedBufferAttribute(new Float32Array(N*s),s);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b);return b};
  pm=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{night:U.night},vertexShader:'attribute vec4 a,c;attribute vec4 v;varying vec2 u;varying vec4 k;varying float s;void main(){u=position.xy*2.;k=c;s=v.w;vec4 p=viewMatrix*vec4(a.xyz,1.);vec3 d=mat3(viewMatrix)*v.xyz;float l=length(d.xy);vec2 y=l>.01?d.xy/l:vec2(0.,1.),x=vec2(y.y,-y.x);p.xy+=x*position.x*a.w+y*position.y*a.w*(1.+min(l*.5,5.)*step(s,.5));gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec2 u;varying vec4 k;varying float s;uniform float night;void main(){float r=length(u);float a=s<.5?smoothstep(1.,.6,r):smoothstep(1.,.0,r);if(a<.02)discard;vec3 c=k.rgb;if(s<1.5)c*=mix(1.,.35,night);gl_FragColor=vec4(c,a*k.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
  pm.a=a('a',4);pm.c=a('c',4);pm.v=a('v',4);pm.frustumCulled=false;pm.renderOrder=7;scene.add(pm);
  const dg=new T.PlaneGeometry(1,1),sd=new T.InstancedBufferAttribute(new Float32Array(DN*3),3);dg.setAttribute('sd',sd);
  dm=new T.InstancedMesh(dg,new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,uniforms:{night:U.night,sun:U.sunCol,hor:U.hor},vertexShader:'attribute vec3 sd;varying vec2 u;varying vec3 s;void main(){u=position.xy*2.;s=sd;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;varying vec3 s;uniform float night;uniform vec3 sun,hor;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float a=atan(u.y,u.x),r=length(u),e;vec3 c;if(s.y<.5){e=smoothstep(.02,-.05,r-.55-.3*n(vec2(cos(a),sin(a))*1.6+s.x)-.06*n(u*9.+s.x));c=mix(vec3(.16,.004,.004),vec3(.07,.001,.002),smoothstep(.2,.8,r));c+=hor*.12*smoothstep(.45,.9,n(u*2.+s.x))*(1.-r);}else if(s.y<1.5){float d=n(u*7.+s.x)*.75+n(u*19.+s.x)*.4;e=smoothstep(.0,.08,d-.38-r*.62);c=vec3(.15,.004,.004);}else if(s.y<2.5){e=smoothstep(1.,.2,r);c=vec3(.012);}else{e=smoothstep(.35,.2,r);c=vec3(.02);}if(e*s.z<.02)discard;gl_FragColor=vec4(c*mix(1.,.45,night),e*s.z);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),DN);
  dm.sd=sd;dm.frustumCulled=false;dm.renderOrder=2;dm.count=0;scene.add(dm);
  tr=new T.InstancedMesh(new T.BoxGeometry(.014,.014,1),new T.MeshBasicMaterial({color:0xffd890,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false}),24);tr.count=0;tr.frustumCulled=false;tr.l=[];scene.add(tr);
  fl=new T.PointLight(0xffb060,0,14,1.6);scene.add(fl)}
/** s: 0 Tropfen, 1 Rauch, 2 Licht */
const part=(x,y,z,vx,vy,vz,size,life,c,o={})=>{if(P.length>=N)P.shift();P.push({x,y,z,vx,vy,vz,size,life,t:0,c,g:0,s:0,a:1,grow:0,...o})};
export function decal(p,n,size,type,o={}){const d=D[di]||(D[di]={});Object.assign(d,{p:p.clone().addScaledVector(n,.012),q:new T.Quaternion().setFromUnitVectors(V3(0,0,1),n).multiply(new T.Quaternion().setFromAxisAngle(V3(0,0,1),rnd(6.28))),size,type,seed:rnd(50),t:0,grow:0,a:1,...o});di=(di+1)%DN;return d}
/** Treffer am Koerper: Spritzer in Schussrichtung, Fleck an der Wand dahinter */
export function blood(p,d,k=1){if(!G.set.blood){for(let i=0;i<5;i++)part(p.x,p.y,p.z,rnd(-1,1),rnd(1),rnd(-1,1),.05,.35,[.5,.5,.5],{s:1,a:.4,grow:.3});return}
  for(let i=0;i<14*k;i++)part(p.x,p.y,p.z,d.x*rnd(.5,4)+rnd(-1,1),d.y*2+rnd(-.3,1.8),d.z*rnd(.5,4)+rnd(-1,1),rnd(.012,.035),1.1,[.3,.006,.006],{g:9.8,drop:Math.random()<.22});
  for(let i=0;i<3;i++)part(p.x,p.y,p.z,d.x*rnd(1.5),rnd(.4),d.z*rnd(1.5),.09,.28,[.28,.01,.01],{s:1,a:.55,grow:.9});
  const l=ray(p,d,3.2);if(l<3.1&&ray.box){const h=p.clone().addScaledVector(d,l),b=ray.box,n=V3(),e=[h.x-b.x0,b.x1-h.x,h.z-b.z0,b.z1-h.z],i=e.indexOf(Math.min(...e.map(Math.abs)));n.set(i===0?-1:i===1?1:0,0,i===2?-1:i===3?1:0);if(n.lengthSq()&&h.y<b.y1)decal(h,n,rnd(.5,.95)*k,1)}}
export const pool=(x,y,z)=>{if(G.set.blood)decal(V3(x,floorAt(x,z,y+.6),z),V3(0,1,0),rnd(1.1,1.7),0,{grow:1})};
export function impact(p,n){for(let i=0;i<5;i++)part(p.x,p.y,p.z,n.x*2+rnd(-1.4,1.4),n.y*2+rnd(-.5,2),n.z*2+rnd(-1.4,1.4),.012,.3,[4,2.4,.8],{s:2,g:9});part(p.x,p.y,p.z,n.x*.5,n.y*.5+.2,n.z*.5,.12,.6,[.5,.47,.43],{s:1,a:.45,grow:.7})}
export function muzzle(p,d){fl.position.copy(p);fl.intensity=26;part(p.x,p.y,p.z,d.x,d.y,d.z,.2,.05,[6,3.6,1.3],{s:2});part(p.x,p.y,p.z,d.x*1.2,d.y+.2,d.z*1.2,.07,.6,[.6,.6,.6],{s:1,a:.25,grow:.6})}
export const tracer=(a,b)=>{tr.l.push({a:a.clone(),b:b.clone(),t:.05});if(tr.l.length>24)tr.l.shift()};
export function sparks(p,k=1){for(let i=0;i<12*k;i++)part(p.x,p.y,p.z,rnd(-4,4),rnd(3),rnd(-4,4),.02,.45,[5,2.6,.8],{s:2,g:9})}
export const smoke=(p,k=1,dark=.25)=>part(p.x+rnd(-.2,.2),p.y,p.z+rnd(-.2,.2),rnd(-.3,.3),rnd(.6,1.4),rnd(-.3,.3),.3*k,1.5,[dark,dark,dark],{s:1,a:.4,grow:.9*k});
export const flame=p=>part(p.x+rnd(-.5,.5),p.y,p.z+rnd(-.5,.5),0,rnd(1,2.4),0,rnd(.4,.8),.45,[5,rnd(1.2,2.2),.25],{s:2,a:.75});
export const splash=(p,k=1)=>{for(let i=0;i<14*k;i++)part(p.x+rnd(-.4,.4),.05,p.z+rnd(-.4,.4),rnd(-1.4,1.4),rnd(1.2,3.6),rnd(-1.4,1.4),rnd(.02,.07),.8,[.85,.93,1],{g:9.8,a:.7})};
export function explosion(p){fl.position.copy(p);fl.intensity=400;for(let i=0;i<34;i++)part(p.x,p.y,p.z,rnd(-5,5),rnd(1,7),rnd(-5,5),rnd(.7,1.7),rnd(.35,.8),[6,rnd(1.4,2.8),.35],{s:2,grow:2});for(let i=0;i<22;i++)part(p.x,p.y+.5,p.z,rnd(-2.2,2.2),rnd(1,4),rnd(-2.2,2.2),1.1,rnd(1.6,3.2),[.07,.07,.07],{s:1,a:.7,grow:1.5});sparks(p,3);decal(V3(p.x,floorAt(p.x,p.z,p.y+.5),p.z),V3(0,1,0),5.5,2)}
const M=new T.Matrix4(),S=V3(),Z=V3(0,0,1),Q=new T.Quaternion(),O=V3();
export function tickFx(dt){let n=0;for(let i=P.length-1;i>=0;i--){const p=P[i];p.t+=dt;if(p.t>p.life){P.splice(i,1);continue}p.vy-=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.s===1){const k=Math.exp(-2*dt);p.vx*=k;p.vz*=k}p.size+=p.grow*dt;if(p.drop&&p.vy<0){const f=floorAt(p.x,p.z,p.y+.4);if(p.y<=f){decal(V3(p.x,f,p.z),V3(0,1,0),rnd(.1,.26),0);P.splice(i,1);continue}}}
  for(const p of P){const k=1-p.t/p.life;pm.a.setXYZW(n,p.x,p.y,p.z,p.size);pm.v.setXYZW(n,p.vx,p.vy,p.vz,p.s);pm.c.setXYZW(n,p.c[0],p.c[1],p.c[2],p.a*(p.s?k:Math.min(1,k*4)));n++}pm.geometry.instanceCount=n;pm.visible=n>0;pm.a.needsUpdate=pm.c.needsUpdate=pm.v.needsUpdate=true;
  D.forEach((d,i)=>{d.t+=dt;const s=d.size*(d.grow?.15+.85*(1-Math.exp(-d.t*.28)):1);dm.setMatrixAt(i,M.compose(d.p,d.q,S.set(s,s,s)));dm.sd.setXYZ(i,d.seed,d.type,d.a*clamp((90-d.t)/12))});dm.count=D.length;dm.instanceMatrix.needsUpdate=dm.sd.needsUpdate=true;
  tr.l=tr.l.filter(t=>(t.t-=dt)>0);tr.l.forEach((t,i)=>{const d=S.subVectors(t.b,t.a),l=d.length()||1;Q.setFromUnitVectors(Z,d.divideScalar(l));tr.setMatrixAt(i,M.compose(O.addVectors(t.a,t.b).multiplyScalar(.5),Q,V3(1,1,l)))});tr.count=tr.l.length;tr.instanceMatrix.needsUpdate=true;fl.intensity*=Math.exp(-16*dt);if(fl.intensity<.05)fl.intensity=0}
