// Die Welt als Daten: Hoehen, Strassennetz, Bloecke, Haeuser, Kollision. Kein Rendern. Vorberechnet mit tools/bake_map.mjs
import {V3,clamp,lerp,smooth,rng} from './core.js';
const at=new URL('../map/',import.meta.url),rd=async f=>{const u=new URL(f,at);if(u.protocol==='file:'){const fs=await import('node:fs');const b=fs.readFileSync(u);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}const r=await fetch(u);if(!r.ok)throw Error('Karte fehlt: '+f);return r.arrayBuffer()};
const [ja,hb]=await Promise.all([rd('karte.json'),rd('hoehen.bin')]),J=JSON.parse(new TextDecoder().decode(ja)),HI=new Int16Array(hb,0,(J.n+1)**2),FP=new Uint8Array(hb,HI.byteLength),LOW=[0,.06,.42,1];
export const SIZE=J.size,NC=J.n,NG=NC+1,CELL=SIZE/NC,HALF=SIZE/2,H=new Float32Array(NG*NG),WALK=.15,VOLC=J.vol,RIVER=J.riv,LAKE=J.lake,DIST=J.dist,VILL=J.vill,COASTLINE=J.coast,ISLANDS=J.isl,AIRFIELD=J.flug,TOWNS=J.towns;for(let i=0;i<H.length;i++)H[i]=HI[i]/40;
/** Liegt der Punkt unter einer Hochstrasse? */
export const underDeck=(x,z,m=1.2)=>{for(const e of edgesNear(x,z,14,e=>e.hi||e.br)){const a=nodes[e.a],s=clamp((x-a.x)*e.dx+(z-a.z)*e.dz,0,e.len);if(Math.hypot(a.x+e.dx*s-x,a.z+e.dz*s-z)<e.hw+m)return true}return false};
/** Stadtboden an diesem Gitterpunkt? */
export const FLAG=k=>FP[k>>2]>>(k&3)*2&3;
const CH=new Float32Array(NG*NG);for(let k=0;k<H.length;k++)CH[k]=H[k]+LOW[FP[k>>2]>>(k&3)*2&3];
/** Gelaendehoehe, gleiche Dreiecke wie das Netz */
const tri=(H,x,z)=>{const u=clamp((x+HALF)/CELL,0,NC-.001),v=clamp((z+HALF)/CELL,0,NC-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*NG+i,a=H[k],b=H[k+1],c=H[k+NG],d=H[k+NG+1];return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)};export const ground=(x,z)=>tri(H,x,z);
/** Oberkante der Hoefe und Vorplaetze in den Bloecken */
export const yard=(x,z)=>tri(CH,x,z)+WALK;
export const slope=(x,z)=>Math.hypot(ground(x+3,z)-ground(x-3,z),ground(x,z+3)-ground(x,z-3))/6;
// --- Strassennetz. Kante: a,b Knoten, c Klasse, hw halbe Fahrbahn, wk Gehweg, br Bruecke, hi Hochstrasse
export const nodes=J.n_.map(([x,z,y],i)=>({i,x,z,y,l:[]}));
export const edges=J.e.map(([a,b,c,f],i)=>{const A=nodes[a],B_=nodes[b],len=Math.hypot(B_.x-A.x,B_.z-A.z),e={i,a,b,c:J.cls[c],hw:J.hw[c],wk:J.walk[c],br:f&1,hi:f>>1,len,dx:(B_.x-A.x)/len,dz:(B_.z-A.z)/len,ta:0,tb:0};if(e.br)e.wk=2.6;A.l.push(e);B_.l.push(e);return e});
export const other=(e,n)=>nodes[e.a===n.i?e.b:e.a],dirOf=(e,n)=>e.a===n.i?[e.dx,e.dz]:[-e.dx,-e.dz];
// Ecken je Knoten: im Uhrzeigersinn sortiert, zwischen Nachbarn liegt der Bordstein- und der Aussenpunkt
const meet=(n,d,w,g,v)=>{const cr=d[0]*g[1]-d[1]*g[0],p=[n.x-d[1]*w,n.z+d[0]*w],q=[n.x+g[1]*v,n.z-g[0]*v];if(Math.abs(cr)<.13){const m=[p[0]+q[0]-2*n.x,p[1]+q[1]-2*n.z],l=Math.hypot(...m)||1,W=(w+v)/2;return{x:n.x+m[0]/l*W,z:n.z+m[1]/l*W,t:0,s:0}}let t=((q[0]-p[0])*g[1]-(q[1]-p[1])*g[0])/cr;t=clamp(t,-w*1.5,26);const x=p[0]+d[0]*t,z=p[1]+d[1]*t;return{x,z,t,s:(x-n.x)*g[0]+(z-n.z)*g[1]}};
for(const n of nodes){n.o=n.l.map(e=>({e,d:dirOf(e,n)})).sort((a,b)=>Math.atan2(a.d[1],a.d[0])-Math.atan2(b.d[1],b.d[0]));const m=n.o.length;n.o.forEach(q=>q.T=0);
  for(let i=0;i<m;i++){const A=n.o[i],C=n.o[(i+1)%m];if(m===1){const w=A.e.hw,k=w+A.e.wk;A.c={x:n.x-A.d[1]*w,z:n.z+A.d[0]*w};A.k={x:n.x-A.d[1]*k,z:n.z+A.d[0]*k};A.lc={x:n.x+A.d[1]*w,z:n.z-A.d[0]*w};A.lk={x:n.x+A.d[1]*k,z:n.z-A.d[0]*k};break}
    A.c=meet(n,A.d,A.e.hw,C.d,C.e.hw);A.k=meet(n,A.d,A.e.hw+A.e.wk,C.d,C.e.hw+C.e.wk);C.lc=A.c;C.lk=A.k;if(m>2){A.T=Math.max(A.T,A.c.t,A.k.t);C.T=Math.max(C.T,A.c.s,A.k.s)}}
  n.deg=m;for(const q of n.o){q.T=m>2?clamp(q.T+.3,.3,q.e.len*.46):0;if(q.e.a===n.i)q.e.ta=q.T;else q.e.tb=q.T;q.e[q.e.a===n.i?'oa':'ob']=q}
  const big=n.o.filter(q=>q.e.c==='haupt'&&!q.e.hi);n.sig=m>2&&big.length>=2&&n.o.some(q=>q.e.c!=='gasse'&&q.e.c!=='fuss'&&!big.includes(q)||big.length>2);
  if(n.sig){const g=big[0].d;n.o.forEach(q=>q.g=Math.abs(q.d[0]*g[1]-q.d[1]*g[0])<.7?0:1);if(n.o.every(q=>q.g===0))n.sig=false}}
