// Gelaende, Pflanzen, Riff
import {T,G,rng,clamp,smooth,fbm,noise,lerp} from './core.js';
import {Geo,col} from './geo.js';
import {LAYERS as L,U,worldMat,depthMat,setHeightMap} from './gfx.js';
import {H,NG,CELL,HALF,ground,slope,coastNear,PARKS,HOME,VOLC,CITY_Y,WALK,VX,HZ,addBox,PIERS} from './map.js';
const NC=35,CN=(NG-1)/NC; // 10x10 Kacheln
const tiles=[];
export function buildTerrain(scene){
  setHeightMap(H,NG);
  // Farbe = Gewichte: r Gras, g Sand, b Fels; Rest Lava. lay.y = Waldboden
  const wt=new Float32Array(NG*NG*4),nr=new Float32Array(NG*NG*3);
  for(let j=0;j<NG;j++)for(let i=0;i<NG;i++){const k=j*NG+i,x=i*CELL-HALF,z=j*CELL-HALF,h=H[k],a=H[j*NG+Math.max(0,i-1)],b=H[j*NG+Math.min(NG-1,i+1)],c=H[Math.max(0,j-1)*NG+i],d=H[Math.min(NG-1,j+1)*NG+i];
    const nx=(a-b)/(2*CELL),nz=(c-d)/(2*CELL),l=Math.hypot(nx,1,nz);nr.set([nx/l,1/l,nz/l],k*3);const s=Math.hypot(nx,nz),n=fbm(x*.03,z*.03,3);
    let sand=smooth(3.2,1.7,h+(n-.5)*1.6),rock=smooth(.5,.85,s+(n-.5)*.3),v=Math.hypot(x-VOLC.x,z-VOLC.z),lava=Math.max(smooth(45,85,h+(n-.5)*40),h<0?smooth(-3,-9,h+(n-.5)*8)*.6:0,smooth(12,0,Math.abs(Math.sin(Math.atan2(z-VOLC.z,x-VOLC.x)*2.5+1+n))*v)*smooth(8,25,h)),wood=smooth(.42,.6,fbm(x*.014+3,z*.014,3))*smooth(4,7,h);
    if(h<0)rock*=.8;const free=(1-lava);rock*=free;sand*=free*(1-rock);const gr=Math.max(0,1-lava-rock-sand);wt.set([gr,sand,rock,wood],k*4)}
  const mat=worldMat({key:'terr',env:.35,head:'',frag:`vec3 w=vColor;float lv=max(0.,1.-w.r-w.g-w.b);vec2 p=vW.xz;vec3 gr=mix(texture(uTex,vec3(p*.32,${L.grass}.)).rgb*vec3(.92,.98,.72),texture(uTex,vec3(p*.27,${L.forest}.)).rgb,vLay.y);gr*=.72+.56*texture(uTex,vec3(p*.021,${L.grass}.)).g*2.;
vec3 sa=texture(uTex,vec3(p*.3,${L.sand}.)).rgb;vec2 rp=abs(vNormal.x)>.5?vW.zy:p;vec3 ro=texture(uTex,vec3(rp*.11,${L.rock}.)).rgb,la=texture(uTex,vec3(rp*.09,${L.lava}.)).rgb;
diffuseColor.rgb=gr*w.r+sa*w.g+ro*w.b+la*lv*.8;{float sn=smoothstep(78.,104.,vW.y+(tx.g-.5)*26.+14.*sin(atan(vW.x,vW.z+240.)*9.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.89,.94),sn);}float wet=smoothstep(1.,.1,vW.y)*step(-.5,vW.y);diffuseColor.rgb*=1.-.45*wet;nr=texture(uNrm,vec3(p*.3,w.g>.5?${L.sand}.:w.r>.5?${L.grass}.:${L.rock}.));nr.b=mix(max(nr.b,.75),.35,wet);if(vW.y<0.){float c=pow(abs(sin(p.x*1.3+sin(p.y*1.1+uT))+sin(p.y*1.7-uT*.8+sin(p.x*.9))),.5);diffuseColor.rgb*=(1.25-.45*c)*mix(vec3(1.),vec3(.35,.8,.95),clamp(-vW.y*.09,0.,.8));}li=1.;`,emis:'totalEmissiveRadiance*=0.;'});
  // Geometrie je Kachel in zwei Aufloesungen, mit Schuerze gegen Ritzen
  const mk=(ci,cj,st)=>{const n=NC/st+1,p=[],N=[],c=[],l=[],u=[],ix=[];const put=(i,j,dy)=>{const k=j*NG+i;p.push(i*CELL-HALF,H[k]+dy,j*CELL-HALF);N.push(nr[k*3],nr[k*3+1],nr[k*3+2]);c.push(wt[k*4],wt[k*4+1],wt[k*4+2]);l.push(1,wt[k*4+3],0);u.push(i*CELL*.3,-j*CELL*.3);return p.length/3-1};
    for(let j=0;j<n;j++)for(let i=0;i<n;i++)put(ci*NC+i*st,cj*NC+j*st,0);
    for(let j=0;j<n-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,d=a+n,e=d+1;ix.push(a,d,b,b,d,e)}
    const edge=(f)=>{let pa,pb;for(let i=0;i<n;i++){const[a,b]=f(i),q=b*n+a,w=put(ci*NC+a*st,cj*NC+b*st,-6);if(i)ix.push(pa,pb,q,q,pb,w,pa,q,pb,q,w,pb);pa=q;pb=w}};edge(i=>[i,0]);edge(i=>[i,n-1]);edge(i=>[0,i]);edge(i=>[n-1,i]);
    const g=new T.BufferGeometry(),f=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(new Float32Array(a),s));f('position',p,3);f('normal',N,3);f('color',c,3);f('lay',l,3);f('uv',u,2);g.setIndex(ix);g.computeBoundingSphere();return g};
  for(let j=0;j<CN;j++)for(let i=0;i<CN;i++){const m=new T.Mesh(mk(i,j,1),mat);m.receiveShadow=true;m.matrixAutoUpdate=false;const t={m,hi:m.geometry,lo:mk(i,j,5),x:(i+.5)*NC*CELL-HALF,z:(j+.5)*NC*CELL-HALF};tiles.push(t);scene.add(m)}
}
// --- Pflanzen
const plants=[];
const hash=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)};
function palm(lo){const g=new Geo(),R=rng(21);g.tube([[0,-.2,0,.2],[.06,1,.02,.15],[-.04,2.1,.05,.13]],{l:L.bark,m:lo?4:8,su:1.5,sv:2,c:[.42,.33,.32],caps:false});const br=[[1.1,3.6,.3],[-1.2,3.7,.5],[.2,4,-1.1],[-.3,4.4,.3],[.5,3.5,1.2]];
  if(!lo)for(const[x,y,z]of br)g.loft([0,.5,1].map(t=>Array.from({length:5},(_,k)=>{const b=k*1.257,r=.1*(1-t*.6);return[lerp(-.04,x,t)+Math.cos(b)*r,lerp(2,y,t)+.25*Math.sin(t*3.14),lerp(.05,z,t)+Math.sin(b)*r]})),{l:L.bark,c:[.42,.33,.32],caps:false,flip:true});
  if(lo)for(const[x,y,z]of br.slice(0,4))g.ball(x,y+.2,z,1.05,.7,1.05,{c:[.86,.5,.6],h:3,m:6});
  else for(let i=0;i<420;i++){const b=br[i%5],a=R()*6.28,e=Math.acos(2*R()-1),r=.55+R()*.6,x=b[0]+Math.cos(a)*Math.sin(e)*r*1.05,y=b[1]+.2+Math.cos(e)*r*.72,z=b[2]+Math.sin(a)*Math.sin(e)*r*1.05,s=.13+R()*.13,q=R()*6.28,k=.72+R()*.4,c=[.95*k,(.55+R()*.2)*k,(.66+R()*.14)*k],ux=Math.cos(q)*s,uz=Math.sin(q)*s,h=(R()-.3)*s;const v=[[-ux,-h,-uz],[uz,h*.4,-ux],[ux,h,uz],[-uz,-h*.4,ux]].map(p=>g.vert(x+p[0],y+p[1],z+p[2],(x-b[0])/r*.6,.8,(z-b[2])/r*.6,0,0,c,0));g.i.push(v[0],v[1],v[2],v[0],v[2],v[3])}
  return g.build()}
