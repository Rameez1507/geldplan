// Waffen: Werte und eigene Modelle. Lauf zeigt nach -z, Griff im Ursprung
import {T} from './core.js';import {loadBin,loadTex,modelMat} from './modelle.js';
export const WEAPONS={
  faust:{n:'Fäuste',melee:1,dmg:14,rate:.35},
  messer:{n:'Hackmesser',melee:1,dmg:42,rate:.35,len:.24,price:90},
  schlaeger:{n:'Baseballschläger',melee:1,dmg:48,rate:.5,len:.78,price:120},
  hammer:{n:'Hammer',melee:1,dmg:52,rate:.45,len:.35,price:60},
  katana:{n:'Katana',melee:1,dmg:95,rate:.45,len:.92,price:2400},
  pistole:{n:'Pistole P9',dmg:26,rate:.16,mag:15,re:1.1,sp:.008,kick:.5,snd:'pistol',ammo:'9mm',price:650,side:1},
  revolver:{n:'Revolver Hammer',dmg:62,rate:.42,mag:6,re:1.9,sp:.006,kick:1,snd:'magnum',ammo:'44',price:1900,side:1},
  smg:{n:'MP Wespe',dmg:17,rate:.072,mag:32,re:1.5,sp:.019,kick:.28,snd:'smg',ammo:'9mm',auto:1,price:3200},
  flinte:{n:'Pumpflinte',dmg:15,pel:9,rate:.75,mag:7,re:2.3,sp:.045,kick:1.3,snd:'shotgun',ammo:'Schrot',price:2800},
  gewehr:{n:'Sturmgewehr K5',dmg:32,rate:.098,mag:30,re:1.8,sp:.01,kick:.42,snd:'rifle',ammo:'5.56',auto:1,price:7800},
  sniper:{n:'Jagdgewehr mit Zielfernrohr',dmg:130,rate:1.2,mag:5,re:2.4,sp:.0008,kick:1.6,snd:'magnum',ammo:'7.62',price:9800,scope:1}};
export const AMMO={'9mm':[30,60],'44':[12,70],'Schrot':[14,60],'5.56':[30,120],'7.62':[10,140]};
// Fertige Modelle (hibana/waffen): Geometrie nah/fern, Textur, Muendung, Griff fuer die zweite Hand
const W={};export const MUZ={},VOR={};export const isLong=k=>!!VOR[k];
export const loadWeapons=()=>Promise.all(Object.keys(WEAPONS).filter(k=>k!=='faust').map(async k=>{const[{g,hd},t]=await Promise.all([loadBin('waffen',k),loadTex('waffen',k)]);W[k]={g,mat:modelMat(t,{env:1.7})};if(!WEAPONS[k].melee)MUZ[k]=hd.mz;if(hd.vh)VOR[k]=hd.vh}));
export const weaponMesh=(k,far)=>{const w=W[k];if(!w)return new T.Group();const m=new T.Mesh(far?w.g.b:w.g.a,w.mat);m.castShadow=true;return m};
