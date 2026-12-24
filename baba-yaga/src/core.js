// Gemeinsamer Zustand, Hilfen, Ablaufsteuerung fuer Szenen
import * as T from 'three';
export {T};
export const G={t:0,dt:0,paused:true,vr:false,mode:'menu',chapter:0,night:1,flags:{},diff:1,
  set:{quality:1,turn:0,move:1,sub:true,mic:false,left:false,seated:false,vol:1,diff:1,comfort:true,rumble:true,grain:1,bright:5,dark:1,lamp:1,sticky:0,hgt:0,scares:1,hints:1,v:3}};
export const V3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export const shuffle=a=>{a=a.slice();for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
export const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const L={};
export const on=(e,f)=>{(L[e]||=[]).push(f)};
export const emit=(e,...a)=>{for(const f of L[e]||[])f(...a)};
// Szenen als Generatoren: yield Zahl = warten (s), yield Funktion = warten bis wahr
let S=[];
export const script=(gen,tag='')=>{const s={g:gen(),w:0,f:null,tag};S.push(s);return s};
export const after=(s,f,tag='')=>script(function*(){yield s;f()},tag);
export const cancel=tag=>{for(const s of S)if(tag===undefined||s.tag===tag)s.dead=true};
export const running=tag=>S.some(s=>!s.dead&&s.tag===tag);
export const tickScripts=dt=>{
  for(const s of S.slice()){
    if(s.dead)continue;
    if(s.f){if(!s.f())continue;s.f=null}
    s.w-=dt;if(s.w>0)continue;
    const r=s.g.next();
    if(r.done)s.dead=true;else if(typeof r.value==='function')s.f=r.value;else s.w=r.value||0;
  }
  S=S.filter(s=>!s.dead);
};
