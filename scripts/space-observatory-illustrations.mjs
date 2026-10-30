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
      const dx=k<2?-width:width,dz=k%2?-width:width,x=a[0]+dx,z=a[2]+dz
      if (i<bays) { const next=y+(b[1]-a[1])/bays;c.rod('Deployable mast longeron',[x,y,z],[x,next,z],.012);c.rod('Mast diagonal',[x,y,z],[a[0]-dx,next,z],.008) }
      c.rod('Mast cross frame',[x,y,z],[x,y,a[2]-dz],.009)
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
// XMM-Newton (ESA): service module with wings and sunshield, mirror support platform carrying three X-ray mirror modules
// and the Optical Monitor, a long CFRP telescope tube, focal-plane assembly with EPIC and RGS cameras at the far end.
const xmm=create('xmm'), xmmBlack=dark.clone(); xmmBlack.name='Black multilayer insulation'; xmmBlack.metalness=.22; xmmBlack.roughness=.65; xmmBlack.side=T.DoubleSide
xmm.add('Service module',new T.CylinderGeometry(1.35,1.35,1,8),foil,[0,0,0]).rotation.y=Math.PI/8
for (const side of [-1,1]) xmm.wing(side,5.5,1.8,4.4)
xmm.add('Mirror support platform',new T.CylinderGeometry(1.25,1.25,.16,48),metal,[0,.58,0])
for (const a of [Math.PI/2, Math.PI/2+2.1, Math.PI/2-2.1]) tube(xmm,'X-ray mirror module',.42,1.2,[Math.cos(a)*.62,1.26,Math.sin(a)*.62])
tube(xmm,'Optical Monitor telescope',.17,1.3,[0,1.31,-.7],dark)
xmm.box('Telescope sunshield',[2.7,1.6,.05],white,[0,1.3,-1.27])
for (const x of [-.9,.9]) { xmm.rod('S-band antenna boom',[x,-.2,1.1],[x*1.5,-.2,1.9],.02); xmm.add('S-band antenna',new T.ConeGeometry(.12,.25,16),white,[x*1.5,-.2,2.0]).rotation.x=-Math.PI/2 }
for (const x of [-.45,.45]) { xmm.box('Star tracker',[.2,.18,.2],metal,[x,.6,1.2]); xmm.jet('Star tracker baffle',[x,.69,1.2],[0,1,.6],.08,.18) }
xmm.thrusters(1.05,.5,1.05)
// telescope tube: two CFRP halves joined at a waist, black blankets, stiffening rings
xmm.add('Telescope tube',new T.CylinderGeometry(.95,.95,7.6,64,1,true),xmmBlack,[0,-4.3,0])
for (const y of [-.6,-2.2,-4.3,-6.4,-8]) xmm.add(y===-4.3?'Tube waist joint':'Tube stiffening ring',new T.TorusGeometry(.96,y===-4.3?.05:.025,8,64).rotateX(Math.PI/2),metal,[0,y,0])
// focal-plane assembly
xmm.add('Focal plane platform',new T.CylinderGeometry(1.08,1.08,.14,48),metal,[0,-8.15,0])
for (const [x,z,name] of [[0,.45,'EPIC-pn camera'],[-.55,-.3,'EPIC-MOS camera'],[.55,-.3,'EPIC-MOS camera']]) {
  xmm.box(name,[.42,.4,.42],white,[x,-8.42,z])
  xmm.box(name+' radiator',[.5,.03,.5],metal,[x,-8.64,z])
  for (let i=-2;i<=2;i++) xmm.box('Radiator fin',[.012,.08,.46],metal,[x+i*.1,-8.7,z])
}
for (const x of [-.6,.6]) xmm.box('RGS focal camera',[.22,.5,.3],dark,[x,-8.47,.45])
xmm.add('Outgassing dome',new T.SphereGeometry(.32,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2),metal,[0,-8.22,-.55])
// NuSTAR (NASA/JPL/Caltech): the focal-plane bench with both detector housings sits on the bus; a 10 m ADAM mast, offset
// to one side, holds the optics bench with the two nested-shell hard X-ray optics. No propulsion.
const nu=create('nustar')
nu.add('Spacecraft bus',new T.CylinderGeometry(.75,.75,.9,6),foil,[0,0,0])
nu.box('Focal plane bench',[1.1,.08,1.1],metal,[0,.49,-.15])
for (const x of [-.23,.23]) { nu.add('Focal plane module',new T.CylinderGeometry(.15,.15,.32,32),foil,[x,.69,0]); nu.add('Aperture stop',new T.CylinderGeometry(.13,.13,.04,32),dark,[x,.87,0]) }
nu.add('Mast canister',new T.CylinderGeometry(.3,.3,.3,24),white,[0,.68,-.48])
lattice(nu,[0,.83,-.48],[0,10.4,-.48],.2,18)
nu.box('Optics bench',[1,.12,1],white,[0,10.46,-.25])
for (const x of [-.23,.23]) tube(nu,'Focusing hard X-ray optic',.14,.45,[x,10.75,0],metal)
nu.box('Star tracker camera head',[.15,.15,.15],metal,[.35,10.6,-.6]); nu.jet('Star tracker baffle',[.35,10.68,-.6],[0,1,-.4],.06,.13)
for (const x of [-.4,.4]) nu.box('Laser metrology unit',[.12,.1,.12],metal,[x,10.37,-.62])
for (const x of [-1,1]) nu.wing(x,2.2,1.1,1.85)
for (const x of [-.3,.3]) { nu.box('Star tracker',[.16,.16,.16],metal,[x,.36,.55]); nu.jet('Star tracker baffle',[x,.44,.55],[0,1,.5],.06,.13) }
nu.add('Omni antenna',new T.CylinderGeometry(.03,.03,.25,12),metal,[.3,-.57,0])
// IXPE (NASA/ASI): three polarisation-sensitive detector units on the bus top deck around the boom canister; a 4 m
// coilable boom carries the three X-ray mirror modules on a triangular support structure.
const ix=create('ixpe'), ixTriangle=[0,1,2].map(i=>{const a=i*2*Math.PI/3+Math.PI/2;return [Math.cos(a)*.34,Math.sin(a)*.34]})
ix.add('Spacecraft bus',new T.CylinderGeometry(.72,.72,.8,6),foil,[0,-.3,0])
ix.add('Top deck',new T.CylinderGeometry(.74,.74,.05,6),metal,[0,.12,0])
for (const [x,z] of ixTriangle) { ix.add('Detector unit',new T.CylinderGeometry(.14,.14,.3,32),foil,[x,.3,z]); ix.add('Detector entrance window',new T.CylinderGeometry(.11,.11,.03,32),dark,[x,.46,z]) }
ix.add('Boom canister',new T.CylinderGeometry(.16,.16,.36,24),white,[0,.32,0])
lattice(ix,[0,.5,0],[0,3.95,0],.1,12)
ix.add('Mirror support structure',new T.CylinderGeometry(.62,.62,.08,3),white,[0,4,0]).rotation.y=-Math.PI/6
for (const [x,z] of ixTriangle) tube(ix,'X-ray mirror module assembly',.14,.6,[x,4.34,z],metal)
for (const x of [-1,1]) ix.wing(x,1.6,.95,1.5)
for (const x of [-.3,.3]) { ix.box('Star tracker',[.16,.16,.16],metal,[x,-.3,.66]); ix.jet('Star tracker baffle',[x,-.22,.73],[0,.4,1],.06,.13) }
ix.add('Omni antenna',new T.CylinderGeometry(.03,.03,.25,12),metal,[.3,-.82,0])
// AstroSat (ISRO): IRS-class cuboid bus; on the top deck the twin UVIT telescopes and the Soft X-ray Telescope with their
// doors, three LAXPC counters under honeycomb collimators, the CZT imager's coded mask and the rotating Scanning Sky Monitor.
const ast=create('astrosat')
ast.blanket([1.9,1.6,1.9],[0,-.3,0]); ast.box('Payload deck',[1.95,.05,1.95],metal,[0,.53,0])
for (const x of [-.55,-.05]) tube(ast,'UVIT twin telescope',.23,2,[x,1.56,-.48],dark)
tube(ast,'Soft X-ray telescope',.2,1.9,[.55,1.51,-.48])
for (const x of [-.6,-.1,.4]) { ast.box('LAXPC proportional counter',[.44,.85,.44],white,[x,.98,.45]); lobster(ast,[x,1.42,.45],.4,5) }
ast.box('Cadmium zinc telluride imager',[.34,.4,.34],metal,[.77,.75,.6]); lobster(ast,[.77,.97,.6],.3,3)
ast.add('Scanning sky monitor turntable',new T.CylinderGeometry(.13,.13,.08,24),metal,[.75,.59,.08])
ast.add('Scanning sky monitor mast',new T.CylinderGeometry(.04,.04,.3,12),metal,[.75,.78,.08])
for (let k=0;k<3;k++) { const b=ast.box('Scanning sky monitor camera',[.12,.22,.12],white,[.75+Math.cos(k*2.1)*.11,1,.08+Math.sin(k*2.1)*.11]); b.rotation.z=k===0?0:(k===1?.4:-.4) }
for (const x of [-1,1]) ast.wing(x,2.6,1.4,2.3)
for (const x of [-.4,.4]) { ast.box('Star tracker',[.18,.18,.18],metal,[x,.2,1.04]); ast.jet('Star tracker baffle',[x,.29,1.1],[0,.5,1],.07,.15) }
ast.thrusters(.85,1.1,.85)
// Insight-HXMT (CNSA/IHEP): service module below an octagonal payload cabin; the 18 High Energy collimators stand in two
// rings at its centre, the Medium and Low Energy detector boxes alternate around the rim.
const hx=create('hxmt')
hx.blanket([1.8,1.2,1.8],[0,-.8,0])
hx.add('Payload cabin',new T.CylinderGeometry(1.1,1.1,.7,8),white,[0,.15,0]).rotation.y=Math.PI/8
hx.add('Payload deck',new T.CylinderGeometry(1.12,1.12,.05,8),metal,[0,.52,0]).rotation.y=Math.PI/8
hx.add('High Energy detector frame',new T.CylinderGeometry(.66,.66,.12,48),metal,[0,.6,0])
for (const [n,r] of [[6,.2],[12,.48]]) for (let k=0;k<n;k++) { const a=k*2*Math.PI/n; tube(hx,'High-energy detector collimator',.1,.55,[Math.cos(a)*r,.93,Math.sin(a)*r],white) }
for (let k=0;k<6;k++) {
  const a=k*Math.PI/3+Math.PI/6, x=Math.cos(a)*.88, z=Math.sin(a)*.88, medium=k%2===0
  const b=hx.box(medium?'Medium energy detector':'Low energy detector',medium?[.3,.38,.34]:[.28,.3,.28],medium?dark:metal,[x,medium?.74:.7,z]); b.rotation.y=-a
  lobster(hx,[x,medium?.94:.86,z],.24,3)
}
for (const x of [-1,1]) hx.wing(x,2.3,1.4,2.2)
for (const x of [-.4,.4]) { hx.box('Star tracker',[.18,.18,.18],metal,[x,-.5,.94]); hx.jet('Star tracker baffle',[x,-.41,1],[0,.5,1],.07,.15) }
hx.thrusters(.8,1.4,.8)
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
// Euclid (ESA): hexagonal gold service module, payload baseplate with the black-blanketed VIS and NISP instruments, the 1.2 m
// Korsch telescope inside a silver baffle cut at a slant, and the large sunshield carrying the solar cells.
const eu=create('euclid'), euSilver=metal.clone(); euSilver.name='Sunshield multilayer silver foil'; euSilver.roughness=.38; euSilver.side=T.DoubleSide
eu.add('Hexagonal service module',new T.CylinderGeometry(1.5,1.5,.9,6),foil,[0,-1.6,0])
eu.add('Payload baseplate',new T.CylinderGeometry(1.35,1.35,.15,48),metal,[0,-1.08,0])
eu.box('VIS imager housing',[.8,.6,.55],dark,[-.55,-.7,.85]); eu.box('NISP spectrometer housing',[.75,.7,.6],dark,[.5,-.66,.85])
const baffle=new T.CylinderGeometry(.72,.72,2.4,72,1,true), bp=baffle.attributes.position
for (let i=0;i<bp.count;i++) if (bp.getY(i)>0) bp.setY(i,bp.getY(i)-.35*bp.getZ(i)/.72) // slanted aperture, high on the sunshield side
baffle.computeVertexNormals(); eu.add('Telescope baffle',baffle,euSilver,[0,.2,0])
eu.add('Baffle base ring',new T.TorusGeometry(.73,.03,8,72).rotateX(Math.PI/2),metal,[0,-.95,0])
for (const y of [-.4,.4]) eu.add('Baffle stiffening ring',new T.TorusGeometry(.73,.02,8,72).rotateX(Math.PI/2),metal,[0,y,0])
eu.add('Primary mirror',new T.CylinderGeometry(.6,.6,.06,48),new T.MeshStandardMaterial({name:'Silicon carbide mirror',color:0x9aa1a8,metalness:.95,roughness:.07}),[0,-.9,0])
for (let i=0;i<3;i++) { const a=i*2*Math.PI/3+Math.PI/2; eu.rod('Secondary mirror spider',[Math.cos(a)*.7,1.15,Math.sin(a)*.7],[0,1.15,0],.015,false) }
eu.add('Secondary mirror unit',new T.CylinderGeometry(.13,.13,.12,32),metal,[0,1.15,0])
const shield=eu.box('Sunshield',[3,3.9,.08],white,[0,.25,-1.55]); shield.rotation.x=.05
const cells=solarPanel(eu,2.8,3.7,[0,.25,-1.61],true); cells.rotation.x=-Math.PI/2+.05
for (const x of [-1,1]) eu.rod('Sunshield strut',[x*.9,-1.5,-.7],[x*1.1,-.9,-1.48],.03)
for (const x of [-.4,.4]) { eu.box('Star tracker',[.18,.18,.18],metal,[x,-.92,-.9]); eu.jet('Star tracker baffle',[x,-.83,-.9],[0,1,.5],.07,.15) }
eu.thrusters(1.15,2.05,1.15)
// Planck (ESA): Sun-facing solar disc under an octagonal service module, three conical V-groove radiators on struts,
// and the off-axis Gregorian telescope inside an open-sided baffle with the focal plane at its centre.
const planck=create('planck'), plMirror=new T.MeshStandardMaterial({name:'Carbon-fibre reflector',color:0xa8adb2,metalness:.9,roughness:.3,side:T.DoubleSide})
const plCells=new T.MeshStandardMaterial({name:'Solar cells',color:0x14234a,metalness:.5,roughness:.3}), plShield=metal.clone(); plShield.name='Baffle and V-groove aluminium'; plShield.side=T.DoubleSide; plShield.roughness=.25
planck.add('Solar array disc',new T.CylinderGeometry(2.1,2.1,.08,96),dark,[0,-2.1,0])
planck.add('Solar cells',new T.CircleGeometry(2.05,96).rotateX(Math.PI/2),plCells,[0,-2.145,0])
planck.add('Octagonal service module',new T.CylinderGeometry(1.35,1.35,1.1,8),foil,[0,-1.5,0]).rotation.y=Math.PI/8
for (let i=0;i<8;i++) { const a=i*Math.PI/4; const p=planck.box('Service module radiator',[.85,.8,.03],metal,[Math.sin(a)*1.25,-1.5,Math.cos(a)*1.25]); p.rotation.y=a }
for (let i=0;i<8;i++) { const a=i*Math.PI/4+Math.PI/8; planck.rod('Thermal isolation strut',[Math.cos(a)*.9,-.95,Math.sin(a)*.9],[Math.cos(a)*.65,.05,Math.sin(a)*.65],.025) }
for (let i=0;i<3;i++) {
  const r0=.55, r1=2-i*.05, y=-.75+i*.22, slope=.18+i*.07
  planck.add('V-groove radiator',new T.LatheGeometry([new T.Vector2(r0,0),new T.Vector2(r1,(r1-r0)*slope)],64),plShield,[0,y,0])
}
planck.add('Telescope platform',new T.CylinderGeometry(.7,.7,.08,48),metal,[0,.08,0])
const plBaffle=new T.CylinderGeometry(1.55,1.55,2,64,1,true,Math.PI*.35,Math.PI*1.3), pb=plBaffle.attributes.position
for (let i=0;i<pb.count;i++) if (pb.getY(i)>0) pb.setY(i,pb.getY(i)+.25*pb.getZ(i)/1.55)
plBaffle.computeVertexNormals(); planck.add('Telescope baffle',plBaffle,plShield,[0,1.1,0])
planck.add('Baffle base ring',new T.TorusGeometry(1.56,.025,8,64,Math.PI*1.3).rotateX(Math.PI/2).rotateY(-Math.PI*.15),metal,[0,.1,0])
const dishGeom=r=>new T.LatheGeometry(Array.from({length:16},(_,i)=>{const x=r*i/15;return new T.Vector2(x,x*x/(r*3))}),64)
const primary=planck.add('1.5 m primary reflector',dishGeom(.8),plMirror,[0,1.05,-.85]); primary.scale.set(1,1,1.25); primary.rotation.x=.75
const secondary=planck.add('Secondary reflector',dishGeom(.42),plMirror,[0,1.45,.75]); secondary.rotation.x=Math.PI+.9
for (const [m,r] of [[primary,.8],[secondary,.42]]) { const rim=new T.Mesh(new T.TorusGeometry(r,.025,8,64).rotateX(Math.PI/2),metal); rim.name='Reflector rim'; rim.position.y=r/3; m.add(rim) }
planck.box('Focal plane unit',[.55,.5,.5],foil,[0,.38,.15]); planck.add('Feed horn array',new T.CylinderGeometry(.22,.22,.08,32),metal,[0,.67,.15]).rotation.x=-.5
for (const [x,z] of [[-.55,-.45],[.55,-.45]]) planck.rod('Primary reflector strut',[x,.12,z],[x*.9,.85,-.7],.03)
for (const x of [-.4,.4]) planck.rod('Secondary reflector strut',[x,.12,.55],[x*.6,1.32,.7],.025)
for (const x of [-.4,.4]) { planck.box('Star tracker',[.18,.18,.18],metal,[x,-.85,1.0]); planck.jet('Star tracker baffle',[x,-.76,1.0],[0,1,.5],.07,.15) }
// Herschel (ESA): 3.5 m silicon-carbide primary with the secondary on a tripod, carried on bipods above the superfluid-helium
// cryostat; octagonal service module below; the tilted sunshade carries the solar cells.
const herschel=create('herschel'), sic=new T.MeshStandardMaterial({name:'Silicon carbide mirror',color:0x9aa1a8,metalness:.95,roughness:.07,side:T.DoubleSide}), cryo=metal.clone(); cryo.name='Cryostat vacuum vessel'; cryo.roughness=.3
herschel.add('Octagonal service module',new T.CylinderGeometry(1.55,1.55,1,8),white,[0,-2.6,0]).rotation.y=Math.PI/8
for (let i=0;i<8;i++) { const a=i*Math.PI/4+Math.PI/8; if (Math.abs(Math.sin(a))>.9&&Math.sin(a)<0) continue; const p=herschel.box('Service module radiator',[1.05,.75,.03],metal,[Math.sin(a)*1.45,-2.6,Math.cos(a)*1.45]); p.rotation.y=a }
herschel.add('Cryostat vacuum vessel',new T.CylinderGeometry(1.2,1.2,2.4,64),cryo,[0,-.9,0])
herschel.add('Cryostat upper dome',new T.SphereGeometry(1.2,48,12,0,Math.PI*2,0,.45),cryo,[0,-.2,0])
for (const y of [-1.9,-.9,.1]) herschel.add('Cryostat girth ring',new T.TorusGeometry(1.21,.03,8,64).rotateX(Math.PI/2),metal,[0,y,0])
herschel.box('HIFI local oscillator unit',[.5,.6,.35],foil,[.9,-.8,.9]); herschel.box('Cryostat valve panel',[.4,.5,.12],metal,[-.6,-1.3,1.15])
for (let i=0;i<3;i++) { const a=i*2*Math.PI/3+Math.PI/6; for (const d of [-.25,.25]) herschel.rod('Telescope bipod',[Math.cos(a+d)*.75,.24,Math.sin(a+d)*.75],[Math.cos(a)*.95,.78,Math.sin(a)*.95],.03) }
herschel.add('3.5 m primary mirror',new T.LatheGeometry(Array.from({length:24},(_,i)=>{const r=1.75*i/23;return new T.Vector2(r,r*r/7)}),96),sic,[0,.75,0])
herschel.add('Primary mirror rim',new T.TorusGeometry(1.75,.035,8,96).rotateX(Math.PI/2),metal,[0,1.19,0])
for (let i=0;i<12;i++) { const a=i*Math.PI/6; herschel.rod('Mirror back rib',[Math.cos(a)*.2,.64,Math.sin(a)*.2],[Math.cos(a)*1.7,1.03,Math.sin(a)*1.7],.022,false) }
herschel.add('Mirror back hub',new T.CylinderGeometry(.32,.26,.16,32),metal,[0,.68,0])
for (let i=0;i<3;i++) { const a=i*2*Math.PI/3+Math.PI/2; herschel.rod('Secondary mirror tripod leg',[Math.cos(a)*1.7,1.19,Math.sin(a)*1.7],[Math.cos(a)*.12,2.3,Math.sin(a)*.12],.025) }
herschel.add('Secondary mirror housing',new T.CylinderGeometry(.18,.2,.12,32),metal,[0,2.36,0]); herschel.add('Secondary mirror',new T.CylinderGeometry(.15,.15,.02,32),sic,[0,2.29,0])
herschel.box('Sunshade',[3.4,5.2,.08],white,[0,-.3,-1.75]); solarPanel(herschel,3.1,4.8,[0,-.3,-1.81],true).rotation.x=-Math.PI/2
for (const x of [-1.2,1.2]) herschel.rod('Sunshade strut',[x*.8,-2.2,-1.25],[x,-1.6,-1.71],.03)
for (const x of [-.4,.4]) { herschel.box('Star tracker',[.18,.18,.18],metal,[x,-2.0,1.2]); herschel.jet('Star tracker baffle',[x,-1.91,1.2],[0,1,.5],.07,.15) }
herschel.thrusters(1.25,3.1,1.25)
// WISE (NASA/JPL): Ball bus with the solid-hydrogen cryostat on bipods above it, a slanted aperture sunshade on top,
// one fixed solar panel facing the Sun and no propulsion.
const wise=create('wise'), wiseShell=metal.clone(); wiseShell.name='Cryostat vacuum shell'; wiseShell.roughness=.32
wise.add('Spacecraft bus',new T.CylinderGeometry(.8,.8,.7,6),foil,[0,-1.3,0])
wise.add('Bus top deck',new T.CylinderGeometry(.8,.8,.05,6),metal,[0,-.93,0])
for (let i=0;i<3;i++) { const a=i*2*Math.PI/3+Math.PI/6; for (const d of [-.3,.3]) wise.rod('Cryostat bipod',[Math.cos(a+d)*.55,-.92,Math.sin(a+d)*.55],[Math.cos(a)*.42,-.66,Math.sin(a)*.42],.022) }
wise.add('Cryostat vacuum shell',new T.CylinderGeometry(.55,.55,1.5,64),wiseShell,[0,.1,0])
wise.add('Cryostat lower dome',new T.SphereGeometry(.55,48,8,0,Math.PI*2,Math.PI/2,Math.PI/2),wiseShell,[0,-.65,0]).scale.y=.2
for (const y of [-.55,.1,.75]) wise.add('Cryostat girth ring',new T.TorusGeometry(.555,.018,8,64).rotateX(Math.PI/2),metal,[0,y,0])
wise.box('Cryostat vent valve panel',[.25,.3,.08],metal,[.3,-.2,.47]).rotation.y=.55
const shade=new T.CylinderGeometry(.56,.56,.6,64,1,true), shp=shade.attributes.position
for (let i=0;i<shp.count;i++) if (shp.getY(i)>0) shp.setY(i,shp.getY(i)-.22*shp.getZ(i)/.56) // high on the sun side
shade.computeVertexNormals(); const shadeMesh=wise.add('Aperture sunshade',shade,white,[0,1.15,0]); shadeMesh.material=white.clone(); shadeMesh.material.side=T.DoubleSide
wise.add('Telescope aperture',new T.CylinderGeometry(.5,.5,.015,48),dark,[0,.88,0])
wise.add('Sunshade base ring',new T.TorusGeometry(.565,.02,8,64).rotateX(Math.PI/2),metal,[0,.86,0])
const wisePanel=solarPanel(wise,1.5,1.8,[0,-.35,-1.05],true); wisePanel.rotation.x=-Math.PI/2
for (const x of [-.5,.5]) { wise.rod('Solar panel strut',[x,-1.5,-.62],[x,-1.1,-1.03],.025); wise.rod('Solar panel strut',[x,-.95,-.62],[x,-.6,-1.03],.02) }
wise.rod('Antenna boom',[.68,-1.3,.2],[1.15,-1.3,.2],.03); wise.dish(.22,[1.15,-1.19,.2],.11)
for (const x of [-.35,.35]) { wise.box('Star tracker',[.16,.16,.16],metal,[x,-.82,.62]); wise.jet('Star tracker baffle',[x,-.74,.62],[0,1,.5],.06,.13) }
wise.add('Omni antenna',new T.CylinderGeometry(.03,.03,.25,12),metal,[-.5,-1.77,.2])
// IRAS (NASA/NIVR/SERC): the superfluid-helium cryostat over an octagonal bus, a sunshade cut low on the anti-Sun side,
// and a three-panel solar array wrapped around the sunward side.
const iras=create('iras'), irasShell=metal.clone(); irasShell.name='Cryostat vacuum shell'; irasShell.roughness=.3
iras.add('Spacecraft bus',new T.CylinderGeometry(.95,.95,.6,8),foil,[0,-1.6,0]).rotation.y=Math.PI/8
iras.add('Bus top deck',new T.CylinderGeometry(.95,.95,.05,8),metal,[0,-1.28,0]).rotation.y=Math.PI/8
iras.add('Cryostat vacuum shell',new T.CylinderGeometry(.72,.72,2,64),irasShell,[0,-.25,0])
iras.add('Cryostat lower flange',new T.CylinderGeometry(.78,.78,.06,64),metal,[0,-1.24,0])
for (const y of [-.9,-.25,.4]) iras.add('Cryostat girth ring',new T.TorusGeometry(.725,.02,8,64).rotateX(Math.PI/2),metal,[0,y,0])
iras.box('Helium fill and vent panel',[.3,.35,.08],metal,[.45,-.6,.58]).rotation.y=.65
const scoop=new T.CylinderGeometry(.74,.74,1,64,1,true), sp=scoop.attributes.position
for (let i=0;i<sp.count;i++) if (sp.getY(i)>0) sp.setY(i,sp.getY(i)-.45*(sp.getZ(i)/.74+1)) // full height facing the Sun, cut low behind
scoop.computeVertexNormals(); const scoopMesh=iras.add('Sunshade',scoop,white,[0,1.25,0]); scoopMesh.material=white.clone(); scoopMesh.material.side=T.DoubleSide
iras.add('Telescope aperture',new T.CylinderGeometry(.66,.66,.015,48),dark,[0,.77,0])
iras.add('Sunshade base ring',new T.TorusGeometry(.745,.02,8,64).rotateX(Math.PI/2),metal,[0,.75,0])
for (const [a,x,z] of [[0,0,-1.12],[.8,-.78,-.86],[-.8,.78,-.86]]) {
  const panel=solarPanel(iras,.95,1.9,[x,-.55,z],true); panel.rotation.x=-Math.PI/2; panel.rotation.y=a
  iras.rod('Solar array strut',[x*.85,-1.55,z*.72],[x,-1.45,z],.025); iras.rod('Solar array strut',[x*.85,-1.3,z*.72],[x,-.9,z],.02)
}
for (const x of [-.3,.3]) { iras.box('Star sensor',[.16,.16,.16],metal,[x,-1.17,.75]); iras.jet('Star sensor baffle',[x,-1.09,.75],[0,1,.5],.06,.13) }
iras.add('Omni antenna',new T.CylinderGeometry(.03,.03,.25,12),metal,[.5,-2.02,0])
// XRISM (JAXA/NASA): a tall square optical bench as long as the 5.6 m focal length, the Resolve and Xtend X-ray mirror
// assemblies on its top plate, solar paddles part-way up, the base module with the Resolve dewar at the foot.
const xr=create('xrism')
const bench=xr.add('Optical bench tower',new T.CylinderGeometry(1.2,1.34,5.2,4,1),white,[0,-1,0]); bench.rotation.y=Math.PI/4
for (const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) xr.rod('Bench corner longeron',[x*.85,1.6,z*.85],[x*.95,-3.6,z*.95],.03)
for (const y of [.3,-1,-2.3]) { const w=.85+(1.6-y)/5.2*.1+.012; for (const [sx,sz,rx,rz] of [[w*2,.03,0,1],[w*2,.03,0,-1],[.03,w*2,1,0],[.03,w*2,-1,0]]) xr.box('Bench frame',[sx,.05,sz],metal,[rx*w,y,rz*w]) }
xr.box('Top plate',[1.9,.1,1.9],metal,[0,1.65,0])
for (const [x,name] of [[-.45,'Resolve X-ray mirror assembly'],[.45,'Xtend X-ray mirror assembly']]) tube(xr,name,.32,.5,[x,1.95,0])
for (const x of [-1,1]) xr.wing(x,3.4,1.6,2.7)
xr.blanket([2.3,1.4,2.3],[0,-4.3,0])
xr.add('Resolve dewar dome',new T.SphereGeometry(.62,32,12,0,Math.PI*2,0,Math.PI/2),metal,[-.45,-3.6,0]).scale.y=.45
xr.box('Xtend CCD camera',[.5,.35,.5],metal,[.5,-3.43,.1])
for (const x of [-.6,.6]) { xr.box('Star tracker',[.18,.18,.18],metal,[x,1.79,-.75]); xr.jet('Star tracker baffle',[x,1.88,-.75],[0,1,-.5],.07,.15) }
xr.thrusters(1.05,5,1.05)
// Einstein Probe (CAS/ESA/MPE/CNES): the twelve lobster-eye WXT modules fan out in two rows across an arc for a wide field;
// the two Wolter-type FXT telescopes stand behind them.
const ep=create('einstein-probe')
ep.add('Spacecraft bus',new T.CylinderGeometry(1,1,1.1,6),foil,[0,-.3,0]); ep.add('Payload deck',new T.CylinderGeometry(1.02,1.02,.05,6),metal,[0,.27,0])
for (const side of [-1,1]) for (let k=0;k<3;k++) for (const z of [-.16,.16]) {
  const a=side*(.17+.33*k), x=Math.sin(a)*.9, y=-.2+Math.cos(a)*.9, g=new T.Group(); g.name='Lobster-eye wide-field module'; g.position.set(x,y,z); g.rotation.z=-a; ep.root.add(g)
  const wxt={add:(name,geom,mat,at)=>{ const m=new T.Mesh(geom,mat); m.name=name; if (at) m.position.set(...at); g.add(m); return m }}
  wxt.add('Wide-field module housing',new T.BoxGeometry(.28,.26,.28),white); lobster(wxt,[0,.15,0],.26,4)
  ep.rod('Module support strut',[x*.7,.29,z],[x,y-.1,z],.02)
}
for (const x of [-.25,.25]) tube(ep,'Follow-up X-ray telescope',.21,1.7,[x,1.13,-.6])
for (const x of [-1,1]) ep.wing(x,2.4,1.4,2.15)
for (const x of [-.4,.4]) { ep.box('Star tracker',[.18,.18,.18],metal,[x,-.3,.82]); ep.jet('Star tracker baffle',[x,-.21,.88],[0,.5,1],.07,.15) }
ep.thrusters(.6,.85,.6)
for (const [id,root] of models) await exportCraft(id,root)