export const SIGNALS=nodes.filter(n=>n.sig);
/** Ampel: 0 gruen, 1 gelb, 2 rot. Fussgaenger quer zur Gruppe g duerfen, wenn sie rot hat */
export const signal=(n,g,t)=>{const c=(t+n.i*7.3)%34,q=g?(c+17)%34:c;return q<12.5?0:q<15?1:2};
// Raster fuer schnelle Suche
const RG=30,rgrid=new Map(),rk=(i,j)=>(i+400)*4096+j+400;for(const e of edges){const A=nodes[e.a],C=nodes[e.b],m=e.hw+e.wk+1;for(let i=Math.floor((Math.min(A.x,C.x)-m)/RG);i<=Math.floor((Math.max(A.x,C.x)+m)/RG);i++)for(let j=Math.floor((Math.min(A.z,C.z)-m)/RG);j<=Math.floor((Math.max(A.z,C.z)+m)/RG);j++){const k=rk(i,j);let l=rgrid.get(k);if(!l)rgrid.set(k,l=[]);l.push(e)}}
export const edgesNear=(x,z,r,f)=>{const S=new Set();for(let i=Math.floor((x-r)/RG);i<=Math.floor((x+r)/RG);i++)for(let j=Math.floor((z-r)/RG);j<=Math.floor((z+r)/RG);j++)for(const e of rgrid.get(rk(i,j))||[])if(!f||f(e))S.add(e);return[...S]};
export const proj=(e,x,z)=>{const A=nodes[e.a],s=clamp((x-A.x)*e.dx+(z-A.z)*e.dz,0,e.len),px=A.x+e.dx*s,pz=A.z+e.dz*s;return{s,d:Math.hypot(x-px,z-pz),x:px,z:pz,y:lerp(A.y,nodes[e.b].y,s/e.len),side:(x-px)*-e.dz+(z-pz)*e.dx>0?1:-1}};
/** Naechste Strasse */
export const roadNear=(x,z,r=90,f)=>{let b=null;for(const q of[Math.min(r,30),r]){for(const e of edgesNear(x,z,q,f)){const p=proj(e,x,z);if(p.d<=q&&(!b||p.d-e.hw<b.d-b.e.hw)){b=p;b.e=e}}if(b)break}return b};
const surf={y:0,road:false};
/** Fahrbahn oder Gehweg unter einem Punkt, hoechstens bis Hoehe y */
export function roadAt(x,z,y=1e9){let r=-1e9,w=-1e9,ed=null;for(const e of rgrid.get(rk(Math.floor(x/RG),Math.floor(z/RG)))||[]){const A=nodes[e.a],s=clamp((x-A.x)*e.dx+(z-A.z)*e.dz,0,e.len),d=Math.hypot(A.x+e.dx*s-x,A.z+e.dz*s-z);if(d>e.hw+e.wk+.05)continue;const h=lerp(A.y,nodes[e.b].y,s/e.len);if(h>y+.55)continue;if(d<e.hw){if(h>r){r=h;ed=e}}else if(h+WALK>w)w=h+WALK}
  if(r<-1e8&&w<-1e8)return null;if(r>w-1.2){surf.y=r+.02;surf.road=true;surf.e=ed}else{surf.y=w;surf.road=false;surf.e=null}return surf}
