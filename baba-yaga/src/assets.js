// Laden mit echtem Fortschritt in Bytes
import {T} from './core.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const TA={float32:Float32Array,uint32:Uint32Array,uint16:Uint16Array,uint8:Uint8Array,int8:Int8Array,int16:Int16Array};
export const A={geo:{},tex:{},glb:{},snd:{},level:null,extra:{}};
let done=0,total=1,cb=()=>{};
async function bytes(url){
  for(let k=0;;k++)try{
    const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);
    if(!r.body){const b=await r.arrayBuffer();done+=b.byteLength;cb(done/total);return b}
    const rd=r.body.getReader(),P=[];let n=0;
    for(;;){const{done:d,value:v}=await rd.read();if(d)break;P.push(v);n+=v.length;done+=v.length;cb(Math.min(1,done/total))}
    const u=new Uint8Array(n);let o=0;for(const p of P){u.set(p,o);o+=p.length}return u.buffer;
  }catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,600*(k+1)))}
}
async function bin(url){
  let u=await bytes(url);
  // Manche Server liefern bereits entpackt aus
  const h=new Uint8Array(u,0,2);if(h[0]===31&&h[1]===139)u=await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n=new DataView(u).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(u,4,n))),o0=4+n,out={};
  for(const k in H.meshes){
    const e=H.meshes[k],g=new T.BufferGeometry();
    for(const a in e.a){const[t,s,o,c,z]=e.a[a];g.setAttribute(a,new T.BufferAttribute(new TA[t](u,o0+o,c*s),s,!!z))}
    g.setIndex(new T.BufferAttribute(new TA[e.i[0]](u,o0+e.i[1],e.i[2]),1));g.computeBoundingSphere();g.computeBoundingBox();g.userData=e.m||{};out[k]=g;
  }
  return{m:out,x:H.extra};
}
const bmp=async(url,flip=true)=>createImageBitmap(new Blob([await bytes(url)]),{imageOrientation:flip?'flipY':'none',colorSpaceConversion:'none',premultiplyAlpha:'none'});
async function tex(url,srgb,rep){
  const i=await bmp(url),t=new T.Texture(i);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;
  if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;t.onUpdate=()=>{i.close?.();t.onUpdate=null};return t;
}
async function arr(url,size,srgb){ // Kacheln 4x3 -> Textur-Array
  const i=await bmp(url,false),c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d',{willReadFrequently:true}),d=new Uint8Array(size*size*4*12);
  for(let k=0;k<12;k++){x.drawImage(i,k%4*size,(k/4|0)*size,size,size,0,0,size,size);d.set(x.getImageData(0,0,size,size).data,k*size*size*4);if(k%4===3)await new Promise(r=>setTimeout(r))}
  i.close?.();const t=new T.DataArrayTexture(d,size,size,12);t.format=T.RGBAFormat;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
  return t;
}
const glb=async(url)=>{const b=await bytes(url);return new Promise((r,j)=>new GLTFLoader().parse(b,'',r,j))};
export async function loadAll(actx,progress){
  cb=progress;const man=await(await fetch('data/manifest.json')).json();total=man.bytes;const J=[];
  const j=(f)=>J.push(f);
  j(async()=>{A.level=JSON.parse(new TextDecoder().decode(await bytes('data/level.json')))});
  j(async()=>{const r=await bin('data/level.bin');Object.assign(A.geo,r.m);A.extra=r.x});
  j(async()=>{const r=await bin('data/props.bin');for(const k in r.m)A.geo['i_'+k]=r.m[k]});
  j(async()=>{A.tex.light=await tex('data/light.jpg',false);A.tex.light.generateMipmaps=false;A.tex.light.minFilter=T.LinearFilter});
  j(async()=>{A.tex.pc=await tex('data/props_c.jpg',true)});j(async()=>{A.tex.pn=await tex('data/props_n.jpg',false)});
  j(async()=>{A.tex.mc=await arr('data/mats_c.jpg',1024,true)});j(async()=>{A.tex.mn=await arr('data/mats_n.jpg',512,false)});
  for(const n of['birch','bark'])j(async()=>{A.tex[n]=await tex(`data/${n}.jpg`,true,true)});
  for(const n of['yaga','rat','cat','spider','hands','cobweb'])j(async()=>{A.glb[n]=await glb(`data/${n}.glb`)});
  for(const n of man.snd)j(async()=>{const b=await bytes(`snd/${n}.ogg`);try{A.snd[n]=await actx.decodeAudioData(b)}catch(e){console.warn('Ton',n,e.message)}});
  let k=0;await Promise.all([...Array(8)].map(async()=>{while(k<J.length)await J[k++]()}));cb(1);
}
