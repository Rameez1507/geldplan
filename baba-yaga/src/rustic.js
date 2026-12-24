// Zimmermannsarbeit: Bohlentueren, schiefe Zargen, Balken, Leisten, Blut- und Kratzspuren
import {T,V3,rng} from './core.js';
import {A} from './assets.js';
import {boxMesh,litMesh,canvasTex} from './gfx.js';
const WOOD=11,OLD=6,PLANK=5;
/** Tuerblatt aus Bohlen. Ein durchgehender Kern schliesst jede Ritze. x 0..0.95, y 0..2.06 */
export function plankDoor(seed,room,front){
  const R=rng(seed*977+13),r=(a,b)=>a+R()*(b-a),L=[],H=2.075;
  L.push([.475,H/2,0,.972,H,.03,WOOD,0,0,0,.62]);
  for(const s of[-1,1]){let x=-.008;const n=4+(R()*3|0),W=[];let t=0;for(let i=0;i<n;i++){const w=r(.7,1.35);W.push(w);t+=w}
    for(const w0 of W){const w=w0/t*.966,d=r(.012,.024),top=r(0,.035),bot=r(0,.02),lay=R()<.5?OLD:R()<.6?WOOD:PLANK;L.push([x+w/2,(H-top+bot)/2,s*(.015+d/2),w-r(.003,.009),H-top-bot,d,lay,r(-.0045,.0045),0,0,r(.02,.38)]);x+=w}
    const z=s*.045,a=r(-.03,.03),b=r(-.03,.03),y1=r(.28,.42),y2=r(1.55,1.75);
    L.push([.475,y1,z,.9,r(.11,.15),.024,OLD,a,0,0,r(.1,.3)],[.475,y2,z,.9,r(.11,.15),.024,OLD,b,0,0,r(.1,.3)]);
    if(s>0||front)L.push([.475,(y1+y2)/2,z-s*.002,Math.hypot(.74,y2-y1-.12),.115,.02,OLD,(R()<.5?1:-1)*Math.atan2(y2-y1-.12,.74),0,0,r(.15,.35)]);
    // Baender, Naegel, Griff
    for(const y of front?[y1,1.02,y2]:[y1,y2]){L.push([.23,y+r(-.01,.01),s*.06,.44,.042,.007,WOOD,a*.5,0,0,0,1]);for(const q of[.06,.2,.36])L.push([q,y,s*.066,.016,.016,.01,WOOD,.7,0,0,0,1])}
    for(let i=0;i<5;i++)L.push([r(.5,.9),(R()<.5?y1:y2)+r(-.03,.03),s*.059,.012,.012,.007,WOOD,R(),0,0,0,1]);
    L.push([.868,1.02,s*.046,.062,.23,.012,WOOD,r(-.03,.03),0,0,0,1],[.868,1.1,s*.062,.02,.02,.05,WOOD,0,0,0,0,1],[.868,.95,s*.062,.02,.02,.05,WOOD,0,0,0,0,1],[.868,1.025,s*.09,.019,.185,.019,WOOD,0,0,0,0,1]);
    if(R()<.45)L.push([r(.2,.7),r(.7,1.35),s*.044,r(.3,.5),.09,.016,PLANK,r(-.25,.25),0,0,r(0,.25)])}
  return boxMesh(L,room);
}
// Stellen an Waenden, die frei bleiben muessen (Zeichen, Bilder, Spiegel, Kasten)
const KEEP=[[4.885,0,3.75],[10.115,3,3],[3.85,-2.8,4.885],[9.885,6,3.1],[7.5,-2.8,.1],[1.0,3,4.885],[3.9,0,6.685],[13.885,-2.8,5.9],[4.1,0,5.13],[5.4,0,6.66],[4.86,3,3.3],[9.88,3,3.2],[13.86,3,3.6],[5.1,3,5.13],[9.2,3,6.66],[5.13,3,8.2],[9.86,0,2.2],[2.6,-2.8,.4],[.65,3,10.35]];
export function dressRooms(W){
  const L=A.level,D=Object.values(L.doors);const tx=stains();portraits(W);dials(W);
  for(const r in L.rooms){
    const[x0,z0,x1,z1,y,h]=L.rooms[r],R=rng(r.length*131+x0*17+z0*7+y*3|0),q=(a,b)=>a+R()*(b-a),B=[],S=[];
    // Zargen: jede Seite einzeln, krumm, mit Ueberstand
    for(const d of D){if(d[0]!==r&&d[1]!==r)continue;const[,,ax,ln,c,dy,t]=d,w=t==='arch'?.65:.475,H=t==='arch'?2.2:2.07;
      const mid=ax==='z'?(z0+z1)/2:(x0+x1)/2,s=mid>ln?1:-1,o=ln+s*.118,yy=t==='front'||r!=='stair'?dy:dy;
      const put=(u,v,W0,H0,dp,rz,lay,dk,ir=0)=>ax==='z'?B.push([c+u,yy+v,o+s*(dp-.03)/2,W0,H0,dp,lay,rz,0,0,dk,ir]):B.push([o+s*(dp-.03)/2,yy+v,c+u,dp,H0,W0,lay,0,0,rz,dk,ir]);
      for(const e of[-1,1]){const b=q(.13,.185);put(e*(w+b/2-.012),(H+.03)/2,b,H+q(.02,.08),q(.04,.06),q(-.008,.008),R()<.5?OLD:WOOD,q(.1,.4))}
      put(q(-.03,.03),H+.075,w*2+q(.42,.62),q(.15,.21),q(.055,.08),q(-.022,.022),WOOD,q(.15,.4));
      if(R()<.4)put(q(-.3,.3),H+.24,q(.5,.9),.09,.03,q(-.12,.12),PLANK,q(0,.3));
      for(let i=0;i<4;i++)put((i<2?-1:1)*(w+.07),i%2?.3:1.8,.016,.016,.075,.6,WOOD,0,1);
      // Futter: fuellt die Wandstaerke, damit nirgends Licht durchfaellt
      {const J=(u,v,a,b,dk)=>ax==='z'?B.push([c+u,dy+v,ln+s*.06,a,b,.118,WOOD,0,0,0,dk]):B.push([ln+s*.06,dy+v,c+u,.118,b,a,WOOD,0,0,0,dk]);for(const e of[-1,1])J(e*(w+.07),(H+.16)/2,.14,H+.16,q(.25,.45));J(0,H+.085,w*2+.28,.17,q(.25,.45))}
      // Schwelle: abgetreten, schliesst den Spalt am Boden
      ax==='z'?B.push([c,dy+.006,ln+s*.06,w*2+.02,.014,.12,OLD,0,q(-.01,.01),0,q(.2,.45)]):B.push([ln+s*.06,dy+.006,c,.12,.014,w*2+.02,OLD,0,q(-.01,.01),0,q(.2,.45)]);
    }
    if(r!=='stair'){
      const cell=/^cell|corrC/.test(r),at=r==='attic';
      // Deckenbalken
      if(!at){const lx=x1-x0,lz=z1-z0,al=lx<lz;const n=Math.max(2,Math.round(Math.max(lx,lz)/1.9));for(let i=0;i<n;i++){const u=(i+.5+q(-.14,.14))/n,s=q(.12,.19);al?B.push([(x0+x1)/2,y+h-s/2+.02,z0+u*lz,lx-.2,s,s*q(.9,1.2),WOOD,q(-.007,.007),q(-.018,.018),q(-.2,.2),q(.15,.45)]):B.push([x0+u*lx,y+h-s/2+.02,(z0+z1)/2,s*q(.9,1.2),s,lz-.2,WOOD,q(-.2,.2),q(-.018,.018),q(-.007,.007),q(.15,.45)])}}
      // Leisten am Boden, stueckweise, mit fehlenden Teilen
      for(const[ax,ln,a,b,s]of[['z',z0,x0,x1,1],['z',z1,x0,x1,-1],['x',x0,z0,z1,1],['x',x1,z0,z1,-1]]){let p=a+.12;while(p<b-.3){const l=Math.min(q(.7,1.7),b-.12-p),m=p+l/2;if(!(cell||R()<.13)&&!D.some(d=>d[2]===ax&&Math.abs(d[3]-ln)<.2&&Math.abs(d[4]-m)<l/2+.68&&Math.abs(d[5]-y)<.4)){const H=q(.09,.15),o=ln+s*.112;ax==='z'?B.push([m,y+H/2,o,l-.01,H,.03,OLD,q(-.008,.008),0,0,q(.2,.5)]):B.push([o,y+H/2,m,.03,H,l-.01,OLD,0,0,q(-.008,.008),q(.2,.5)])}p+=l}}
      // Lose Dielen
      if(!cell)for(let i=0;i<3;i++)B.push([q(x0+.7,x1-.7),y+.004,q(z0+.7,z1-.7),q(.6,1.2),.012,q(.1,.16),OLD,0,q(-.06,.06),q(-.01,.01),q(.05,.35)]);
      // Vernagelte Stellen und Flecken an den Waenden
      const wallAt=(pad)=>{for(let k=0;k<30;k++){const f=R()*4|0,ax=f<2?'z':'x',ln=[z0,z1,x0,x1][f],s=f%2?-1:1,a=ax==='z'?x0:z0,b=ax==='z'?x1:z1,u=q(a+pad+.1,b-pad-.1),X=ax==='z'?u:ln,Z=ax==='z'?ln:u;
          if(D.some(d=>d[2]===ax&&Math.abs(d[3]-ln)<.2&&Math.abs(d[4]-u)<pad+.85&&Math.abs(d[5]-y)<.4))continue;if(L.windows.some(w=>w[1]===ax&&Math.abs(w[2]-ln)<.2&&Math.abs(w[3]-u)<pad+w[5]/2+.2&&w[4]>y&&w[4]<y+h))continue;if(KEEP.some(k=>Math.abs(k[1]-y)<.5&&Math.hypot(k[0]-X,k[2]-Z)<pad+.65))continue;return{ax,ln,s,u,X,Z}}return null};
      if(!at)for(let i=0;i<2;i++){const w=wallAt(.5);if(!w)continue;const v=y+q(.9,1.7);for(let k=0;k<2+(R()*2|0);k++){const a=q(-.35,.35),l=q(.7,1.15),b=q(.1,.15),yy=v+q(-.28,.28),o=w.ln+w.s*(.115+k*.012);w.ax==='z'?B.push([w.u+q(-.1,.1),yy,o,l,b,.022,PLANK,a,0,0,q(.05,.4)]):B.push([o,yy,w.u+q(-.1,.1),.022,b,l,PLANK,0,0,a,q(.05,.4)])}}
      const NW=at?0:r==='yaga'||cell?5:3;for(let i=0;i<NW;i++){const w=wallAt(.4);if(!w)continue;const k=[0,1,2,3,4,1][R()*6|0],s=k===1?q(.24,.34):q(.6,1.15);S.push({k,s,x:w.X,z:w.Z,o:w,y:k===1?y+q(1,1.7):k===4?y+h-s/2-.05:y+q(.8,1.6),r:k===1?q(-.5,.5):k===4?0:q(-.2,.2)})}
      for(let i=0;i<(cell||r==='yaga'||r==='gorn'?3:2);i++)S.push({k:R()<.4?5:R()<.5?0:6,s:q(.7,1.5),x:q(x0+1,x1-1),z:q(z0+1,z1-1),y:y+.014+i*.0015,fl:1,r:q(0,6.3)});
    }
    if(B.length){const m=boxMesh(B,r);m.castShadow=false;W.rooms[r].add(m)}
    if(S.length){const m=litMesh(quads(S),{map:tx,transparent:true,depthWrite:false,roughness:.42,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2},r);m.renderOrder=1;W.rooms[r].add(m)}
  }
}
function quads(S){const P=[],N=[],U=[],I=[];for(const q of S){const b=P.length/3,c=Math.cos(q.r),s=Math.sin(q.r),h=q.s/2;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const a=(u*c-v*s)*h,d=(u*s+v*c)*h;
      if(q.fl){P.push(q.x+a,q.y,q.z-d);N.push(0,1,0)}else{const o=q.o,l=o.ln+o.s*.104;if(o.ax==='z'){P.push(q.x+a*o.s,q.y+d,l);N.push(0,0,o.s)}else{P.push(l,q.y+d,q.z-a*o.s);N.push(o.s,0,0)}}
      const m=.006;U.push(((q.k%4)+(u+1)/2*(1-2*m*4)+m*4)/4,1-((q.k/4|0)+1-(v+1)/2)/2)}I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g}