export const onStreet=(x,z,y)=>!!roadAt(x,z,y)?.road;
export const cityAt=(x,z)=>{for(const b of blocksNear(x,z))if(inPoly(x,z,b.p))return b;return null};
const inPoly=(x,z,P)=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r}return r};
export const blocks=J.b.map((b,i)=>{let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,x=0,z=0;for(const p of b.p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);x+=p[0]/b.p.length;z+=p[1]/b.p.length}return{...b,i,x,z,x0,x1,z0,z1,lots:[]}});
const bg=new Map();for(const b of blocks)for(let i=Math.floor(b.x0/80);i<=Math.floor(b.x1/80);i++)for(let j=Math.floor(b.z0/80);j<=Math.floor(b.z1/80);j++){const k=rk(i,j);let l=bg.get(k);if(!l)bg.set(k,l=[]);l.push(b)}
export const blocksNear=(x,z)=>bg.get(rk(Math.floor(x/80),Math.floor(z/80)))||[];
export const inBlock=(b,x,z)=>inPoly(x,z,b.p);
/** Stadtnaehe 0..1 ueber die Bloecke ringsum */
export const urban=(x,z)=>{let n=0;for(const[a,b]of[[0,0],[80,0],[-80,0],[0,80],[0,-80]])if((bg.get(rk(Math.floor((x+a)/80),Math.floor((z+b)/80)))||[]).length)n++;return n/5};
export const placeName=(x,z)=>{for(const v of VILL)if(Math.hypot(x-v[2],z-v[3])<v[4])return[v[0],v[1]];if(urban(x,z)>.3){let b=1e9,k=DIST[0];for(const d of DIST){const q=Math.hypot(x-d[2],z-d[3]);if(q<b){b=q;k=d}}return[k[0],k[1]]}if(Math.hypot(x-LAKE[0],z-LAKE[1])<LAKE[2]*1.7)return['Kagami-See',''];if(Math.hypot(x-VOLC.x,z-VOLC.z)<VOLC.r)return['Hibana-Vulkan',''];return ground(x,z)<0?['Offenes Meer','']:['Umland','']};
// --- Weg durch das Netz
export function findPath(a,b,o={}){const g=new Map([[a,0]]),pr=new Map(),B2=nodes[b],h=i=>Math.hypot(nodes[i].x-B2.x,nodes[i].z-B2.z)*.75,Q=[[h(a),a]],done=new Set();const push=q=>{let i=Q.length;Q.push(q);while(i){const p=i-1>>1;if(Q[p][0]<=Q[i][0])break;[Q[p],Q[i]]=[Q[i],Q[p]];i=p}},pop=()=>{const t=Q[0],e=Q.pop();if(Q.length){Q[0]=e;let i=0;for(;;){let c=2*i+1;if(c>=Q.length)break;if(c+1<Q.length&&Q[c+1][0]<Q[c][0])c++;if(Q[i][0]<=Q[c][0])break;[Q[c],Q[i]]=[Q[i],Q[c]];i=c}}return t};
  while(Q.length){const[,n]=pop();if(done.has(n))continue;done.add(n);if(n===b){const L=[b];let k=b;while(k!==a){k=pr.get(k);L.push(k)}return L.reverse()}for(const e of nodes[n].l){if(e.c==='fuss'&&!o.foot)continue;const m=e.a===n?e.b:e.a,c=g.get(n)+e.len*({auto:.75,rampe:.9,haupt:1,strasse:1.25,gasse:1.8,land:1,fuss:1.5,weg:2}[e.c]);if(c<(g.get(m)??1e9)){g.set(m,c);pr.set(m,n);push([c+h(m),m])}}}return null}
