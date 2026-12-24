// Nebenaufgaben: freiwillig, machbar, aber nicht leicht. Jede hilft gegen sie.
import {G,V3,rng,on,emit,script,after,rnd,cancel} from './core.js';
import {A} from './assets.js';
import {W,flick,addFlame} from './world.js';
import {P,rumble,interact,removeInteract} from './player.js';
import {Y,away,voice,investigate,trap} from './yaga.js';
import {LO,dropLoose} from './grab.js';
import {roomAt} from './nav.js';
import {dynMesh} from './gfx.js';
import {sfx} from './audio.js';
import {message,subtitle} from './ui.js';
import {Q,flag,give,avail,save} from './story.js';
const F=k=>!!G.flags[k];
const STOVE=V3(6.05,.75,2.45),COF=[2.2,2.6];
const M={ // Titel, Zwischenstand, ab wann, Lohn
  fig:{t:()=>'Verbrenne ihre Strohpuppe im Ofen',n:'Auf ihrem Bett liegt eine Strohpuppe mit ihrem Haar. Wirf sie unten in den Ofen.',ok:()=>true,w:()=>message('Oben schreit etwas auf. Von nun an ist sie langsamer.',5)},
  eyes:{t:()=>`Zerschlage die Gläser mit ihren Augen (${G.flags.nEye||0} von 3)`,n:'Drei Gläser: im Bad, in der Küche, in der Ofenstube. Darin schwimmen Augen. Durch sie sieht sie dich. Aber Glas ist laut.',ok:()=>true,w:()=>message('Sie sieht jetzt schlechter.',5)},
  clock:{t:()=>'Halte alle drei Uhren an'+(run?` (noch ${Math.ceil(run.t)} s)`:''),n:'Zwei unten, eine oben auf dem Flur. Hast du die erste angehalten, bleiben dir 75 Sekunden für die anderen.',ok:()=>true,w:()=>{message('Die Zeit steht. Und sie mit ihr. Nutze es.',5);away(95)}},
  trap:{t:()=>'Sperr sie in die Vorratskammer',n:'Lock sie mit Lärm hinein, zum Beispiel mit einem Wurf. Dann beide Türen zu und den Riegel am Flur vor.',ok:()=>true,w:()=>{give('shell',1,1);message('Sie tobt hinter der Tür. Das hält nicht ewig.\n(In deiner Tasche: eine Salzpatrone)',5)}},
  skull:{t:()=>`Bring drei Schädel in den Sarg auf dem Dachboden (${inCof()} von 3)`,n:'Sie liegen im Bad, im Kinderzimmer und in der Vorratskammer. Trag sie heim, einen nach dem anderen oder in jeder Hand einen.',ok:()=>avail('attic'),w:()=>{give('shell',2,1);give('battery',2,1);message('Etwas seufzt. Dann ist es still.\n(In deiner Tasche: 2 Salzpatronen, 2 Batterien)',5)}}};
