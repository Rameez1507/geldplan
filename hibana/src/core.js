// Gemeinsamer Zustand, Mathe, Ereignisse, Ablaufsteuerung
import * as T from 'three';
export {T};
export const G={t:0,dt:0,vr:false,mode:'menu',paused:true,hour:17.5,
  set:{quality:1,turn:0,vol:.8,music:.5,left:false,seated:false,comfort:true,rumble:true,aim:true}};
export const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=(a,r=Math.random)=>a[r()*a.length|0];
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// Wertrauschen
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};
export const fbm=(x,y,o=4)=>{let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*noise(x,y);n+=a;a*=.5;x=x*2.03+17.1;y=y*2.03+9.7}return s/n};
// Ereignisse
const L={};
export const on=(e,f)=>{(L[e]||=[]).push(f)};
export const emit=(e,...a)=>{for(const f of L[e]||[])f(...a)};
// Szenen als Generatoren: yield Zahl = Sekunden warten, yield Funktion = warten bis wahr
let S=[];
export const script=(gen,tag='')=>{const s={g:gen(),w:0,f:null,tag};S.push(s);return s};
export const after=(sec,f,tag='')=>script(function*(){yield sec;f()},tag);
export const cancel=tag=>{for(const s of S)if(tag===undefined||s.tag===tag)s.dead=true};
export const tickScripts=dt=>{for(const s of S.slice()){if(s.dead)continue;if(s.f){if(!s.f())continue;s.f=null}s.w-=dt;if(s.w>0)continue;
  const r=s.g.next();if(r.done)s.dead=true;else if(typeof r.value==='function')s.f=r.value;else s.w=r.value||0}S=S.filter(s=>!s.dead)};

/** Grobe Sichtpruefung fuer Instanzen: hinter dem Kopf oder zu weit weg nicht zeichnen */
export const seen=(x,z,far,near=9)=>{const h=G.head;if(!h)return true;const dx=x-h.x,dz=z-h.z,d=Math.hypot(dx,dz);if(d<near)return true;return d<far&&(-dx*Math.sin(G.headYaw)-dz*Math.cos(G.headYaw))/d>(G.vr?.3:.35)};
