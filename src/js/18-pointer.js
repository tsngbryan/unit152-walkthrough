/* ---------- pointer input ---------- */
const ndc=new THREE.Vector2();let drag=null;
const setRay=e=>{const r=canvas.getBoundingClientRect();ndc.set(((e.clientX-r.left)/r.width*2-1)*mir,-((e.clientY-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);ray.far=200};
const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
function pickItem(e){setRay(e);const hs=ray.intersectObjects(furn.children,true).filter(h=>h.object.visible&&h.object.parent.visible);for(const h of hs){let g=h.object;while(g&&!g.userData.item)g=g.parent;if(g&&CAT[g.userData.item.t].lk&&view!=='first'&&!lampLayer)continue;if(g&&g.visible){const w=view==='first'&&ray.intersectObjects(wallMeshes.filter(m=>m.visible),false)[0];return w&&w.distance<h.distance-.05?null:g}}return null}
function pickWall(e){setRay(e);const hs=ray.intersectObjects(wallMeshes.filter(m=>m.visible&&m.userData.wall.a<.5&&m.userData.cur>2),false),f=fwPick();return f&&!(hs[0]?.distance<f.distance)?f:hs[0]||null}
