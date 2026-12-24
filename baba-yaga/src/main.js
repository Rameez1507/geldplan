import {T,G,V3,clamp,on,emit,tickScripts,script,after,cancel,rnd,damp} from './core.js';
import {A,loadAll} from './assets.js';
import {U,initMats,M,glowSprite} from './gfx.js';
import {initWorld,tickWorld,W,blackout,flick} from './world.js';
import {initAudio,tickAudio,resume,sfx,layer,volume,stopLayers,S} from './audio.js';
import {TOOLM,initPlayer,tickPlayer,P,inp,warp,lock,unlock,uiOpen,allInteract,rumble,has,hide,unhide,offHand} from './player.js';
import {initUI,tickUI,UI,Panel,F1,parch,place,fade,message,showNote,closeNote,wrap,say} from './ui.js';
import {initGrab,LO,grab,toss,release} from './grab.js';import {initParts,PT,FL} from './parts.js';import {initDread} from './dread.js';import {sideDone} from './missions.js';import * as Yg from './yaga.js';import * as St from './story.js';import * as Sc from './scares.js';import * as Fo from './forest.js';import * as Nav from './nav.js';
import {HOWVR,HOWPC,NOTES,PAGES,ITEM} from './text.js';
const $=s=>document.querySelector(s);const {Y,initYaga,tickYaga}=Yg;
const QP=new URLSearchParams(location.search);
try{const o=JSON.parse(localStorage.getItem('babayaga.set')||'{}');if(o.v!==3){delete o.bright;delete o.move;o.v=3}Object.assign(G.set,o)}catch{}
const saveSet=()=>{try{localStorage.setItem('babayaga.set',JSON.stringify(G.set))}catch{}};
const ren=new T.WebGLRenderer({canvas:$('canvas'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!QP.get('shot')});
ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=1.25;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.xr.enabled=true;ren.xr.setReferenceSpaceType('local-floor');ren.info.autoReset=false;
const scene=new T.Scene();scene.background=new T.Color(0x000000);scene.fog=new T.FogExp2(0x020304,.028);const cam=new T.PerspectiveCamera(72,1,.045,140);
function size(){if(ren.xr.isPresenting)return;const k=[.55,.7,.85][G.set.quality];ren.setPixelRatio(Math.min(1.5,devicePixelRatio||1)*k);ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',size);size();
export function quality(){const q=G.set.quality;P.spot&&P.spot.shadow.mapSize.set(q===2?1024:512,q===2?1024:512);if(P.spot?.shadow.map){P.spot.shadow.map.dispose();P.spot.shadow.map=null}U.uGrain.value=.055*G.set.grain;U.uLev.value=G.set.grain?72:255;size()}
// --- Menue
const TITLE='БАБА-ЯГА';let page='main';
const menu=(p='main')=>{page=p;UI.menu.draw(drawMenu)};
const cyc=(o,k,n)=>{o[k]=(o[k]+1)%n;saveSet();menu(page)};
function head(x,w,h,t){x.fillStyle='#d9b98a';x.textAlign='center';x.textBaseline='middle';x.font=`${h*.06}px ${F1}`;x.fillText(t,w/2,h*.09)}
function drawMenu(x,w,h,p){
  const bw=w*.5,bh=h*.092,bx=(w-bw)/2,inG=G.mode==='play'||G.mode==='forest';
  const col=(L,y0=.36)=>L.forEach(([l,f,o],i)=>p.btn(bx,h*y0+i*bh*1.2,bw,bh,l,f,o));
  if(page==='main'){
    const g=x.createRadialGradient(w/2,h*.5,10,w/2,h*.5,w*.55);g.addColorStop(0,'rgba(0,0,0,.72)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,w,h);
    x.textAlign='center';x.textBaseline='middle';x.shadowColor='#a01208';x.shadowBlur=34;x.fillStyle='#e9d9bb';x.font=`bold ${h*.17}px ${F1}`;x.fillText(TITLE,w/2,h*.15);x.shadowBlur=0;x.fillStyle='#a88a62';x.font=`italic ${h*.043}px ${F1}`;x.fillText(inG?`Kapitel ${['','I','II','III','IV'][G.chapter]}, Nacht ${G.night}`:'Sie hört dich atmen.',w/2,h*.285);
    const s=St.load();
    if(inG)col([['Weiter',()=>pause(false)],['Aufgaben',()=>menu('tasks')],['Einstellungen',()=>menu('set')],['Steuerung',()=>menu('how')],['Zum Hauptmenü',()=>toMenu()]]);
    else col([...(s?[[`Fortsetzen (Nacht ${s.night})`,()=>play(s)]]:[]),['Neues Spiel',()=>menu('diff')],['Einstellungen',()=>menu('set')],['Steuerung',()=>menu('how')],['Mitwirkende',()=>{crp=0;menu('cred')}]])}
  else{parch(x,w,h);
    if(page==='diff'){head(x,w,h,'Wie sehr soll es wehtun?');[['Märchen','Sie ist langsamer und hört schlechter. 5 Nächte.'],['Albtraum','So ist es gedacht. 5 Nächte.'],['Keine Gnade','Sie ist schnell und vergisst nichts. 3 Nächte.']].forEach(([l,d],i)=>{p.btn(w*.2,h*(.2+i*.2),w*.6,bh,l,()=>{G.set.diff=i;saveSet();play(null)},{on:G.set.diff===i});x.fillStyle='#9b8463';x.textAlign='center';x.font=`italic ${h*.034}px ${F1}`;x.fillText(d,w/2,h*(.2+i*.2)+bh*1.42)});if(St.load()){x.fillStyle='#b05a40';x.fillText('Ein neues Spiel überschreibt den Spielstand.',w/2,h*.8)}}
    if(page==='set'){head(x,w,h,'Einstellungen');const s=G.set,N=['Bild','Spiel','Komfort','Ton'];N.forEach((n,i)=>p.btn(w*(.08+i*.213),h*.155,w*.2,h*.075,n,()=>{tab=i;menu('set')},{on:tab===i,s:h*.038}));
      const ap=()=>{saveSet();quality();volume(s.vol)},pc=v=>Math.round(v*100)+' %',yn=['Aus','An'];
      // [Name, Schluessel, Anzahl oder Liste, Anzeige]
      const R=[[['Helligkeit','bright',[1,2,3,4,5,6,7,8,9],v=>v+' von 9'],['Dunkelheit','dark',3,['Stockfinster','Düster','Erkennbar']],['Taschenlampe','lamp',3,['Schwach','Normal','Stark']],['Bildqualität','quality',3,['Schnell','Mittel','Schön']],['Körnung','grain',2,yn]],
        [['Schwierigkeit','diff',3,['Märchen','Albtraum','Keine Gnade']],['Schreckmomente','scares',3,['Selten','Normal','Oft']],['Greifen','sticky',2,['Taste halten','Einmal drücken']],['Gehtempo','move',3,['Langsam','Normal','Schnell']],['Beschriftungen','hints',2,yn],['Untertitel','sub',[false,true],v=>v?'An':'Aus']],
        [['Haltung','seated',[false,true],v=>v?'Sitzen':'Stehen'],['Körpergröße','hgt',[-4,-3,-2,-1,0,1,2,3,4],v=>v?(v>0?'+':'−')+Math.abs(v*5)+' cm':'Normal'],['Drehen','turn',3,['30°-Schritte','45°-Schritte','Fließend']],['Tunnelblick beim Gehen','comfort',[false,true],v=>v?'An':'Aus'],['Werkzeughand','left',[false,true],v=>v?'Links':'Rechts'],['Vibration','rumble',[false,true],v=>v?'An':'Aus']],
        [['Lautstärke','vol',[0,.1,.25,.4,.55,.7,.85,1],pc],['Sie hört dein Mikrofon','mic',[false,true],v=>v?'An':'Aus']]][tab];
      R.forEach(([n,k,L,f],i)=>{const o=Array.isArray(L)?L:[...Array(L).keys()],y=h*(.265+i*.093);let c=o.indexOf(s[k]);if(c<0)c=o.reduce((b,q,j)=>Math.abs(q-s[k])<Math.abs(o[b]-s[k])?j:b,0);const go=d=>()=>{const q=o.length===2?1-c:clamp(c+d,0,o.length-1);s[k]=o[q];if(k==='mic')mic(s.mic);if(k==='diff'&&inG)G.diff=s.diff;ap();menu('set')};
        x.fillStyle='#d9c6a6';x.textAlign='left';x.textBaseline='middle';x.font=`${h*.038}px ${F1}`;x.fillText(n,w*.09,y+h*.038);p.btn(w*.5,y,w*.075,h*.076,'−',go(-1),{s:h*.055});p.btn(w*.835,y,w*.075,h*.076,'+',go(1),{s:h*.055});x.fillStyle='#f0dfbf';x.textAlign='center';x.font=`${h*.038}px ${F1}`;x.fillText(typeof f==='function'?f(o[c]):f[c],w*.705,y+h*.038)});
      x.fillStyle='#8d7757';x.font=`italic ${h*.028}px ${F1}`;x.textAlign='center';x.fillText(['Alles wirkt sofort. Schau am Menü vorbei ins Zimmer und stell es passend ein.','Einmal drücken: Ding bleibt in der Hand, bis du die Taste erneut drückst.','Körpergröße: falls der Boden zu hoch oder zu tief wirkt.','Das Mikrofon wird nur auf dem Gerät ausgewertet: Lärm im Versteck verrät dich.'][tab],w/2,h*.85)}
    if(page==='how'){head(x,w,h,'Steuerung');x.fillStyle='#d9c6a6';x.textAlign='left';x.font=`${h*.038}px ${F1}`;let y=h*.17;for(const l of wrap(x,G.vr?HOWVR:HOWPC,w*.84)){x.fillText(l,w*.08,y);y+=h*.054}}
    if(page==='tasks'){head(x,w,h,'Aufgaben');x.textAlign='left';let y=h*.2;for(const[d,t]of St.tasks()){x.font=`${h*.04}px ${F1}`;x.fillStyle=d?'#6f6147':'#e2cfab';x.fillText((d?'✓  ':'·  ')+t,w*.12,y);y+=h*.068}x.fillStyle='#8d7757';x.fillText(`Nebenaufgaben geschafft: ${sideDone()} von 5`,w*.12,h*.84)}
    if(page==='cred'){head(x,w,h,'Mitwirkende');const C=CR.length?CR:['Lädt …'];x.fillStyle='#cdb896';x.textAlign='left';x.font=`${h*.0265}px ${F1}`;const per=22;C.slice(crp*per,crp*per+per).forEach((l,i)=>{let s=l;while(x.measureText(s).width>w*.86)s=s.slice(0,-2);x.fillText(s,w*.07,h*(.155+i*.032))});const n=Math.ceil(C.length/per);p.btn(w*.07,h*.88,w*.2,h*.075,'Zurückblättern',()=>{crp=(crp+n-1)%n;menu('cred')},{s:h*.032});p.btn(w*.73,h*.88,w*.2,h*.075,`Weiter (${crp+1}/${n})`,()=>{crp=(crp+1)%n;menu('cred')},{s:h*.032})}
    p.btn(w*.36,h*.88,w*.28,h*.075,'Zurück',()=>menu('main'),{s:h*.036})}
}
let crp=0,CR=[],tab=0;
async function credits(){const c=await(await fetch('data/credits.json')).json();CR=['Nach russischen Märchen: Baba Jaga, Wassilissa die Schöne, Kater Bajun.','','3D-Modelle (Sketchfab, Lizenz CC BY 4.0, bearbeitet: verkleinert, neu texturiert):',...c.models.map(m=>`${m[0]}, ${m[1]}, ${m[3].replace('https://sketchfab.com/3d-models/','skfb ')}`),'','Geräusche (Freesound über FSD50K, bearbeitet):',...c.sounds.map(s=>`${s[0]}, ${s[1]}, ${s[2]}`),'','Stimmen: Piper, „natasha“ (CC BY 4.0) und „dmitri“ (CC0), verfremdet','Texturen: ambientCG (CC0) und eigene','Technik: three.js (MIT)']}
// --- Tasche
function bag(){
  if(UI.bag.m.visible){UI.bag.m.visible=false;G.reading=false;if(!G.vr)lock();return}
  if(G.reading||G.paused||P.dead)return;G.reading=true;if(!G.vr)unlock();
  UI.bag.draw(function d(x,w,h,p){parch(x,w,h,.97);x.fillStyle='#d9b98a';x.textAlign='left';x.textBaseline='middle';x.font=`${h*.06}px ${F1}`;x.fillText('Tasche',w*.05,h*.1);x.fillText('Aufgaben',w*.55,h*.1);
    let y=h*.17;const it=Object.keys(P.items).filter(k=>P.items[k]>0&&k!=='page');x.font=`${h*.038}px ${F1}`;const rh=Math.min(h*.062,h*.6/Math.max(1,it.length));for(const k of it){const t=!!TOOLM[k]&&k!=='battery'&&k!=='shell';const l=ITEM[k][0]+(P.items[k]>1?` ×${P.items[k]}`:'');if(t)p.btn(w*.045,y,w*.45,rh*.9,(P.tool===k?'▸ ':'')+l,()=>{P.tool=k;UI.bag.redraw()},{left:1,s:h*.036,on:P.tool===k});else if(k==='battery')p.btn(w*.045,y,w*.45,rh*.9,l+' einlegen',()=>{St.reload();UI.bag.redraw()},{left:1,s:h*.036});else{x.fillStyle='#cdb896';x.textAlign='left';x.font=`${h*.036}px ${F1}`;x.fillText(l,w*.062,y+rh*.45)}y+=rh}
    x.textAlign='left';y=h*.18;x.font=`${h*.034}px ${F1}`;for(const[dn,t]of St.tasks())for(const[i,l]of wrap(x,t,w*.37).entries()){x.fillStyle=dn?'#6f6147':'#e2cfab';x.fillText((i?'   ':dn?'✓ ':'· ')+l,w*.55,y);y+=h*.05}
    x.fillStyle='#9b8463';x.fillText(`Nacht ${G.night}   Seiten ${P.pages}/7`+(has('flashlight')?`   Batterie ${Math.round(P.bat*100)} %`:''),w*.05,h*.83);
    const nb=[...St.Q.notes.map(n=>[NOTES[n][0],NOTES[n][1]]),...Array.from({length:P.pages},(_,i)=>[`Tagebuch, Seite ${i+1} von 7`,PAGES[i]])];if(nb.length)p.btn(w*.55,h*.8,w*.4,h*.075,`Zettel lesen (${nb.length})`,()=>{UI.bag.m.visible=false;G.reading=false;let i=nb.length-1;const go=()=>showNote(nb[i][0],nb[i][1],{btn:i?'Nächster':'Weglegen',cb:()=>{if(i-->0)go();else if(!G.vr)lock()}});go()},{s:h*.036});
    p.btn(w*.045,h*.9,w*.27,h*.07,'Einstellungen',()=>{UI.bag.m.visible=false;G.reading=false;pause(true);menu('set')},{s:h*.036});p.btn(w*.365,h*.9,w*.27,h*.07,'Püppchen fragen',()=>{bag();St.hint()},{s:h*.036});p.btn(w*.685,h*.9,w*.27,h*.07,'Schließen',()=>bag(),{s:h*.036})});place(UI.bag,G.vr?.75:.72,-.08);
}
// --- Spielzustand
function pause(v){if(G.mode==='menu'||G.paused===v)return;G.paused=v;if(v){UI.sub.m.visible=UI.msg.m.visible=false;St.hideCard();UI.bag.m.visible=false;UI.note.m.visible=false;if(G.reading){G.reading=false}if(St.Q.safeP)St.Q.safeP.m.visible=false;menu('main');place(UI.menu,1.45,-.02);if(!G.vr)unlock()}else{UI.menu.m.visible=false;if(!G.vr)lock()}}
let starting=false;
function play(s){if(starting)return;starting=true;resume();UI.menu.m.visible=false;fade(1,.5);sfx('door_heavy',null,{v:.8,r:.7});G.paused=true;if(!G.vr)lock();
  setTimeout(()=>{Fo.stopForest();Fo.resetSky();Fo.FO.on=false;Sc.quietScares();stopLayers();menuL.visible=false;if(!s)St.clearSave();UI.menu.m.visible=false;St.begin(s);starting=false;G.paused=false;P.hideHands=false;St.resumeAt();if(!s)St.save()},700)}
let menuL;
function toMenu(){cancel();St.save();Fo.stopForest();Fo.resetSky();Sc.quietScares();stopLayers();fade(1,.01);P.dead=false;P.hidden=null;P.collide=P.floor=null;Yg.away(1e9);G.mode='menu';G.paused=false;P.frozen=true;P.light=false;P.hideHands=!G.vr;W.power=true;for(const r in W.lamp){W.lamp[r].k=1;W.lamp[r].on=true}
  St.teardown();G.flags={};P.items={};P.tool='none';P.tools=[];Q0();fade(0,2.5);menu('main')}
function Q0(){warp(7.6,0,21.5,0);P.yaw=0;P.pitch=.02;place(UI.menu,1.75,.12);menuL.visible=true}
function menuTick(dt){ // Blick auf das Haus, im Fenster steht jemand
  layer('wind',.5);layer('night',.35);layer('drone0',.3);const s=menuL.userData;s.t=(s.t||0)+dt;s.g.material.opacity=.22+.05*Math.sin(G.t*7)+.04*Math.sin(G.t*13);if((s.n=(s.n??5)-dt)<0){s.n=rnd(9,18);sfx(['owl','crow','mwind','y_sing'][Math.random()*4|0],V3(8,4,9),{v:.8,ref:5,occ:false})}
  if(!G.vr&&P.mouse){P.yaw=damp(P.yaw,-P.mouse.x*.12,2,dt);P.pitch=damp(P.pitch,.03+P.mouse.y*.06,2,dt)}
  if(!starting&&UI.menu.m.visible===false)place(UI.menu,1.75,.12)}
// --- Mikrofon: nur Pegel, nur lokal
let mst=null;async function mic(v){if(!v){mst?.getTracks().forEach(t=>t.stop());mst=null;P.mic=0;return}try{mst=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}});const a=S.ctx.createAnalyser();a.fftSize=512;S.ctx.createMediaStreamSource(mst).connect(a);const b=new Float32Array(512);const t=setInterval(()=>{if(!mst)return clearInterval(t);a.getFloatTimeDomainData(b);let s=0;for(const x of b)s+=x*x;s=Math.sqrt(s/512);P.mic=s>.05?Math.min(1.2,(s-.05)*9):0},90)}catch{G.set.mic=false;message('Kein Zugriff auf das Mikrofon.');menu('set')}saveSet()}
// --- Ereignisse
on('caught',()=>{UI.bag.m.visible=UI.note.m.visible=false;if(St.Q.safeP)St.Q.safeP.m.visible=false;G.reading=false});
on('dead',()=>{St.nextNight()});
on('forestagain',()=>{Fo.stopForest();G.mode='play';G.chapter=3;warp(6,0,27,Math.PI);script(function*(){yield 6.5;Fo.startForest(true)},'story')});
on('escape',()=>Fo.startForest());
on('won',()=>{St.clearSave();fade(1,1);after(2,()=>{toMenu();St.clearSave();crp=0;menu('cred')},'end')});
on('lost',()=>script(function*(){P.frozen=true;P.dead=false;fade(1,.01);sfx('fire',null,{v:.7});yield 1;say('y_oven',null,{v:1.1});yield 4;St.textCard('Der Ofen','Es ist warm. Es riecht nach Brot. Jemand schließt die eiserne Tür.',7);yield 5;sfx('door_heavy',null,{v:1.2,r:.6});yield 3;toMenu()},'end'));
on('chase',()=>{if(P.hidden)return});
// --- Schleife
let last=0,ftA=0,ftN=0,lowT=0;
function loop(t,frame){
  t/=1000;let dt=Math.min(.05,Math.max(.0001,t-last));last=t;step(dt);ren.info.reset();ren.render(scene,cam);G.info={c:ren.info.render.calls,t:ren.info.render.triangles};
  if(G.vr&&!G.paused){ftA+=dt;if(++ftN===90){const f=ftA/90;ftA=ftN=0;adapt(f)}}
}
// Bildrate im Auge behalten: erst Schatten seltener, dann aus
function adapt(f){G.fps=1/f;if(f>1/58){if(++lowT===3&&G.set.quality>0){lowT=0;G.set.quality--;quality();message('Bildqualität gesenkt, damit es flüssig bleibt.',2)}}else lowT=0}
export function step(dt){
  G.dt=dt;const play=G.mode==='play'||G.mode==='forest';
  if(inp.menu){inp.menu=false;if(UI.bag.m.visible)bag();else if(G.reading&&UI.note.m.visible)closeNote();else if(St.Q.safeP?.m.visible){St.Q.safeP.m.visible=false;G.reading=false;if(!G.vr)lock()}else if(play)pause(!G.paused)}
  if(!G.paused||!play)G.t+=dt;
  tickPlayer(dt);
  if(play&&!G.paused){
    if(inp.bag){bag()}
    if(!G.reading&&!P.frozen){
      if(inp.flash){if(!has('flashlight'))message('Ich habe keine Lampe.',1.5);else if(P.bat<=0&&has('battery'))St.reload();else{P.light=!P.light&&P.bat>0;sfx('click',offHand().ray.o.clone(),{v:.5});emit('noise',{p:P.pos.clone(),r:1.2,k:'klick'})}}
      if(inp.reload)St.reload();if(inp.hint)St.hint();if(inp.next&&P.tools.length){const i=P.tools.indexOf(P.tool);P.tool=P.tools[(i+(inp.next>0?1:-1)+P.tools.length)%P.tools.length];sfx('click',null,{v:.2,ui:1});message(ITEM[P.tool]?.[0]||'',1.2)}
      if(inp.tool)St.useTool()}
    if(G.mode==='forest'){Fo.tickForest(dt);if(Y.state==='catch'){}Yg.pose&&forestYaga(dt)}else tickYaga(G.reading&&Y.state!=='chase'&&Y.dist>7?dt*.5:dt);
    St.tickStory(dt);if(G.mode!=='forest')Sc.tickScares(dt);tickScripts(dt);
    UI.fu.v.value=damp(UI.fu.v.value,Math.max(Y.hk*.55||0,P.low?.12:0,G.vr&&G.set.comfort&&P.speed>.4?(P.running?.75:.5):0,P.hidden?.3:0),6,dt);U.uSat.value=damp(U.uSat.value,Y.state==='chase'?.45:.74,1.5,dt);
  }else if(G.mode==='menu'){menuTick(dt);tickScripts(dt);UI.fu.v.value=0}
  inp.flash=inp.hint=inp.bag=inp.reload=inp.tool=false;inp.next=0;
  tickWorld(dt,G.head);tickUI(dt);tickAudio(dt,cam);
}
function forestYaga(dt){if(P.dead){Yg.pose(dt);return}const k=Fo.FO.hold>0||Fo.FO.t<2.5;Yg.setAnim?.(k?'Idle':'Run',1.15);layer('chase',.55);layer('wind',.5);Yg.pose(dt)}
// --- Start
// Als App gestartet: VR sofort anfordern, solange der Start als Tippen zaehlt, und im Headset laden
const APP=new URLSearchParams(location.search).has('app')||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches;
let pre=null,loadP=0;
async function openXR(){const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});ren.xr.setFramebufferScaleFactor([.7,.82,1][G.set.quality]);await ren.xr.setSession(s);ren.xr.setFoveation?.(1);try{if(s.supportedFrameRates?.includes?.(72))await s.updateTargetFrameRate(72)}catch{}
  s.addEventListener('selectstart',()=>resume());return s}
