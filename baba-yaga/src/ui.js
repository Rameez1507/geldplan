// Tafeln im Raum (VR und Bildschirm gleich), Untertitel, Hinweise, Blenden
import {T,G,V3,clamp,damp,on} from './core.js';
import {canvasTex} from './gfx.js';
import {SUB} from './text.js';
import {sfx} from './audio.js';
export const F1='"Playfair Display","PT Serif","Noto Serif","Times New Roman",serif';
const v=V3(),v2=V3(),q=new T.Quaternion();
export function wrap(x,s,w){const o=[];for(const p of s.split('\n')){let l='';for(const t of p.split(' ')){const n=l?l+' '+t:t;if(x.measureText(n).width>w&&l){o.push(l);l=t}else l=n}o.push(l)}return o}
export class Panel{
  constructor(w,h,ppm=900){this.w=w;this.h=h;const c=this.c=document.createElement('canvas');c.width=w*ppm|0;c.height=h*ppm|0;this.x=c.getContext('2d');this.t=new T.CanvasTexture(c);this.t.colorSpace=T.SRGBColorSpace;this.t.generateMipmaps=false;this.t.minFilter=T.LinearFilter;
    this.m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:this.t,transparent:true,depthTest:false,depthWrite:false,fog:false,toneMapped:false}));this.m.renderOrder=50;this.m.visible=false;this.b=[];this.hov=-1;UIP.add(this)}
  draw(f){this.f=f;this.b=[];const{x,c}=this;x.clearRect(0,0,c.width,c.height);f(x,c.width,c.height,this);this.t.needsUpdate=true}
  redraw(){if(this.f)this.draw(this.f)}
  btn(x,y,w,h,label,fn,o={}){const i=this.b.length,c=this.x,a=this.hov===i;this.b.push({x,y,w,h,fn,t:label});
    c.fillStyle=a?'rgba(120,16,10,.75)':o.on?'rgba(70,14,10,.6)':'rgba(8,6,5,.55)';c.fillRect(x,y,w,h);c.strokeStyle=a?'#e8c9a0':'rgba(170,130,90,.45)';c.lineWidth=a?3:1.5;c.strokeRect(x,y,w,h);
    c.fillStyle=o.off?'#6d6358':a?'#fff1da':'#d9c6a6';c.font=`${o.s||h*.44}px ${F1}`;c.textAlign=o.left?'left':'center';c.textBaseline='middle';c.fillText(label,o.left?x+h*.35:x+w/2,y+h/2+1);if(o.r){c.textAlign='right';c.fillText(o.r,x+w-h*.35,y+h/2+1)}}
  hit(u){const x=u.x*this.c.width,y=(1-u.y)*this.c.height;return this.b.findIndex(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)}
  hover(i){if(i!==this.hov){this.hov=i;if(i>=0)sfx('click',null,{v:.12,r:1.6,ui:1});this.redraw()}}
}
export const UIP=new Set();
export const UI={};
const parch=(x,w,h,a=.94)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgba(26,20,15,${a})`);g.addColorStop(1,`rgba(12,9,7,${a})`);x.fillStyle=g;x.fillRect(0,0,w,h);x.strokeStyle='rgba(150,110,70,.5)';x.lineWidth=3;x.strokeRect(7,7,w-14,h-14);x.lineWidth=1;x.strokeRect(14,14,w-28,h-28)};
export {parch};
export function paper(x,w,h){x.fillStyle='#b8a988';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){x.fillStyle=`rgba(${60+Math.random()*60|0},${40+Math.random()*40|0},20,${Math.random()*.05})`;x.beginPath();x.ellipse(Math.random()*w,Math.random()*h,Math.random()*40,Math.random()*18,Math.random()*3,0,7);x.fill()}const g=x.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,w*.75);g.addColorStop(0,'rgba(40,20,5,0)');g.addColorStop(1,'rgba(40,20,5,.6)');x.fillStyle=g;x.fillRect(0,0,w,h)}
export function initUI(scene,cam){
  UI.scene=scene;UI.cam=cam;
  UI.sub=new Panel(1.5,.26,760);UI.msg=new Panel(1.3,.16,760);UI.lab=new Panel(.5,.075,1100);UI.note=new Panel(.78,.95,1000);UI.menu=new Panel(1.5,1.06,860);UI.bag=new Panel(.86,.62,1000);
  for(const k of['sub','msg','lab','note','menu','bag'])scene.add(UI[k].m);
  // Blende und Vignette direkt an der Kamera
  const m=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,side:T.BackSide,uniforms:{f:{value:1},v:{value:0},c:{value:new T.Color(0)},r:{value:0}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float f,v,r;uniform vec3 c;varying vec3 d;void main(){vec3 n=normalize(d);float a=1.-smoothstep(1.-v*.42,1.,-n.z+.0);a=smoothstep(cos(.95-v*.45),cos(1.25-v*.2),-n.z)*clamp(v*1.6,0.,1.);float k=max(f,a);vec3 o=mix(vec3(0.),vec3(.35,.0,.0),r*(1.-f));gl_FragColor=vec4(mix(o,c,f),k);}'});
  UI.fade=new T.Mesh(new T.SphereGeometry(.4,24,16),m);UI.fade.renderOrder=40;UI.fade.frustumCulled=false;cam.add(UI.fade);UI.fu=m.uniforms;UI.ft=1;UI.fs=1.2;
}
export const fade=(to,s=1,col=0)=>{UI.ft=to;UI.fs=s;if(to>0)UI.fu.c.value.set(col)};
let subT=0,msgT=0,subQ=[];
export function subtitle(t,dur){if(!G.set.sub||!t)return;UI.sub.draw((x,w,h)=>{x.font=`${h*.21}px ${F1}`;const L=wrap(x,t,w*.94);const lh=h*.27,H=L.length*lh+h*.14;x.fillStyle='rgba(0,0,0,.55)';const W=Math.max(...L.map(l=>x.measureText(l).width))+h*.35;x.fillRect((w-W)/2,h-H,W,H);x.fillStyle='#efe3cd';x.textAlign='center';x.textBaseline='middle';L.forEach((l,i)=>x.fillText(l,w/2,h-H+h*.07+lh*(i+.5)))});UI.sub.m.visible=true;subT=dur}
/** Stimme mit Untertitel */
export function say(name,pos,o={}){const h=sfx(name,pos,{v:1,ref:2.4,...o});if(SUB[name]&&(!pos||!o.maxd||pos.distanceTo(G.head)<o.maxd))subtitle(SUB[name],Math.max(2.6,h.dur+.8));return h}
export function message(t,dur=4){UI.msg.draw((x,w,h)=>{x.font=`${h*.34}px ${F1}`;const L=wrap(x,t,w*.96),lh=h*.42;x.textAlign='center';x.textBaseline='middle';x.shadowColor='#000';x.shadowBlur=9;x.fillStyle='#d8b98c';L.forEach((l,i)=>{for(let k=0;k<3;k++)x.fillText(l,w/2,h/2+(i-(L.length-1)/2)*lh)});x.shadowBlur=0});UI.msg.m.visible=true;UI.msg.m.material.opacity=1;msgT=dur}
let labS='';
export function label(t,pos){const m=UI.lab.m;if(!t){m.visible=false;return}if(t!==labS){labS=t;UI.lab.draw((x,w,h)=>{x.font=`${h*.5}px ${F1}`;let W=x.measureText(t).width+h*.6;if(W>w){x.font=`${h*.5*w/W}px ${F1}`;W=w}x.fillStyle='rgba(0,0,0,.6)';x.fillRect((w-W)/2,h*.1,W,h*.8);x.fillStyle='#ecd9b6';x.textAlign='center';x.textBaseline='middle';x.fillText(t,w/2,h*.52)})}
  m.visible=true;v.copy(pos).sub(G.head);const d=v.length();v.multiplyScalar(Math.max(.3,d-.12)/d);m.position.copy(G.head).add(v);m.position.y+=.07+.03*d;m.scale.setScalar(clamp(d*.75,.4,1.4));m.quaternion.copy(G.headQ)}
const LAZY={};
/** Tafel folgt traege dem Blick */
function lazy(p,d,y,dt,k=5){const s=LAZY[p.m.id]||={yaw:null};const e=G.headYaw;if(s.yaw===null||!p.was)s.yaw=e;let df=Math.atan2(Math.sin(e-s.yaw),Math.cos(e-s.yaw));s.yaw+=df*(1-Math.exp(-k*dt));p.was=true;const dist=G.vr?d:d*.92;p.m.position.set(G.head.x-Math.sin(s.yaw)*dist,G.head.y+y,G.head.z-Math.cos(s.yaw)*dist);p.m.lookAt(G.head)}
export function place(p,d=1.3,y=-.05){const s=G.headYaw;p.m.position.set(G.head.x-Math.sin(s)*d,G.head.y+y,G.head.z-Math.cos(s)*d);p.m.lookAt(G.head);p.m.visible=true}
function pcFix(p,d,y){const c=UI.cam;p.m.position.set(0,y,-d).applyMatrix4(c.matrixWorld);p.m.quaternion.copy(G.headQ)}
export function tickUI(dt){
  const f=UI.fu.f;if(f.value!==UI.ft)f.value=Math.abs(UI.ft-f.value)<=dt/UI.fs?UI.ft:f.value+Math.sign(UI.ft-f.value)*dt/UI.fs;
  UI.fade.visible=f.value>.002||UI.fu.v.value>.01;
  if(UI.sub.m.visible){if((subT-=dt)<0){UI.sub.m.visible=false;UI.sub.was=false}else G.vr?lazy(UI.sub,1.5,-.42,dt):pcFix(UI.sub,1.5,-.6)}
  if(UI.msg.m.visible){msgT-=dt;UI.msg.m.material.opacity=clamp(msgT);if(msgT<0){UI.msg.m.visible=false;UI.msg.was=false}else G.vr?lazy(UI.msg,1.4,.1,dt):pcFix(UI.msg,1.5,.32)}
}
/** Zeiger auf Tafeln. rays: [{o,d,press}] */
const pl=new T.Plane();
export function pointer(rays){
  let any=null;
  for(const p of UIP){if(!p.m.visible||!p.b.length)continue;let hi=-1;
    p.m.updateMatrixWorld();for(const r of rays){v.copy(r.o).applyMatrix4(q2(p.m));v2.copy(r.d).transformDirection(inv);if(Math.abs(v2.z)<1e-4)continue;const t=-v.z/v2.z;if(t<0)continue;const X=v.x+v2.x*t,Y=v.y+v2.y*t;if(Math.abs(X)>p.w/2||Math.abs(Y)>p.h/2)continue;
      const i=p.hit({x:X/p.w+.5,y:Y/p.h+.5});any={p,t:t*1,r};r.len=t;if(i>=0){hi=i;if(r.press){r.press=false;sfx('click',null,{v:.4,ui:1});const b=p.b[i];p.hover(i);b.fn();return{p,t,r,done:true}}}}
    p.hover(hi)}
  return any;
}
const inv=new T.Matrix4();const q2=m=>inv.copy(m.matrixWorld).invert();
export function showNote(title,text,o={}){
  UI.note.draw((x,w,h,p)=>{paper(x,w,h);x.fillStyle='#1c120a';x.textAlign='left';x.textBaseline='alphabetic';let s=h*.043;x.font=`italic bold ${s}px ${F1}`;let y=h*.1;for(const l of wrap(x,title,w*.84)){x.fillText(l,w*.08,y);y+=s*1.2}
    y+=s*.4;s=h*.036;let L;do{x.font=`${s}px ${F1}`;L=wrap(x,text,w*.84);s*=.96}while(y+L.length*s*1.4>h*.87);for(const l of L){x.fillText(l,w*.08,y);y+=s*1.42}
    p.btn(w*.3,h*.9,w*.4,h*.065,o.btn||'Weglegen',()=>closeNote())});
  place(UI.note,.85,-.12);G.reading=true;UI.noteCb=o.cb;sfx('drawer',null,{v:.12,r:1.8,ui:1});
}
export function closeNote(){if(!G.reading)return;UI.note.m.visible=false;G.reading=false;const c=UI.noteCb;UI.noteCb=null;c?.()}
