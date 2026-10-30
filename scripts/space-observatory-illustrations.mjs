// Agency-referenced illustrative hardware; see OBSERVATORY-SOURCES.md. No live orbit is fabricated.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { craft, exportCraft, solarPanel, metal, foil, white, dark } from './spacecraft-geometry.mjs'
const models = []
function create(id) { const c = craft(id); models.push([id,c.root]); return c }
function arrays(c, span = 2.4, width = 1.1) {
  for (const side of [-1,1]) { c.rod('Array hinge', [side * .55,0,0], [side * (span / 2 + .8),0,0], .03); solarPanel(c,span,width,[side * (span / 2 + .8),0,0]) }
}
// Telescope barrel: stiffening rings, base flange, entrance rim; X-ray optics show nested mirror shells behind a spider,
// others light-trap vanes; larger apertures carry a door hinged open.
function tube(c,name,radius,length,at,mat = white) {
  const [x,y,z] = at, top = y + length / 2, bottom = y - length / 2, ring = (r, tube, yy, m = metal, label = 'Tube stiffening ring') => { c.add(label,new T.TorusGeometry(r,tube,6,64),m,[x,yy,z]).rotation.x = Math.PI / 2 }
  const m = c.add(name,new T.CylinderGeometry(radius,radius,length,64,1,true),mat,at); m.material = mat.clone(); m.material.side = T.DoubleSide
  const rings = Math.max(1, Math.round(length / (radius * 2.5)))
  for (let i = 1; i <= rings; i++) ring(radius * 1.005, Math.max(.007, radius * .025), bottom + length * i / (rings + 1))
  c.add('Tube mounting flange',new T.CylinderGeometry(radius * 1.12,radius * 1.12,Math.max(.02,radius * .08),64),metal,[x,bottom,z])
  c.add('Dark optical aperture',new T.CylinderGeometry(radius * .92,radius * .92,.015,64),dark,[x,top-.04,z])
  ring(radius, .018, top, metal, 'Optical entrance rim')
  if (/x-ray/i.test(name)) {
    for (let k = 1; k <= 6; k++) ring(radius * .15 * k, Math.max(.004, radius * .012), top - .03, metal, 'Nested grazing-incidence mirror shell')
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; c.rod('Mirror module spider',[x + Math.cos(a) * radius * .95,top - .025,z + Math.sin(a) * radius * .95],[x - Math.cos(a) * radius * .95,top - .025,z - Math.sin(a) * radius * .95],Math.max(.005, radius * .015),false) }
  } else for (let k = 1; k <= 3; k++) ring(radius * .97, Math.max(.006, radius * .03), top - k * Math.min(.08, length * .06), dark, 'Light-trap baffle vane')
  if (radius >= .15) {
    const hinge = new T.Group(); hinge.name = 'Aperture door hinge'; hinge.position.set(x + radius, top, z); hinge.rotation.z = -1.9; c.root.add(hinge)
    const door = new T.Mesh(new T.CylinderGeometry(radius * 1.02,radius * 1.02,.02,64),white); door.name = 'Aperture door'; door.position.x = -radius * 1.02; hinge.add(door)
    c.add('Door hinge knuckle',new T.CylinderGeometry(.02,.02,radius * .5,16),metal,[x + radius,top,z]).rotation.x = Math.PI / 2
  }
}
// Lobster-eye optic: a frame of square micropore plates.
function lobster(c,at,size,n = 4) {
  const [x,y,z] = at, bars = []
  for (let i = 0; i <= n; i++) { const o = -size / 2 + size * i / n; bars.push(new T.BoxGeometry(size,.03,.012).translate(x,y,z + o), new T.BoxGeometry(.012,.03,size).translate(x + o,y,z)) }
  c.add('Lobster-eye plate frame',mergeGeometries(bars),metal); bars.forEach(g => g.dispose())
  c.add('Micropore optic plates',new T.BoxGeometry(size * .98,.012,size * .98),dark,[x,y - .004,z])
}
function lattice(c,from,to,width,bays = 10) {
  const a = from, b = to
  for (let i=0;i<=bays;i++) {
    const y=a[1]+(b[1]-a[1])*i/bays
    for (let k=0;k<4;k++) {
      const x=k<2?-width:width,z=k%2?-width:width
      if (i<bays) { const next=y+(b[1]-a[1])/bays;c.rod('Deployable mast longeron',[x,y,z],[x,next,z],.012);c.rod('Mast diagonal',[x,y,z],[-x,next,z],.008) }
      c.rod('Mast cross frame',[x,y,z],[x,y,-z],.009)
    }
  }
}
const sx = create('spherex')
sx.blanket([1, .65, .9],[0,-.55,0]); solarPanel(sx,.86,.62,[0,-.55,.49],true)
for (let i=0;i<3;i++) {
  const lower=.57+i*.12,upper=.82+i*.18, y=.4+i*.16
  const cone=sx.add('Concentric photon shield',new T.CylinderGeometry(upper,lower,1.45,96,1,true),metal,[0,y,0]);cone.material=metal.clone();cone.material.side=T.DoubleSide
  sx.add('Photon-shield upper rim',new T.TorusGeometry(upper,.012,8,96),white,[0,y+.725,0]).rotation.x=Math.PI/2
  const radiator=sx.add('V-groove thermal radiator',new T.CylinderGeometry(.62+i*.1,.53+i*.1,.065,64,1,true),metal,[0,-.2-i*.1,0]);radiator.material=metal.clone();radiator.material.side=T.DoubleSide
}
tube(sx,'20 cm infrared telescope',.12,.8,[0,.45,0],dark)
const xmm=create('xmm');xmm.blanket([1.6,1.1,1.5],[0,-1.8,0]);tube(xmm,'Long X-ray telescope tube',.82,3.8,[0,.45,0],dark);arrays(xmm,4,1.4)
for (const [x,z] of [[-.35,0],[.35,0],[0,.4]]) { xmm.add('Nested grazing-incidence mirror',new T.CylinderGeometry(.25,.25,.11,48,1,true),metal,[x,2.43,z]);xmm.add('X-ray mirror opening',new T.CylinderGeometry(.2,.2,.02,48),dark,[x,2.49,z]) }
const nu=create('nustar');nu.blanket([1.2,.9,1],[0,-.4,0]);lattice(nu,[0,0,0],[0,10,0],.22,18);nu.box('Optics bench',[.9,.18,.65],white,[0,10,0]);arrays(nu,2.3,1)
for (const x of [-.23,.23]) tube(nu,'Focusing hard-X-ray optic',.16,.35,[x,10.25,0],dark)
const ix=create('ixpe');ix.blanket([1.2,.7,1.1],[0,-.3,0]);lattice(ix,[0,.04,0],[0,3.7,0],.23,9);arrays(ix,2.1,1)
for (const [x,z] of [[-.28,0],[.28,0],[0,.42]]) tube(ix,'X-ray polarimetry telescope',.17,.7,[x,4,z])
const ast=create('astrosat');ast.blanket([1.6,1.3,1.5],[0,0,0]);arrays(ast,2.6,1.4)
for (const x of [-.4,.4]) tube(ast,'UVIT twin telescope',.24,1,[x,1,0],dark)
for (let i=0;i<3;i++) ast.box('LAXPC proportional counter',[.38,.7,.4],white,[-.45+i*.45,.8,-.5])
tube(ast,'Soft X-ray telescope',.18,.9,[.45,.95,.45]);ast.box('Cadmium zinc telluride imager',[.35,.4,.3],metal,[-.4,.85,.5])
const hx=create('hxmt');hx.blanket([1.6,1,1.4],[0,0,0]);arrays(hx,2.3,1.4)
for (let i=0;i<18;i++) {const x=(i%6-2.5)*.22,z=(Math.floor(i/6)-1)*.3;tube(hx,'High-energy detector collimator',.085,.48,[x,.75,z],white)}
for (const x of [-.5,0,.5]) hx.box('Medium and low energy detector',[.35,.2,.25],dark,[x,.59,.58])
// Cylindrical thermal tent and deployed shield, from ESA spacecraft illustrations.
const gaia=create('gaia'),silverFoil=metal.clone(),blackBlanket=dark.clone()
silverFoil.name='Sunshield multilayer silver foil';silverFoil.roughness=.38
blackBlanket.name='Black multilayer insulation';blackBlanket.metalness=.22;blackBlanket.roughness=.65
gaia.add('Twelve-petal deployed sunshield',new T.CylinderGeometry(5,5,.035,12),silverFoil,[0,-1.5,0])
for(let i=0;i<12;i++){
 const a=i*Math.PI/6,x=Math.sin(a),z=Math.cos(a)
 gaia.rod('Sunshield petal rib',[x*1.65,-1.47,z*1.65],[x*4.95,-1.47,z*4.95],.012)
 gaia.box('Sunshield blanket attachment patch',[.55,.02,.7],foil,[x*4.35,-1.465,z*4.35]).rotation.y=a
 const panel=solarPanel(gaia,.58,1.7,[x*3.25,-1.55,z*3.25]);panel.rotation.set(0,a,Math.PI)
}
const tent=new T.CylinderGeometry(1.6,1.6,3,144,12,true),positions=tent.attributes.position,indices=tent.index.array,kept=[]
const directions=[-.9294,.9294]
for(let i=0;i<indices.length;i+=3){
 const a=indices[i],b=indices[i+1],c=indices[i+2],y=(positions.getY(a)+positions.getY(b)+positions.getY(c))/3
 const angle=Math.atan2(positions.getX(a)+positions.getX(b)+positions.getX(c),positions.getZ(a)+positions.getZ(b)+positions.getZ(c))
 if(y>.5&&y<1.25&&directions.some(d=>Math.abs(angle-d)<.31))continue
 kept.push(a,b,c)
}
tent.setIndex(kept);const thermalTent=gaia.add('Cylindrical payload thermal tent',tent,blackBlanket,[0,.2,0]);thermalTent.material=blackBlanket.clone();thermalTent.material.side=T.DoubleSide
gaia.add('Thermal tent top cover',new T.ConeGeometry(1.6,.18,96),white,[0,1.79,0])
gaia.add('Service module lower blanket',new T.CylinderGeometry(1.61,1.61,.65,96,1,true),silverFoil,[0,-1.15,0])
gaia.add('Internal optical bench',new T.TorusGeometry(1.02,.12,12,96),metal,[0,.65,0]).rotation.x=Math.PI/2
for(const a of directions){
 const direction=new T.Vector3(Math.sin(a),0,Math.cos(a)),tangent=new T.Vector3(Math.cos(a),0,-Math.sin(a))
 const optic=gaia.add('Telescope optical baffle',new T.CylinderGeometry(.32,.32,.6,48,1,true),dark,direction.clone().multiplyScalar(.95).add(new T.Vector3(0,1.05,0)).toArray());optic.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction)
 const mirror=gaia.add('Viewing-path reflector',new T.CylinderGeometry(.29,.29,.025,48),metal,direction.clone().multiplyScalar(.7).add(new T.Vector3(0,1.05,0)).toArray());mirror.quaternion.copy(optic.quaternion)
 for(const y of[.7,1.45]){const center=direction.clone().multiplyScalar(1.6).add(new T.Vector3(0,y,0));gaia.rod('Aperture thermal binding',center.clone().addScaledVector(tangent,-.49).toArray(),center.clone().addScaledVector(tangent,.49).toArray(),.012).material=foil}
}
for(const y of[-.72,.68,1.7])gaia.add('Thermal tent binding ring',new T.TorusGeometry(1.61,.018,8,96),metal,[0,y,0]).rotation.x=Math.PI/2
gaia.box('Service module radiator',[.85,.85,.035],dark,[0,-.3,1.625])
const eu=create('euclid');eu.blanket([2,1.8,1.7],[0,-.5,0]);tube(eu,'1.2 m survey telescope',.68,2.2,[0,1.15,0]);eu.box('Sunshield backplane',[2.45,3.9,.08],white,[0,.7,-.89]);solarPanel(eu,2.3,3.65,[0,.7,-.94],true)
const planck=create('planck');planck.add('Thermal service module',new T.CylinderGeometry(1.2,1.2,.7,10),foil,[0,-.8,0]);planck.add('Solar and thermal disc',new T.CylinderGeometry(1.5,1.5,.08,96),dark,[0,-1.2,0]);planck.dish(1.05,[0,.1,0]);for(let i=0;i<3;i++) planck.add('V-groove radiator',new T.ConeGeometry(1.25-i*.1,.25,64,1,true),metal,[0,-.3+i*.2,0])
const herschel=create('herschel');herschel.add('Cryostat',new T.CylinderGeometry(1.05,1.05,2.1,64),white,[0,-.5,0]);herschel.dish(1.75,[0,.85,0]);herschel.box('Tall sunshield',[3.3,5,.08],white,[0,.5,-1.8]);solarPanel(herschel,2.9,4.6,[0,.5,-1.86],true)
const wise=create('wise');wise.blanket([1.4,.75,1.2],[0,-.8,0]);tube(wise,'40 cm cryogenic infrared telescope',.42,1.7,[0,.45,0]);solarPanel(wise,1.4,1.7,[0,.1,-.62],true);wise.dish(.27,[.7,-.1,0])
const iras=create('iras');iras.blanket([1.4,.6,1.2],[0,-1,0]);tube(iras,'Cryogenic infrared telescope',.54,2.1,[0,.35,0]);arrays(iras,1.8,1.2)
const xr=create('xrism');xr.blanket([1.5,1.8,1.5],[0,0,0]);arrays(xr,3,1.7)
for (const x of [-.42,.42]) tube(xr,'Resolve and Xtend X-ray telescope',.34,3.6,[x,2,0])
const ep=create('einstein-probe');ep.blanket([1.7,1.2,1.5],[0,0,0]);arrays(ep,2.4,1.4)
for(let i=0;i<12;i++){const x=(i%4-1.5)*.38,z=(Math.floor(i/4)-1)*.38;ep.box('Lobster-eye wide-field module',[.33,.28,.33],white,[x,.74,z]);lobster(ep,[x,.89,z],.27)}
for(const x of [-.45,.45]) tube(ep,'Follow-up X-ray telescope',.18,.9,[x,1,-.65])
for (const [id,root] of models) await exportCraft(id,root)