async function preVR(){
  if(!APP||!navigator.xr)return;try{if(!await navigator.xr.isSessionSupported('immersive-vr'))return;const s=await openXR();pre=s;s.addEventListener('end',()=>{if(pre===s)pre=null})}catch(e){console.warn('VR-Start erst per Knopf:',e.message);return}
  if(window.ready)return;
  const sc=new T.Scene(),cm=new T.PerspectiveCamera(),cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d'),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.PlaneGeometry(1.8,.9),new T.MeshBasicMaterial({map:tx,transparent:true,toneMapped:false}));sc.add(m);let l=-1,set=0;
  ren.setAnimationLoop(()=>{const q=Math.round(loadP*100);if(q!==l){l=q;x.clearRect(0,0,1024,512);x.textAlign='center';x.fillStyle='#e6d3b2';x.shadowColor='#c01808';x.shadowBlur=34;x.font='130px "Noto Serif",Georgia,serif';x.fillText('БАБА-ЯГА',512,220);x.shadowBlur=0;x.fillStyle='#2a1d14';x.fillRect(262,320,500,6);x.fillStyle='#b3301a';x.fillRect(262,320,5*q,6);x.fillStyle='#a98c66';x.font='34px "Noto Serif",Georgia,serif';x.fillText(q<100?q+' %':'Haus wird gebaut …',512,390);tx.needsUpdate=true}
    ren.render(sc,cm);if(set<20){set++;const c=ren.xr.getCamera();c.getWorldPosition(m.position);const d=c.getWorldDirection(new T.Vector3()).setY(0).normalize();m.position.addScaledVector(d,2);m.rotation.y=Math.atan2(-d.x,-d.z)}});
}
async function vrStart(){
  try{const s=pre||await openXR();pre=null;
    G.vr=true;P.hideHands=false;$('#over').hidden=true;resume();if(G.mode==='menu')setTimeout(()=>{Q0();menu('main')},400);else setTimeout(()=>{warp(P.pos.x,P.pos.y,P.pos.z);if(G.paused)place(UI.menu,1.45,-.02)},400);
    s.addEventListener('visibilitychange',()=>{if(s.visibilityState!=='visible'&&G.mode!=='menu'&&!G.paused)pause(true)});
    s.addEventListener('end',()=>{G.vr=false;size();cam.fov=72;cam.position.set(0,1.62,0);cam.updateProjectionMatrix();$('#over').hidden=false;if(G.mode!=='menu'){G.paused=false;pause(true)}else P.hideHands=true;const h=P.hands;h.left.on=h.right.on=true;warp(P.pos.x,P.pos.y,P.pos.z)})}
  catch(e){$('#st').textContent='VR konnte nicht starten: '+e.message}
}
async function boot(){
  const a=initAudio();volume(G.set.vol);const TIP=['Sie hört besser, als sie sieht.','Geh in die Hocke, wenn sie nah ist.','Nie zweimal derselbe Schrank.','Türen, die du offen lässt, verraten dich.','Kopfhörer machen es schlimmer. Also besser.'];let ti=0;const tt=setInterval(()=>{$('#tip').textContent=TIP[++ti%TIP.length]},3200);$('#tip').textContent=TIP[0];
  await loadAll(a,p=>{loadP=p;$('#bar i').style.width=p*100+'%';$('#pc').textContent=Math.round(p*100)+' %'});
  $('#pc').textContent='Haus wird gebaut …';await new Promise(r=>setTimeout(r,30));
  initMats();initWorld(scene);initUI(scene,cam);initPlayer(ren,scene,cam);initYaga(scene);St.toolMeshes();initGrab(scene);await initParts();initDread();Sc.initScares(scene);Fo.initForest();quality();credits();
  const fig=new T.Group();menuL=fig;fig.userData.g=glowSprite(0xff8a3a,1.9,.25);fig.userData.g.position.set(9.2,1.5,11.2);fig.add(fig.userData.g);const cv=document.createElement('canvas');cv.width=64;cv.height=96;const c=cv.getContext('2d');c.fillStyle='#000';c.beginPath();c.ellipse(32,30,11,15,0,0,7);c.fill();c.beginPath();c.moveTo(6,96);c.quadraticCurveTo(10,44,32,42);c.quadraticCurveTo(54,44,58,96);c.fill();const sil=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(cv),fog:false}));sil.scale.set(.42,.72,1);sil.position.set(9.2,1.45,11.28);fig.add(sil);scene.add(fig);
  toMenu();ren.compile(scene,cam);ren.setAnimationLoop(loop);clearInterval(tt);
  $('#load').hidden=true;$('#go').hidden=false;const ok=await navigator.xr?.isSessionSupported?.('immersive-vr').catch(()=>false);$('#vr').hidden=!ok;$('#novr').hidden=!!ok;if(ok)$('#vr').focus();
  $('#vr').onclick=()=>{resume();vrStart()};$('#pcb').onclick=()=>{resume();$('#over').hidden=true;sfx('swell',null,{v:.4})};
  window.ready=true;if(pre)vrStart();
}
window.BY={PT,FL,G,P,W,Y,Q:St.Q,St,Sc,Fo,Yg,Nav,A,U,S,UI,scene,cam,ren,T,LO,grab,toss,release,step,play,pause,menu,bag,inp,warp,hide,unhide,script,after,allInteract,toMenu,vrStart,lock,fade,quality,blackout,flick,emit,on};
preVR();if(APP||'serviceWorker' in navigator)navigator.serviceWorker?.register('sw.js').catch(()=>{});
boot().catch(e=>{console.error(e);$('#pc').textContent='Fehler beim Laden: '+e.message});