function pine(lo){const g=new Geo(),R=rng(8);g.tube([[0,-.3,0,.3],[.1,3,0,.22],[.35,6.2,.1,.15]],{l:L.bark,m:lo?4:8,su:1.5,sv:4,c:[.75,.5,.4],caps:false});
  if(!lo)for(let i=0;i<4;i++){const a=i*1.7,q=1.7;g.loft([0,1].map(t=>Array.from({length:4},(_,k)=>{const b=k*1.57;return[.3+Math.cos(a)*q*t+Math.cos(b)*.06,5+t*1.5,.1+Math.sin(a)*q*t+Math.sin(b)*.06]})),{l:L.bark,c:[.7,.45,.35],caps:false,flip:true})}
  const bl=lo?[[.3,7,0,3,1.1]]:[[.3,7.3,0,2.3,.95],[1.8,6.7,.6,1.5,.7],[-1.2,6.8,1,1.6,.7],[.2,6.7,-1.6,1.6,.75],[-1.4,6.6,-.8,1.2,.6]];
  for(const[x,y,z,r,h]of bl){const rg=lo?4:8,sg=lo?7:13,rings=[];for(let j=0;j<=rg;j++){const a=-1.2+2.77*j/rg;rings.push(Array.from({length:sg},(_,i)=>{const b=-i/sg*6.283,k=1+(hash(i+x*9,j+z*7)-.5)*(lo?.25:.42);return[x+Math.cos(b)*Math.cos(a)*r*k,y+Math.sin(a)*h*k,z+Math.sin(b)*Math.cos(a)*r*k]}))}
    g.loft(rings,{flip:true,caps:false,cf:(q,i)=>{const t=q/rg,n=.62+hash(i*3.1+x,q*5.7)*.5;return[(.07+.1*t)*n,(.17+.17*t)*n,.055*n]}})}return g.build()}
