import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/three/RoundedBoxGeometry.js';
import {RoomEnvironment} from './vendor/three/RoomEnvironment.js';
{
const $=id=>document.getElementById(id);
// models and map data keep their address until their contents change (tools/build.mjs writes the mark), so a browser that has them asks for nothing
const asset=p=>window.claude?'./'+p:'./'+p+'?v=ASSETS'+(p.endsWith('.bin')?'&tight=1':'');
// our server sends a model as differences, which pack smaller (app/tight.js); this puts the numbers back. Other hosts send the file as it is
function untight(buf){const v=new DataView(buf);if(v.getUint32(0)!==0x54494748)return buf;const n=v.getUint32(4,true),list=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,n))),out=new Uint8Array(buf.slice(8+n));
 for(const[start,len,size,per,way]of list){const src=out.slice(start,start+len),c=len/size,rows=c/per,a=size===2?new Uint16Array(c):new Uint8Array(c),M=size===2?65535:255;let top=0;
  for(let i=0;i<c;i++){const at=i%per*rows+(i/per|0);let d=src[at];if(size===2)d|=src[c+at]<<8;if(way==='h'){a[i]=d=top-d&M;if(d>=top)top=d+1}else a[i]=(d&1?-(d+1>>1):d>>1)+(i<per?0:way==='q'&&i>=2*per?2*a[i-per]-a[i-2*per]:a[i-per])}
  out.set(new Uint8Array(a.buffer),start)}
 return out.buffer}
// metres per plan pixel, from the scale bar on HDB's storey plan (a four-room home is 12.9 m wide). FIT turns sizes from the earlier estimate into these
const S=0.01297,FIT=S/.0125,OX=120,OY=100,H=2.6;
const X=p=>(p-OX)*S,Z=p=>(p-OY)*S;
const D2R=Math.PI/180;
// the page holds one plan and one block at a time: the 4-room home or the 3-room one, in block 126A or 125A. Each plan keeps its own designs
let UI0=null;try{UI0=JSON.parse(localStorage.getItem('unit152.ui')||'null')}catch(e){}
// looking round someone else's home is a page load of its own. Nothing is written to this browser while it lasts, so their design never stays behind
let VISIT=null;try{VISIT=JSON.parse(sessionStorage.getItem('visit')||'null')}catch(e){}if(VISIT){UI0={...UI0,unit:VISIT.unit,storey:VISIT.storey};document.body.classList.add('visiting')}
const three=u=>u===136||u===150||u===154,R3=three(UI0?.unit),in125=u=>u>=130&&u<=142,B5=in125(UI0?.unit),LS=R3?'unit152.3.':'unit152.';