export const nearNode=(x,z,f)=>{const r=roadNear(x,z,400,f);if(!r)return null;return r.s<r.e.len/2?r.e.a:r.e.b};
// --- Haeuser: Front zeigt in Hausrichtung +z, r dreht sie in die Welt
export const FLOOR=3.6,TYPES={
  bank:['Hibana-Bank','火花銀行'],guns:['Eisenladen Tetsu','鉄屋'],clothes:['Mode Iroha','衣いろは'],cardealer:['Hayate Motors','疾風モータース'],clinic:['Hibana-Klinik','火花病院'],police:['Polizeiwache','警察署'],
  market:['Nachtmarkt 24','夜市 24'],jewel:['Juwelier Tsukishiro','宝石 月白'],bar:['Izakaya Kuroshio','居酒屋 黒潮'],cafe:['Ramen Homura','麺処 焔'],flat:['Wohnhaus','集合住宅'],office:['Büro','事務所'],pawn:['Pfandleihe','質屋'],gym:['Kraftraum Go','剛ジム'],barber:['Friseur Hasami','理容 鋏'],
  school:['Schule Akatsuki','暁学校'],lab:['Forschungslabor','研究所'],karaoke:['Karaoke Koe','カラオケ 声'],library:['Bibliothek','図書館'],workshop:['Werkstatt Neji','修理 螺子'],factory:['Fabrik','工場'],warehouse:['Lagerhalle','倉庫'],hotel:['Hotel Shiomi','ホテル潮見'],onsen:['Badehaus Yunoka','銭湯 湯の香'],tv:['Studio Hibana TV','火花テレビ'],arcade:['Spielhalle Pixel','ゲームセンター'],dojo:['Dojo Fudo','不動道場'],teahouse:['Teehaus Midori','茶房 緑'],ruin:['Leerstehendes Haus','空き家'],farm:['Bauernhaus','農家'],gas:['Tankstelle Shell-Kon','給油所']};