let order=[],act=[],AI=[],run=null,ann=0;
const inCof=()=>F('m_skull')?3:LO.filter(b=>b.k==='skull'&&!b.hold&&b.rest&&Math.hypot(b.pos.x-COF[0],b.pos.z-COF[1])<1.05&&b.pos.y>5.9).length;
export const sideTasks=()=>act.map(k=>[false,'Extra: '+M[k].t()]);
export const sideDone=()=>Object.keys(M).filter(k=>F('m_'+k)).length;
const done=k=>{if(F('m_'+k)||G.chapter<2)return;flag('m_'+k);sfx('chime',null,{v:.5,r:.8});rumble('both',.6,200);after(.4,M[k].w);refresh();};
function refresh(){act=order.filter(k=>!F('m_'+k)&&M[k].ok()).slice(0,2)}
export function setupMissions(seed){
  const R=rng(seed+5);order=Object.keys(M).map(k=>[R(),k]).sort((a,b)=>a[0]-b[0]).map(a=>a[1]);act=[];ann=0;run=null;for(const i of AI)removeInteract(i);AI=[];
  for(const k in M)Q.eff['m_'+k]=inst=>{if(k==='fig')Y.hex=.92;if(k==='eyes')Y.blind=.68;if(inst){for(const b of LO.slice())if(k==='fig'&&b.fig||k==='eyes'&&b.eyes)dropLoose(b)}};
  Y.hex=Y.blind=1;let ne=G.flags.nEye||0;for(const b of LO.slice()){if(b.fig)b.nm='Strohpuppe mit grauem Haar';if(b.eyes){b.nm='Glas voller Augen';if(ne-->0)dropLoose(b)}}
  // Uhren
  const c=dynMesh('wclock','corr1');c.position.set(10.25,4.35,5.13);W.rooms.corr1.add(c);(Q.objs||=[]).push(c);
  [['corr0',V3(9.1,1.5,5.5)],['gorn',V3(9.8,1.65,2.2)],['corr1',V3(10.25,4.6,5.2)]].forEach(([r,p],i)=>AI.push(interact({pos:p,r:.3,room:r,label:()=>run?.s.has(i)?'Steht still':'Uhr anhalten',on:()=>!F('m_clock')&&G.chapter>1&&!run?.s.has(i),use(){
    if(!run){run={t:75,s:new Set(),k:0};message('75 Sekunden. Zwei Uhren fehlen noch.',3)}run.s.add(i);sfx('click',p,{v:1,r:.6});sfx('thump2',p,{v:.4});if(run.s.size===3){run=null;done('clock')}else if(run.s.size===2)message('Noch eine.',1.5)}})));
  // Riegel an der Vorratskammer
  AI.push(interact({pos:V3(12.62,1.25,5.18),r:.26,room:'corr0',label:()=>Y.state==='trapped'?'Der Riegel hält. Noch.':'Riegel vorschieben',on:()=>W.doors.d_pan.open<.03&&G.chapter>1,use(){
    if(Y.state==='trapped')return;const p=V3(12.4,1.2,5.1);sfx('thump1',p,{v:.9,r:1.3});sfx('keys',p,{v:.5});emit('noise',{p,r:5,k:'tuer'});
    if(Y.on&&roomAt(Y.pos.x,Y.pos.z,Y.pos.y+.1)==='pantry'&&W.doors.d_gp.open<.03&&Y.state!=='catch'){trap(F('m_trap')?28:42);done('trap')}else message(Y.on&&roomAt(Y.pos.x,Y.pos.z,Y.pos.y+.1)==='pantry'?'Die Tür zur Ofenstube steht noch offen!':'Die Kammer ist leer. Der Riegel rutscht zurück.',2.6)}}));
}
on('broken',b=>{if(b.eyes&&G.mode==='play'){G.flags.nEye=(G.flags.nEye||0)+1;sfx('scream2',V3(b.pos.x,b.pos.y+3,b.pos.z),{v:.35,r:.8});flick(b.room,1.6,1.5);if(G.flags.nEye>=3)done('eyes');else{message(`Augen rollen über den Boden. Noch ${3-G.flags.nEye}.`,3);save()}}});
on('caught',()=>{run=null});
export function tickMissions(dt){
  if(G.chapter<2||G.chapter>3){return}
  if(run){run.t-=dt;run.k-=dt;if(run.k<0){run.k=run.t<15?.5:1;sfx('tick',null,{v:run.t<15?.5:.28,ui:1})}if(run.t<=0){run=null;message('Zu spät. Alle Uhren schlagen gleichzeitig.',4);sfx('chime',V3(9.1,1.6,5.5),{v:1.3,ref:4});emit('noise',{p:V3(9.1,1,5.7),r:26,k:'uhr'})}}
  // Puppe im Ofen
  for(const b of LO)if(b.fig&&!b.hold&&b.pos.distanceTo(STOVE)<1.25&&b.room==='gorn'||b.fig&&b.hold&&b.pos.distanceTo(STOVE)<.55){sfx('fire',STOVE,{v:1.1});sfx('scream2',V3(8,4,2),{v:1,r:.75,ref:5});flick('gorn',3,1.6);W.fire.gorn.k=2.2;after(2.5,()=>W.fire.gorn.k=1);dropLoose(b);done('fig');if(Y.on)investigate(V3(7.5,0,3.5),true);break}
  if(!F('m_skull')&&inCof()>=3)done('skull');
  // Neue Aufgabe ankuendigen, wenn es ruhig ist
  if((ann+=dt)>12&&Y.state!=='chase'&&!P.hidden&&!P.dead&&!G.reading&&!P.frozen){ann=0;refresh();for(const k of act)if(!G.flags['a_'+k]){G.flags['a_'+k]='1';sfx('whisp1',null,{v:.5});message('Neue Nebenaufgabe\n'+M[k].t(),4.5);after(5,()=>subtitle('Püppchen: „'+M[k].n+'“',9),'story');save();ann=-40;break}}
}
export const sideHint=()=>{const k=act[Math.random()*act.length|0];return k&&M[k].n};
