// Representative cutaway architectures, not surveyed/CAD sites. See OBSERVATORY-SOURCES.md.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { craft, exportCraft, metal, white, dark } from './spacecraft-geometry.mjs'
const concrete=new T.MeshStandardMaterial({name:'Concrete structure',color:0x616d7b,roughness:.9})
const steel=new T.MeshStandardMaterial({name:'Structural painted steel',color:0x344b5c,metalness:.5,roughness:.45})
const glass=new T.MeshStandardMaterial({name:'Reflective optical mirror',color:0xb7d2df,metalness:1,roughness:.13})
const bronze=new T.MeshStandardMaterial({name:'Photomultiplier photocathode',color:0xaa6936,metalness:.65,roughness:.3})
const models=[]
function create(id){const c=craft(id);models.push([id,c.root]);return c}
function reflector(c,radius,at,mat=metal){
 const p=Array.from({length:28},(_,i)=>{const r=radius*i/27;return new T.Vector2(r,r*r/(radius*3))})
 const mesh=c.add('Parabolic reflector',new T.LatheGeometry(p,96),mat,at);mesh.material=mat.clone();mesh.material.side=T.DoubleSide
 return mesh
}
function segmented(c,radius,at,count){
 const candidates=[],r=radius/(count===798?26.7:5.2)
 for(let q=-35;q<=35;q++)for(let t=-35;t<=35;t++){
  const x=Math.sqrt(3)*r*(q+t/2),z=1.5*r*t,d=x*x+z*z
  if(d>r*r*.5)candidates.push({x,z,d})
 }
 candidates.sort((a,b)=>a.d-b.d)
 for(const {x,z,d}of candidates.slice(0,count)){const m=c.add('Hexagonal primary mirror segment',new T.CylinderGeometry(r*.975,r*.975,r*.045,6),glass,[at[0]+x,at[1]+d/(radius*26),at[2]+z]);m.rotation.y=Math.PI/6}
}
function opticalUnit(radius=1.5,segments=0,style='dome'){
 const c=craft('Optical telescope cutaway'),mirrorY=radius*.85,top=mirrorY+radius*2.15
 c.add('Circular foundation',new T.CylinderGeometry(radius*1.7,radius*1.7,.2,64),concrete,[0,-.12,0])
 c.box('Azimuth bearing',[radius*1.7,.35,radius*1.45],steel,[0,.2,0])
 for(const side of[-1,1]){c.box('Elevation fork',[radius*.18,radius*1.25,radius*.35],steel,[side*radius*1.2,radius*.9,0]);c.rod('Elevation axis',[side*radius*.8,mirrorY,0],[side*radius*1.3,mirrorY,0],radius*.08)}
 if(segments)segmented(c,radius,[0,mirrorY,0],segments);else reflector(c,radius,[0,mirrorY,0],glass)
 for(let i=0;i<8;i++){const a=i*Math.PI/4;c.rod('Open optical truss',[Math.cos(a)*radius,mirrorY,Math.sin(a)*radius],[Math.cos(a)*radius*.9,top,Math.sin(a)*radius*.9],radius*.022)}
 for(const y of[mirrorY,top])c.add('Optical support ring',new T.TorusGeometry(radius,.035*radius,8,64),steel,[0,y,0]).rotation.x=Math.PI/2
 c.add('Secondary mirror assembly',new T.CylinderGeometry(radius*.16,radius*.16,radius*.1,32),dark,[0,top,0])
 for(let i=0;i<4;i++){const a=i*Math.PI/2;c.rod('Secondary spider',[0,top,0],[Math.cos(a)*radius,top,Math.sin(a)*radius],radius*.012)}
 const enclosureRadius=radius*1.6,wallHeight=radius*(style==='vlt'?3.15:1.2)
 const wall=c.add('Cutaway enclosure wall',new T.CylinderGeometry(enclosureRadius,enclosureRadius,wallHeight,64,1,true,Math.PI/2,Math.PI*1.5),white,[0,wallHeight/2,0]);wall.material=white.clone();wall.material.side=T.DoubleSide
 if(style==='vlt'){
  c.add('Cutaway cylindrical enclosure roof',new T.CylinderGeometry(enclosureRadius,enclosureRadius,radius*.08,64,1,false,Math.PI/2,Math.PI*1.5),white,[0,wallHeight,0])
  for(const y of[wallHeight*.45,wallHeight*.75]){
   const band=c.add('Enclosure ventilation band',new T.CylinderGeometry(enclosureRadius*1.003,enclosureRadius*1.003,radius*.12,64,1,true,Math.PI/2,Math.PI*1.5),steel,[0,y,0]);band.material=steel.clone();band.material.side=T.DoubleSide
  }
 }else{
  const dome=c.add('Cutaway dome',new T.SphereGeometry(enclosureRadius,64,32,Math.PI,Math.PI*1.5,0,Math.PI/2),white,[0,wallHeight,0]);dome.material=white.clone();dome.material.side=T.DoubleSide
  for(let i=0;i<12;i++){const a=Math.PI+i*Math.PI*1.5/11;const curve=new T.CatmullRomCurve3(Array.from({length:14},(_,j)=>{const t=j*Math.PI/2/13;return new T.Vector3(-Math.cos(a)*Math.sin(t)*enclosureRadius,wallHeight+Math.cos(t)*enclosureRadius,Math.sin(a)*Math.sin(t)*enclosureRadius)}));c.add('Dome structural rib',new T.TubeGeometry(curve,24,radius*.012,5,false),steel)}
 }
 return c.root
}
function opticalSite(id,positions,segments=0,style='dome'){
 const c=create(id)
 for(const [x,z,r]of positions){const u=opticalUnit(r,segments,style);u.position.set(x,0,z);c.root.add(u)}
 return c
}
opticalSite('keck',[[-3,0,1.4],[3,0,1.4],[0,-5,1.1]],36)
opticalSite('vlt',[[-3,-2,1.1],[3,-2,1.1],[-3,3,1.1],[3,3,1.1]],0,'vlt')
opticalSite('elt',[[0,0,2.6]],798)
opticalSite('rubin',[[0,0,2]],0)
opticalSite('gtc',[[0,0,1.8]],36)
opticalSite('palomar',[[0,0,2]],0)
opticalSite('mountwilson',[[0,0,1.7]],0)
opticalSite('lasilla',[[-3,0,1.5],[2.6,-.7,1],[0,-3.8,.8]])
opticalSite('lascampanas',[[-3,0,1.6],[3,0,1.6]])
const roque=opticalSite('roque',[[-2,0,1.7],[3,-3,1]],36)
function dishUnit(radius=1,offset=false,tower=false){
 const c=craft('Radio antenna'),y=radius*(tower?2:1.5)
 if(tower)c.add('Cylindrical tower',new T.CylinderGeometry(radius*.35,radius*.45,y,48),concrete,[0,y/2,0])
 else{c.box('Azimuth base',[radius*1.2,.15*radius,radius],concrete,[0,.05,0]);for(const side of[-1,1]){c.rod('Elevation support',[side*radius*.5,.1,0],[side*radius*.55,y,0],radius*.08);c.rod('Rear brace',[side*radius*.5,.1,-radius*.6],[side*radius*.55,y,0],radius*.035)}}
 reflector(c,radius,[0,y,0])
 c.add('Reflector rim',new T.TorusGeometry(radius,radius*.012,8,96),white,[0,y+radius/3,0]).rotation.x=Math.PI/2
 if(offset){c.rod('Offset feed arm',[radius*.8,y-radius*.4,-radius*.9],[radius*.3,y+radius*1.1,.15],radius*.035);c.box('Offset receiver',[radius*.16,radius*.18,radius*.16],dark,[radius*.3,y+radius*1.1,.15])}
 else{for(let i=0;i<4;i++){const a=i*Math.PI/2;c.rod('Receiver support',[Math.cos(a)*radius*.85,y+radius*.25,Math.sin(a)*radius*.85],[0,y+radius*.95,0],radius*.013)}c.add('Receiver feed',new T.CylinderGeometry(radius*.08,radius*.1,radius*.2,16),dark,[0,y+radius*.95,0])}
 for(let i=0;i<12;i++){const a=i*Math.PI/6;c.rod('Back structure radial rib',[0,y-radius*.12,0],[Math.cos(a)*radius*.92,y+radius*.22,Math.sin(a)*radius*.92],radius*.012)}
 return c.root
}
for(const[id,offset,tower]of[['greenbank',true,false],['parkes',false,true],['jodrell',false,false],['effelsberg',false,false],['southpole',true,true]]){const c=create(id);c.root.add(dishUnit(2.3,offset,tower));if(id==='southpole')c.box('Polar service building',[3.2,1,2],white,[3.1,.5,-1.5])}
function array(id,mode,count,offset=false){const c=create(id);for(let i=0;i<count;i++){
 let x,z
 if(mode==='y'){const arm=i%3,d=1.8+Math.floor(i/3)*1.9,a=arm*Math.PI*2/3;x=Math.cos(a)*d;z=Math.sin(a)*d}
 else{x=Math.sin(i*2.399)*Math.sqrt(i+1)*1.7;z=Math.cos(i*2.399)*Math.sqrt(i+1)*1.7}
 const u=dishUnit(.65,offset);u.position.set(x,0,z);c.root.add(u)
 }return c}
