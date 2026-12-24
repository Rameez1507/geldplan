// Waffen: Werte und eigene Modelle. Lauf zeigt nach -z, Griff im Ursprung
import {T,V3} from './core.js';
import {Geo} from './geo.js';
import {LAYERS as L,worldMat} from './gfx.js';
export const WEAPONS={
  faust:{n:'Fäuste',melee:1,dmg:14,rate:.35},
  messer:{n:'Messer',melee:1,dmg:42,rate:.35,len:.24,price:90},
  schlaeger:{n:'Baseballschläger',melee:1,dmg:48,rate:.5,len:.78,price:120},
  katana:{n:'Katana',melee:1,dmg:95,rate:.45,len:.92,price:2400},
  pistole:{n:'Pistole P9',dmg:26,rate:.16,mag:15,re:1.1,sp:.008,kick:.5,snd:'pistol',ammo:'9mm',price:650,side:1},
  revolver:{n:'Revolver Hammer',dmg:62,rate:.42,mag:6,re:1.9,sp:.006,kick:1,snd:'magnum',ammo:'44',price:1900,side:1},
  smg:{n:'MP Wespe',dmg:17,rate:.072,mag:32,re:1.5,sp:.019,kick:.28,snd:'smg',ammo:'9mm',auto:1,price:3200},
  flinte:{n:'Pumpflinte',dmg:15,pel:9,rate:.75,mag:7,re:2.3,sp:.045,kick:1.3,snd:'shotgun',ammo:'Schrot',price:2800},
  gewehr:{n:'Sturmgewehr K5',dmg:32,rate:.098,mag:30,re:1.8,sp:.01,kick:.42,snd:'rifle',ammo:'5.56',auto:1,price:7800},
  sniper:{n:'Jagdgewehr mit Zielfernrohr',dmg:130,rate:1.2,mag:5,re:2.4,sp:.0008,kick:1.6,snd:'magnum',ammo:'7.62',price:9800,scope:1}};
