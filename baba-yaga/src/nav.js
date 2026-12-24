// Boden, Waende, Wegfindung, Sichtlinien und Schallwege
import {G,clamp} from './core.js';
import {A} from './assets.js';
export const LV=[-2.8,0,3,6];
const T=.1,DW=.95,AW=1.3;
export const N={grids:[],walls:[],props:[],doors:{},open:[]};
const HOUSE=[0,0,14,11];
export const lvOf=y=>y<-1.4?0:y<1.5?1:y<4.5?2:3;
export function roomAt(x,z,y){
  const R=A.level.rooms;let b='yard',bd=9;
  if(x>10&&x<14&&z>6.8&&z<11.05&&y<9)return'stair';
  for(const k in R){const r=R[k];if(k==='stair')continue;if(x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3]){const d=y-r[4];if(d>-.9&&d<2.6&&Math.abs(d)<bd){b=k;bd=Math.abs(d)}}}
  return b;
}
const ST=(x,z,y)=>{ // Treppenhaus: hoechster Boden <= y
  let b=-2.8;const t=v=>{if(v<=y&&v>b)b=v};
  if(z<=8.25)for(const f of[0,3,6])t(f);
  for(let i=0;i<3;i++){const y0=LV[i],y1=LV[i+1],m=(y0+y1)/2;
    if(z>=9.98)t(m);else if(z>8.15){const k=clamp((z-8.2)/1.8);if(x>=12)t(y0+(m-y0)*k);else t(y1+(m-y1)*k)}}
  return b;
};
export function floorY(x,z,y){
  y+=.42;
  if(x>10&&x<14&&z>6.8&&z<11.02)return ST(x,z,y);
  const R=A.level.rooms;let b=-99;
  for(const k in R){if(k==='stair')continue;const r=R[k];if(x>=r[0]-.12&&x<=r[2]+.12&&z>=r[1]-.12&&z<=r[3]+.12&&r[4]<=y&&r[4]>b)b=r[4]}
  if(b<-90)b=0;else if(b<0&&y>0&&!(x>0&&x<14&&z>0&&z<11))b=0;
  return b;
}
// --- Waende als Kaesten [x0,z0,x1,z1,y0,y1]
export function addWall(x0,z0,x1,z1,y0,y1,tag){const w=[x0,z0,x1,z1,y0,y1];w.tag=tag;N.walls.push(w);return w}
export function dropWall(w){const i=N.walls.indexOf(w);if(i>=0)N.walls.splice(i,1)}
function build(){
  const{rooms:R,doors:D}=A.level;
  const seen=new Set();
  const side=(ax,ln,u0,u1,y0,y1)=>{
    const k=[ax,ln,u0,u1,y0].join();if(seen.has(k))return;seen.add(k);
    const h=Object.values(D).filter(d=>d[2]===ax&&Math.abs(d[3]-ln)<.01&&d[4]>u0&&d[4]<u1&&Math.abs(d[5]-y0)<.3).map(d=>{const w=(d[6]==='arch'?AW:DW)/2;return[d[4]-w,d[4]+w]}).sort((a,b)=>a[0]-b[0]);
    let p=u0;for(const[a,b]of[...h,[u1,u1]]){if(a>p+.01)ax==='z'?addWall(p,ln-T,a,ln+T,y0,y1):addWall(ln-T,p,ln+T,a,y0,y1);p=b}
  };
  for(const k in R){const[x0,z0,x1,z1,y,h]=R[k];
    if(k==='stair'){for(const f of LV){side('z',z0,x0,x1,f,f+2.6);side('x',x0,z0,z1,f,f+2.99);side('x',x1,z0,z1,f,f+2.99);side('z',z1,x0,x1,f,f+2.99)}continue}
    side('z',z0,x0,x1,y,y+h);side('z',z1,x0,x1,y,y+h);side('x',x0,z0,z1,y,y+h);side('x',x1,z0,z1,y,y+h);
  }
  // Treppenwangen, Gelaender oben, unter der untersten Treppe
  addWall(11.88,8.2,12.12,10,-2.8,8);addWall(12,8.12,13.95,8.28,6,7.2);addWall(10.05,9,11.95,10.95,-2.8,-1.75);
  const[X0,Z0,X1,Z1]=A.level.yard;addWall(X0-1,Z0-1,X0+.2,Z1+1,-1,4);addWall(X1-.2,Z0-1,X1+1,Z1+1,-1,4);addWall(X0,Z0-1,X1,Z0+.2,-1,4);addWall(X0,Z1-.15,4,Z1+.2,-1,4,'fence');addWall(8,Z1-.15,X1,Z1+.2,-1,4,'fence');
  N.gate=addWall(4,Z1-.12,8,Z1+.12,-1,4,'gate');
  for(const p of A.level.props){
    const[r,m,x,z,yaw,y,ax,az,bx,bz,h]=p;const a=yaw*Math.PI/180;N.props.push({m,r,x,z,y,h,c:Math.cos(a),s:Math.sin(a),ax,az,bx,bz,rad:Math.hypot(Math.max(-ax,bx),Math.max(-az,bz))});
  }
}
const lp=(p,x,z)=>{const dx=x-p.x,dz=z-p.z;return[p.c*dx-p.s*dz,p.s*dx+p.c*dz]};
/** Kreis gegen Waende/Moebel schieben; pos {x,z}, y = Fusshoehe */
export function collide(pos,y,r,props=true){
  let hit=false;
  for(let it=0;it<3;it++){let any=false;
    const box=(x0,z0,x1,z1)=>{
      const cx=clamp(pos.x,x0,x1),cz=clamp(pos.z,z0,z1);let dx=pos.x-cx,dz=pos.z-cz,d=dx*dx+dz*dz;
      if(d>=r*r)return;
      if(d>1e-8){d=Math.sqrt(d);pos.x=cx+dx/d*r;pos.z=cz+dz/d*r}
      else{const a=pos.x-x0,b=x1-pos.x,c=pos.z-z0,e=z1-pos.z,m=Math.min(a,b,c,e);if(m===a)pos.x=x0-r;else if(m===b)pos.x=x1+r;else if(m===c)pos.z=z0-r;else pos.z=z1+r}
      any=hit=true;
    };
    for(const w of N.walls)if(w[5]>y+.45&&w[4]<y+1.6)box(w[0],w[1],w[2],w[3]);
    for(const k in N.doors){const d=N.doors[k];if(d.solid&&Math.abs(d.y-y)<1.2)box(...d.box)}
    if(props)for(const p of N.props){
      if(p.off||p.y+p.h<y+.12||p.y>y+1.5||Math.abs(p.x-pos.x)>p.rad+r||Math.abs(p.z-pos.z)>p.rad+r)continue;
      const[u,v]=lp(p,pos.x,pos.z),sh=.04,ax=p.ax+sh,bx=p.bx-sh,az=p.az+sh,bz=p.bz-sh,cu=clamp(u,ax,bx),cv=clamp(v,az,bz);let du=u-cu,dv=v-cv,d=du*du+dv*dv;
      if(d>=r*r)continue;let nu=u,nv=v;
      if(d>1e-8){d=Math.sqrt(d);nu=cu+du/d*r;nv=cv+dv/d*r}else{const a=u-ax,b=bx-u,c=v-az,e=bz-v,m=Math.min(a,b,c,e);if(m===a)nu=ax-r;else if(m===b)nu=bx+r;else if(m===c)nv=az-r;else nv=bz+r}
      pos.x=p.x+p.c*nu+p.s*nv;pos.z=p.z-p.s*nu+p.c*nv;any=hit=true;
    }
    if(!any)break;
  }
  return hit;
}
// --- Raster
const C=.25;
function mkGrid(l){
  const y=LV[l],Y=A.level.yard,b=l===1?[Y[0],Y[1],Y[2],Y[3]]:[0,0,14,11],w=Math.round((b[2]-b[0])/C),h=Math.round((b[3]-b[1])/C);
  const g={l,y,x0:b[0],z0:b[1],w,h,pass:new Uint8Array(w*h),hgt:new Float32Array(w*h),near:new Uint8Array(w*h)};
  const p={};
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=g.x0+(i+.5)*C,z=g.z0+(j+.5)*C,k=j*w+i;
    const inH=x>0&&x<14&&z>0&&z<11,r=roomAt(x,z,y+.2);let ok=r!=='yard'||(l===1&&!inH);
    if(l===3&&!(r==='attic'&&z>1.6&&z<9.4)&&r!=='stair')ok=false;
    if(r==='stair'&&z>8.2)ok=false;
    let hh=0;
    for(const q of N.walls)if(q[5]>y+.5&&q[4]<y+1.6&&x>q[0]-.01&&x<q[2]+.01&&z>q[1]-.01&&z<q[3]+.01)hh=99;
    for(const q of N.props)if(Math.abs(q.y-y)<.6||(q.y<y+1.6&&q.y+q.h>y+.3&&q.y>=y-.1)){const[u,v]=lp(q,x,z);if(u>q.ax-.03&&u<q.bx+.03&&v>q.az-.03&&v<q.bz+.03)hh=Math.max(hh,q.y+q.h-y)}
    g.hgt[k]=ok?hh:Math.max(hh,99);
    if(ok){p.x=x;p.z=z;collide(p,y,.24);ok=Math.hypot(p.x-x,p.z-z)<.05}
    g.pass[k]=ok?1:0;
  }
  // Tueroeffnungen immer begehbar halten
  for(const d of Object.values(A.level.doors)){if(Math.abs(d[5]-y)>.3)continue;for(let q=-.75;q<=.76;q+=.12)for(const o of[-.13,.13]){const x=d[2]==='z'?d[4]+o:d[3]+q,z=d[2]==='z'?d[3]+q:d[4]+o,k=cell(g,x,z);if(k>=0&&(Math.abs(q)<.3||g.hgt[k]<.3)){g.pass[k]=1;if(Math.abs(q)<.3)g.hgt[k]=0}}}
  for(let j=1;j<h-1;j++)for(let i=1;i<w-1;i++){const k=j*w+i;let n=0;for(const o of[1,-1,w,-w,w+1,w-1,-w+1,-w-1])n+=!g.pass[k+o];g.near[k]=n}
  return g;
}
export const cell=(g,x,z)=>{const i=Math.floor((x-g.x0)/C),j=Math.floor((z-g.z0)/C);return i<0||j<0||i>=g.w||j>=g.h?-1:j*g.w+i};
export const cpos=(g,k)=>({x:g.x0+(k%g.w+.5)*C,z:g.z0+((k/g.w|0)+.5)*C});
export function nearCell(g,x,z,rad=12){
  const c=cell(g,clamp(x,g.x0+.1,g.x0+g.w*C-.1),clamp(z,g.z0+.1,g.z0+g.h*C-.1));if(g.pass[c])return c;const ci=c%g.w,cj=c/g.w|0;let b=-1,bd=1e9;
  for(let r=1;r<=rad;r++){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const x2=ci+i,z2=cj+j;if(x2<0||z2<0||x2>=g.w||z2>=g.h)continue;const k=z2*g.w+x2;if(g.pass[k]&&g.reach[k]){const d=i*i+j*j;if(d<bd){bd=d;b=k}}}if(b>=0&&r*r>=bd)return b}
  return b;
}
class Heap{constructor(){this.a=[]}push(f,k){const a=this.a;let i=a.length;a.push([f,k]);while(i){const p=i-1>>1;if(a[p][0]<=a[i][0])break;[a[p],a[i]]=[a[i],a[p]];i=p}}
  pop(){const a=this.a,r=a[0],e=a.pop();if(a.length){a[0]=e;let i=0;for(;;){let c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[i][0]<=a[c][0])break;[a[c],a[i]]=[a[i],a[c]];i=c}}return r}}
