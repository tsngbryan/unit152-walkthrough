// a walk across the home on a phone screen: in every picture the drawn figure must be where the page has put it, also in the pictures that redraw the shadows (about 20 seconds)
// node tools/check/steady.mjs [repo folder]
import {open} from './open.mjs';import {fileURLToPath} from 'node:url';
const root=process.argv[2]||fileURLToPath(new URL('../..',import.meta.url)),x=await open(root,{ui:{unit:152,storey:7,view:'third',who:'man',nomini:1},w:390,h:780,mobile:true});
await x.p.waitForFunction(()=>window.__ev('!!person&&!scanWait'),null,{timeout:60000});
// the graphics chip gets the bones from skeleton.boneMatrices, so the pelvis in there is what is on the screen
const r=JSON.parse(await x.ev(`(()=>{running=false;for(let i=0;i<40;i++)update(1/60);draw();let sk;avatar.traverse(m=>{if(m.isSkinnedMesh)sk??=m.skeleton});const at=sk.bones.indexOf(person.B.pelvis),M=new THREE.Matrix4(),v=new THREE.Vector3(),w=new THREE.Vector3(),off=[],way=[];let sh=0,was=null;joy.x=1;
 for(let i=0;i<45;i++){if(i===22)joy.x=-1;update(1/60);draw();if(renderer.shadowMap.needsUpdate)sh++;M.fromArray(sk.boneMatrices,at*16).multiply(M.clone().copy(sk.boneInverses[at]).invert());v.setFromMatrixPosition(M);person.B.pelvis.getWorldPosition(w);off.push(Math.round(v.distanceTo(w)*1000));if(was)way.push(Math.round(Math.hypot(v.x-was.x,v.z-was.z)*1000));was=v.clone()}
 joy.x=0;return JSON.stringify({off,way,coarse})})()`));
const bad=r.off.filter(d=>d>1).length;console.log(bad||!r.coarse?'FAIL':'ok  ','the figure is drawn where it stands',bad+' of '+r.off.length+' pictures late');console.log('mm moved in each picture',r.way.join(' '));if(x.err.length)console.log(x.err);await x.close();process.exit(bad||x.err.length?1:0);