array('alma','cluster',12);array('vla','y',15);array('meerkat','cluster',12,true)
for(const id of['fast','arecibo']){
 const c=create(id),r=3.2
 const ground=c.add('Natural depression rim',new T.TorusGeometry(r,.12,12,96),concrete,[0,.4,0]);ground.rotation.x=Math.PI/2
 reflector(c,r,[0,-.7,0]);c.box('Suspended receiver cabin',[.4,.25,.4],white,[0,2.2,0])
 const count=id==='fast'?6:3
 for(let i=0;i<count;i++){const a=i*Math.PI*2/count,x=Math.cos(a)*r*1.3,z=Math.sin(a)*r*1.3;c.rod('Receiver suspension tower',[x,0,z],[x,2.8,z],.065);c.rod('Receiver cable',[x,2.8,z],[0,2.2,0],.012);c.rod('Tower brace',[x*.88,0,z*.88],[x,2.8,z],.025)}
 if(id==='arecibo')c.add('Historical suspended platform',new T.CylinderGeometry(.48,.48,.09,3),steel,[0,2.3,0])
}
const pm=create('superkamiokande'),radius=2.3,height=4.4
const tank=pm.add('Cutaway water tank',new T.CylinderGeometry(radius,radius,height,80,1,true,Math.PI/2,Math.PI*1.5),steel,[0,height/2,0]);tank.material=steel.clone();tank.material.side=T.DoubleSide
pm.add('Tank floor',new T.CylinderGeometry(radius,radius,.08,80),dark,[0,.04,0])
for(let row=0;row<15;row++)for(let col=0;col<40;col++){const a=Math.PI/2+col*Math.PI*1.5/39;const tube=pm.add('Photomultiplier tube',new T.SphereGeometry(.09,10,7),bronze,[Math.sin(a)*(radius-.09),.2+row*(height-.4)/14,Math.cos(a)*(radius-.09)]);tube.scale.set(1,1,.6)}
const ice=create('icecube'),iceMat=new T.MeshStandardMaterial({name:'Conceptual ice volume',color:0x6fb4d4,transparent:true,opacity:.09,depthWrite:false,roughness:.5})
ice.add('Instrumented ice volume',new T.BoxGeometry(5,5,4),iceMat,[0,2.5,0]);ice.box('Surface laboratory',[1,.35,.7],white,[0,5.3,0])
for(let i=0;i<25;i++){const x=(i%5-2)*1,z=(Math.floor(i/5)-2)*.8;ice.rod('Optical module string',[x,.2,z],[x,5,z],.007);for(let j=0;j<12;j++)ice.add('Digital optical module',new T.SphereGeometry(.05,10,7),metal,[x,.25+j*.4,z])}
function interferometer(id,angle){const c=create(id),len=6,width=.11
 c.box('Corner station rear wall',[.8,.4,.055],white,[0,.2,-.4]);c.box('Corner station side wall',[.055,.4,.8],white,[-.4,.2,0])
 for(const[x,z]of[[0,0],[.28,0],[0,.28]]){c.add('Vacuum optics chamber',new T.CylinderGeometry(.1,.1,.28,32),metal,[x,.17,z]);c.add('Chamber top flange',new T.TorusGeometry(.105,.012,6,32),white,[x,.32,z]).rotation.x=Math.PI/2}

 for(const a of[angle,angle+Math.PI/2]){const x=Math.sin(a),z=Math.cos(a),tube=c.add('Vacuum beam tube',new T.CylinderGeometry(width,width,len,16),metal,[x*len/2,.14,z*len/2]);tube.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,0,z));c.box('End station',[.45,.28,.45],white,[x*len,.14,z*len]);for(let i=1;i<10;i++)c.box('Beam-tube support',[.18,.1,.18],concrete,[x*len*i/10,.04,z*len*i/10])}
 c.box('Instrument building',[.8,.28,.4],steel,[-.5,.14,-.4]);return c}
