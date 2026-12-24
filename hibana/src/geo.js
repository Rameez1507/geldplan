// Baukasten: sammelt Flaechen in einem Netz. Attribute: Position, Normale, UV (in Metern), Farbe, lay (Texturebene, Leuchten, Glanz)
import {T,V3} from './core.js';
const C=new T.Color(),v=V3(),n=V3(),WH=[1,1,1];
export const col=c=>{C.set(c);return[C.r,C.g,C.b]};
const E8=new Float64Array(24),ID=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],SEITE=[{k:'f',a:2,v:1,e:[4,5,7,6],u:0,w:1},{k:'b',a:2,v:-1,e:[1,0,2,3],u:0,w:1},{k:'r',a:0,v:1,e:[5,1,3,7],u:2,w:1},{k:'l',a:0,v:-1,e:[0,4,6,2],u:2,w:1},{k:'u',a:1,v:1,e:[6,7,3,2],u:0,w:2},{k:'d',a:1,v:-1,e:[0,1,5,4],u:0,w:2}];
export class Geo{
  /** Dreieck a,b,c gegen den Uhrzeigersinn, UV aus x,z (Boden) */
  tri(a,b,c,o={}){const s=o.s||2,k=o.c||WH,V=p=>this.vert(p[0],p[1],p[2],0,1,0,p[0]/s,-p[2]/s,k,o.l||0,o.e,o.g);this.i.push(V(a),V(b),V(c));return this}
  constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.l=[];this.i=[];this.m=new T.Matrix4();this.part=0;this.pt=null;this.st=[]}
  parts(){this.pt=[];return this}
  push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){this.st.push(this.m.clone());this.m.multiply(new T.Matrix4().compose(V3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?V3(s,s,s):V3(...s)));return this}
  pop(){this.m=this.st.pop();return this}
  vert(x,y,z,nx,ny,nz,u,w,c,l,e=0,g=0){if(this.st.length){const m=this.m.elements,X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];let a=m[0]*nx+m[4]*ny+m[8]*nz,b=m[1]*nx+m[5]*ny+m[9]*nz,d=m[2]*nx+m[6]*ny+m[10]*nz;const q=Math.hypot(a,b,d)||1;x=X;y=Y;z=Z;nx=a/q;ny=b/q;nz=d/q}this.p.push(x,y,z);this.n.push(nx,ny,nz);this.u.push(u,w);this.c.push(c[0],c[1],c[2]);this.l.push(l,e,g);this.pt?.push(this.part);return this.p.length/3-1}
  /** Viereck a,b,c,d gegen den Uhrzeigersinn; o: c Farbe, l Ebene, s Texturgroesse in m, e Leuchten, g Glanz, ao Abdunkelung unten */
  quad(a,b,c,d,o={}){const e0=b[0]-a[0],e1=b[1]-a[1],e2=b[2]-a[2],f0=d[0]-a[0],f1=d[1]-a[1],f2=d[2]-a[2];let nx=e1*f2-e2*f1,ny=e2*f0-e0*f2,nz=e0*f1-e1*f0;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;const N={x:nx,y:ny,z:nz},s=o.s||2,L=Math.hypot(e0,e1,e2)/s,M=Math.hypot(f0,f1,f2)/s,k=o.c||WH,q=o.ao!==undefined?k.map(x=>x*o.ao):k,uv=o.uv||[0,0,L,M];
    const i=this.vert(...a,N.x,N.y,N.z,uv[0],uv[1],q,o.l||0,o.e,o.g);this.vert(...b,N.x,N.y,N.z,uv[2],uv[1],q,o.l||0,o.e,o.g);this.vert(...c,N.x,N.y,N.z,uv[2],uv[3],k,o.l||0,o.e,o.g);this.vert(...d,N.x,N.y,N.z,uv[0],uv[3],k,o.l||0,o.e,o.g);this.i.push(i,i+1,i+2,i,i+2,i+3);return this}
  /** Kasten um Mitte x,z auf Hoehe y; skip: Seiten weglassen aus 'udlrfb' */
  box(x,y,z,w,h,d,o={}){const I=this.i;if(this.lod){const lo=Math.min(w,h,d),hi=Math.max(w,h,d);if(w+h+d-lo-hi<.16||hi<.95)this.i=this.f}
    const k=o.skip||'',s=o.s||2,c=o.c||WH,q=o.ao,r=c[0],g=c[1],b=c[2],R=q===undefined?r:r*q,G=q===undefined?g:g*q,B=q===undefined?b:b*q,l=o.l||0,e=o.e||0,gl=o.g||0,m=this.st.length?this.m.elements:ID,X=x-w/2,Z=z-d/2;
    // Ecken: Bit 0 x, Bit 1 y, Bit 2 z
    for(let n=0;n<8;n++){const u=n&1?X+w:X,v=n&2?y+h:y,t=n&4?Z+d:Z;E8[n*3]=m[0]*u+m[4]*v+m[8]*t+m[12];E8[n*3+1]=m[1]*u+m[5]*v+m[9]*t+m[13];E8[n*3+2]=m[2]*u+m[6]*v+m[10]*t+m[14]}
    for(let f=0;f<6;f++){const F=SEITE[f];if(k&&k.includes(F.k))continue;let nx=m[F.a*4]*F.v,ny=m[F.a*4+1]*F.v,nz=m[F.a*4+2]*F.v;const nl=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=nl;ny/=nl;nz/=nl;const A=F.e[0]*3,C_=F.e[1]*3,D=F.e[2]*3,H=F.e[3]*3,L=(F.u===0?w:d)/s,M=(F.w===1?h:d)/s,uv=o.uv,u0=uv?uv[0]:0,v0=uv?uv[1]:0,u1=uv?uv[2]:L,v1=uv?uv[3]:M,i=this.p.length/3,a=F.a!==1;
      this.p.push(E8[A],E8[A+1],E8[A+2],E8[C_],E8[C_+1],E8[C_+2],E8[D],E8[D+1],E8[D+2],E8[H],E8[H+1],E8[H+2]);this.n.push(nx,ny,nz,nx,ny,nz,nx,ny,nz,nx,ny,nz);this.u.push(u0,v0,u1,v0,u1,v1,u0,v1);if(a)this.c.push(R,G,B,R,G,B,r,g,b,r,g,b);else this.c.push(r,g,b,r,g,b,r,g,b,r,g,b);this.l.push(l,e,gl,l,e,gl,l,e,gl,l,e,gl);if(this.pt)this.pt.push(this.part,this.part,this.part,this.part);this.i.push(i,i+1,i+2,i,i+2,i+3)}
    this.i=I;return this}
  /** Haut ueber Querschnitte: rings = Listen gleich vieler Punkte [x,y,z]; glatte Normalen */
  loft(rings,o={}){const m=rings[0].length,cl=o.closed!==false,w=cl?m+1:m,base=this.p.length/3,k=o.c||[1,1,1];
    const at=(r,i)=>rings[r][(i%m+m)%m];
    for(let r=0;r<rings.length;r++)for(let i=0;i<w;i++){const p=at(r,i),a=V3(...at(Math.min(r+1,rings.length-1),i)).sub(v.set(...at(Math.max(r-1,0),i))).clone(),q=cl?at(r,i+1):at(r,Math.min(i+1,m-1)),t=cl?at(r,i-1):at(r,Math.max(i-1,0)),b=V3(q[0]-t[0],q[1]-t[1],q[2]-t[2]);const N=b.cross(a);if(N.lengthSq()<1e-12)N.set(0,1,0);N.normalize();if(o.flip)N.negate();
      const cc=o.cf?o.cf(r,i,p):k;this.vert(...p,N.x,N.y,N.z,i/m*(o.su||1),r/(rings.length-1)*(o.sv||1),cc,o.l||0,o.e,o.g)}
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<w-1;i++){const a=base+r*w+i,b=a+1,c=a+w+1,d=a+w;o.flip?this.i.push(a,c,b,a,d,c):this.i.push(a,b,c,a,c,d)}
    for(const e of o.caps===false?[]:[0,rings.length-1]){const c=[0,0,0];rings[e].forEach(p=>p.forEach((x,i)=>c[i]+=x/m));const q=rings[e===0?Math.min(1,rings.length-1):e-1],d=[0,0,0];q.forEach(p=>p.forEach((x,i)=>d[i]+=x/m));const N=V3(c[0]-d[0],c[1]-d[1],c[2]-d[2]).normalize(),j=this.vert(...c,N.x,N.y,N.z,.5,.5,o.cf?o.cf(e,0,c):k,o.l||0,o.e,o.g);
      for(let i=0;i<m;i++)this.vert(...rings[e][i],N.x,N.y,N.z,.5,.5,o.cf?o.cf(e,i,rings[e][i]):k,o.l||0,o.e,o.g);for(let i=0;i<m;i++){const a=j+1+i,b=j+1+(i+1)%m;(e===0)!==!!o.flip?this.i.push(j,b,a):this.i.push(j,a,b)}}
    return this}
  /** Rohr entlang Punkten [x,y,z,rx,(rz)] senkrecht zur y-Achse */
  tube(pts,o={}){const m=o.m||8,I=this.i;if(this.lod&&pts.every(p=>p[3]<.1))this.i=this.f;this.loft(pts.map(([x,y,z,r,q=r])=>Array.from({length:m},(_,i)=>{const a=-i/m*Math.PI*2;return[x+Math.cos(a)*r,y,z+Math.sin(a)*q]})),{flip:true,...o});this.i=I;return this}
  ball(x,y,z,rx,ry=rx,rz=rx,o={}){const h=o.h||6,R=[];for(let j=0;j<=h;j++){const a=-Math.PI/2+Math.PI*j/h;R.push([x,y+Math.sin(a)*ry,z,Math.max(.0005,Math.cos(a)*rx),Math.max(.0005,Math.cos(a)*rz)])}return this.tube(R,{m:10,caps:false,...o})}
  build(){const nah=this.i.length;if(this.f)for(const v of this.f)this.i.push(v);const g=new T.BufferGeometry();g.nah=nah;g.alle=this.i.length;const f=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),s));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('color',this.c,3);f('lay',this.l,3);if(this.pt)f('part',this.pt,1);g.setIndex(this.p.length/3>65535?new T.BufferAttribute(new Uint32Array(this.i),1):this.i);g.computeBoundingSphere();g.computeBoundingBox();return g}
  /** Wie build, aber in kleinen Schritten fuer den Bau waehrend der Fahrt; Ergebnis in this.geo */
  *stueck(){const g=new T.BufferGeometry();g.nah=this.i.length;if(this.f)for(const v of this.f)this.i.push(v);g.alle=this.i.length;const n=this.p.length/3;
    for(const[k,a,s]of[['position',this.p,3],['normal',this.n,3],['uv',this.u,2],['color',this.c,3],['lay',this.l,3]]){const F=new Float32Array(a.length);for(let i=0;i<a.length;){const e=Math.min(a.length,i+24000);for(;i<e;i++)F[i]=a[i];yield}g.setAttribute(k,new T.BufferAttribute(F,s))}
    const I=n>65535?new Uint32Array(this.i):new Uint16Array(this.i);g.setIndex(new T.BufferAttribute(I,1));yield;g.computeBoundingBox();yield;g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere());this.geo=g}
  get tris(){return this.i.length/3}
}
