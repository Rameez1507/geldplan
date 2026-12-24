// Kleine Karte unten links im Sichtfeld: dreht sich mit, zeigt Weg, Ziel, Polizei, Leben. Die Zeichnung wird nur alle
// paar Meter erneuert; Drehen, Schieben und Zoom macht die Grafikkarte, damit sie ruhig laeuft und nichts kostet
import {T,G,V3,clamp,damp} from './core.js';
import {edges,nodes,B,ground} from './map.js';import {Panel} from './ui.js';
const N=512,W=640;let m,cv,x,tex,u,info,cx=1e9,cz=1e9,key='',ik='',it=0,rg=110;const grp=new T.Group();
const COL={weg:['#8d8468',3],fuss:['#8d8468',2.5],gasse:['#b9bcc4',4],land:['#d3d2cc',6],strasse:['#e4e5e8',7],haupt:['#ffe7a0',10],rampe:['#ffb35c',7],auto:['#ffb35c',12]};
const TYP={bank:'#5fd38a',guns:'#ff7a5c',clothes:'#d79bff',cardealer:'#6fc3ff',clinic:'#ff8fa0',police:'#5b86ff',home:'#ffffff',gas:'#ffd23e'};
export function initKarte(scene){cv=document.createElement('canvas');cv.width=cv.height=N;x=cv.getContext('2d');tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  u={map:{value:tex},o:{value:new T.Vector4()},rot:{value:new T.Vector2(1,0)},goal:{value:new T.Vector4()},gc:{value:new T.Color()},hp:{value:new T.Vector3(1,0,1)},cp:{value:Array.from({length:6},()=>new T.Vector3())},t:{value:0}};
  m=new T.Mesh(new T.PlaneGeometry(.3,.3),new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false,uniforms:u,vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D map;uniform vec4 o,goal;uniform vec2 rot;uniform vec3 gc,hp,cp[6];uniform float t;varying vec2 p;
float seg(float a,float k){return 1.-smoothstep(k-.008,k+.008,a);}
void main(){vec2 q=p*1.12;float r=length(q),w=fwidth(r)*1.2;if(r>1.12)discard;vec4 c;
vec2 d=vec2(q.x*rot.x-q.y*rot.y,-(q.x*rot.y+q.y*rot.x))*o.z;c=vec4(texture2D(map,vec2(o.x+d.x/o.w,1.-(o.y+d.y/o.w))).rgb,.93);
for(int i=0;i<6;i++)if(cp[i].z>.5){float e=length(q-cp[i].xy);vec3 k=cp[i].z>1.5?vec3(.2,.75,1.):sin(t*9.)>0.?vec3(1.,.1,.08):vec3(.12,.25,1.);c.rgb=mix(c.rgb,vec3(1.),1.-smoothstep(.066,.066+w,e));c.rgb=mix(c.rgb,k,1.-smoothstep(.05,.05+w,e));}
if(goal.z>.5){float e=length(q-goal.xy),pu=.02*sin(t*4.);c.rgb=mix(c.rgb,vec3(1.),1.-smoothstep(.105+pu,.105+pu+w,e));c.rgb=mix(c.rgb,gc,1.-smoothstep(.08+pu,.08+pu+w,e));}
{vec2 a=q*vec2(1.,1.);float tr=max(abs(a.x)*1.55+a.y*.75,-a.y-.075+.55*(.09-abs(a.x))*step(abs(a.x),.09));c.rgb=mix(c.rgb,vec3(.05),1.-smoothstep(.115,.115+w,tr));c.rgb=mix(c.rgb,vec3(1.),1.-smoothstep(.085,.085+w,tr));}
if(r>.965){float a=atan(q.x,-q.y)/3.14159265;vec3 k=vec3(.05,.055,.07);float s=abs(a);if(s>.03&&s<.97){float f=(s-.03)/.94;if(a<0.)k=mix(k,hp.x<.3?vec3(1.,.2,.15):vec3(.27,.85,.4),seg(f,hp.x));else k=hp.y>.01?mix(k,vec3(.3,.6,1.),seg(f,hp.y)):mix(k,vec3(.95,.7,.2),seg(f,hp.z));}c=mix(c,vec4(k,.95),smoothstep(.965,.965+w,r));}
c.a*=1.-smoothstep(1.1-w,1.1,r);gl_FragColor=c;
#include <colorspace_fragment>
}`}));m.frustumCulled=false;m.renderOrder=42;grp.add(m);
  info=new Panel(scene,512,150,.3,{order:43});scene.remove(info.m);grp.add(info.m);info.m.position.set(0,-.19,0);info.m.visible=true;scene.add(grp);grp.visible=false}
function draw(px,pz,pts){cx=px;cz=pz;const k=N/W,X=v=>(v-cx)*k+N/2,Y=v=>(v-cz)*k+N/2,R=W*.71;x.fillStyle='#2f3d33';x.fillRect(0,0,N,N);
  const Q=20,st=N/Q;for(let j=0;j<=Q;j++)for(let i=0;i<=Q;i++){const h=ground(cx+(i/Q-.5)*W,cz+(j/Q-.5)*W);if(h<.2){x.fillStyle=h<-6?'#143349':'#1d4a66';x.fillRect((i-.5)*st-.5,(j-.5)*st-.5,st+1,st+1)}}
  x.fillStyle='#565e6b';for(const b of B){if(Math.abs(b.x-cx)>R||Math.abs(b.z-cz)>R)continue;x.setTransform(b.cs*k,-b.sn*k,b.sn*k,b.cs*k,X(b.x),Y(b.z));x.fillRect(-b.w/2,-b.d/2,b.w,b.d)}x.setTransform(1,0,0,1,0,0);x.lineCap=x.lineJoin='round';
  const E=edges.filter(e=>{const a=nodes[e.a],b=nodes[e.b];return Math.min(Math.abs(a.x-cx),Math.abs(b.x-cx))<R&&Math.min(Math.abs(a.z-cz),Math.abs(b.z-cz))<R});
  for(const s of[0,1])for(const c in COL){x.beginPath();for(const e of E)if(e.c===c){const a=nodes[e.a],b=nodes[e.b];x.moveTo(X(a.x),Y(a.z));x.lineTo(X(b.x),Y(b.z))}x.strokeStyle=s?COL[c][0]:'#22262e';x.lineWidth=COL[c][1]*k*1.25+(s?0:3);x.stroke()}
  if(pts?.length){x.beginPath();pts.forEach((p,i)=>i?x.lineTo(X(p.x),Y(p.z)):x.moveTo(X(p.x),Y(p.z)));x.strokeStyle='#0a4f8a';x.lineWidth=13;x.stroke();x.strokeStyle='#2fb4ff';x.lineWidth=9;x.stroke()}
  for(const b of B)if(TYP[b.type]&&(b.star||b.type==='home'||b.type==='gas')&&Math.abs(b.x-cx)<R&&Math.abs(b.z-cz)<R){x.beginPath();x.arc(X(b.x),Y(b.z),7,0,7);x.fillStyle='#14161c';x.fill();x.beginPath();x.arc(X(b.x),Y(b.z),5,0,7);x.fillStyle=TYP[b.type];x.fill()}
  tex.needsUpdate=true}
const v=V3(),q=new T.Quaternion(),e=new T.Euler();let on=false;
/** o: {show,P,nav,goal:{x,z,c},cops:[{x,z}],own:{x,z},stars,lost,dist,arrow,kmh} */
export function tickKarte(dt,o,cam){grp.visible=o.show;if(!o.show){on=false;return}const P=o.P,px=P.pos.x,pz=P.pos.z,sp=P.car?Math.abs(P.car.v):0;
  const pts=o.nav?.all,k=pts?pts.length+'|'+pts[0].x+'|'+pts.at(-1).x:'';rg=damp(rg,P.car?clamp(90+sp*3.4,100,200):75,1.5,dt);
  if(Math.abs(px-cx)>70||Math.abs(pz-cz)>70||k!==key){key=k;draw(px,pz,pts&&[...pts,...(o.goal?[o.goal]:[])])}
  const yaw=P.car&&!G.vr?G.headYaw:P.car?P.car.yaw:G.headYaw,c=Math.cos(yaw),s=Math.sin(yaw);u.o.value.set((px-cx)/W+.5,(pz-cz)/W+.5,rg,W);u.rot.value.set(c,s);u.t.value=G.t;
  // Welt -> Karte: Umkehrung von d im Shader
  const put=(a,b,lim)=>{const X=(a-px)/rg,Z=(b-pz)/rg;let qx=X*c-Z*s,qy=-X*s-Z*c;const l=Math.hypot(qx,qy);if(l>lim){if(lim<0.9)return null;qx*=lim/l;qy*=lim/l}return[qx,qy]};
  if(o.goal){const g=put(o.goal.x,o.goal.z,.95);u.goal.value.set(g[0],g[1],1,0);u.gc.value.set(o.goal.c||'#ffb02e')}else u.goal.value.z=0;
  let n=0;for(const w of[...(o.own?[{...o.own,k:2}]:[]),...o.cops]){if(n>5)break;const g=put(w.x,w.z,.95);u.cp.value[n++].set(g[0],g[1],w.k||1)}for(;n<6;n++)u.cp.value[n].z=0;
  u.hp.value.set(clamp(P.hp/100),clamp(P.armor/100),P.swim||P.air<1?P.air:P.stam);
  if((it-=dt)<0){it=.25;const a=P.car?Math.round(sp*3.6)+' km/h':'',f=[a,o.stars,o.arrow,o.dist,o.stars&&o.lost>4&&Math.sin(G.t*6)>0,o.timer,o.fps].join();if(f!==ik){ik=f;info.draw((x,w,h,p)=>{x.shadowColor='#000';x.shadowBlur=8;if(o.dist)p.text((o.arrow||'')+' '+o.dist,w/2,28,42,'#8fd8ff','center',800);if(a)p.text(a,w/2,78,46,'#fff','center',800);if(o.stars)p.text('★'.repeat(o.stars),w/2,a?126:78,44,o.lost>4&&Math.sin(G.t*6)>0?'#8a7440':'#ffcf3e','center',800);else if(o.timer)p.text(o.timer,w/2,a?126:78,44,'#ffb02e','center',800);if(o.fps)p.text(o.fps,4,140,20,'#fff','left',600);x.shadowBlur=0})}}
  // Lage im Bild: in der Brille ruhig nachgefuehrt, am Bildschirm fest in der Ecke
  if(G.vr){e.setFromQuaternion(G.headQ,'YXZ');e.z*=.3;q.setFromEuler(e);if(!on)grp.quaternion.copy(q);grp.quaternion.slerp(q,1-Math.exp(-14*dt));v.set(-.5,-.33,-1).applyQuaternion(grp.quaternion).add(G.head);grp.position.copy(v);grp.scale.setScalar(.86)}
  else{const h=Math.tan(cam.fov*Math.PI/360);grp.quaternion.copy(G.headQ);const s=h*.98;grp.scale.setScalar(s);v.set(-h*cam.aspect+s*.18,-h+s*.27,-1).applyQuaternion(G.headQ).add(G.head);grp.position.copy(v)}on=true}
