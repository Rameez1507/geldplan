// Gegenstaende, Raetsel, Kapitel, Spielstand
import {T,G,V3,clamp,rnd,pick,rng,emit,on,script,after,cancel,shuffle,damp} from './core.js';
import {A} from './assets.js';
import {U,dynMesh,dropDyn,boxMesh,canvasTex,glowSprite,point,patch,skinned} from './gfx.js';
import {N,LV,roomAt,dropWall,floorY,roomPoint,los} from './nav.js';
import {W,addFlame,blackout,flick} from './world.js';
import {P,TOOLM,interact,removeInteract,warp,has,rumble,mainHand,offHand,hide,unlock,inp,noSlat} from './player.js';
import {Y,spawn,away,goTo,stun,voice,comeBack,investigate} from './yaga.js';
import {sfx} from './audio.js';
import {UI,Panel,F1,say,message,subtitle,fade,showNote,paper,place,parch,wrap} from './ui.js';
import {resetLoose,LO,dropLoose,tickGrab,tickGlint} from './grab.js';
import {resetParts,tickParts} from './parts.js';import {resetDread,tickDread,untrip} from './dread.js';
import {setupMissions,tickMissions,sideTasks,sideHint} from './missions.js';
import {ITEM,NOTES,PAGES,DEATH,NUMRU} from './text.js';
export const Q={items:[],code:[],digits:[],seed:0,notes:[],eff:{}};
const LET='БЖДЛФЯЮЩ',ROM=['I','II','III','IV'];
const F=k=>!!G.flags[k];
// --- Gegenstaende
const LAY={flashlight:[0,0,Math.PI/2],crowbar:[0,0,0],shotgun:[0,0,Math.PI/2],shell:[0,0,Math.PI/2],bottle:[0,0,0],comb:[0,0,0],k_iron:[0,0,0]};
const MODEL={k_attic:'key2',k_cell:'key3',k_iron:'key1',k_shed:'key3',k_gate:'key1',page:'papers',book:'book'};
const FLAT={key3:[Math.PI/2,0,0],shell:[Math.PI/2,0,0],flashlight:[Math.PI/2,0,.4],padlock:[0,0,0]};
let clothM;
function clothMesh(col,w,l,room){ // Band und Handtuch
  const g=new T.PlaneGeometry(w,l,4,14),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/l;p.setXYZ(i,p.getX(i)*(1-.25*Math.abs(Math.sin(y*5))),.012+.014*Math.sin(y*19+p.getX(i)*9/w*.1),p.getY(i)*.62+Math.sin(y*11)*w*.18)}g.computeVertexNormals();
  const t=canvasTex(64,256,(x)=>{x.fillStyle=col;x.fillRect(0,0,64,256);if(w>.1){x.fillStyle='#8e1b14';for(const y of[14,20,232,238])x.fillRect(0,y,64,4);x.font='22px serif';for(let i=0;i<3;i++){x.fillText('✶',6+i*20,48);x.fillText('✶',6+i*20,222)}}for(let i=0;i<256;i+=2){x.fillStyle='rgba(0,0,0,.08)';x.fillRect(0,i,64,1)}});
  const o=new T.Group();o.add(new T.Mesh(g,new T.MeshStandardMaterial({map:t,side:T.DoubleSide,roughness:.9})));return skinned(o,room);
}
export function mkModel(k,room){
  if(k==='ribbon')return clothMesh('#a3140f',.05,.5,room);if(k==='towel')return clothMesh('#c9c0a6',.36,.9,room);
  if(k==='page'||k==='note'){const m=new T.Mesh(new T.PlaneGeometry(.15,.2).rotateX(-Math.PI/2),noteMat(k));m.receiveShadow=true;const g=new T.Group();g.add(m);return skinned(g,room,{shadow:false})}
  const n=MODEL[k]||k,m=dynMesh(n,room);m.castShadow=!!{shotgun:1,crowbar:1,oilcan:1,ham:1,bread:1,bottle:1}[k];return m;
}
const nm={};
function noteMat(k){return nm[k]||=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.95,map:canvasTex(128,170,(x,w,h)=>{paper(x,w,h);x.fillStyle='rgba(30,18,10,.8)';x.font='9px serif';for(let i=0;i<13;i++)x.fillText('~ ~~~ ~~ ~~~~~ ~~ ~~~'.slice(0,12+Math.random()*10|0),12,20+i*11);if(k==='page'){x.fillStyle='#7a1410';x.font='16px serif';x.fillText('✶',104,20)}})})}
/** Gegenstand ablegen. at: Platzname oder [raum,x,y,z] */
export function put(k,at,o={}){
  const s=Array.isArray(at)?at:(([r,x,y,z])=>[r,x,(r==='yard'?0:A.level.rooms[r][4])+y,z])(A.level.spots[at]);
  const id=o.id||k+'@'+(typeof at==='string'?at:s.slice(1).map(v=>v.toFixed(1)).join());if(Q.taken.has(id))return null;
  const m=mkModel(k,s[0]),n=MODEL[k]||k,b=m.geometry?.boundingBox;const f=FLAT[n];
  if(f)m.rotation.set(...f);m.rotation.y+=o.yaw??((s[1]*7.3+s[3]*3.1)%6.28);m.position.set(s[1],s[2]+(f?.02:b?-b.min.y:.004)+.004,s[3]);
  if(k==='page'||k==='note')m.position.y=s[2]+.012;
  W.rooms[s[0]].add(m);
  const it={k,id,m,room:s[0],pos:m.position.clone().setY(m.position.y+(b&&!f?(b.max.y-b.min.y)*.45:.02)),o};
  it.i=interact({pos:it.pos,r:o.r||.2,room:s[0],label:()=>o.label||(k==='page'?'Tagebuchseite nehmen':k==='note'||k==='book'?'Lesen':(k==='k_iron'?'Eisernen Schlüssel':ITEM[k][0])+' nehmen'),use:()=>take(it)});
  Q.items.push(it);return it;
}
function dropItem(it){it.m.removeFromParent();if(it.m.isMesh)dropDyn(it.m);removeInteract(it.i);Q.items.splice(Q.items.indexOf(it),1)}
export const TOOLS=['doll','crowbar','bottle','shotgun','skull','bread','ham','comb','towel'];
export function give(k,n=1,quiet){
  P.items[k]=(P.items[k]||0)+n;if(TOOLS.includes(k)&&!P.tools.includes(k)){P.tools.push(k);if(!quiet)P.tool=k}else if(!quiet&&TOOLM[k]&&k!=='battery'&&k!=='shell')P.tool=k;
  if(!quiet&&ITEM[k]){message(ITEM[k][0]+(k==='battery'||k==='bottle'||k==='shell'?` (${P.items[k]})`:'')+'\n'+ITEM[k][1],3.6)}
}
export function takeAway(k,n=1){if(TOOLM[k]&&!['bottle','bread','shell','comb','towel'].includes(k))P.show={k,t:1.1,d:1.1};P.items[k]=Math.max(0,(P.items[k]||0)-n);if(!P.items[k]&&TOOLS.includes(k)){P.tools=P.tools.filter(t=>t!==k);if(P.tool===k)P.tool=P.tools[0]||'none'}else if(!P.items[k]&&P.tool===k)P.tool=P.tools[0]||'none'}
function take(it){
  const k=it.k;
  if(k==='note'||k==='book'){const n=NOTES[it.o.note];if(!Q.notes.includes(it.o.note))Q.notes.push(it.o.note);showNote(n[0],n[1],{cb:it.o.cb});emit('read',it.o.note);return}
  Q.taken.add(it.id);dropItem(it);rumble('both',.4,40);
  if(k==='page'){const i=P.pages++;sfx('drawer',G.head,{v:.2,r:1.7});showNote(`Tagebuch, Seite ${i+1} von 7`,PAGES[i]);emit('page',P.pages);save();return}
  sfx(k[1]==='_'?'keys':k==='bottle'?'glass':k==='shotgun'||k==='crowbar'?'clatter':'click',it.pos,{v:k==='bottle'?.12:.5,r:k==='bottle'?2:1});
  if(k==='flashlight'){give(k);P.bat=Math.max(P.bat,.55);after(3.8,()=>message(G.vr?'X: Taschenlampe an und aus':'F: Taschenlampe an und aus'))}
  else give(k);
  emit('take',k);save();
}
// --- Marker im Raum
function decal(txt,x,y,z,yaw,room,s=.5,col='#d8d3c4',font='bold 150px serif'){
  const t=canvasTex(256,256,(c)=>{c.clearRect(0,0,256,256);c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=font;for(let i=0;i<5;i++){c.globalAlpha=.3;c.fillText(txt[0],128+rnd(-2,2),148+rnd(-2,2))}c.font='bold 44px serif';c.globalAlpha=.8;if(txt[1])c.fillText(txt[1],128,38);c.globalCompositeOperation='destination-out';for(let i=0;i<700;i++){c.globalAlpha=rnd(.1,.6);c.fillRect(rnd(256),rnd(256),rnd(5),rnd(2))}});
  const m=new T.Mesh(new T.PlaneGeometry(s,s),new T.MeshLambertMaterial({map:t,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(x,y,z);m.rotation.y=yaw;W.rooms[room].add(m);Q.decals.push(m);return m;
}
const act=(pos,label,use,o={})=>{const i=interact({pos:V3(...pos),label:typeof label==='function'?label:()=>label,use,...o});Q.acts.push(i);return i};
/** Merker setzen; Wirkung sofort oder beim Laden */
export function flag(k,inst=false){if(F(k)&&!inst)return;G.flags[k]=1;Q.eff[k]?.(inst);if(!inst){emit('flag',k);save()}}
const noise=(p,r,k='laut')=>emit('noise',{p:V3(p.x,p.y,p.z),r,k});
const need=(t)=>{sfx('click',G.head,{v:.35,r:.6});message(t,2.6)};
// --- Aufbau
export function setup(seed){
  Q.seed=seed;const R=rng(seed),sh=a=>{a=a.slice();for(let i=a.length;i>1;){const j=R()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  Q.acts=[];Q.decals=[];Q.items=[];Q.taken||=new Set();Q.eff={};
  Q.code=[0,1,2,3].map(()=>R()*8|0);Q.digits=[0,1,2].map(()=>1+(R()*9|0));Q.wheel=[0,0,0,0].map(()=>R()*8|0);if(Q.wheel.join()===Q.code.join())Q.wheel[0]=(Q.wheel[0]+3)%8;
  // Notizen
  put('note','bed_night',{note:'start',id:'n_start',cb:()=>flag('read')});put('book','study_desk',{note:'book',id:'n_book',r:.25});put('note','kids_table2',{note:'kids',id:'n_kids'});put('note','study_floor',{note:'radio',id:'n_radio'});put('note',['study',2.95,3.815,9.15],{note:'safe',id:'n_safe'});put('note',['corr1',9.35,3.725,5.5],{note:'door',id:'n_door'});put('note',['yard',8.05,.012,11.55],{note:'yard',id:'n_yard',r:.3});
  if(!has('doll')&&!Q.taken.has('doll'))put('doll','bed_table',{id:'doll',yaw:3.3,label:'Püppchen nehmen'});
  const fl=sh(['corr1_ns','study_desk2','corr1_chair']);put('flashlight',fl[0]);
  const m=sh(['bath_cab','kit_cab','gorn_bench','spin_chest','pan_crate','yaga_ns','corr0_ns','study_sofa','seni_chest']);
  // eine oben, zwei unten: man muss durchs ganze Haus
  const up=['bath_cab','yaga_ns','study_sofa'],a=m.find(x=>up.includes(x)),b=m.filter(x=>!up.includes(x)).slice(0,2);[a,...b].forEach(s=>put('matry',s));
  put('fuse',sh(['pan_table','spin_basket','gorn_chest'])[0]);put('k_cell','yaga_chest');put('matches','kit_table');put('crowbar','attic_box',{r:.3});put('shotgun','attic_chest',{r:.3});put('ham','pan_box');put('bread','kit_table2');put('ribbon','spin_table');put('oilcan','shed_table');put('towel','par_bench',{r:.3});put('k_shed','par_table');
  for(const s of['attic_crate','c1_crate','shed_crate'])put('shell',s);
  for(const s of['gorn_table','kit_floor','bath_floor','cC_box','banya_table'])put('bottle',s);
  sh([fl[1],'kids_bed','yaga_floor','corr0_floor','seni_crate','c1_box','c3_floor','spin_chest']).filter(s=>!Q.items.some(i=>i.id.endsWith('@'+s))).slice(0,6).forEach(s=>put('battery',s));
  ['bath_tub','kids_floor','gorn_rock','c3_bed','attic_floor','yard_dog','yard_stump'].forEach((s,i)=>put('page',s,{id:'page'+i}));
  // Kreidezeichen
  const c=Q.code.map(i=>LET[i]);decal([c[0],ROM[0]],4.885,1.75,3.75,-Math.PI/2,'kitchen');decal([c[1],ROM[1]],10.115,4.55,3.0,Math.PI/2,'kids');decal([c[2],ROM[2]],3.85,-1.45,4.885,Math.PI,'cell1');decal([c[3],ROM[3]],9.885,7.3,3.1,-Math.PI/2,'attic');
  decal(['✞'],7.5,-1.1,.115,0,'cell2',.7,'#5a0d08');decal(['НЕ СПИ'],1.0,4.7,4.885,Math.PI,'bed',.9,'#4a0a07','bold 56px serif');decal(['ОНА СЛЫШИТ'],3.9,1.75,6.685,Math.PI,'corr0',1,'#5a5048','bold 38px serif');decal(['БЕГИ'],13.885,-1.3,5.9,-Math.PI/2,'corrC',.8,'#4a0a07','bold 78px serif');
  resetLoose();resetParts(seed);resetDread(seed);{const D=rng(seed+3),L=['kids','pantry','spin','corr1','study','gorn','bath','cell3'].map(r=>[D(),r]).sort((a,b)=>a[0]-b[0]);for(const r in W.lamp){W.lamp[r].dead=W.lamp[r].dead2=false}for(const[,r]of L.slice(0,4+G.diff))if(W.lamp[r])W.lamp[r].dead2=true}doorsSetup();shelf();fusebox();radio();safe();altar();front();yard();animals();phone();setupMissions(seed);
  // Verstecke
  for(const id in A.level.hides){const h=A.level.hides[id],t=h[7];act([h[1]+(t==='schrank'||t==='sarg'?-Math.sin(h[4]*Math.PI/180)*.32:0),t==='bett'?h[2]+.25:h[2]-.2,h[3]+(t==='schrank'||t==='sarg'?-Math.cos(h[4]*Math.PI/180)*.32:0)],t==='bett'?'Unter das Bett kriechen':t==='schrank'?'In den Schrank':t==='sarg'?'In den Sarg':t==='heu'?'Ins Heu':'Hinter das Fass ducken',()=>hide(id),{r:.42,room:h[0],hideId:id})}
}
export function teardown(){for(const i of Q.items.slice())dropItem(i);for(const a of Q.acts||[])removeInteract(a);for(const d of Q.decals||[])d.removeFromParent();for(const o of Q.objs||[]){o.removeFromParent();if(o.isMesh)dropDyn(o)}Q.objs=[];Q.radio?.stop?.();Q.radio=null;Q.flames?.forEach(f=>f.on=false);Q.flames=[]}
const add=(r,o)=>{W.rooms[r].add(o);(Q.objs||=[]).push(o);return o};
// --- Tueren
const LOCK={d_attic:'k_attic',d_cell:'k_cell',d_shed:'k_shed'};
export const avail=r=>{if(r==='attic')return F('o_d_attic');if(/^cell|corrC/.test(r))return F('o_d_cell');if(r==='shed')return F('o_d_shed');if(r==='yard'||r==='banya'||r==='parilka')return F('free');return true};
Y.avail=avail;
function doorsSetup(){
  for(const d of W.doorList){d.open=d.to=0;d.ang=0;d.locked=LOCK[d.k]||null;d.byHer=false;
    if(d.k==='front')continue;
    if(LOCK[d.k])Q.eff['o_'+d.k]=()=>{d.locked=null};
    const i=act([d.pos.x,d.pos.y,d.pos.z],()=>d.locked?(d.locked==='bann'||d.locked==='riegel'?'Verschlossen':has(d.locked)?'Aufschließen':'Abgeschlossen'):d.to?'Tür schließen':P.low?'Tür leise öffnen':'Tür öffnen',()=>{
      if(d.locked){if(has(d.locked)){const k=d.locked;takeAway(k);sfx('keys',d.pos,{v:.8});flag('o_'+d.k);noise(d.pos,3,'tuer');after(.5,()=>d.set(1,P.pos))}else{sfx('knock',d.pos,{v:.35,r:1.5});noise(d.pos,3,'tuer');message(d.locked==='riegel'?'Sie wirft sich von innen dagegen!':d.locked==='bann'?'Von außen verriegelt.':d.k==='d_attic'?'Abgeschlossen. Ein kleines Schloss.':d.k==='d_cell'?'Abgeschlossen. Es riecht nach Erde.':'Abgeschlossen.',2.4)}return}
      const q=P.low;d.set(d.to?0:1,P.pos,q?.4:1.1,q?.35:1);noise(d.pos,q?1.5:4,'tuer')},{r:.42,door:d,room:d.a==='yard'?d.b:d.a});
    // Der Griffpunkt wandert mit dem Tuerblatt
    i.tick=()=>{const m=d.p.matrixWorld.elements;i.pos.set(m[12]+m[0]*.62,d.pos.y,m[14]+m[2]*.62)};
  }
}
// --- Regal im Kinderzimmer
function shelf(){
  let n=G.flags.nMat||0;const draw=i=>{const m=dynMesh('matry','kids');const s=[1,.82,.66][i];m.scale.setScalar(s);m.position.set(10.24+i*.17,3.9-m.geometry.boundingBox.min.y*s,.74);m.rotation.y=.1;add('kids',m)};for(let i=0;i<n;i++)draw(i);
  act([10.45,4.0,.72],()=>has('matry')?`Matrjoschka abstellen (${n} von 3)`:`Drei runde Abdrücke im Staub (${n} von 3)`,()=>{if(!has('matry'))return need('Hier standen einmal drei Figuren.');takeAway('matry');draw(n);n++;G.flags.nMat=n;sfx('click',V3(10.4,4,.7),{v:.7,r:.7});if(n===3)flag('matry');else save()},{r:.35,room:'kids',on:()=>!F('matry')});
  Q.eff.matry=inst=>{if(!inst){sfx('mbox',V3(10.5,3.9,.6),{v:.9});sfx('drawer',V3(10.5,3.6,.7),{v:.8});message('Unter den Figuren springt ein Fach auf.');noise({x:10.5,y:3.5,z:.7},6);after(1.2,()=>flick('kids',2))}put('k_attic',['kids',10.62,3.9,.82],{r:.25})};
}
// --- Strom
function fusebox(){
  act([2.6,-1.35,.5],()=>Q.trip?'Hebel wieder hochdrücken':F('power')?'Sicherungskasten summt':has('fuse')?'Sicherung einsetzen':'Eine Sicherung fehlt',()=>{if(Q.trip)return untrip();if(F('power'))return;if(!has('fuse'))return need('Ein Steckplatz ist leer.');takeAway('fuse');flag('power')},{r:.32,room:'cell1'});
  Q.eff.power=inst=>{for(const r in W.lamp){W.lamp[r].dead=!!W.lamp[r].dead2;W.lamp[r].k=.72}blackout(true);if(!inst){sfx('zap',V3(2.6,-1.4,.5),{v:1});sfx('thump1',V3(2.6,-1.4,.5),{v:.8});for(const r in W.lamp)flick(r,rnd(1.5,4.5),1.4);message('Irgendwo oben springt ein Radio an.');noise({x:2.6,y:-2,z:.6},9);after(3,()=>{if(!Y.on)comeBack('gorn')})}hum()};
}
function hum(){Q.humS?.stop?.();Q.humS=sfx('hum',V3(2.6,-1.4,.5),{loop:true,v:.25,ref:1})}
let rt=0,ri=-1;
function radio(){act([4.4,3.3,10.45],()=>F('power')?'Radio: zuhören':'Ein altes Rundfunkgerät. Kein Strom.',()=>{if(F('power')){ri=-1;rt=0}else need('Tot.')},{r:.4,room:'study'})}
function tickRadio(dt){
  if(!F('power')||F('iron')&&F('l_iron')){return}if(Q.trip){Q.radio?.stop?.();Q.radio=null;return}const p=V3(4.4,3.3,10.5);if(!Q.radio||Q.radio.done)Q.radio=sfx('static',p,{loop:true,v:.3,ref:1.4});
  if((rt-=dt)<0){ri++;if(ri===0){say('r_att',p,{v:.95,ref:2,maxd:5});rt=4.6}else if(ri<=3){const n=Q.digits[ri-1];const h=sfx('r_n'+n,p,{v:1,ref:2});if(P.room==='study'||G.head.distanceTo(p)<5)subtitle('Radio: „… '+NUMRU[n]+' …“',1.7);rt=2.1}else{ri=-1;rt=9}}
}
// --- Tresor
function safe(){
  const st=[0,0,0];const pan=Q.safeP||=new Panel(.44,.3,1100);if(!pan.m.parent)UI.scene.add(pan.m);pan.m.visible=false;
  const dr=()=>pan.draw((x,w,h,p)=>{parch(x,w,h);x.fillStyle='#cdb58c';x.textAlign='center';for(let i=0;i<3;i++){const X=w*(.2+i*.3);p.btn(X-w*.1,h*.1,w*.2,h*.16,'▲',()=>{st[i]=(st[i]+1)%10;dr();chk()});p.btn(X-w*.1,h*.58,w*.2,h*.16,'▼',()=>{st[i]=(st[i]+9)%10;dr();chk()});x.fillStyle='#f2dfb8';x.font=`bold ${h*.24}px ${F1}`;x.fillText(st[i],X,h*.43)}p.btn(w*.3,h*.8,w*.4,h*.14,'Zurück',()=>shut())});
  const shut=()=>{pan.m.visible=false;G.reading=false;if(!G.vr)import('./player.js').then(m=>m.lock())};
  const chk=()=>{sfx('click',V3(.65,3.6,10.35),{v:.5});if(st.join()===Q.digits.join()){shut();flag('iron')}};
  act([.88,3.55,10.1],()=>F('iron')?'Leer':'Tresor: drei Zahlen',()=>{if(F('iron'))return;dr();place(pan,.6,-.08);G.reading=true;if(!G.vr)unlock()},{r:.4,room:'study',on:()=>!F('iron')});
  Q.eff.iron=inst=>{if(!inst){sfx('door_open',V3(.65,3.5,10.3),{v:.8,r:.7});sfx('thump2',V3(.65,3.5,10.3),{v:.6});message('Der Tresor öffnet sich.')}put('k_iron',['study',1.05,3.0,9.95],{r:.3})};
}
// --- Altar: Weiss, Rot, Schwarz
const CAND=[['weiße',0xd8d0bc],['rote',0x7a100a],['schwarze',0x0c0a0a]];
function altar(){
  const lit=[];Q.flames||=[];W.fire.cell2.k=F('skull')?1:.55;const fl=[];
  [1,2,0].forEach((c,i)=>{const x=7.2+i*.3,y=-1.98,z=.72,g=new T.Group();g.add(new T.Mesh(new T.CylinderGeometry(.024,.028,.17,10).translate(0,.085,0),new T.MeshStandardMaterial({color:CAND[c][1],roughness:.55})));skinned(g,'cell2');g.position.set(x,y,z);add('cell2',g);const f=addFlame(x,y+.165,z,.075,'cell2',F('skull'));Q.flames.push(f);fl[c]=f;
    act([x,y+.1,z],()=>has('matches')?`${CAND[c][0]} Kerze anzünden`.replace(/^./,q=>q.toUpperCase()):'Eine '+CAND[c][0]+' Kerze',()=>{if(!has('matches'))return need('Ich brauche Feuer.');if(f.on)return;sfx('match',V3(x,y,z),{v:.8});f.on=true;lit.push(c);if(lit.length===3){if(lit.join()==='0,1,2')after(.8,()=>flag('skull'));else after(1,()=>{for(const q of fl)q.on=false;lit.length=0;sfx('whoosh',V3(7.5,-1.9,.8),{v:1});sfx('scream2',V3(7.5,-1.5,1),{v:.9,r:.7});voice('rider',true);W.fire.cell2.k=.12;after(5,()=>W.fire.cell2.k=.55);message('Ein Luftzug löscht alle drei. Falsche Reihenfolge.');emit('altarfail');if(Y.on)investigate(V3(7.5,-2.8,3),true);else comeBack('cell1')})}},{r:.16,room:'cell2',on:()=>!F('skull')})});
  const sk=dynMesh('skull','cell2');sk.position.set(7.5,-1.98-sk.geometry.boundingBox.min.y,.42);add('cell2',sk);Q.skullM=sk;const e1=glowSprite(0xff8a30,.16,.0);e1.position.set(7.5,-1.86,.53);add('cell2',e1);
  if(F('t_skull')){sk.visible=false}
  Q.eff.skull=inst=>{for(const q of fl)q.on=true;W.fire.cell2.k=1;e1.material.opacity=.9;if(!inst){sfx('fire',V3(7.5,-1.9,.5),{v:.8});sfx('laugh2',V3(7.5,-1.6,.5),{v:.8,r:.7});flick('corrC',4,1.5);message('Die Augen des Schädels beginnen zu brennen.')}};
  act([7.5,-1.86,.45],'Schädel nehmen',()=>flag('t_skull'),{r:.2,room:'cell2',on:()=>F('skull')&&!F('t_skull')});
  Q.eff.t_skull=inst=>{sk.visible=false;e1.visible=false;if(!inst){give('skull');emit('take','skull')}};
}
// --- Haustuer mit vier Sperren
const ZI=10.84;
function front(){
  const d=W.doors.front;d.locked='bann';
  const pl=dynMesh('padlock','seni');pl.scale.setScalar(1.25);pl.position.set(7.86,1.02,ZI);pl.rotation.y=Math.PI;add('seni',pl);
  Q.eff.l_iron=inst=>{pl.visible=false;if(!inst){takeAway('k_iron');sfx('keys',pl.position,{v:1});sfx('clatter',pl.position,{v:.9});noise(pl.position,6);tell()}};
  act([7.86,1.12,ZI-.04],()=>has('k_iron')?'Vorhängeschloss aufschließen':'Eisernes Vorhängeschloss',()=>has('k_iron')?flag('l_iron'):need('Eisen. Das braucht den passenden Schlüssel.'),{r:.16,room:'seni',on:()=>!F('l_iron')});
  const B=[];[[.42,.05],[1.72,-.07],[2.0,.04]].forEach(([y,r],i)=>{const b=boxMesh([[0,0,0,1.5,.15,.035,6,r],[-.62,-.62*r,-.02,.03,.03,.02,4],[.62,.62*r,-.02,.03,.03,.02,4]],'seni');b.position.set(7.5,y,ZI-.03);add('seni',b);B.push(b)});
  let nb=G.flags.nB||0;for(let i=0;i<nb;i++)B[i].visible=false;
  act([7.5,1.72,ZI-.05],()=>has('crowbar')?`Brett abhebeln (${nb} von 3). Laut!`:'Vernagelte Bretter',()=>{if(!has('crowbar'))return need('Holz. Mit bloßen Händen keine Chance.');const b=B[nb];if(!b||b.t)return;b.t=1;P.tool='crowbar';P.swing=1;sfx('crack',b.position,{v:1});noise(b.position,16);rumble('both',.9,180);script(function*(){let v=0,k=0;while(b.position.y>.06&&k<1.5){k+=G.dt;v+=9*G.dt;b.position.y-=v*G.dt;b.position.z-=.5*G.dt;b.rotation.x-=2*G.dt;yield 0}b.position.y=.04;b.rotation.x=-Math.PI/2;sfx('clatter',b.position,{v:.9})});nb++;G.flags.nB=nb;if(nb===3)after(.4,()=>flag('l_wood'));else save()},{r:.32,room:'seni',on:()=>!F('l_wood')});
  Q.eff.l_wood=inst=>{if(inst)B.forEach(b=>b.visible=false);else tell()};
  // Buchstabenraeder
  const tex=canvasTex(1024,128,(x)=>{x.fillStyle='#6b5a3a';x.fillRect(0,0,1024,128);for(let i=0;i<400;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*.12})`;x.fillRect(Math.random()*1024,Math.random()*128,Math.random()*60,2)}x.fillStyle='#120b06';x.font='bold 92px serif';x.textAlign='center';x.textBaseline='middle';for(let i=0;i<8;i++){x.save();x.translate(i*128+64,66);x.rotate(-Math.PI/2);x.fillText(LET[i],0,0);x.restore();x.fillRect(i*128,0,3,128)}});
  const w=[];const bk=boxMesh([[0,0,.012,.47,.17,.02,11]],'seni');bk.position.set(7.2,1.36,ZI);add('seni',bk);
  const ang=i=>(i+.5)/8*Math.PI*2; // Buchstabe i nach vorn (-z)
  for(let i=0;i<4;i++){const g=new T.Group(),m=new T.Mesh(new T.CylinderGeometry(.056,.056,.088,32,1).rotateZ(Math.PI/2),new T.MeshStandardMaterial({map:tex,roughness:.5,metalness:.2}));g.add(m);skinned(g,'seni');g.position.set(7.2+(1.5-i)*.105,1.36,ZI-.02);m.rotation.x=wheelAng(Q.wheel[i]);add('seni',g);w.push(m);
    act([g.position.x,1.36,ZI-.07],()=>`Rad ${ROM[i]}: ${LET[Q.wheel[i]]}`,()=>{Q.wheel[i]=(Q.wheel[i]+1)%8;w[i].tx=wheelAng(Q.wheel[i]);sfx('click',g.position,{v:.6,r:.8});noise(g.position,1.5);if(Q.wheel.join()===Q.code.join())after(.5,()=>flag('l_sign'))},{r:.075,room:'seni',on:()=>!F('l_sign')})}
  Q.wheels=w;
  Q.eff.l_sign=inst=>{if(inst)Q.wheel=Q.code.slice();w.forEach((m,i)=>m.tx=wheelAng(Q.code[i]));if(!inst){sfx('thump1',V3(7.2,1.4,ZI),{v:1});tell()}};
  // Siegel
  const s=new T.Mesh(new T.PlaneGeometry(.62,.62),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,map:canvasTex(256,256,(x)=>{x.strokeStyle='#ff3a18';x.lineWidth=4;x.shadowColor='#ff2000';x.shadowBlur=14;x.beginPath();x.arc(128,128,108,0,7);x.stroke();x.beginPath();x.arc(128,128,80,0,7);x.stroke();for(let i=0;i<8;i++){const a=i*Math.PI/4;x.beginPath();x.moveTo(128+80*Math.cos(a),128+80*Math.sin(a));x.lineTo(128+80*Math.cos(a+Math.PI*.75),128+80*Math.sin(a+Math.PI*.75));x.stroke()}x.fillStyle='#ff5a30';x.font='22px serif';x.textAlign='center';for(let i=0;i<12;i++){x.save();x.translate(128,128);x.rotate(i*Math.PI/6);x.fillText('ѪѦѮѰѲѴѠѢѨѬѾҀ'[i],0,-87);x.restore()}})}));s.position.set(7.5,1.12,ZI-.09);s.rotation.y=Math.PI;add('seni',s);Q.seal=s;
  act([7.5,1.0,ZI-.1],()=>P.tool==='skull'?'Schädel vor das Siegel halten':has('skull')?'Glühendes Siegel (Schädel in die Hand nehmen)':'Glühendes Siegel',()=>{if(P.tool!=='skull')return need('Bann. Es zieht einem die Wärme aus den Fingern.');flag('l_ban')},{r:.2,room:'seni',on:()=>!F('l_ban')});
  Q.eff.l_ban=inst=>{if(inst){s.visible=false;return}sfx('whoosh',s.position,{v:1});sfx('scream2',s.position,{v:.7,r:.6});script(function*(){for(let t=0;t<1.6;t+=G.dt){s.scale.setScalar(1+t*.7);s.material.opacity=1-t/1.6;s.rotation.z+=G.dt*4;point(2,s.position,4,RD,1-t/1.6);yield 0}s.visible=false;point(2,null,1,RD,0)});tell()};
  act([7.62,1.02,ZI],()=>allLocks()?'Die Haustür aufstoßen':`Haustür: noch ${4-nLocks()} Sperren`,()=>{if(!allLocks())return need('Eisen, Holz, Zeichen, Bann. Erst wenn alle vier fort sind.');flag('free')},{r:.24,room:'seni',on:()=>!F('free')});
  act([7.5,1.02,11],()=>d.to?'Haustür schließen':'Haustür öffnen',()=>{d.set(d.to?0:1,P.pos,.9);noise(d.pos,8,'tuer')},{r:.42,door:d,room:'seni',on:()=>F('free')}).tick=function(){const m=d.p.matrixWorld.elements;this.pos.set(m[12]+m[0]*.62,1.02,m[14]+m[2]*.62)};
  Q.eff.free=inst=>{d.locked=null;G.chapter=Math.max(G.chapter,3);if(!inst){d.set(1,V3(7.5,0,9),.5);noise(d.pos,14,'tuer');chapterCard(3);emit('chapter',3)}};
}
const RD=new T.Color(1,.2,.06);
const wheelAng=i=>Math.PI/2*3-(i+.5)/8*Math.PI*2;
export const nLocks=()=>['l_iron','l_wood','l_sign','l_ban'].filter(F).length,allLocks=()=>nLocks()===4;
const tell=()=>{const n=4-nLocks();after(1.2,()=>message(n?`Noch ${n} ${n===1?'Sperre hält':'Sperren halten'} die Tür.`:'Nichts hält die Tür mehr.'));if(!n)after(3.5,()=>say('d_run',null,{v:.8}))};
// --- Telefon im Flur
function phone(){
  act([.42,.8,5.5],()=>Q.ring?'Abheben':'Telefon. Die Leitung ist tot.',()=>{if(!Q.ring){sfx('click',V3(.42,.8,5.5),{v:.5});return}Q.ring.stop();Q.ring=null;const k=Q.pn=(Q.pn||0)%3+1;after(.5,()=>{say('r_phone'+k,V3(.5,.95,5.5),{v:1,ref:2.5});if(k===2)after(2.6,()=>emit('behind'))})},{r:.3,room:'corr0'});
}
export function ring(){if(Q.ring)return;const p=V3(.42,.8,5.5);Q.ring=sfx('phone',p,{loop:true,v:1,ref:2.5});const h=Q.ring;after(16,()=>{if(Q.ring===h){h.stop();Q.ring=null}});after(6,()=>{if(Q.ring===h&&Y.on)investigate(V3(1.2,0,5.9))})}
// --- Hof
function yard(){
  // Brunnen
  let cr=false;act([14.5,1.1,23.2],()=>F('well')?'Brunnen':cr?'…':'Kurbel drehen. Laut!',()=>{if(F('well')||cr)return;cr=true;const p=V3(14.5,1,24);sfx('crank',p,{v:1,ref:2.5});let n=0;script(function*(){while(n<4){noise(p,13);rumble('both',.4,300);yield 1.4;n++;if(Math.hypot(P.pos.x-14.5,P.pos.z-24)>3){cr=false;message('Die Kurbel rutscht zurück.');sfx('splash',p,{v:1});return}}flag('well')})},{r:.5,room:'yard',on:()=>!F('well')});
  Q.eff.well=inst=>{if(!inst){sfx('splash',V3(14.5,0,24),{v:.8});message('Am Eimer hängt ein Schlüssel.')}put('k_gate',['yard',14.05,1.0,23.35],{r:.3})};
  // Tor: Oel, Band, Schluessel
  const birch=birchTree();birch.position.set(4.35,0,30.9);add('yard',birch);Q.birch=birch;
  act([4.05,1.55,31.9],()=>has('oilcan')?'Angeln ölen':'Verrostete Torangeln',()=>{if(!has('oilcan'))return need('Bei der kleinsten Bewegung würde es im ganzen Wald kreischen.');flag('g_oil')},{r:.3,room:'yard',on:()=>!F('g_oil')});
  act([4.7,1.75,31.1],()=>has('ribbon')?'Der Birke das Band umbinden':'Birkenzweige schlagen nach dir',()=>{if(!has('ribbon')){sfx('whoosh',V3(4.6,1.7,31),{v:.8});P.shake=.5;rumble('both',.7,120);return need('Die Zweige peitschen dir ins Gesicht.')}flag('g_rib')},{r:.32,room:'yard',on:()=>!F('g_rib')});
  act([6.25,1.2,31.85],()=>!F('g_rib')?'Die Birke lässt dich nicht heran':!F('g_oil')?'Tor (die Angeln sind rostig)':has('k_gate')?'Tor aufschließen und rennen':'Tor: abgeschlossen',()=>{if(!F('g_rib')||!F('g_oil'))return need(!F('g_rib')?'Die Zweige halten das Tor zu.':'Erst muss Öl an die Angeln.');if(!has('k_gate'))return need('Abgeschlossen.');takeAway('k_gate');flag('gate')},{r:.32,room:'yard',on:()=>!F('gate')});
  Q.eff.g_oil=inst=>{if(!inst){takeAway('oilcan');sfx('drip',V3(4,1.5,31.9),{v:1});message('Die Angeln schlucken das Öl.')}};
  Q.eff.g_rib=inst=>{const r=mkModel('ribbon','yard');r.rotation.x=Math.PI/2;r.position.set(4.45,1.6,31.02);add('yard',r);birch.calm=true;if(!inst){takeAway('ribbon');sfx('whisp2',V3(4.5,1.8,31),{v:.9});message('Die Birke hebt ihre Zweige.')}};
  Q.eff.gate=inst=>{if(N.gate)dropWall(N.gate);W.gateOpen=1;if(!inst)emit('escape')};
  // Hund: nur Augen im Dunkel der Huette
  const ey=[new T.Vector3(10.05,.42,28.98),new T.Vector3(10.19,.42,28.93)].map(p=>{const s=glowSprite(0xff3a10,.07,.0);s.position.copy(p);add('yard',s);return s});Q.dog={ey,t:0};
  Q.eff.dog=()=>{ey.forEach(e=>e.visible=false)};
}
let bg;
export function birchTree(h=6.5,seed=2){
  const R=rng(seed),P0=[],N0=[],UV=[],I=[];const tube=(a,b,r0,r1,n)=>{const d=b.clone().sub(a),l=d.length();d.normalize();const u=V3(d.y>.9?1:0,d.y>.9?0:1,0).cross(d).normalize(),w=d.clone().cross(u),k=P0.length/3;for(let j=0;j<2;j++)for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,x=Math.cos(t),y=Math.sin(t),r=j?r1:r0,c=j?b:a;const nx=u.x*x+w.x*y,ny=u.y*x+w.y*y,nz=u.z*x+w.z*y;P0.push(c.x+nx*r,c.y+ny*r,c.z+nz*r);N0.push(nx,ny,nz);UV.push(i/n*Math.max(1,Math.round(r0*8)),c.y*.45)}for(let i=0;i<n;i++)I.push(k+i,k+i+1,k+n+1+i,k+i+1,k+n+2+i,k+n+1+i)};
  let p=V3(0,-.2,0),r=.13;const nS=5;for(let i=0;i<nS;i++){const q=V3(p.x+(R()-.5)*.35,p.y+h/nS,p.z+(R()-.5)*.35);tube(p,q,r,r*.78,i?6:8);if(i>0)for(let k=0;k<3;k++){const a=R()*6.3,l=.7+R()*1.1,b=p.clone().lerp(q,R()),c=b.clone().add(V3(Math.cos(a)*l*.6,l*.55,Math.sin(a)*l*.6)),d=c.clone().add(V3(Math.cos(a)*l*.7,-.15-R()*.5,Math.sin(a)*l*.7));tube(b,c,r*.32,r*.17,4);tube(c,d,r*.17,.004,3)}p=q;r*=.78}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P0,3));g.setAttribute('normal',new T.Float32BufferAttribute(N0,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setIndex(I);
  if(seed!==2)return g;const o=new T.Group();o.add(new T.Mesh(g,new T.MeshStandardMaterial({map:A.tex.birch,roughness:.9})));
  // haengende Zweige vor dem Tor
  const br=new T.Group();for(let i=0;i<9;i++){const m=new T.Mesh(new T.CylinderGeometry(.012,.002,1.7,4).translate(0,-.85,0),o.children[0].material);m.position.set(.25+i*.27,2.9-Math.abs(i-4)*.07,.55+((i*7)%3)*.1);m.rotation.set(rnd(-.2,.2),0,rnd(-.25,.25));m.userData.z=m.rotation.z;br.add(m)}const arm=new T.Mesh(new T.CylinderGeometry(.02,.05,2.9,6).rotateZ(Math.PI/2-.12),o.children[0].material);arm.position.set(1.35,2.85,.6);br.add(arm);o.add(br);o.userData.br=br;
  const s=skinned(o,'yard');s.br=br;return s;
}
// --- Kater Bajun und Hund
function animals(){
  const c=Q.cat||={g:new T.Group()};if(!c.g.children.length){const m=A.glb.cat;c.g.add(m.scene);c.mx=new T.AnimationMixer(m.scene);c.a=c.mx.clipAction(m.animations[0]);c.a.play();skinned(c.g,'gorn',{bright:1.5});for(const s of[-1,1]){const e=glowSprite(0xd8c22a,.028,.9);e.position.set(s*.026,.262,.262);c.g.add(e);(c.e||=[]).push(e)}}
  c.g.position.set(7.35,0,1.55);c.g.rotation.y=.5;W.rooms.gorn.add(c.g);c.t=8;c.g.visible=!F('cat');
  act([7.35,.25,1.6],()=>has('ham')?'Dem Kater den Schinken geben':'Kot Bajun, der Kater. Er mustert dich.',()=>{if(!has('ham')){sfx('meow1',c.g.position,{v:1});noise(c.g.position,7);message('Er ist hungrig. Und nachtragend.',2.6);return}takeAway('ham');flag('cat')},{r:.3,room:'gorn',on:()=>!F('cat')});
  Q.eff.cat=inst=>{if(inst){c.g.visible=false}else{sfx('chew',c.g.position,{v:1});after(3.4,()=>{sfx('meow2',c.g.position,{v:.8});say('d_good',null,{v:.7});script(function*(){for(let t=0;t<4;t+=G.dt){c.walk=true;c.g.position.z+=G.dt*.7;c.g.rotation.y=0;yield 0}c.walk=false;c.g.visible=false})})}put('comb',['gorn',7.35,.0,1.6],{r:.25})};
}
let dogT=0;
function tickYard(dt){
  const D=Q.dog;if(Q.birch){const b=Q.birch.br,c=Q.birch.calm;if(W.seeYard)b.children.forEach((m,i)=>{if(m.userData.z!==undefined){m.rotation.z=m.userData.z*(c?.3:1)+Math.sin(G.t*(c?.8:3.1)+i*1.7)*(c?.05:.28);m.rotation.x=c?-1.25:Math.sin(G.t*2.3+i)*.2}})}
  if(W.gateOpen&&W.gateK!==1){W.gateK=Math.min(1,(W.gateK||0)+dt*.7);const e=W.gateK;W.gateL.rotation.y=-e*1.7;W.gateR.rotation.y=e*1.7}
  if(!D||F('dog')||!F('free'))return;const d=Math.hypot(P.pos.x-10.1,P.pos.z-28.8);const bl=Math.sin(G.t*.8)>-.94;D.ey.forEach(e=>{e.visible=bl;e.material.opacity=d<11?.9:.3});
  if(P.room!=='yard'||P.dead)return;
  if((dogT-=dt)<0){if(d<8.5){dogT=rnd(2.2,3.4);sfx('dog',V3(10.1,.5,29),{v:1.1,ref:3});noise({x:10.1,y:0,z:28.5},24,'hund');if(!D.told){D.told=1;message('Etwas zerrt an einer Kette.')}}else if(d<13){dogT=4;sfx('growl',V3(10.1,.5,29),{v:.9,ref:2})}}
  if(d<2.3&&!P.bit){P.bit=1;sfx('growl',G.head,{v:1.2});sfx('bones',null,{v:.5});P.shake=1.2;rumble('both',1,300);UI.fu.r.value=1;P.slow=.6;message('Er hat dich am Bein erwischt.');after(9,()=>{P.slow=1;P.bit=0;UI.fu.r.value=0});const q=V3(10.1-P.pos.x,0,28.8-P.pos.z).normalize();warp(P.pos.x-q.x*1.6,0,P.pos.z-q.z*1.6)}
}
// --- Werkzeuge
export function toolMeshes(){
  const mk=(k,rot,pos,s=1,n=k)=>{const m=dynMesh(n,'bed');m.castShadow=false;const g=new T.Group();m.rotation.set(...rot);m.scale.setScalar(s);m.geometry.computeBoundingBox();const c=m.geometry.boundingBox.getCenter(V3());m.position.copy(c.multiplyScalar(-s).applyEuler(m.rotation)).add(V3(...pos));g.add(m);g.userData=m.userData;TOOLM[k]=g;Object.defineProperty(g.userData,'room',{get(){return P.room},set(){},configurable:true});return m};
  mk('doll',[0,0,0],[0,.09,-.01],.75);mk('crowbar',[.95,0,0],[0,.13,-.09]);mk('bottle',[0,0,0],[0,.05,0]);mk('shotgun',[0,0,0],[0,.03,-.2]);mk('skull',[0,Math.PI,0],[0,.1,-.09]);mk('bread',[0,.4,0],[0,.03,-.06],.8);mk('ham',[0,1.2,0],[0,.03,-.08],.7);mk('comb',[Math.PI/2,0,0],[0,.08,-.03]);
  // Alles andere liegt ebenfalls sichtbar in der Hand
  const long=(k,s=1,r=[0,Math.PI/2,0],z=-.1)=>{const n=MODEL[k]||k,b=A.geo['i_'+n].boundingBox,x=b.max.x-b.min.x,y=b.max.y-b.min.y,d=b.max.z-b.min.z;mk(k,y>=x&&y>=d?[-Math.PI/2,0,0]:x>=d?[0,Math.PI/2,0]:[0,0,0],[0,k[1]==='_'?.045:.03,z],s,n)};
  for(const k of['k_attic','k_cell','k_iron','k_shed','k_gate'])long(k,1.3,0,-.12);mk('matry',[0,0,0],[0,.06,-.06],.8);long('fuse',1.1);mk('matches',[0,.3,0],[0,.035,-.06],1.2);mk('oilcan',[0,Math.PI/2,0],[0,-.02,-.1],.9);long('battery');long('shell');
  {const g=new T.Group(),r=mkModel('ribbon','bed');r.position.set(0,.02,-.05);g.add(r);TOOLM.ribbon=g}
  const t=new T.Group(),c=mkModel('towel','bed');c.scale.setScalar(.45);c.position.y=.03;t.add(c);TOOLM.towel=t;
  const e=glowSprite(0xff7a26,.2,.8);e.position.set(0,.1,-.2);TOOLM.skull.add(e);
}
const fly=[];
function throwIt(k,then){const h=mainHand().g,m=mkModel(k,P.room);W.root.add(m);m.position.setFromMatrixPosition(h.matrixWorld);const d=V3(0,.22,-1).transformDirection(h.matrixWorld);if(!G.vr)d.set(0,.2,-1).applyQuaternion(G.headQ);fly.push({m,v:d.multiplyScalar(8.5),t:0,then,k});sfx('whoosh',m.position,{v:.4,r:1.3})}
function tickFly(dt){for(const f of fly.slice()){f.t+=dt;f.v.y-=9.8*dt;const s=f.v.clone().multiplyScalar(dt),p=f.m.position,n=p.clone().add(s);f.m.rotation.x+=dt*9;f.m.rotation.z+=dt*5;f.m.userData.room=roomAt(n.x,n.z,n.y);
    let hit=n.y<floorY(n.x,n.z,n.y+.3)+.04||f.t>4;const e=n.clone();if(!hit&&!los(p.clone().addScaledVector(f.v,-.02),e.addScaledVector(f.v,.03)))hit=true;const y=Y.on&&Math.hypot(n.x-Y.pos.x,n.z-Y.pos.z)<.45&&n.y>Y.pos.y&&n.y<Y.pos.y+1.9;
    if(hit||y){f.m.removeFromParent();if(f.m.isMesh)dropDyn(f.m);fly.splice(fly.indexOf(f),1);f.then(p.clone(),y)}else p.copy(n)}}
let cd=0;
export function useTool(){
  const k=P.tool;if(cd>0||P.hidden)return;
  if(k==='doll'){hint();cd=1}
  else if(k==='bottle'){cd=.7;P.swing=1;throwIt('bottle',(p,h)=>{sfx('glass',p,{v:1,ref:3});noise(p,15,'glas');if(h)stun(3.5,false)});takeAway('bottle')}
  else if(k==='bread'){const d=Math.hypot(P.pos.x-10.1,P.pos.z-28.8);if(P.room==='yard'&&d<11){throwIt('bread',()=>{});takeAway('bread');after(1,()=>{flag('dog');sfx('chew',V3(10.1,.4,29),{v:1,ref:2.5});message('Die Augen verschwinden im Dunkel. Du hörst Kauen.')})}else need('Altbacken. Jemand anders wäre dankbar dafür.');cd=.6}
  else if(k==='ham'){need('Der Kater am Ofen würde sich freuen.');cd=.6}
  else if(k==='skull'){need('Sein Licht bricht den Bann.');cd=.6}
  else if(k==='comb'||k==='towel'){if(G.mode==='forest')emit('magic',k);else need(ITEM[k][1]);cd=.6}
  else if(/^k_|matry|fuse|matches|oilcan|ribbon/.test(k)){need(ITEM[k][1]);cd=.6}
  else if(k==='crowbar'){cd=.9;P.swing=1;sfx('whoosh',G.head,{v:.6});after(.16,()=>{const h=mainHand().ray,d=Math.hypot(Y.pos.x-P.pos.x,Y.pos.z-P.pos.z);const f=V3(-Math.sin(G.headYaw),0,-Math.cos(G.headYaw));if(Y.on&&d<1.9&&(f.x*(Y.pos.x-P.pos.x)+f.z*(Y.pos.z-P.pos.z))/d>.4&&stun(Math.max(3,7-(Q.hits||0)*1.2),false)){Q.hits=(Q.hits||0)+1;sfx('thump2',Y.pos,{v:1});rumble('both',1,120);cd=14;message('Sie taumelt. Lauf!',2)}else{noise(P.pos,4)}})}
  else if(k==='shotgun'){if(!has('shell')){sfx('click',G.head,{v:.8});need('Leer. Keine Salzpatronen.');cd=.5;return}takeAway('shell');cd=2.2;const h=G.vr?mainHand().ray:{o:G.head,d:V3(0,0,-1).applyQuaternion(G.headQ)};sfx('gun',G.head.clone(),{v:1.3});P.shake=1;P.swing=.5;rumble(mainHand().s,1,200);noise(P.pos,40);const p=h.o.clone().addScaledVector(h.d,.8);script(function*(){for(let t=0;t<.12;t+=G.dt){point(2,p,8,WARM,2.5*(1-t/.12));yield 0}point(2,null,1,WARM,0)});
    const v=V3(Y.pos.x-h.o.x,Y.pos.y+1.1-h.o.y,Y.pos.z-h.o.z),d=v.length();if(Y.on&&d<8&&v.normalize().dot(h.d)>.9&&los(h.o,V3(Y.pos.x,Y.pos.y+1.3,Y.pos.z)))stun(G.diff===2?14:20,true)}
}
const WARM=new T.Color(1,.7,.35);
export function reload(){if(!has('flashlight'))return;if(!has('battery'))return need('Keine Batterien.');takeAway('battery');P.bat=1;P.light=true;sfx('click',G.head,{v:.7,r:1.4});message(`Frische Batterien. Noch ${P.items.battery||0} übrig.`,2)}
// --- Aufgaben und Hinweise
export function tasks(){
  const o=[],t=(d,s)=>o.push([d,s]);
  if(G.chapter<=1)t(false,'Überlebe ihren ersten Besuch');
  if(G.chapter===2){t(F('l_iron'),'Eisen: Vorhängeschloss an der Haustür');t(F('l_wood'),'Holz: Bretter an der Haustür');t(F('l_sign'),'Zeichen: vier Buchstaben I bis IV');t(F('l_ban'),'Bann: glühendes Siegel');t(false,'Durch die Haustür entkommen')}
  if(G.chapter===3){t(F('g_oil'),'Die Torangeln ölen');t(F('dog'),'Den Hund beruhigen');t(F('g_rib'),'Der Birke ein Band umbinden');t(has('k_gate')||F('gate'),'Den Torschlüssel finden');t(has('comb')&&has('towel'),'Gaben für die Flucht: Kamm und Handtuch');t(false,'Durch das Tor in den Wald')}
  if(G.chapter===4)t(false,'LAUF');if(G.chapter===2||G.chapter===3)o.push(...sideTasks());return o;
}
let lastHint=-99;
export function hint(){
  if(!has('doll'))return;const z=Y.on&&Y.dist<7&&Y.state!=='stun';sfx('whisp1',G.head,{v:.3});
  if(z){say(P.lightOn?'d_light':Y.state==='chase'?'d_run':(()=>{const a=Math.atan2(-(Y.pos.x-G.head.x),-(Y.pos.z-G.head.z));return Math.abs(Math.atan2(Math.sin(a-G.headYaw),Math.cos(a-G.headYaw)))>1.9?'d_behind':'d_hide'})(),null,{v:.85});return}
  let h;const c=G.chapter;
  if(c<=1)h='Lies den Zettel. Und such dir ein Versteck, bevor sie kommt.';
  else if(c===2){
    if(!has('flashlight'))h='Oben auf dem Flur oder im Arbeitszimmer liegt eine Lampe.';
    else if(!F('matry'))h=has('matry')?'Bring die Matrjoschkas auf den kleinen Schrank im Kinderzimmer.':'Drei Matrjoschkas sind im Haus verteilt, eine oben, zwei unten. Ihr Platz ist im Kinderzimmer.';
    else if(!F('o_d_attic'))h='Der kleine Schlüssel passt oben an der Treppe. Zum Dachboden.';
    else if(!has('crowbar')&&!F('l_wood'))h='Auf dem Dachboden liegt Eisen gegen Holz.';
    else if(!F('l_wood'))h='Die Bretter an der Haustür. Aber es wird laut. Plane deine Flucht vorher.';
    else if(!F('o_d_cell'))h=has('k_cell')?'Der Schlüssel, der nach Erde riecht, öffnet unten an der Treppe den Keller.':'Der Kellerschlüssel liegt in ihrem Zimmer, auf der Truhe. Geh nur, wenn sie weit weg ist.';
    else if(!F('power'))h=has('fuse')?'Der Sicherungskasten hängt im ersten Kellerraum.':'Im Keller fehlt eine Sicherung. Such in der Vorratskammer, der Spinnstube und der Ofenstube.';
    else if(!F('iron'))h='Das Radio im Arbeitszimmer nennt drei Zahlen. Der Tresor steht daneben.';
    else if(!F('l_iron'))h='Der eiserne Schlüssel gehört zum Schloss an der Haustür.';
    else if(!F('skull'))h=has('matches')?'Drei Kerzen im Altarraum: erst der weiße Reiter, dann der rote, dann der schwarze.':'Streichhölzer liegen in der Küche.';
    else if(!F('l_ban'))h='Halte den Schädel vor das Siegel an der Haustür.';
    else if(!F('l_sign'))h='Vier Buchstaben mit Kreide: I in der Küche, II im Kinderzimmer, III im Keller, IV auf dem Dachboden.';
    else h='Die Haustür. Jetzt.'}
  else if(c===3){
    if(!F('cat')&&!has('comb'))h=has('ham')?'Bring dem Kater am Ofen den Schinken.':'Der Kater am Ofen kennt ein Geheimnis. Schinken liegt in der Vorratskammer.';
    else if(!F('dog'))h=has('bread')?'Wirf dem Hund das Brot hin.':'Brot liegt auf dem Küchentisch.';
    else if(!F('o_d_shed')&&!F('g_oil'))h=has('k_shed')?'Der rostige Schlüssel öffnet den Schuppen im Osten.':'In der Banja, ganz hinten, liegt ein Schlüssel. Und ein Handtuch, nimm es mit.';
    else if(!F('g_oil'))h=has('oilcan')?'Öl an die Torangeln.':'Im Schuppen steht eine Ölkanne.';
    else if(!F('g_rib'))h=has('ribbon')?'Bind der Birke am Tor das rote Band um.':'Ein rotes Band liegt in der Spinnstube.';
    else if(!has('k_gate')&&!F('gate'))h='Der Torschlüssel hängt unten im Brunnen. Die Kurbel ist laut.';
    else h='Ans Tor. Schließ auf und lauf. Sieh dich nicht um.'}
  else h='Lauf!';
  if(G.t-lastHint<2)return;{const s=G.t-lastHint<25&&c>1&&c<4&&sideHint();if(s&&!Q.sh){Q.sh=1;h=s}else Q.sh=0}lastHint=G.t;subtitle('Püppchen: „'+h+'“',6);
  if(Math.random()<.14&&c===2&&!F('cat'))say('d_cat',null,{v:.8});
}
// --- Kapitelkarte
const CH=['','I · Das Erwachen','II · Das Haus','III · Der Hof','IV · Der Wald'];
export function chapterCard(n){const p=Q.card||=new Panel(1.6,.4,700);if(!p.m.parent)UI.scene.add(p.m);p.draw((x,w,h)=>{x.textAlign='center';x.textBaseline='middle';x.shadowColor='#000';x.shadowBlur=20;x.fillStyle='#c9a071';x.font=`${h*.13}px ${F1}`;x.fillText('К А П И Т Е Л',w/2,h*.25);x.fillStyle='#efe0c4';x.font=`${h*.3}px ${F1}`;x.fillText(CH[n],w/2,h*.6);x.shadowBlur=0});card(p,4.5);sfx('sting1',null,{v:.35,r:.6})}
export function textCard(a,b,d=4.5){const p=Q.card||=new Panel(1.6,.4,700);if(!p.m.parent)UI.scene.add(p.m);p.draw((x,w,h)=>{x.textAlign='center';x.textBaseline='middle';x.shadowColor='#000';x.shadowBlur=20;x.fillStyle='#e6d3b2';x.font=`${h*.26}px ${F1}`;x.fillText(a,w/2,h*.3);x.fillStyle='#a98c66';x.font=`${h*.11}px ${F1}`;wrap(x,b||'',w*.94).forEach((l,i)=>x.fillText(l,w/2,h*.62+i*h*.14))});card(p,d)}
let ct=0;function card(p,d){ct=d;p.m.visible=true;p.t0=d;p.m.material.opacity=0}
export const hideCard=()=>{if(Q.card)Q.card.m.visible=false};
function tickCard(dt){const p=Q.card;if(!p||!p.m.visible)return;ct-=dt;p.m.material.opacity=clamp(Math.min(ct,(p.t0-ct))*1.2);p.m.position.set(0,.08,-1.9).applyQuaternion(G.headQ).add(G.head);p.m.quaternion.copy(G.headQ);if(ct<=0)p.m.visible=false}
// --- Spielstand
const KEY='babayaga.save.1';
export const save=()=>{if(G.mode!=='play'&&G.mode!=='forest'||G.chapter<1)return;try{localStorage.setItem(KEY,JSON.stringify({v:1,seed:Q.seed,chapter:G.chapter,night:G.night,diff:G.diff,flags:G.flags,taken:[...Q.taken],items:P.items,tools:P.tools,bat:P.bat,pages:P.pages,wheel:Q.wheel,notes:Q.notes,time:Q.time|0,used:Y.used}))}catch{}};
export const load=()=>{try{const s=JSON.parse(localStorage.getItem(KEY));return s?.v===1?s:null}catch{return null}};
export const clearSave=()=>{try{localStorage.removeItem(KEY)}catch{}};
/** Neues Spiel (s=null) oder Spielstand aufbauen */
export function begin(s){
  noSlat();  cancel();teardown();Q.taken=new Set(s?.taken||[]);Q.hits=0;Q.ring=null;Q.notes=s?.notes||[];Q.time=s?.time||0;W.gateOpen=0;W.gateK=0;W.gateL.rotation.y=W.gateR.rotation.y=0;W.root.position.y=0;
  G.flags={...(s?.flags||{})};G.night=s?.night||1;G.diff=s?.diff??G.set.diff;G.chapter=s?.chapter||1;P.items={...(s?.items||{})};P.tools=s?.tools||[];P.tool=P.tools[0]||'none';P.bat=s?.bat??0;P.pages=s?.pages||0;P.light=false;P.dead=false;P.frozen=false;P.hidden=null;P.slow=1;P.crouch=false;P.collide=P.floor=null;Y.used=s?.used||{};Y.heat=.2;Y.menace=0;Y.log.length=0;P.stam=1;
  if(!N.walls.includes(N.gate))N.walls.push(N.gate);
  setup(s?.seed??(Math.random()*1e9|0));if(s?.wheel){Q.wheel=s.wheel;Q.wheels.forEach((m,i)=>m.rotation.x=wheelAng(Q.wheel[i]))}
  W.power=G.chapter<2;for(const r in W.lamp){W.lamp[r].k=.8;W.lamp[r].on=true}for(const k in G.flags)if(typeof G.flags[k]==='number')Q.eff[k]?.(true);
  away(1e9);G.mode='play';
}
export function tickStory(dt){
  Q.time=(Q.time||0)+dt;cd=Math.max(0,cd-dt);for(const a of Q.acts||[])a.tick?.();
  for(const m of Q.wheels||[])if(m.tx!==undefined){let d=Math.atan2(Math.sin(m.tx-m.rotation.x),Math.cos(m.tx-m.rotation.x));m.rotation.x+=d*(1-Math.exp(-12*dt))}
  if(Q.seal?.visible&&!F('l_ban')){Q.seal.rotation.z+=dt*.15;Q.seal.material.opacity=.55+.25*Math.sin(G.t*2.1)}
  P.skullOn=P.tool==='skull'&&!P.hidden;if(P.skullOn){const p=V3(0,.1,-.25).applyMatrix4(mainHand().g.matrixWorld);point(1,p,3.8,SK,.30+.05*Math.sin(G.t*17)+.04*Math.sin(G.t*29));P.wasS=true}else if(P.wasS){P.wasS=false;point(1,null,1,SK,0)}
  const c=Q.cat;if(c?.g.visible&&W.rooms.gorn.visible){c.mx.update(c.walk?dt*1.2:dt*.0);c.g.children[0].position.y=0;const near=G.head.distanceTo(c.g.position)<3.2&&P.room==='gorn';if(near&&!F('cat')){c.g.rotation.y+=Math.atan2(Math.sin(Math.atan2(G.head.x-c.g.position.x,G.head.z-c.g.position.z)-c.g.rotation.y),Math.cos(Math.atan2(G.head.x-c.g.position.x,G.head.z-c.g.position.z)-c.g.rotation.y))*dt*1.5;if((c.t-=dt)<0){c.t=rnd(9,16);sfx(pick(['meow1','meow2','hiss']),c.g.position.clone().setY(.3),{v:1,ref:2});noise(c.g.position,8,'kater');if(!c.told){c.told=1;after(1.5,()=>say('d_cat',null,{v:.8}))}}}const b=Math.sin(G.t*.6)>-.97;c.e.forEach(e=>e.visible=b)}
  tickRadio(dt);tickYard(dt);tickFly(dt);tickCard(dt);tickGrab(dt);tickParts(dt);tickDread(dt);tickGlint(G.mode==='forest'?[]:Q.items,dt);tickMissions(dt);
}
const SK=new T.Color(1,.45,.15);
// --- Ablauf
export function chapterOne(){
  G.hold=true;W.doors.d_bed.locked='bann';for(const r in W.lamp)W.lamp[r].k=.8;W.lamp.bed.k=.65;warp(1.95,3,2.9,.15);
  script(function*(){
    fade(1,.01);P.frozen=true;yield .6;sfx('breath_p',null,{v:.35});yield 1.4;textCard('„Schlaf, Kindlein, schlaf …“','',4);say('y_sing',V3(7.5,4.5,2.5),{v:1.1,ref:3});yield 4.6;fade(0,3.5);yield 2;P.frozen=false;chapterCard(1);yield 5.5;
    message(G.vr?'Grifftaste: alles anfassen, greifen, öffnen. Abzug: benutzen.\nY: Menü und Einstellungen':'E: benutzen und anfassen. Esc: Menü und Einstellungen',7);yield ()=>F('read')||has('doll')||Q.time>70;yield ()=>!G.reading;yield 1;
    if(!has('doll')){let t=0;yield ()=>has('doll')||(t+=G.dt)>25}
    if(has('doll')){say('d_hello',null,{v:.9});yield 7}
    flick('bed',2.5,1.4);yield 2;const st=V3(7.5,3,5.9);sfx('door_open3',V3(7.5,4,5),{v:1.1,ref:4});yield 1.6;say('d_hide',null,{v:1});message('Versteck dich: Schrank oder Bett!',4);
    for(let i=0;i<13;i++){st.x=7.3-i*.36;sfx('stepy'+(i%5),st.clone(),{v:1.1,ref:3.2});if(i%3===1)sfx('floorwalk'+(i%8),st.clone(),{v:.7,ref:2.5});yield 1.05}
    if(!P.hidden){message('Jetzt!',1.5);yield 2.2}
    spawn({x:2.5,y:3,z:5.9},Math.PI);Y.state='scene';Y.sceneSpeed=.95;sfx('keys',V3(2.5,4,5),{v:1.1,ref:2});yield 1.5;const d=W.doors.d_bed;d.set(1,V3(2.5,3,6),.5);yield 1.4;
    goTo({x:2.6,y:3,z:3.2});let t=0;yield ()=>(!P.hidden&&los(V3(Y.pos.x,4.6,Y.pos.z),G.head)&&t>.4)||!Y.path||(t+=G.dt)>9;
    if(!P.hidden){P.safe=false;Y.state='patrol';Y.last=P.pos.clone();G.flags.woke=1;const {startChase}=yaga;startChase();yield ()=>P.dead;return}
    Y.sceneAnim='Idle';sfx('sniff',V3(Y.pos.x,4.5,Y.pos.z),{v:1.1,ref:2.5});yield 2.2;Y.vt=-9;voice('smell',true);yield 5.2;
    goTo({x:P.hidden?.type==='bett'?2.1:3.4,y:3,z:P.hidden?.type==='bett'?3.3:1.7});yield ()=>!Y.path;Y.yaw=P.hidden?.type==='bett'?-Math.PI/2:Math.PI/2;sfx('sniff',V3(Y.pos.x,4.5,Y.pos.z),{v:1.2,ref:2.5});flick('bed',3,1.4);
    t=0;let bad=0;yield ()=>{t+=G.dt;if(P.hidden)bad+=Math.max(0,P.hidden.mv-.45)*G.dt;else bad=9;return t>4.5||bad>1.6};
    if(bad>1.6){G.flags.woke=1;yaga.caught(!!P.hidden);return}
    voice('where',true);yield 3.4;goTo({x:2.5,y:3,z:5.9});yield ()=>!Y.path;goTo({x:7.5,y:3,z:5.9});yield ()=>!Y.path;sfx('zap',V3(3.6,5,5.9),{v:1});sfx('thump1',null,{v:.5});blackout(false);yield 1;sfx('laugh1',V3(9,4,6),{v:1,ref:4});away(55);yield 2;
    chapterTwo();
  },'story');
}
let yaga;import('./yaga.js').then(m=>yaga=m);
export function chapterTwo(){G.hold=false;G.chapter=2;W.doors.d_bed.locked=null;W.doors.d_bed.set(1,V3(2.5,3,6),.4);blackout(F('power')&&!Q.trip);if(!Y.on)Y.back=Math.min(Y.back,60);chapterCard(2);emit('chapter',2);save();after(6,()=>message('Sie hat die Tür offen gelassen.',4))}
/** Nach dem Fang: naechste Nacht */
export function nextNight(){
  const max=G.diff===2?3:5;G.night++;cancel();if(G.night>max){clearSave();emit('lost');return}
  const forest=G.mode==='forest';noSlat();P.dead=false;P.hidden=null;P.crouch=false;P.slow=1;P.stam=1;P.light=false;Y.state='away';away(forest?1e9:45+rnd(20));Y.heat=.15;Y.used={};
  if(G.chapter===1&&!G.flags.woke){G.flags.woke=1}
  for(const d of W.doorList)if(d.k!=='front'){d.open=d.to=0}
  if(G.chapter<2){G.chapter=2}
  script(function*(){
    if(!forest)warp(1.95,3,2.9,.15);else emit('forestagain');fade(1,.01);yield .8;textCard(`Nacht ${G.night} von ${max}`,pick(DEATH),5);sfx('chime',null,{v:.4});yield 4;P.frozen=false;fade(0,2.5);save();
    if(!forest){W.doors.d_bed.locked=null;G.hold=false;blackout(F('power')&&!Q.trip);if(!F('ch2')){G.flags.ch2=1}yield 2;message(G.night===max?'Das ist die letzte Nacht.':'Deine Sachen hat sie dir gelassen. Sie spielt gern.',4)}
  },'story');
}
/** Einstieg aus Spielstand */
export function resumeAt(){
  if(G.chapter<=1){G.chapter=1;chapterOne();return}
  G.hold=false;away(40);warp(1.95,3,2.9,.15);W.doors.d_bed.set(1,V3(2.5,3,6),2);blackout(F('power')&&!Q.trip);
  if(F('gate')){warp(6,0,28.5,Math.PI)}else if(F('free'))W.doors.front.set(1,V3(7.5,0,9),2);
  fade(1,.01);script(function*(){yield .6;textCard(`Nacht ${G.night}`,'',4);fade(0,2.5);if(F('gate')){yield 1;emit('escape')}},'story');
}