function bush(){const g=new Geo();for(const[x,z,r]of[[0,0,.7],[.6,.3,.5],[-.5,.3,.45]]){const rings=[];for(let j=0;j<=5;j++){const a=-.6+2.17*j/5;rings.push(Array.from({length:9},(_,i)=>{const b=-i/9*6.283,k=1+(hash(i+x*5,j)-.5)*.5;return[x+Math.cos(b)*Math.cos(a)*r*k,.35+Math.sin(a)*r*.8*k,z+Math.sin(b)*Math.cos(a)*r*k]}))}g.loft(rings,{flip:true,caps:false,cf:(q,i)=>{const f=hash(i*7,q*3+x);return f>.9?[.75,.16,.34]:[.12+f*.1,.27+f*.14,.07]}})}return g.build()}
function tuft(){const g=new Geo(),R=rng(2);for(let i=0;i<13;i++){const a=R()*6.28,r=R()*.35,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.22+R()*.34,b=R()*6.28,w=.022,c=[.3+R()*.16,.33+R()*.1,.1];const i0=g.vert(x-Math.cos(b)*w,0,z-Math.sin(b)*w,0,1,0,0,0,c.map(v=>v*.45),0),i1=g.vert(x+Math.cos(b)*w,0,z+Math.sin(b)*w,0,1,0,0,0,c.map(v=>v*.45),0),i2=g.vert(x+Math.cos(a)*h*.4,h,z+Math.sin(a)*h*.4,0,1,0,0,1,c,0);g.i.push(i0,i1,i2)}return g.build()}
function boulder(){const g=new Geo(),rings=[];for(let j=0;j<=6;j++){const a=-1.4+2.97*j/6;rings.push(Array.from({length:10},(_,i)=>{const b=-i/10*6.283,k=.75+hash(i,j)*.45;return[Math.cos(b)*Math.cos(a)*k,Math.sin(a)*.75*k,Math.sin(b)*Math.cos(a)*k*.85]}))}g.loft(rings,{flip:true,l:L.rock,su:2,sv:1,caps:false});return g.build()}
function coral(){const g=new Geo(),R=rng(6);const cs=['#e8604c','#f0a23c','#c04f9a','#efe0b0','#5a8fd0'].map(col);for(let i=0;i<9;i++){const x=(R()-.5)*1.8,z=(R()-.5)*1.8,c=cs[R()*5|0],h=.5+R()*.9;if(i%3){for(let k=0;k<4;k++){const a=k*1.6+R(),t=.4;g.tube([[x,0,z,.07],[x+Math.cos(a)*t*.5,h*.6,z+Math.sin(a)*t*.5,.055],[x+Math.cos(a)*t,h,z+Math.sin(a)*t,.03]],{c,m:5})}}else g.ball(x,.15,z,.35+R()*.25,.3,.35,{c,h:5,m:8})}return g.build()}
function kelp(){const g=new Geo();for(let k=0;k<3;k++){const x=k*.35-.35,z=(k%2)*.3;for(let s=0;s<6;s++){const y=s*.7,w=.13*(1-s/7),c=[.16,.3+.03*s,.08];g.quad([x-w,y,z],[x+w,y,z],[x+w*.85,y+.7,z],[x-w*.85,y+.7,z],{c})}}return g.build()}
export function buildNature(scene){const R=rng(99),lists={palm:[],pine:[],bush:[],tuft:[],rock:[],coral:[],kelp:[]};
  const add=(k,x,z,s,y)=>lists[k].push([x,(y??ground(x,z))-.05,z,s,R()*6.283]);
  const free=(x,z,m=9)=>!(x>-322&&x<322&&z>10&&z<352)&&coastNear(x,z).d>m&&Math.max(Math.abs(x-HOME.x)-17,Math.abs(z-HOME.z)-19)>0&&!(z>340&&x>-100&&x<220);
  for(let n=0;n<46000;n++){const x=(R()-.5)*1300,z=(R()-.5)*1300,h=ground(x,z);if(h<-22)continue;if(h<-2){if(R()<.16)add(h>-13?R()<.65?'coral':'kelp':'kelp',x,z,.7+R()*1.3);continue}if(h<1.3||!free(x,z))continue;const s=slope(x,z),w=fbm(x*.014+3,z*.014,3);
    if(h<4.6&&s<.4){if(R()<.05)add('palm',x,z,.8+R()*.45)}else if(h<62&&s<.75&&R()<smooth(.36,.58,w)*.34+.012)add('pine',x,z,.75+R()*.65);
    else if(h>4&&h<50&&s<.6&&R()<.07)add('bush',x,z,.7+R()*.8);else if(R()<(h>50?.05:.012))add('rock',x,z,.5+R()*1.9)}
  // Alleen in der Stadt, Parks
  for(let i=0;i<8;i++)for(const z of HZ)for(const s of[-1,1])for(const f of[.3,.7]){const pz=z+s*8.1;if(pz<24||pz>336)continue;add('palm',VX[i]+75*f+3,pz,.85+R()*.25,CITY_Y+WALK)}
  for(const p of PARKS)for(let i=0;i<22;i++){const x=lerp(p.x0+3,p.x1-3,R()),z=lerp(p.z0+3,p.z1-3,R()),sh=p===PARKS[1],cx=Math.abs(x-(p.x0+p.x1)/2),cz=Math.abs(z-(p.z0+p.z1)/2);if(cx<(sh?8:4.5)||cz<3)continue;add(i%3===0?'pine':i%3===1?'bush':'palm',x,z,.7+R()*.3,CITY_Y+.2)}
  for(const k of['palm','pine','rock'])for(const[x,y,z,s]of lists[k]){const r=k==='rock'?s*.75:.24*s;if(k==='rock'&&s<.9)continue;addBox(x-r,x+r,y-1,y+(k==='rock'?s*.6:6*s),z-r,z+r,{thin:k!=='rock'})}
  const wind='{vec3 ip=instanceMatrix[3].xyz;float q=max(0.,position.y-WY);transformed.x+=sin(uT*1.3+ip.x*.2+position.z)*q*WA;transformed.z+=cos(uT*1.1+ip.z*.2+position.x)*q*WA;}';
  const mk=(key,wy,wa,o={})=>{const vert=wind.replace('WY',wy).replaceAll('WA',wa)+(o.far||'');const m=worldMat({key,vert,side:T.DoubleSide,env:.3,...o});m.dm=depthMat({key,vert});return m};
  const lm=mk('tree','3.','.03'),lf=mk('treelo','3.','.03',{uniforms:{uNear:near},head:'uniform vec3 uNear;',far:'{vec2 k=instanceMatrix[3].xz-uNear.xy;if(dot(k,k)<uNear.z*uNear.z)transformed*=0.;}'}),bm=mk('bush','.2','.03'),km=mk('kelp','0.','.09'),rm=worldMat({key:'city',env:.3});
  const grid=(k,geo,lo,mat,cell,far,mid)=>{const c=new Map();for(const e of lists[k]){const q=Math.floor(e[0]/cell)+','+Math.floor(e[2]/cell);let l=c.get(q);if(!l)c.set(q,l=[]);l.push(e)}const M=new T.Matrix4(),Q=new T.Quaternion(),A=new T.Vector3(0,1,0);
    for(const l of c.values()){const im=new T.InstancedMesh(geo,mat,l.length);let cx=0,cz=0;l.forEach(([x,y,z,s,r],i)=>{im.setMatrixAt(i,M.compose(new T.Vector3(x,y,z),Q.setFromAxisAngle(A,r),new T.Vector3(s,s,s)));cx+=x/l.length;cz+=z/l.length});im.computeBoundingSphere();im.castShadow=k==='bush'||k==='rock';im.receiveShadow=true;if(mat.dm)im.customDepthMaterial=mat.dm;im.matrixAutoUpdate=false;scene.add(im);plants.push({im,hi:geo,lo,x:cx,z:cz,far:far+cell*.7,mid:mid+cell*.5,k})}};
  // Baeume: grob in grossen Kacheln, fein nur im Umkreis (eigene Instanzliste, die mitwandert)
  for(const[k,f]of[['palm',palm],['pine',pine]]){grid(k,f(1),null,lf,150,700,1e9);const m=new T.InstancedMesh(f(0),lm,90);m.customDepthMaterial=lm.dm;m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;scene.add(m);fine.push({m,l:lists[k]})}
grid('bush',bush(),null,bm,70,150,1e9);const b=boulder();grid('rock',b,null,rm,100,320,1e9);grid('coral',coral(),null,rm,60,55,1e9);grid('kelp',kelp(),null,km,60,55,1e9);
  // Gras: wandert mit dem Spieler mit
  const N=2600;grass=new T.InstancedMesh(tuft(),bm,N);grass.frustumCulled=false;grass.receiveShadow=true;scene.add(grass);grass.count=0;
}
const near={value:new T.Vector3(1e9,0,34)},fine=[],Q0=new T.Quaternion(),UP=new T.Vector3(0,1,0),V0=new T.Vector3(),S0=new T.Vector3();let grass,gx=1e9,gz=1e9,lt=0;const M=new T.Matrix4();
export function tickNature(eye,dt){if((lt-=dt)<0){lt=.25;const wet=eye.y<1.5;for(const p of plants){const d=Math.hypot(p.x-eye.x,p.z-eye.z);p.im.visible=d<p.far&&(wet||p.k!=='coral'&&p.k!=='kelp');if(p.lo){const near=d<p.mid;p.im.geometry=near?p.hi:p.lo;p.im.castShadow=near}}
    for(const t of tiles)t.m.geometry=Math.max(Math.abs(t.x-eye.x),Math.abs(t.z-eye.z))<200?t.hi:t.lo}
  if(Math.hypot(eye.x-gx,eye.z-gz)>5){gx=eye.x;gz=eye.z;const R=[22,28,38][G.set.quality];near.value.set(gx,gz,R);for(const{m,l}of fine){let n=0;for(const[x,y,z,s,r]of l)if((x-gx)**2+(z-gz)**2<R*R&&n<90)m.setMatrixAt(n++,M.compose(V0.set(x,y,z),Q0.setFromAxisAngle(UP,r),S0.set(s,s,s)));m.count=n;m.instanceMatrix.needsUpdate=true}
    let n=0;const S=1.15,r=26;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){const a=Math.round(gx/S)+i,b=Math.round(gz/S)+j,q=hash(a,b);if(q<.35||n>=2600)continue;const x=(a+hash(b,a)-.5)*S,z=(b+hash(a+7,b)-.5)*S;if(Math.hypot(x-gx,z-gz)>r*S)continue;if(x>-322&&x<322&&z>12&&z<350)continue;const y=ground(x,z);if(y<3.6||y>45||slope(x,z)>.6||coastNear(x,z).d<7||Math.max(Math.abs(x-HOME.x)-12,Math.abs(z-HOME.z-2)-13)<0)continue;const s=.7+q;M.makeRotationY(q*40).scale({x:s,y:s,z:s});M.setPosition(x,y-.02,z);grass.setMatrixAt(n++,M)}grass.count=n;grass.instanceMatrix.needsUpdate=true}
}