TYPES.gas[0]='Tankstelle Aburaya';TYPES.home??=['Dein Haus','我が家'];export const B=J.l.map(([x,z,w,d,r,f,y,k,s],id)=>{const R=rng(s);return{id,x,z,w,d,r,cs:Math.cos(r),sn:Math.sin(r),floors:f,h:FLOOR*f+.6,y,k,seed:s,tint:R(),type:'flat',door:0,rad:Math.hypot(w,d)/2,zone:k>=100?'dorf':k<0?'home':DIST[k][4]}});
/** Hauskoordinaten (x nach rechts von innen gesehen, +z zur Strasse) in die Welt */
export const toW=(b,x,z)=>({x:b.x+x*b.cs+z*b.sn,z:b.z-x*b.sn+z*b.cs}),toL=(b,x,z)=>{const a=x-b.x,c=z-b.z;return[a*b.cs-c*b.sn,a*b.sn+c*b.cs]};
const MIX={fisch:'flat flat flat flat flat bar market cafe warehouse teahouse workshop ruin'.split(' '),kur:'flat flat flat teahouse onsen cafe hotel market workshop dojo'.split(' '),land:'flat flat flat farm farm market school workshop cafe office clinic'.split(' '),resort:'hotel hotel hotel cafe bar clothes jewel karaoke arcade flat office tv market gym'.split(' '),geist:['ruin'],neon:'market cafe bar bar karaoke arcade flat flat flat clothes barber hotel cafe office'.split(' '),neon2:'market cafe cafe barber clothes flat flat flat flat gym pawn teahouse office'.split(' '),tower:'office office office office tv lab hotel bank cafe office flat'.split(' '),alt:'flat flat flat flat flat flat flat teahouse cafe ruin barber dojo onsen market'.split(' '),hafen:'warehouse warehouse warehouse factory office workshop bar ruin'.split(' '),hang:'flat flat flat flat flat flat flat flat teahouse school'.split(' '),wohn:'flat flat flat flat flat flat flat market cafe barber school clinic'.split(' '),uni:'school school library lab flat flat flat cafe cafe bar karaoke office'.split(' '),strand:'hotel hotel cafe bar market flat flat flat clothes gym'.split(' '),werk:'factory factory workshop workshop warehouse office lab flat ruin'.split(' '),dorf:'flat flat farm farm farm teahouse market ruin'.split(' ')};
{const used=new Set(),near=(t,x,z,w=9,d=9,fl=1)=>{let b=null,q=1e9;for(const h of B){if(used.has(h)||h.w<w||h.d<d||h.k<0||h.floors<fl)continue;const l=Math.hypot(h.x-x,h.z-z);if(l<q){q=l;b=h}}used.add(b);b.type=t;b.star=true;return b};
  const home=B.find(b=>b.k===-1);home.type='home';used.add(home);
  for(const[t,...a]of[['bank',330,420,18,18,8],['jewel',-250,520,8],['police',-420,640,10,12,3],['police',760,560,12],['clinic',-520,250,9],['clinic',620,700,12],['guns',-560,820,6,8],['guns',830,330,14],['clothes',-290,470,8],['cardealer',900,420,16,16],['market',-360,560,8],['bar',-230,620,7],['cafe',-340,480,7],['pawn',-600,700,6],['gym',-170,300,8],['barber',-390,420,6],['market',250,190,9],['bar',500,960,14],['school',420,90,16,14,3],['school',-820,430,10],['lab',330,250,12,12,4],['karaoke',-200,480,8,12,3],['library',500,170,12],['workshop',1000,260,14],['hotel',-300,1180,12,11,5],['onsen',690,-860,8,8],['onsen',-700,980,6],['tv',220,520,18,18,12],['arcade',-300,640,8],['dojo',-750,860,7],['teahouse',-680,930,6],['factory',980,360,18]])near(t,...a);
  for(const b of B){const R=rng(b.seed+3);R();if(!used.has(b)){const l=MIX[b.zone];let t=l[R()*l.length|0];if(t==='bank'||t==='hotel'&&b.floors<3||t==='tv'&&b.floors<6)t='office';if(['factory','warehouse'].includes(t)&&b.w<13)t='workshop';if(t==='farm'&&b.w<9)t='flat';b.type=t}
    if(!TYPES[b.type])throw Error('Haustyp '+b.type+' '+b.zone);b.name=TYPES[b.type][0];b.jp=TYPES[b.type][1];b.door=b.type==='home'?0:(R()-.5)*Math.max(0,b.w-5.5);const z=b.zone;
    b.style=b.type==='home'||z==='hang'&&b.floors<3?3:z==='dorf'||['alt','fisch','kur','land'].includes(z)&&b.floors<4&&R()<.75?4:['factory','warehouse'].includes(b.type)?5:b.floors>12||z==='tower'||z==='resort'&&b.floors>7?1:R()<.68?0:2;if(b.style===4||b.style===3)b.floors=Math.min(b.floors,3);if(b.style===5)b.floors=Math.min(3,Math.max(2,b.floors));b.h=FLOOR*b.floors+(b.style===4?.1:.6);b.lift=b.floors>3||b.type==='hotel'}
  const jn=['Kaze','Sora','Umi','Hana','Tora','Kiku','Matsu','Yuki','Hoshi','Tsuru','Kame','Hibari','Asagi','Kohaku'],own={bar:'Izakaya',cafe:'Ramen',market:'Markt',clothes:'Mode',barber:'Friseur',teahouse:'Teehaus',karaoke:'Karaoke',arcade:'Spielhalle',gym:'Kraftraum',workshop:'Werkstatt',hotel:'Hotel',dojo:'Dojo',onsen:'Badehaus',pawn:'Pfandleihe'};for(const b of B)if(!b.star&&own[b.type])b.name=own[b.type]+' '+jn[b.seed%jn.length]}
