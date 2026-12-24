// Raumklang mit Hall, Verdeckung durch Waende/Tueren, Musikschichten
import {G,V3,rnd,clamp,pick,on} from './core.js';
import {A} from './assets.js';
import {hearing,roomAt} from './nav.js';
export const S={ctx:null,ear:V3(),on:new Set(),log:[]};
let ctx,master,dry,wet,verbs,ui;
export function initAudio(){
  if(ctx)return ctx;ctx=S.ctx=new(window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});
  master=ctx.createGain();const c=ctx.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.attack.value=.004;c.release.value=.2;master.connect(c);c.connect(ctx.destination);
  dry=ctx.createGain();dry.connect(master);ui=ctx.createGain();ui.connect(master);wet=ctx.createGain();wet.gain.value=.3;const v=ctx.createConvolver();wet.connect(v);v.connect(master);verbs={v};
  const mk=(d,k)=>{const n=ctx.sampleRate*d|0,b=ctx.createBuffer(2,n,ctx.sampleRate);for(let h=0;h<2;h++){const x=b.getChannelData(h);let l=0;for(let i=0;i<n;i++){const e=Math.pow(1-i/n,3.2);l+=((Math.random()*2-1)-l)*k;x[i]=l*e*(i<200?i/200:1)}}return b};
  verbs.room=mk(.7,.35);verbs.cell=mk(2.2,.22);verbs.yard=mk(1.6,.08);v.buffer=verbs.room;return ctx;
}
export const volume=v=>{master.gain.value=v};
export const resume=()=>ctx?.state!=='running'&&ctx?.resume();
let env='';
export function setEnv(r){const e=r==='yard'||r==='forest'?'yard':/^cell|corrC|stair|bath/.test(r)?'cell':'room';if(e===env)return;env=e;wet.gain.setTargetAtTime(0,ctx.currentTime,.05);setTimeout(()=>{verbs.v.buffer=verbs[e];wet.gain.setTargetAtTime(e==='room'?.22:e==='cell'?.42:.16,ctx.currentTime,.1)},220)}
/** Ton im Raum. o: v Lautstaerke, r Tempo, loop, ref Naehe, occ=false ohne Verdeckung, follow=Objekt mit position */
export function sfx(name,pos,o={}){
  const b=A.snd[name];S.log.push([G.t,name]);if(S.log.length>400)S.log.shift();
  const h={name,pos:pos?.isVector3?pos:pos?V3(pos.x,pos.y,pos.z):null,stop(f=.08){if(h.done)return;h.done=true;S.on.delete(h);if(h.g){h.g.gain.setTargetAtTime(0,ctx.currentTime,f/3);try{h.src.stop(ctx.currentTime+f*2)}catch{}}},vol(v){h.v=v;h.dirty=true;if(!h.pos&&h.g)h.g.gain.setTargetAtTime(v,ctx.currentTime,.08)},rate(r){if(h.src)h.src.playbackRate.setTargetAtTime(r,ctx.currentTime,.1)},dur:b?b.duration/(o.r||1):1};
  if(!b||!ctx||(ctx.state!=='running'&&!o.loop)){h.done=!o.loop;if(!b)console.warn('Ton fehlt',name);if(!b||ctx?.state!=='running')return h}
  if(S.on.size>46&&!o.loop&&(o.v??1)<.5)return h;
  const s=h.src=ctx.createBufferSource();s.buffer=b;s.loop=!!o.loop;s.playbackRate.value=o.r||1;const g=h.g=ctx.createGain();h.v=o.v??1;h.o=o;
  if(!pos){g.gain.value=o.fade?0:h.v;if(o.fade)g.gain.setTargetAtTime(h.v,ctx.currentTime,o.fade/3);s.connect(g);g.connect(o.ui?ui:dry)}
  else{const f=h.f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=18000;const p=h.p=ctx.createPanner();p.panningModel=o.far?'equalpower':'HRTF';p.distanceModel='inverse';p.refDistance=1;p.rolloffFactor=0;s.connect(f);f.connect(g);g.connect(p);p.connect(dry);g.connect(wet);place(h,true)}
  s.start(0,o.loop?Math.random()*b.duration:o.at||0,);s.onended=()=>{h.done=true;S.on.delete(h);try{g.disconnect();h.p?.disconnect()}catch{}};S.on.add(h);return h;
}
function place(h,now){
  const o=h.o,e=S.ear;let d=h.pos.distanceTo(e),k=1,m=1,q=h.pos;
  if(o.occ!==false&&G.mode!=='forest'){const r=hearing(h.pos,e);d=r.d;m=r.m;if(r.p!==h.pos){q=V3(r.p.x,r.p.y??h.pos.y,r.p.z).lerp(h.pos,.45)}}
  if(!Number.isFinite(d+m+q.x+q.y+q.z)){console.warn('Ton ohne Ort',h.name,d,m,q.x,q.y,q.z);return}
  const ref=o.ref||1.6;k=h.v*Math.pow(ref/Math.max(ref,d),1.15)*(.35+.65*m);const fr=clamp(18000*Math.pow(m,2.6)*Math.exp(-d*.035),260,18000),t=ctx.currentTime;
  if(now){h.g.gain.value=k;h.f.frequency.value=fr;h.p.positionX.value=q.x;h.p.positionY.value=q.y;h.p.positionZ.value=q.z}
  else{h.g.gain.setTargetAtTime(k,t,.07);h.f.frequency.setTargetAtTime(fr,t,.07);h.p.positionX.setTargetAtTime(q.x,t,.05);h.p.positionY.setTargetAtTime(q.y,t,.05);h.p.positionZ.setTargetAtTime(q.z,t,.05)}
}
// --- Schichten
const lay={};
export function layer(n,v,r){if(!ctx)return;let l=lay[n];if(!l){if(v<.004||ctx.state!=='running')return;l=lay[n]=sfx(n,null,{loop:true,v:0})}if(Math.abs((l.v||0)-v)>.004)l.vol(v);if(r)l.rate(r)}
export const stopLayers=()=>{for(const n in lay){lay[n].stop(.5);delete lay[n]}};
let pt=0,hb=0,cr=0;
export function tickAudio(dt,cam){
  if(!ctx||ctx.state!=='running')return;const l=ctx.listener,e=cam.matrixWorld.elements,t=ctx.currentTime;S.ear.set(e[12],e[13],e[14]);
  if(l.positionX){const s=(p,v)=>{p.value=v};s(l.positionX,e[12]);s(l.positionY,e[13]);s(l.positionZ,e[14]);s(l.forwardX,-e[8]);s(l.forwardY,-e[9]);s(l.forwardZ,-e[10]);s(l.upX,e[4]);s(l.upY,e[5]);s(l.upZ,e[6])}
  else{l.setPosition(e[12],e[13],e[14]);l.setOrientation(-e[8],-e[9],-e[10],e[4],e[5],e[6])}
  if((pt-=dt)<0){pt=.1;for(const h of S.on)if(h.p){if(h.o.follow)h.pos.setFromMatrixPosition(h.o.follow.matrixWorld);place(h)}}
}
/** Herzschlag: k 0..1 */
export function heart(dt,k){if(k<.08)return;if((hb-=dt)<0){hb=1.25-.72*k;sfx('heart',null,{v:.15+.75*k,r:1+.25*k});G.pulse=1}}
