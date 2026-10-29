// Agency-referenced illustrative hardware; see OBSERVATORY-SOURCES.md. No live orbit is fabricated.
import * as T from 'three'
import { craft, exportCraft, solarPanel, metal, foil, white, dark } from './spacecraft-geometry.mjs'
const models = []
function create(id) { const c = craft(id); models.push([id,c.root]); return c }
function arrays(c, span = 2.4, width = 1.1) {
  for (const side of [-1,1]) { c.rod('Array hinge', [side * .55,0,0], [side * (span / 2 + .8),0,0], .03); solarPanel(c,span,width,[side * (span / 2 + .8),0,0]) }
}
function tube(c,name,radius,length,at,mat = white) {
  const m = c.add(name,new T.CylinderGeometry(radius,radius,length,64,1,true),mat,at); m.material = mat.clone(); m.material.side = T.DoubleSide
  c.add('Dark optical aperture',new T.CylinderGeometry(radius * .92,radius * .92,.015,64),dark,[at[0],at[1]+length / 2-.04,at[2]])
  c.add('Optical entrance rim',new T.TorusGeometry(radius,.018,8,64),metal,[at[0],at[1]+length / 2,at[2]]).rotation.x = Math.PI / 2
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
const nu=create('nustar');nu.blanket([1.2,.9,1],[0,-.6,0]);lattice(nu,[0,0,0],[0,10,0],.22,18);nu.box('Optics bench',[.9,.18,.65],white,[0,10,0]);arrays(nu,2.3,1)
for (const x of [-.23,.23]) tube(nu,'Focusing hard-X-ray optic',.16,.35,[x,10.25,0],dark)
const ix=create('ixpe');ix.blanket([1.2,.7,1.1],[0,-.3,0]);lattice(ix,[0,.1,0],[0,3.7,0],.23,9);arrays(ix,2.1,1)
for (const [x,z] of [[-.28,0],[.28,0],[0,.42]]) tube(ix,'X-ray polarimetry telescope',.17,.7,[x,4,z])
const ast=create('astrosat');ast.blanket([1.6,1.3,1.5],[0,0,0]);arrays(ast,2.6,1.4)
for (const x of [-.4,.4]) tube(ast,'UVIT twin telescope',.24,1,[x,1,0],dark)
for (let i=0;i<3;i++) ast.box('LAXPC proportional counter',[.38,.7,.4],white,[-.45+i*.45,.8,-.5])
tube(ast,'Soft X-ray telescope',.18,.9,[.45,.95,.45]);ast.box('Cadmium zinc telluride imager',[.35,.4,.3],metal,[-.4,.85,.5])
const hx=create('hxmt');hx.blanket([1.6,1,1.4],[0,0,0]);arrays(hx,2.3,1.4)
for (let i=0;i<18;i++) {const x=(i%6-2.5)*.22,z=(Math.floor(i/6)-1)*.3;tube(hx,'High-energy detector collimator',.085,.48,[x,.75,z],white)}
for (const x of [-.5,0,.5]) hx.box('Medium and low energy detector',[.35,.2,.25],dark,[x,.65,.58])
const gaia=create('gaia');gaia.add('Deployed circular sunshield',new T.CylinderGeometry(5,5,.035,128),metal,[0,-1,0]);gaia.blanket([2.3,2,1.5],[0,.05,0]);gaia.box('Payload service enclosure',[2.35,.5,1.6],white,[0,1.2,0])
for (const side of [-1,1]) {gaia.box('Dual viewing aperture',[.65,.55,.035],dark,[side*.75,.9,.82]);for(let k=0;k<5;k++) solarPanel(gaia,.5,1.8,[side*(1.4+k*.65),-.97,0])}
const eu=create('euclid');eu.blanket([2,1.8,1.7],[0,-.5,0]);tube(eu,'1.2 m survey telescope',.68,2.2,[0,1.15,0]);eu.box('Sunshield backplane',[2.45,3.9,.08],white,[0,.7,-1]);solarPanel(eu,2.3,3.65,[0,.7,-1.05],true)
const planck=create('planck');planck.add('Thermal service module',new T.CylinderGeometry(1.2,1.2,.7,10),foil,[0,-.8,0]);planck.add('Solar and thermal disc',new T.CylinderGeometry(1.5,1.5,.08,96),dark,[0,-1.2,0]);planck.dish(1.05,[0,.1,0]);for(let i=0;i<3;i++) planck.add('V-groove radiator',new T.ConeGeometry(1.25-i*.1,.25,64,1,true),metal,[0,-.3+i*.2,0])
const herschel=create('herschel');herschel.add('Cryostat',new T.CylinderGeometry(1.05,1.05,2.1,64),white,[0,-.5,0]);herschel.dish(1.75,[0,.85,0]);herschel.box('Tall sunshield',[3.3,5,.08],white,[0,.5,-1.8]);solarPanel(herschel,2.9,4.6,[0,.5,-1.86],true)
const wise=create('wise');wise.blanket([1.4,.75,1.2],[0,-.8,0]);tube(wise,'40 cm cryogenic infrared telescope',.42,1.7,[0,.45,0]);solarPanel(wise,1.4,1.7,[0,.1,-.7],true);wise.dish(.27,[.7,-.1,0])
const iras=create('iras');iras.blanket([1.4,.6,1.2],[0,-1,0]);tube(iras,'Cryogenic infrared telescope',.54,2.1,[0,.35,0]);arrays(iras,1.8,1.2)
const xr=create('xrism');xr.blanket([1.5,1.8,1.5],[0,0,0]);arrays(xr,3,1.7)
for (const x of [-.42,.42]) tube(xr,'Resolve and Xtend X-ray telescope',.34,3.6,[x,2,0])
const ep=create('einstein-probe');ep.blanket([1.7,1.2,1.5],[0,0,0]);arrays(ep,2.4,1.4)
for(let i=0;i<12;i++){const x=(i%4-1.5)*.38,z=(Math.floor(i/4)-1)*.38;ep.box('Lobster-eye wide-field module',[.33,.28,.33],white,[x,.8,z]);ep.box('Lobster-eye entrance grid',[.27,.015,.27],dark,[x,.95,z])}
for(const x of [-.45,.45]) tube(ep,'Follow-up X-ray telescope',.18,.9,[x,1,-.65])
for (const [id,root] of models) await exportCraft(id,root)