export const HOME=B.find(b=>b.type==='home');HOME.name='Dein Haus';
export const byType=t=>B.filter(b=>b.type===t).sort((a,b)=>(b.star?1:0)-(a.star?1:0));
export const DOOR_W=1.7,DOOR_H=2.5,WALLT=.25;
/** Tuerpunkt vor dem Haus; o = Abstand nach aussen (negativ = innen) */
export const doorPos=(b,o=0)=>({...toW(b,b.door,b.d/2+o),y:b.y});
/** Blickrichtung zur Strasse (out) bzw. ins Haus */
export const yawOut=b=>b.r+Math.PI,yawIn=b=>b.r;
const lg=new Map();for(const b of B){for(let i=Math.floor((b.x-b.rad)/40);i<=Math.floor((b.x+b.rad)/40);i++)for(let j=Math.floor((b.z-b.rad)/40);j<=Math.floor((b.z+b.rad)/40);j++){const k=rk(i,j);let l=lg.get(k);if(!l)lg.set(k,l=[]);l.push(b)}if(b.k>=0&&b.k<100)for(const q of blocksNear(b.x,b.z))if(inPoly(b.x,b.z,q.p)){q.lots.push(b);b.bl=q;break}}
export const lotAt=(x,z,m=0)=>{for(const b of lg.get(rk(Math.floor(x/40),Math.floor(z/40)))||[]){const[u,v]=toL(b,x,z);if(Math.abs(u)<b.w/2+m&&Math.abs(v)<b.d/2+m)return b}return null};
export const lotsNear=(x,z,r)=>{const S=new Set();for(let i=Math.floor((x-r)/40);i<=Math.floor((x+r)/40);i++)for(let j=Math.floor((z-r)/40);j<=Math.floor((z+r)/40);j++)for(const b of lg.get(rk(i,j))||[])if(Math.hypot(b.x-x,b.z-z)<r)S.add(b);return S};
export const insideOf=(x,z,y)=>{const b=lotAt(x,z,-WALLT*.5);return b&&y>b.y-1.5&&y<b.y+b.h-.8?b:null};
// --- Kollision: Kaesten im Raster, wahlweise im gedrehten Rahmen eines Hauses (o.f = {x,z,cs,sn})
const CG=10,grid=new Map(),key=(i,j)=>(i+300)*4096+j+300;export const solids=new Set();
export function addBox(x0,x1,y0,y1,z0,z1,o={}){const b={x0,x1,y0,y1,z0,z1,...o},f=o.f;let a0=x0,a1=x1,c0=z0,c1=z1;if(f){a0=c0=1e9;a1=c1=-1e9;for(const u of[x0,x1])for(const v of[z0,z1]){const x=f.x+u*f.cs+v*f.sn,z=f.z-u*f.sn+v*f.cs;a0=Math.min(a0,x);a1=Math.max(a1,x);c0=Math.min(c0,z);c1=Math.max(c1,z)}}b.a0=a0;b.a1=a1;b.b0=c0;b.b1=c1;solids.add(b);b.c=[];
  for(let i=Math.floor(a0/CG);i<=Math.floor(a1/CG);i++)for(let j=Math.floor(c0/CG);j<=Math.floor(c1/CG);j++){const k=key(i,j);let l=grid.get(k);if(!l)grid.set(k,l=[]);l.push(b);b.c.push(k)}return b}