interferometer('ligo-hanford',0);interferometer('ligo-livingston',.45);interferometer('virgo',-.3);interferometer('kagra',.75)
const sp=create('sphere');sp.box('Conceptual optical bench',[4,.18,2.6],steel,[0,0,0]);for(const x of[-1.6,1.6])for(const z of[-1,1])sp.box('Bench support',[.15,.65,.15],dark,[x,-.42,z])
for(let i=0;i<6;i++){const x=-1.4+i*.48,z=Math.sin(i*1.4)*.6;const mirror=sp.add('Optical relay mirror',new T.CylinderGeometry(.15,.15,.035,32),glass,[x,.35,z]);mirror.rotation.z=Math.PI/2;mirror.rotation.y=i*.45;sp.rod('Mirror mounting post',[x,.1,z],[x,.35,z],.025)}
sp.box('Adaptive optics module',[.55,.5,.65],white,[-1.3,.35,-.65]);sp.box('Coronagraph assembly',[.42,.32,.42],dark,[-.5,.25,.3]);sp.box('IRDIS instrument housing',[.65,.5,.6],white,[1.15,.35,-.65]);sp.box('IFS spectrograph housing',[.7,.45,.5],metal,[1.15,.32,.6]);sp.box('ZIMPOL camera housing',[.5,.5,.55],white,[.3,.35,-.7])
// Batch repeated static parts (mirrors, sensors, trusses) to keep draw calls bounded.
function batch(root){
 root.updateMatrixWorld(true);const groups=new Map()
 root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const key=o.material.uuid+':'+Object.keys(o.geometry.attributes).sort().join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)})
 for(const parts of groups.values()){
  if(parts.length<4)continue
  const geometries=parts.map(p=>p.geometry.clone().applyMatrix4(p.matrixWorld)),geometry=mergeGeometries(geometries)
  geometries.forEach(g=>g.dispose());if(!geometry)throw new Error('Cannot batch static observatory parts')
  const mesh=new T.Mesh(geometry,parts[0].material);mesh.name=parts[0].name+' · batched';mesh.userData.partNames=[...new Set(parts.map(p=>p.name))];mesh.userData.partCount=parts.length
  parts.forEach(p=>p.removeFromParent());root.add(mesh)
 }
}
for(const[id,root]of models){batch(root);await exportCraft(id,root)}