// Fleckenbogen 4x2: Spritzer, Hand, Krallen, Riss, Wasser, Schleifspur, Lache
function stains(){return canvasTex(1024,512,x=>{const R=rng(77),q=(a,b)=>a+R()*(b-a),C=256;x.clearRect(0,0,1024,512);
  const cell=(k,f)=>{x.save();x.translate(k%4*C,(k/4|0)*C);x.beginPath();x.rect(4,4,C-8,C-8);x.clip();f();x.restore()},blood=(a=.85)=>`rgba(${q(52,84)|0},${q(2,8)|0},${q(2,6)|0},${a})`,dot=(X,Y,r,a)=>{x.fillStyle=blood(a);x.beginPath();x.ellipse(X,Y,r,r*q(.7,1),R()*3,0,7);x.fill()};
  const drip=(X,Y,l,w)=>{x.strokeStyle=blood(.8);x.lineCap='round';for(let t=0;t<l;t+=4){x.lineWidth=w*(1-.55*t/l);x.beginPath();x.moveTo(X,Y+t);X+=q(-.5,.5);x.lineTo(X,Y+t+4);x.stroke()}dot(X,Y+l,w*.7,.85)};
  cell(0,()=>{for(let i=0;i<34;i++){const a=R()*6.3,d=R()**1.5*70;dot(128+Math.cos(a)*d,95+Math.sin(a)*d*.8,q(5,26)*(1-d/110),.8)}for(let i=0;i<90;i++){const a=R()*6.3,d=q(50,118);dot(128+Math.cos(a)*d,100+Math.sin(a)*d,q(.8,4),.8)}for(let i=0;i<8;i++)drip(q(70,186),q(95,130),q(30,105),q(2,6))});
  cell(1,()=>{const f=(a,l,w,X,Y)=>{x.strokeStyle=blood(.82);x.lineCap='round';x.lineWidth=w;x.beginPath();x.moveTo(X,Y);x.lineTo(X+Math.sin(a)*l,Y-Math.cos(a)*l);x.stroke()};for(let i=0;i<9;i++)dot(128+q(-24,24),150+q(-22,24),q(14,24),.6);f(-.36,82,17,98,132);f(-.1,98,18,118,124);f(.12,92,17,140,126);f(.36,74,15,159,136);f(1.1,56,18,160,172);for(let i=0;i<5;i++)drip(q(95,160),q(150,185),q(20,62),q(3,6));x.globalCompositeOperation='destination-out';for(let i=0;i<260;i++){x.fillStyle=`rgba(0,0,0,${q(.1,.7)})`;x.fillRect(q(60,215),q(20,240),q(1,5),q(1,3))}});
  cell(2,()=>{for(let i=0;i<4;i++){const X=54+i*42+q(-6,6);for(const[c,w,o]of[['rgba(8,5,3,.9)',9,0],['rgba(120,92,60,.55)',2.5,5]]){x.strokeStyle=c;x.beginPath();let px=X+o,py=22+q(0,20);x.moveTo(px,py);x.lineWidth=w;while(py<222){py+=14;px+=2.2+q(-2,2);x.lineTo(px,py)}x.stroke()}}});
  cell(3,()=>{const br=(X,Y,a,l,w)=>{x.strokeStyle='rgba(6,4,3,.85)';for(let i=0;i<l;i++){x.lineWidth=w*(1-i/l)+.6;x.beginPath();x.moveTo(X,Y);a+=q(-.5,.5);X+=Math.cos(a)*9;Y+=Math.sin(a)*9;x.lineTo(X,Y);x.stroke();if(R()<.16&&w>1.4)br(X,Y,a+q(-1.2,1.2),l*.5|0,w*.6)}};br(30,30,.8,27,5);br(120,110,2.2,13,3)});
  cell(4,()=>{for(let i=0;i<26;i++){const X=q(20,236),l=q(50,215),g=x.createLinearGradient(0,6,0,l);g.addColorStop(0,'rgba(14,11,6,.5)');g.addColorStop(1,'rgba(14,11,6,0)');x.fillStyle=g;x.fillRect(X,6,q(6,26),l)}});
  cell(5,()=>{for(let k=0;k<26;k++){const Y=128+q(-34,34);x.strokeStyle=blood(q(.12,.4));x.lineWidth=q(2,13);x.beginPath();x.moveTo(q(8,40),Y);x.bezierCurveTo(90,Y+q(-16,16),170,Y+q(-16,16),q(200,248),Y+q(-10,10));x.stroke()}for(let i=0;i<12;i++)dot(q(20,70),128+q(-34,34),q(6,18),.7)});
  cell(6,()=>{for(let i=0;i<30;i++){const a=R()*6.3,d=R()*62;dot(128+Math.cos(a)*d*1.2,128+Math.sin(a)*d,q(16,40),.75)}for(let i=0;i<30;i++)dot(q(20,236),q(20,236),q(1,5),.7)});
})}

