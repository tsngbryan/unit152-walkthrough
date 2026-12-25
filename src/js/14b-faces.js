/* a face that moves: a smile, and lids that close. The figures have no shapes for it, so the skin round the mouth and the eyes is moved by hand: `skinMap` finds the points once for each figure, `wearFace` lays smile and lids (0 to 1 each) over the face as it is */
function skinMap(p){const S=p.soft.find(m=>m.part==='skin'),E=p.soft.find(m=>m.part==='eyes');if(!S||!E)return null;const b=bulkOf(p),u=p.tall/1.72,H=new THREE.Vector3();for(let o=p.B.head;o&&o!==p.body;o=o.parent)o===p.B.pelvis?H.y+=p.y:H.add(o.position);
 const e=E.geometry.attributes.position,lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<e.count;i++)if(e.getX(i)>H.x)[e.getX(i),e.getY(i),e.getZ(i)].forEach((v,j)=>{lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)});
 const ex=(lo[0]+hi[0])/2-H.x,ey=(lo[1]+hi[1])/2-H.y,P=S.geometry.attributes.position,L=[],g=(a,b,c,d)=>Math.exp(-((a/c)**2)-(b/d)**2);
 for(let i=0;i<P.count;i++){const x=(P.getX(i)-H.x)/u,y=(P.getY(i)-H.y)/u,z=(P.getZ(i)-H.z)/u,a=Math.abs(x),s=Math.sign(x),dy=y-b.lips[1];if(z<.04||y<b.chin[1]-.01||y>ey/u+.03)continue;
  const c=g(a-.026,dy,.012,.011),k=g(a-.04,dy-.026,.017,.015),l=g(a-ex/u,y-ey/u+.0085,.016,.0045),m=g(a,dy,.013,.008),t=y-ey/u>-.004?g(a-ex/u,y-ey/u-.006,.0165,.0055):0;
  const v=[s*(c*.0045+k*.0015),c*.0062+k*.0042+l*.0026-m*.0008,-c*.0028+k*.003,-t*.0105,t*.0012];if(Math.max(...v.map(Math.abs))>1e-4)L.push([i,...v.map(q=>q*u)])}
 return{P,L,is:[0,0],at:new Float32Array(L.length*3)}}
function wearFace(p,smile,shut){if(!p||p.cat||p.crawl)return;const S=p.soft.find(m=>m.part==='skin');if(!S)return;const F=S.wear??=skinMap(p)||0;if(!F||Math.abs(F.is[0]-smile)<.004&&Math.abs(F.is[1]-shut)<.004)return;const A=F.P.array;
 F.L.forEach(([i,x,y,z,ly,lz],n)=>{const d=[x*smile,y*smile+ly*shut,z*smile+lz*shut];for(let j=0;j<3;j++){A[i*3+j]+=d[j]-F.at[n*3+j];F.at[n*3+j]=d[j]}});F.is=[smile,shut];F.P.needsUpdate=true}