export function removeBox(b){if(!solids.delete(b))return;for(const k of b.c){const l=grid.get(k),i=l.indexOf(b);if(i>=0)l.splice(i,1);if(!l.length)grid.delete(k)}}
let stamp=0;export function near(x0,x1,z0,z1,f){stamp++;for(let i=Math.floor(x0/CG);i<=Math.floor(x1/CG);i++)for(let j=Math.floor(z0/CG);j<=Math.floor(z1/CG);j++){const l=grid.get(key(i,j));if(l)for(const b of l)if(b.s!==stamp){b.s=stamp;if(b.a1>=x0&&b.a0<=x1&&b.b1>=z0&&b.b0<=z1&&f(b)===true)return true}}return false}
/** Kreis aus Waenden schieben. Liefert Staerke des Anstosses */
export function collide(p,r,y0,y1){let hit=0;for(let n=0;n<3;n++){let any=false;near(p.x-r,p.x+r,p.z-r,p.z+r,b=>{if(b.y1<=y0+.45||b.y0>=y1)return;const f=b.f;let X=p.x,Z=p.z;if(f){const a=p.x-f.x,c=p.z-f.z;X=a*f.cs-c*f.sn;Z=a*f.sn+c*f.cs}const cx=clamp(X,b.x0,b.x1),cz=clamp(Z,b.z0,b.z1);let dx=X-cx,dz=Z-cz,d=Math.hypot(dx,dz);if(d>=r)return;any=true;let mx,mz;
  if(d>1e-5){const k=(r-d)/d;mx=dx*k;mz=dz*k;hit=Math.max(hit,r-d)}else{const e=[X-b.x0,b.x1-X,Z-b.z0,b.z1-Z],m=Math.min(...e),i=e.indexOf(m);mx=i===0?-m-r:i===1?m+r:0;mz=i===2?-m-r:i===3?m+r:0;hit=Math.max(hit,m+r)}
  if(f){p.x+=mx*f.cs+mz*f.sn;p.z+=-mx*f.sn+mz*f.cs}else{p.x+=mx;p.z+=mz}});if(!any)break}return hit}
const inB=(b,x,z)=>{const f=b.f;if(!f)return true;const a=x-f.x,c=z-f.z,X=a*f.cs-c*f.sn,Z=a*f.sn+c*f.cs;return X>=b.x0&&X<=b.x1&&Z>=b.z0&&Z<=b.z1};
/** Boden unter einem Punkt: Gelaende, Strasse, Hausboeden, Daecher, Stege */
export function floorAt(x,z,y=1e9){let h=ground(x,z);const r=roadAt(x,z,y);if(r&&r.y>h)h=r.y;else if(!r&&h>3&&h<y+1&&cityAt(x,z))h=Math.max(h,yard(x,z));const b=lotAt(x,z);if(b&&b.y<=y+.55&&b.y>h)h=b.y;near(x,x,z,z,b=>{if(b.y1<=y+.5&&b.y1>h&&!b.thin&&inB(b,x,z))h=b.y1});return h}
/** Strahl gegen Kaesten und Gelaende. d normiert. Liefert Entfernung oder max */
export function ray(o,d,max=120){let best=max,hb=null;const n=Math.ceil(max/CG),seen=new Set();
  for(let s=0;s<=n;s++){const t=s*CG;if(t>best+CG)break;const x=o.x+d.x*t,z=o.z+d.z*t;near(x-CG*.8,x+CG*.8,z-CG*.8,z+CG*.8,b=>{if(seen.has(b))return;seen.add(b);const f=b.f;let ox=o.x,oz=o.z,ex=d.x,ez=d.z;if(f){const a=o.x-f.x,c=o.z-f.z;ox=a*f.cs-c*f.sn;oz=a*f.sn+c*f.cs;ex=d.x*f.cs-d.z*f.sn;ez=d.x*f.sn+d.z*f.cs}let a=0,c=best;const ax=(p,q,l,h)=>{if(Math.abs(q)<1e-7)return p>=l&&p<=h;let u=(l-p)/q,v=(h-p)/q;if(u>v){const w=u;u=v;v=w}if(u>a)a=u;if(v<c)c=v;return a<=c};if(ax(ox,ex,b.x0,b.x1)&&ax(o.y,d.y,b.y0,b.y1)&&ax(oz,ez,b.z0,b.z1)&&a<best&&a>0){best=a;hb=b}})}
  const fl=(x,z,y)=>{const r=roadAt(x,z,y+1.5);return r&&!r.e?.hi?Math.max(r.y,ground(x,z)):!r&&cityAt(x,z)?Math.max(ground(x,z),yard(x,z)):ground(x,z)};for(let t=1;t<best;t+=2){const y=o.y+d.y*t;if(y<fl(o.x+d.x*t,o.z+d.z*t,y)){let a=t-2,c=t;for(let i=0;i<6;i++){const m=(a+c)/2,q=o.y+d.y*m;q<fl(o.x+d.x*m,o.z+d.z*m,q)?c=m:a=m}best=Math.max(0,a);hb=null;break}}
  ray.box=hb;return best}