// Ahnenbilder in den Rahmen: Raum, x, y, z, Drehung
function portraits(W){
  const t=canvasTex(768,512,x=>{const R=rng(9),q=(a,b)=>a+R()*(b-a);
    const face=(X,Y,s,o)=>{let g=x.createRadialGradient(X-s*.25,Y-s*.3,s*.1,X,Y,s*1.25);g.addColorStop(0,'#9a8262');g.addColorStop(.6,'#6a5238');g.addColorStop(1,'#241810');x.fillStyle='#120c08';x.beginPath();x.ellipse(X,Y+s*2.2,s*1.9,s*1.35,0,0,7);x.fill();if(o.sc){x.fillStyle='#3a100b';x.beginPath();x.ellipse(X,Y-s*.05,s*1.12,s*1.42,0,0,7);x.fill();x.beginPath();x.moveTo(X-s*.9,Y+s*.7);x.lineTo(X,Y+s*2.3);x.lineTo(X+s*.9,Y+s*.7);x.fill()}
      x.fillStyle=g;x.beginPath();x.ellipse(X,Y,s*.78,s*1.1,0,0,7);x.fill();
      for(const e of[-1,1]){const ex=X+e*s*.3,ey=Y-s*.12;g=x.createRadialGradient(ex,ey,1,ex,ey,s*.33);g.addColorStop(0,'#000');g.addColorStop(.55,'rgba(8,4,2,.95)');g.addColorStop(1,'rgba(20,10,5,0)');x.fillStyle=g;x.fillRect(ex-s*.4,ey-s*.4,s*.8,s*.8);if(o.scr){x.strokeStyle='rgba(205,190,160,.8)';for(let i=0;i<13;i++){x.lineWidth=q(.7,2);x.beginPath();x.moveTo(ex+q(-.32,.32)*s,ey+q(-.22,.22)*s);x.lineTo(ex+q(-.32,.32)*s,ey+q(-.22,.22)*s);x.stroke()}}}
      x.strokeStyle='rgba(25,12,6,.8)';x.lineWidth=s*.05;x.beginPath();x.moveTo(X,Y-s*.05);x.lineTo(X-s*.07,Y+s*.28);x.lineTo(X+s*.05,Y+s*.3);x.stroke();x.lineWidth=s*.07;x.beginPath();x.moveTo(X-s*.28,Y+s*.58);x.quadraticCurveTo(X,Y+s*(o.gr?.8:.5),X+s*.28,Y+s*.56);x.stroke();if(o.gr){x.strokeStyle='rgba(190,170,130,.7)';x.lineWidth=1.5;for(let i=-4;i<5;i++){x.beginPath();x.moveTo(X+i*s*.055,Y+s*.6);x.lineTo(X+i*s*.055,Y+s*.7);x.stroke()}}};
    const bg=(a,b,w,h)=>{const g=x.createRadialGradient(a+w/2,b+h*.4,10,a+w/2,b+h/2,h*.75);g.addColorStop(0,'#4a3a26');g.addColorStop(1,'#0e0905');x.fillStyle=g;x.fillRect(a,b,w,h)};
    bg(0,0,256,512);face(128,190,86,{sc:1,gr:1});bg(256,0,256,256);face(330,100,38,{scr:1});face(405,118,30,{sc:1,scr:1});face(455,140,20,{});bg(256,256,256,256);face(384,350,52,{scr:1});bg(512,0,256,512);face(640,185,80,{scr:1});
    for(let i=0;i<500;i++){x.fillStyle=`rgba(${R()<.5?'0,0,0':'160,135,95'},${q(.03,.14)})`;x.fillRect(q(0,768),q(0,512),q(1,16),q(1,3))}});
  [['corr0',4.1,1.25,5.13,0,0],['bed',4.86,4.2,3.3,-90,1],['kids',13.86,4.2,3.6,-90,0],['corr1',5.1,4.2,5.13,0,1]].forEach(([r,X,Y,Z,a,k])=>{const P=[],N=[],U=[],I=[],A0=a*Math.PI/180,c=Math.cos(A0),s=Math.sin(A0);
    for(const[x0,y0,x1,y1,u0,v0,u1,v1]of[[.094,.043,.403,.657,k?2/3:0,0,k?1:1/3,1],[-.403,.197,-.096,.503,1/3,k?0:.5,2/3,k?.5:1]]){const b=P.length/3;for(const[x,y,u,v]of[[x0,y0,u0,v0],[x1,y0,u1,v0],[x1,y1,u1,v1],[x0,y1,u0,v1]]){P.push(X+x*c-.007*s,Y+y,Z-x*s-.007*c);N.push(s,0,c);U.push(u,v)}I.push(b,b+1,b+2,b,b+2,b+3)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();{const o=litMesh(g,{map:t,roughness:.5},r);o.userData.at=[X,Z];o.userData.par=W.rooms[r];((W.over||={})['frame@'+r]||=[]).push(o);W.rooms[r].add(o)}});
}

// Zifferblaetter und Pendelkaesten
function dials(W){
  const t=canvasTex(512,256,x=>{const R=rng(4);let g=x.createRadialGradient(128,128,20,128,128,128);g.addColorStop(0,'#b7a67e');g.addColorStop(.8,'#8d7a52');g.addColorStop(1,'#3a2c18');x.fillStyle=g;x.fillRect(0,0,256,256);
    x.fillStyle='#140c06';x.textAlign='center';x.textBaseline='middle';x.font='bold 30px serif';['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'].forEach((n,i)=>{x.save();x.translate(128,128);x.rotate(i*Math.PI/6);x.fillText(n,0,-94);x.restore()});x.strokeStyle='#140c06';for(const[r,l]of[[112,2],[74,1.5]]){x.lineWidth=l;x.beginPath();x.arc(128,128,r,0,7);x.stroke()}
    x.lineCap='round';for(const[a,l,w]of[[-.32,52,8],[.05,82,5]]){x.lineWidth=w;x.beginPath();x.moveTo(128,128);x.lineTo(128+Math.sin(a)*l,128-Math.cos(a)*l);x.stroke()}x.beginPath();x.arc(128,128,8,0,7);x.fill();for(let i=0;i<60;i++){x.fillStyle=`rgba(20,12,5,${R()*.2})`;x.beginPath();x.ellipse(R()*256,R()*256,R()*16,R()*7,R()*3,0,7);x.fill()}
    g=x.createLinearGradient(256,0,512,0);g.addColorStop(0,'#050302');g.addColorStop(.5,'#1d140c');g.addColorStop(1,'#050302');x.fillStyle=g;x.fillRect(256,0,256,256);x.strokeStyle='#7a5a26';x.lineWidth=6;x.beginPath();x.moveTo(384,0);x.lineTo(398,170);x.stroke();g=x.createRadialGradient(392,180,4,399,190,34);g.addColorStop(0,'#d9b460');g.addColorStop(1,'#4a3210');x.fillStyle=g;x.beginPath();x.arc(399,190,32,0,7);x.fill()});
  const wc=[[0,.483,.083,.083,.079,0,1],[0,.2125,.099,.139,.0585,1]],gc=[[0,1.475,.167,.182,.1555,0],[0,1.73,.139,.064,.1555,2],[0,.838,.168,.434,.1555,1]];
  for(const[r,X,Y,Z,a,L]of[['gorn',9.86,1.3,2.2,-90,wc],['corr1',10.25,4.35,5.13,0,wc],['corr0',9.1,0,5.42,0,gc]]){const P=[],N=[],U=[],I=[],c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
    const v=(x,y,z,u,w)=>{P.push(X+x*c+z*s,Y+y,Z-x*s+z*c);N.push(s,0,c);U.push(u,w)};
    for(const[x,y,hw,hh,z,k,round]of L){const b=P.length/3;if(round){v(x,y,z,.25,.5);for(let i=0;i<=24;i++){const q=i/24*6.2832;v(x+Math.cos(q)*hw,y+Math.sin(q)*hh,z,.25+Math.cos(q)*.249,.5+Math.sin(q)*.499);if(i)I.push(b,b+i,b+i+1)}continue}
      const o=k===2?[.502,.6,.56,.9]:[k*.5+.002,.002,k*.5+.498,.998];for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]])v(x+i*hw*(k===2&&j>0?.35:1),y+j*hh,z,i<0?o[0]:o[2],j<0?o[1]:o[3]);I.push(b,b+1,b+2,b,b+2,b+3)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();W.rooms[r].add(litMesh(g,{map:t,roughness:.35},r))}
}