function astar(g,s,e){
  if(s<0||e<0)return null;const n=g.w*g.h,co=g.co||=new Float32Array(n),fr=g.fr||=new Int32Array(n);co.fill(1e9);const q=new Heap();co[s]=0;fr[s]=-1;const ex=e%g.w,ez=e/g.w|0;
  const h=k=>{const dx=Math.abs(k%g.w-ex),dz=Math.abs((k/g.w|0)-ez);return Math.max(dx,dz)+.414*Math.min(dx,dz)};q.push(h(s),s);let it=0;
  while(q.a.length&&it++<60000){const[f,k]=q.pop();if(k===e){const P=[];let c=e;while(c>=0){P.push(c);c=fr[c]}return P.reverse()}if(f>co[k]+h(k)+.01)continue;const i=k%g.w,j=k/g.w|0;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const x=i+dx,z=j+dz;if(x<0||z<0||x>=g.w||z>=g.h)continue;const m=z*g.w+x;if(!g.pass[m])continue;if(dx&&dz&&(!g.pass[j*g.w+x]||!g.pass[z*g.w+i]))continue;const c=co[k]+(dx&&dz?1.414:1)*(1+g.near[m]*.22);if(c<co[m]-1e-4){co[m]=c;fr[m]=k;q.push(c+h(m),m)}}}
  return null;
}
const clear=(g,a,b)=>{const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.12);for(let i=1;i<n;i++){const k=cell(g,a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n);if(k<0||!g.pass[k]||g.near[k]>3)return false}return true};
function seg(l,a,b){
  const g=N.grids[l],P=astar(g,nearCell(g,a.x,a.z),nearCell(g,b.x,b.z));if(!P)return null;const w=P.map(k=>cpos(g,k)),o=[];let i=0;
  while(i<w.length-1){let j=Math.min(w.length-1,i+24);while(j>i+1&&!clear(g,w[i],w[j]))j--;o.push(w[j]);i=j}
  for(const p of o)p.y=g.y;return o.length?o:w.map(p=>({...p,y:g.y}));
}
/** Weg von a nach b (Punkte mit x,y,z) ueber Treppen hinweg */
export function path(a,b){
  let l=lvOf(a.y);const e=lvOf(b.y),out=[];let c=a;
  if(a.x>10&&a.x<14&&a.z>8.25&&a.z<11){ // steht auf der Treppe
    const up=e>l||(e===l&&a.y<LV[l]);
    if(a.x>12&&a.z<10&&!up)out.push({x:13,z:8,y:LV[l]});else if(a.x<12&&a.z<10&&!up){out.push({x:11,z:10.4,y:a.y},{x:13,z:10.4,y:a.y});}
    const low=LV.findLastIndex(v=>v<=a.y+.05);
    if(e>low){if(a.x>12)out.push({x:13,z:10.45},{x:11,z:10.45});out.push({x:11,z:8,y:LV[low+1]});l=low+1}else{if(a.x<12)out.push({x:11,z:10.45},{x:13,z:10.45});out.push({x:13,z:8,y:LV[Math.max(0,low)]});l=Math.max(0,low)}
    c=out[out.length-1];
  }
  while(l!==e){const u=e>l,p=seg(l,c,{x:u?13:11,z:7.9});if(!p)return null;out.push(...p);
    if(u){out.push({x:13,z:8.2},{x:13,z:10.45},{x:11,z:10.45},{x:11,z:8.05});l++}else{out.push({x:11,z:8.2},{x:11,z:10.45},{x:13,z:10.45},{x:13,z:8.05});l--}
    c=out[out.length-1];c.y=LV[l]}
  const p=seg(l,c,b);if(!p)return null;out.push(...p);return out;
}
export const pathLen=(a,p)=>{let d=0,q=a;for(const w of p){d+=Math.hypot(w.x-q.x,w.z-q.z);q=w}return d};
/** Freie Sicht zwischen zwei Punkten? */
export function los(a,b){
  if(Math.abs(a.y-b.y)>2.4)return false;
  const l=lvOf(Math.min(a.y,b.y)-.3),g=N.grids[l],d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.13);
  for(let i=1;i<n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t-g.y,k=cell(g,x,z);if(k<0)return false;if(g.hgt[k]>y&&d-t*d>.2)return false;
    for(const q in N.doors){const o=N.doors[q];if(o.solid&&Math.abs(o.y-g.y)<1&&x>o.box[0]-.02&&x<o.box[2]+.02&&z>o.box[1]-.02&&z<o.box[3]+.02)return false}}
  return true;
}
// --- Schall: kuerzester Weg durch Oeffnungen, geschlossene Tueren daempfen
let ops;
export function hearing(a,b){ // -> {d: Weglaenge, m: Daempfung 0..1, p: letzter Punkt vor dem Hoerer}
  const ra=roomAt(a.x,a.z,a.y),rb=roomAt(b.x,b.z,b.y),D3=(p,q)=>Math.hypot(p.x-q.x,(p.y-q.y)*1.2,p.z-q.z);
  if(ra===rb)return{d:D3(a,b),m:1,p:a};
  if(!ops)ops=Object.entries(A.level.doors).map(([k,d])=>({k,a:d[0],b:d[1],x:d[2]==='z'?d[4]:d[3],z:d[2]==='z'?d[3]:d[4],y:d[5]+1}));
  const n=ops.length,ds=new Array(n).fill(1e9),ms=new Array(n).fill(1),dn=new Array(n);
  const cl=o=>{const d=N.doors[o.k];return d?1-d.open:0};
  ops.forEach((o,i)=>{if(o.a===ra||o.b===ra){const c=cl(o);ds[i]=D3(a,o)+c*4;ms[i]=1-c*.55}});
  let best=null;
  for(;;){let k=-1;for(let i=0;i<n;i++)if(!dn[i]&&ds[i]<1e9&&(k<0||ds[i]<ds[k]))k=i;if(k<0)break;dn[k]=1;const o=ops[k];
    if(o.a===rb||o.b===rb){const d=ds[k]+D3(o,b);if(!best||d<best.d)best={d,m:ms[k],p:o}}
    ops.forEach((q,i)=>{if(dn[i])return;const s=q.a===o.a||q.a===o.b||q.b===o.a||q.b===o.b;if(s){const c=cl(q),v=ds[k]+D3(o,q)+c*4;if(v<ds[i]){ds[i]=v;ms[i]=ms[k]*(1-c*.55)}}})}
  // Durch Waende/Decke hoert man dumpf
  const w=D3(a,b);if(!best||w*2.2+6<best.d)return{d:w*2.2+6,m:.3,p:a};return best;
}
export function initNav(){
  build();for(let l=0;l<4;l++){const g=mkGrid(l);N.grids.push(g);
    const s=l===1?[{x:7.5,z:6},{x:7.5,z:13}]:[{x:l===3?9:7.5,z:l===3?7.4:6}];g.reach=new Uint8Array(g.w*g.h).fill(1);const v=new Uint8Array(g.w*g.h),q=[];for(const p of s){const k=nearCell(g,p.x,p.z);v[k]=1;q.push(k)}
    while(q.length){const k=q.pop();for(const o of[1,-1,g.w,-g.w]){const m=k+o;if(m>=0&&m<v.length&&g.pass[m]&&!v[m]){v[m]=1;q.push(m)}}}g.reach=v}
}
/** zufaelliger erreichbarer Punkt in einem Raum */
export function roomPoint(r){
  if(r==='yard'){const g=N.grids[1];for(let i=0;i<60;i++){const x=-10+Math.random()*34,z=12.5+Math.random()*18,k=cell(g,x,z);if(k>=0&&g.pass[k]&&g.reach[k]&&roomAt(x,z,0)==='yard')return{x,y:0,z}}return{x:6,y:0,z:20}}
  const q=A.level.rooms[r];if(r==='stair')return{x:12,y:0,z:7.6};const g=N.grids[lvOf(q[4]+.1)];
  for(let i=0;i<80;i++){const x=q[0]+.4+Math.random()*(q[2]-q[0]-.8),z=q[1]+.4+Math.random()*(q[3]-q[1]-.8),k=cell(g,x,z);if(k>=0&&g.pass[k]&&g.reach[k])return{x,y:q[4],z}}
  const x=(q[0]+q[2])/2,z=(q[1]+q[3])/2,p=cpos(g,nearCell(g,x,z));return{x:p.x,y:q[4],z:p.z};
}