export const AMMO={'9mm':[30,60],'44':[12,70],'Schrot':[14,60],'5.56':[30,120],'7.62':[10,140]};
const M={c:[.075,.078,.085],g:.62},S={c:[.42,.43,.45],g:.8},K={c:[.035,.035,.038],l:L.fabric,s:.3},H=()=>({l:L.wood,s:.5,c:[.55,.34,.22]});
const barrel=(g,y,z0,z1,r,o=M)=>g.push(0,y,0,0,-Math.PI/2).tube([[0,-z0,0,r],[0,-z1,0,r]].sort((a,b)=>a[1]-b[1]),{...o,m:10}).pop();
const grip=(g,o=K)=>g.push(0,0,.012,0,-.25).box(0,-.1,0,.028,.115,.046,o).pop();
const guard=g=>{g.box(0,-.012,-.055,.012,.004,.06,M);g.box(0,-.012,-.083,.012,.03,.004,M);g.box(0,-.004,-.045,.006,.02,.006,S)};
export function weaponGeo(k){const g=new Geo();
  if(k==='pistole'){grip(g);guard(g);g.box(0,.014,-.07,.026,.02,.17,M);g.box(0,.034,-.07,.028,.028,.19,{c:[.12,.125,.135],g:.7});for(let i=0;i<5;i++)g.box(0,.036,.004+i*.006,.0295,.022,.002,M);barrel(g,.048,-.166,-.172,.006,S);g.box(0,.062,-.155,.004,.006,.006,{c:[.2,1,.4],e:1.6});for(const s of[-1,1])g.box(s*.006,.062,.014,.004,.006,.006,{c:[.2,1,.4],e:1.6})}
  if(k==='revolver'){grip(g,H());guard(g);g.box(0,.014,-.03,.024,.05,.09,S);g.push(0,.038,-.045,0,-Math.PI/2).tube([[0,-.024,0,.023],[0,.024,0,.023]],{...S,m:12}).pop();barrel(g,.05,-.07,-.235,.0095,S);g.box(0,.022,-.15,.012,.018,.15,S);g.box(0,.06,-.228,.004,.01,.012,{c:[1,.2,.1],e:1.5});g.box(0,.056,.018,.008,.022,.01,M)}
  if(k==='smg'){grip(g);guard(g);g.box(0,.014,-.09,.036,.055,.27,M);barrel(g,.042,-.22,-.31,.011);barrel(g,.042,-.24,-.29,.018);g.box(0,-.17,-.115,.024,.19,.036,M);g.box(0,.069,-.09,.02,.012,.22,M);g.box(0,.081,-.16,.004,.016,.006,S);for(const s of[-1,1])g.box(s*.012,.03,.13,.006,.01,.2,S);g.box(0,-.05,.23,.03,.1,.012,M)}
  if(k==='flinte'){g.push(0,-.012,.05,0,.22).box(0,-.035,.12,.034,.06,.3,H()).box(0,-.065,.27,.036,.11,.03,K).pop();grip(g,H());guard(g);g.box(0,.012,-.08,.036,.055,.2,M);barrel(g,.052,-.18,-.68,.0125);barrel(g,.026,-.18,-.6,.0115);g.push(0,.03,-.42,0,-Math.PI/2).tube([[0,-.08,0,.024],[0,.08,0,.024]],{...H(),m:10}).pop();g.ball(0,.068,-.67,.003,.003,.003,{c:[1,.8,.3],e:1.4,h:3,m:6})}
  if(k==='gewehr'){grip(g);guard(g);g.box(0,.012,-.09,.036,.06,.24,M);g.box(0,.018,-.31,.04,.046,.2,K);barrel(g,.044,-.4,-.58,.009);barrel(g,.044,-.55,-.6,.014);g.push(0,.012,-.12,0,.22).box(0,-.19,0,.024,.2,.06,M).pop();g.box(0,.0,.12,.03,.04,.16,K);g.box(0,-.06,.22,.034,.13,.05,K);g.box(0,.072,-.14,.022,.01,.3,M);g.box(0,.082,-.08,.034,.036,.05,M);g.quad([-.012,.086,-.054],[.012,.086,-.054],[.012,.112,-.054],[-.012,.112,-.054],{c:[.5,.1,.08],g:1});g.box(0,.082,-.42,.005,.028,.006,M)}
  if(k==='sniper'){g.push(0,-.01,.05,0,.14).box(0,-.03,.12,.036,.075,.34,H()).pop();grip(g,H());guard(g);g.box(0,.008,-.17,.04,.045,.42,H());g.box(0,.04,-.05,.03,.03,.2,M);barrel(g,.056,-.14,-.86,.0105);g.push(0,.108,-.06,0,-Math.PI/2).tube([[0,-.13,0,.02],[0,-.08,0,.015],[0,.07,0,.015],[0,.15,0,.025]],{...M,m:14}).pop();for(const z of[-.1,-.01])g.box(0,.07,z,.014,.026,.016,M);g.box(.03,.052,.02,.05,.008,.008,S)}
  if(k==='messer'){g.box(0,-.012,.01,.022,.026,.12,K);g.box(0,-.018,-.054,.05,.038,.01,S);g.loft([[-.06,.013],[-.16,.013],[-.215,.002]].map(([z,h])=>[[-.0015,-.013+.0,z],[.0015,-.013,z],[.0015,h*1.1,z],[-.0015,h*1.1,z]]),{c:[.7,.72,.75],g:.95})}
  if(k==='schlaeger')g.push(0,0,0,0,-Math.PI/2).tube([[0,-.1,0,.021],[0,-.085,0,.016],[0,.2,0,.0155],[0,.42,0,.026],[0,.62,0,.034],[0,.7,0,.031],[0,.715,0,.012]],{...H(),m:14,su:.4,sv:1.5,c:[.95,.75,.5]}).pop();
  if(k==='katana'){g.push(0,0,0,0,-Math.PI/2).tube([[0,-.13,0,.015],[0,.12,0,.016]],{c:[.12,.03,.03],l:L.fabric,m:10,sv:6}).tube([[0,.12,0,.04],[0,.128,0,.04]],{c:[.6,.45,.16],g:.9,m:16}).pop();const R=[];for(let i=0;i<=10;i++){const t=i/10,z=-.128-t*.72,y=.045*t*t;R.push([[-.0028,y+.012,z],[0,y-.014*(t>.95?.2:1),z],[.0028,y+.012,z],[0,y+.015,z]])}g.loft(R,{c:[.8,.82,.85],g:1})}
  return g.build()}
const GEO={};let mat;export const weaponMesh=k=>{mat||=worldMat({key:'city0',side:T.DoubleSide,env:1.3});if(k==='faust')return new T.Group();GEO[k]||=weaponGeo(k);const m=new T.Mesh(GEO[k],mat);m.castShadow=true;return m};
export const MUZ={pistole:[0,.048,-.18],revolver:[0,.05,-.24],smg:[0,.042,-.32],flinte:[0,.052,-.69],gewehr:[0,.044,-.61],sniper:[0,.056,-.87]};
export const isLong=k=>['smg','flinte','gewehr','sniper'].includes(k);