export const los=(a,b)=>{const d=V3().subVectors(b,a),l=d.length();if(l<.1)return true;return ray(a,d.divideScalar(l),l)>=l-.3};
/** Aussenwaende eines Hauses mit Tueroeffnung anlegen; Stockwerksboeden legt der Innenraum an */
export function solidLot(b){if(b.sol)return;const x0=-b.w/2,x1=b.w/2,z0=-b.d/2,z1=b.d/2,y=b.y,c=y+b.h,t=WALLT,o={b,f:b},g=y-6,S=b.sol=[],a=(...q)=>S.push(addBox(...q)),dx=b.door;a(x0,x0+t,g,c,z0,z1,o);a(x1-t,x1,g,c,z0,z1,o);a(x0,x1,g,c,z0,z0+t,o);a(x0,dx-DOOR_W/2,g,c,z1-t,z1,o);a(dx+DOOR_W/2,x1,g,c,z1-t,z1,o);a(dx-DOOR_W/2,dx+DOOR_W/2,y+DOOR_H,c,z1-t,z1,o);a(x0,x1,c-.25,c-.05,z0,z1,{...o,roof:true});a(x0,x1,g,y,z0,z1,{...o,base:true})}
export const freeLot=b=>{if(b.sol){b.sol.forEach(removeBox);b.sol=null}};
let lt=0;const act=new Set();export function tickLots(p,dt){if((lt-=dt)>0)return;lt=.5;const S=lotsNear(p.x,p.z,250);for(const b of S)if(!b.sol){solidLot(b);act.add(b)}for(const b of act)if(Math.hypot(b.x-p.x,b.z-p.z)>300){freeLot(b);act.delete(b)}}
// Hafen: Kai und Stege; Bruecken- und Hochstrassengelaender
export const KAI={x0:120,x1:990,z:1346,y:4.05};
export const PIERS=[180,240,300,360].map(x=>({x,z0:1343,z1:1418,w:3.4}));for(const p of PIERS)addBox(p.x-p.w/2,p.x+p.w/2,.9,1.25,p.z0+8,p.z1,{pier:true});
export const rails=[];for(const e of edges)if(e.hi||e.br){const A=nodes[e.a],C=nodes[e.b],y=Math.min(A.y,C.y),w=e.hw+e.wk,x0=e.oa.T>0?e.ta+2:0,x1=e.len-(e.ob.T>0?e.tb+2:0);if(x1-x0<1||e.br===0&&y-ground((A.x+C.x)/2,(A.z+C.z)/2)<1)continue;const f={x:A.x,z:A.z,cs:e.dx,sn:-e.dz};for(const s of[-1,1])addBox(x0,x1,y-1.2,Math.max(A.y,C.y)+.95,s*w-.15,s*w+.15,{f,thin:true});rails.push(e)}
// Pfeiler der Hochautobahn
export const PILLARS=[];{let run=0;for(const e of edges)if(e.hi){run+=e.len;const A=nodes[e.a],C=nodes[e.b],x=(A.x+C.x)/2,z=(A.z+C.z)/2,y=(A.y+C.y)/2,g=ground(x,z);if(run<26||y-g<4.5)continue;const r=roadAt(x,z,y-3);if(r&&r.road)continue;run=0;PILLARS.push({x,z,y,g,e});addBox(x-1,x+1,g-3,y-1.2,z-1,z+1,{thin:true})}}
export {smooth};
