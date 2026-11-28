// Cassini after Huygens release (TT-09), shared by the Antrosphere GLB export and the teardown page. Metres;
// body-centred, +y HGA, +z optical pallet. Fixed HGA and pallets, deployed MAG/RPWS. Sources and approximation
// boundaries are in public/models/PLANETARY-SPACECRAFT-SOURCES.md and teardown/cassini-shared/FACTS.md.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { craft, metal, foil, white, dark } from '../spacecraft-parts.mjs'
const lath = (pts, seg = 64) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), seg)
export function buildCassiniOrbiter(ca) {
  ca.root.userData = { units: 'metres', origin: 'Geometric centre of main body (equipment stack -2.55 to +2.55 m)', up: '+y', remoteSensingSide: '+z', configuration: '2005-2017 after Huygens release; engine cover retracted', heightMetres: 6.8, hgaDiameterMetres: 4, magBoomLengthMetres: 11, rpwsElementLengthMetres: 10, illustration: 'Agency-reference exterior, not engineering CAD; small fittings and blanket layout approximated' }
  const amber = foil.clone(); amber.name = 'Cassini amber Kapton multilayer foil insulation'; amber.color.set(0xc08a2c)
  const gold = foil.clone(); gold.name = 'Cassini gold multilayer foil insulation'; gold.color.set(0xc7a24e)
  const black = foil.clone(); black.name = 'Cassini black multilayer foil insulation'; black.color.set(0x161719); black.metalness = .18; black.roughness = .78
  const seam = dark.clone(); seam.name = 'Cassini thermal blanket seam binding'; seam.color.set(0x4a3820)
  const dishWhite = white.clone(); dishWhite.name = 'Cassini HGA white painted dish'; dishWhite.color.set(0xf1eee3); dishWhite.roughness = .64; dishWhite.side = T.DoubleSide
  const carbon = dark.clone(); carbon.name = 'Cassini RTG black coating'; carbon.color.set(0x24272a); carbon.metalness = .28
  const baffle = dark.clone(); baffle.name = 'Cassini instrument black baffles'; baffle.side = T.DoubleSide
  const glass = new T.MeshStandardMaterial({ name: 'Cassini optical glass', color: 0x09141b, metalness: .65, roughness: .09 })
  const graphite = new T.MeshStandardMaterial({ name: 'Cassini MAG composite black coating', color: 0x3c3530, roughness: .72 })
  const V = a => new T.Vector3(...a), Y = new T.Vector3(0, 1, 0)
  const main = craft('Cassini_main_assembly'); main.root.name = 'Cassini_main_assembly'; ca.root.add(main.root)
  const assembly = (name, at, parent = main, axis = null) => {
    const c = craft(name); c.root.name = name; c.root.position.set(...at)
    if (axis) c.root.quaternion.setFromUnitVectors(Y, V(axis).normalize())
    parent.root.add(c.root); return c
  }
  const ring = (c, name, r, tube, y, mat = metal, segments = 48) => c.add(name, new T.TorusGeometry(r, tube, 6, segments).rotateX(Math.PI / 2), mat, [0, y, 0])
  const tube = (c, name, a, b, radius, mat = metal, sides = 8) => {
    const d = V(b).sub(V(a)), mesh = c.add(name, new T.CylinderGeometry(radius, radius, d.length(), sides), mat, V(a).add(V(b)).multiplyScalar(.5).toArray())
    mesh.quaternion.setFromUnitVectors(Y, d.normalize()); return mesh
  }
  // Batch small fasteners without flattening independently labelable instrument assemblies.
  const bolts = [], clamps = []
  const bolt = (at, axis = [0, 1, 0], r = .012) => bolts.push(new T.CylinderGeometry(r, r, .018, 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, V(axis).normalize())).translate(...at))
  const blanket = (c, name, r, low, high, sectors = 24, rows = 4) => {
    for (let j = 0; j < rows; j++) for (let i = 0; i < sectors; i++) {
      const start = i * Math.PI * 2 / sectors, dh = (high - low) / rows, h = dh - .013
      const g = new T.CylinderGeometry(r, r, h, 4, 4, true, start + .003, Math.PI * 2 / sectors - .006)
      // A few mm of deterministic fold relief; smooth normals, real metre UV density.
      const p = g.attributes.position
      for (let k = 0; k < p.count; k++) {
        const a = Math.atan2(p.getX(k), p.getZ(k)), fold = .003 * Math.sin(a * 31 + p.getY(k) * 27 + j * 2) * Math.sin(Math.PI * (p.getY(k) / h + .5))
        p.setX(k, p.getX(k) + Math.sin(a) * fold); p.setZ(k, p.getZ(k) + Math.cos(a) * fold)
      }
      g.computeVertexNormals()
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * (r * 2 * Math.PI / sectors) * 2.2, uv.getY(k) * h * 2.2)
      c.add(name + ' panel ' + (j * sectors + i + 1), g, (i + j * 3) % 11 === 0 ? black : (i + j) % 3 === 0 ? gold : amber, [0, low + (j + .5) * dh, 0])
    }
    for (let j = 0; j <= rows; j++) ring(c, name + ' circumferential seam', r + .002, .007, low + j * (high - low) / rows, seam)
    for (let i = 0; i < sectors; i++) {
      const a = i * Math.PI * 2 / sectors, x = Math.sin(a) * r, z = Math.cos(a) * r
      tube(c, name + ' longitudinal seam', [x, low, z], [x, high, z], .006, seam, 6)
      for (let j = 0; j <= rows; j++) c.add(name + ' blanket tie', new T.SphereGeometry(.013, 6, 4), metal, [x, low + j * (high - low) / rows, z])
    }
  }
  const body = assembly('Cassini_main_body', [0, 0, 0])
  body.root.userData = { heightMetres: 5.1, centre: [0, 0, 0] }
  // Two stacked tanks inside the four-metre propulsion module, beneath its blankets. Each holds 84,670 in3 = 1.39 m3
  // (Henry 2002, Table 12): a 1.2 m cylinder with hemispherical ends, 1.64 m long, is 1.40 m3. NTO over MMH is not
  // confirmed by a text source (teardown/cassini-shared/FACTS.md 1b).
  for (const [y, label] of [[-.25 - .95, 'MMH fuel'], [-.25 + .95, 'NTO oxidizer']]) {
    body.add('Cassini internal ' + label + ' tank', new T.CapsuleGeometry(.6, .44, 12, 32), metal, [0, y, 0])
    ring(body, 'Internal tank equatorial weld', .602, .008, y)
  }
  body.add('Propulsion module cylindrical backing', new T.CylinderGeometry(.923, .923, 4, 48), black, [0, -.25, 0])
  blanket(body, 'Propulsion MLI', .94, -2.25, 1.75)
  for (const y of [-2.25, 1.75]) body.add('Propulsion module end deck', new T.CylinderGeometry(.96, .96, .055, 48), metal, [0, y, 0])
  body.add('Upper equipment module', new T.CylinderGeometry(1.03, .96, .2, 12), black, [0, 1.85, 0])
  body.add('Twelve bay electronics bus core', new T.CylinderGeometry(1.06, 1.06, .6, 12), black, [0, 2.25, 0])
  // Twelve individually framed equipment bays, alternating blanket covers and thermal louvers.
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) * Math.PI / 6, radial = 1.026, bay = assembly('Electronics_bay_' + (i + 1), [Math.sin(a) * radial, 2.25, Math.cos(a) * radial], body)
    bay.root.rotation.y = a
    bay.box('Bus bay MLI cover', [.52, .56, .045], [1, 4, 8, 10].includes(i) ? black : amber, [0, 0, 0])
    for (const x of [-.257, .257]) bay.box('Electronics bay edge frame', [.014, .6, .05], metal, [x, 0, 0])
    if ([0, 2, 5, 7, 9].includes(i)) {
      bay.box('Thermal louver black cavity', [.43, .45, .018], baffle, [0, 0, .031])
      for (let j = 0; j < 8; j++) bay.box('Reflective thermal louver blade', [.42, .018, .055], metal, [0, -.196 + j * .056, .055]).rotation.x = -.32
    }
    for (const dx of [-.23, .23]) for (const dy of [-.255, .255]) bolt([Math.sin(a) * (radial + .035) + Math.cos(a) * dx, 2.25 + dy, Math.cos(a) * (radial + .035) - Math.sin(a) * dx], [Math.sin(a), 0, Math.cos(a)])
  }
  for (const y of [1.95, 2.55]) ring(body, 'Electronics bus deck flange', 1.025, .018, y)
  body.add('Lower equipment module', new T.CylinderGeometry(1.04, 1.04, .3, 12), black, [0, -2.4, 0])
  for (const y of [-2.55, -2.25]) ring(body, 'Lower equipment deck flange', 1.01, .018, y)
  for (let i = 0; i < 12; i++) {
    const a = (i + .5) * Math.PI / 6, p = body.box('Lower equipment MLI panel', [.51, .25, .035], i % 3 ? amber : black, [Math.sin(a) * 1.006, -2.4, Math.cos(a) * 1.006]); p.rotation.y = a
  }
  // Longitudinal harness trunks, branching into the equipment bays and pallet connectors.
  for (const a of [.6, 2.7, 4.0, 5.4]) for (let k = 0; k < 3; k++) {
    const r = .96 + k * .011, x = Math.sin(a) * r, z = Math.cos(a) * r
    tube(body, 'Propulsion harness bundle', [x, -2.27, z], [x, 1.88, z], .009, k === 1 ? black : gold)
    for (const y of [-1.8, -.9, 0, .9, 1.6]) clamps.push(new T.BoxGeometry(.06, .023, .025).rotateY(a).translate(x, y, z))
  }
  // Fixed Cassegrain HGA: shallow white paraboloid, back ribs, central RF feed, tripod and LGA1.
  const hga = assembly('Cassini_HGA_Cassegrain', [0, 2.58, 0])
  hga.root.userData = { diameterMetres: 4, fixed: true, alsoUsedBy: ['RADAR', 'RSS'] }
  hga.add('HGA fixed support pedestal', new T.CylinderGeometry(.28, .34, .14, 32), metal, [0, -.05, 0])
  const profile = Array.from({ length: 27 }, (_, i) => { const r = 2 * i / 26; return [r, .125 * r * r] })
  hga.add('HGA 4m white parabolic reflector', lath(profile, 96), dishWhite)
  ring(hga, 'HGA white outer rim', 1.986, .014, .5, dishWhite, 96)
  ring(hga, 'HGA rear stiffener ring', 1.24, .018, .165, metal, 72)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    const curve = new T.CatmullRomCurve3([.22, .65, 1.24, 1.98].map(r => new T.Vector3(Math.sin(a) * r, .125 * r * r - .025, Math.cos(a) * r)))
    hga.add('HGA curved back rib', new T.TubeGeometry(curve, 12, .016, 6, false), metal)
    bolt([Math.sin(a) * 1.974, 3.075, Math.cos(a) * 1.974])
  }
  hga.add('HGA central multiband feed', new T.CylinderGeometry(.1, .14, .12, 32), metal, [0, .045, 0])
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6
    tube(hga, 'HGA Cassegrain subreflector support strut', [Math.sin(a) * 1.72, .37, Math.cos(a) * 1.72], [Math.sin(a) * .145, .64, Math.cos(a) * .145], .018, dishWhite)
  }
  hga.add('HGA Cassegrain subreflector', lath([[0, .565], [.13, .59], [.19, .64], [.19, .661], [0, .68]], 48), dishWhite)
  hga.add('LGA1 on subreflector', lath([[0, .66], [.045, .66], [.045, .73], [.025, .79], [0, .82]], 32), dishWhite)
  // Remote sensing pallet on +z, with optical axes +x. Mission-plan +X maps to our +z;
  // mission-plan -Z maps to our +y, and instrument -Y maps to our +x. No scan platform.
  const rsp = assembly('Cassini_remote_sensing_pallet', [0, .65, .75])
  rsp.root.userData = { side: '+z', opticalBoresight: '+x', fixed: true }
  rsp.box('Remote sensing pallet structural deck', [1.8, .10, .98], metal, [0, -.38, .48])
  for (const x of [-.78, .78]) rsp.box('Remote sensing pallet vertical frame', [.045, 1.10, .08], metal, [x, .12, .20])
  for (const y of [-.16, .26, .62]) rsp.box('Remote sensing pallet instrument mounting rail', [1.60, .04, .10], metal, [0, y, .20])
  for (const x of [-.7, .7]) {
    tube(rsp, 'Remote pallet diagonal support', [x * .7, -.85, -.3], [x, -.38, .85], .035)
    rsp.box('Remote pallet connector block', [.2, .12, .16], gold, [x, -.28, .18])
  }
  const optical = (name, at) => {
    const c = assembly(name, at, rsp); c.root.rotation.y = Math.PI / 2; c.root.userData = { boresight: '+x' }
    rsp.box('Optical instrument mounting crossrail', [1.6, .035, .08], metal, [0, at[1], .20])
    tube(rsp, 'Optical instrument mounting standoff', [at[0], at[1], .20], at, .035)
    return c
  }
  const nac = optical('Cassini_ISS_NAC', [0, .03, .71])
  nac.camera('ISS narrow angle camera', [0, 0, 0], .40, .45, .72, .15)
  const wac = optical('Cassini_ISS_WAC', [0, -.02, .29])
  wac.camera('ISS wide angle camera', [0, 0, 0], .32, .35, .44, .105)
  const vims = optical('Cassini_VIMS', [0, -.40, .60])
  vims.box('VIMS dual channel instrument housing', [.56, .43, .43], black, [0, 0, 0])
  for (const [x, r] of [[-.14, .10], [.14, .065]]) {
    vims.add('VIMS telescope sunshade', new T.CylinderGeometry(r, r * 1.12, .28, 32, 1, true), baffle, [x, .06, .34]).rotation.x = Math.PI / 2
    vims.add('VIMS recessed objective', new T.CircleGeometry(r * .88, 32), glass, [x, .06, .22])
  }
  const cirs = optical('Cassini_CIRS', [0, .66, .65])
  cirs.box('CIRS spectrometer insulated body', [.64, .53, .55], gold, [0, 0, 0])
  cirs.add('CIRS telescope black sunshade', new T.CylinderGeometry(.23, .25, .34, 48, 1, true), baffle, [0, .02, .44]).rotation.x = Math.PI / 2
  cirs.add('CIRS recessed telescope mirror', new T.CircleGeometry(.213, 40), glass, [0, .02, .28])
  const uvis = optical('Cassini_UVIS', [0, .27, .22])
  uvis.box('UVIS spectrograph housing', [.55, .24, .53], gold, [0, 0, 0])
  for (const x of [-.145, .145]) {
    uvis.box('UVIS rectangular sunshade', [.14, .17, .23], baffle, [x, .02, .38])
    uvis.box('UVIS entrance slit', [.05, .11, .008], glass, [x, .02, .498])
  }
  for (const x of [-.78, .78]) tube(rsp, 'Remote sensing pallet harness', [x, -.29, -.12], [x, -.23, .68], .018, black)
  // Side pallet with CAPS, MIMI sensors and a separately named INMS for film labels.
  const fp = assembly('Cassini_fields_and_particles_pallet', [-.91, -.05, .05])
  fp.box('Fields and particles pallet deck', [.65, .09, 1.14], metal, [-.30, -.27, 0])
  for (const z of [-.42, .42]) tube(fp, 'Fields pallet diagonal support', [.12, -.65, z], [-.5, -.27, z], .03)
  fp.add('CAPS actuator turntable', new T.CylinderGeometry(.22, .22, .13, 32), metal, [-.37, -.17, -.20])
  fp.box('CAPS plasma spectrometer body', [.43, .36, .44], black, [-.37, .05, -.20])
  for (const [y, z] of [[.16, -.34], [.16, -.08], [-.03, -.2]]) {
    fp.add('CAPS sensor aperture rim', new T.CylinderGeometry(.075, .09, .13, 24), metal, [-.64, y, z]).rotation.z = Math.PI / 2
    fp.add('CAPS sensor dark aperture', new T.CircleGeometry(.064, 24).rotateY(-Math.PI / 2), baffle, [-.71, y, z])
  }
  const inms = assembly('Cassini_INMS', [-.43, .11, .40], fp)
  inms.root.userData = { instrument: 'Ion and Neutral Mass Spectrometer', labelAnchorLocal: [0, .06, .31] }
  inms.box('INMS insulated electronics body', [.31, .34, .30], gold, [0, 0, 0])
  inms.add('INMS cylindrical inlet', new T.CylinderGeometry(.066, .077, .22, 32), metal, [0, .06, .25]).rotation.x = Math.PI / 2
  inms.add('INMS inlet aperture', new T.CircleGeometry(.052, 32), baffle, [0, .06, .363])
  inms.add('INMS inlet mounting flange', new T.TorusGeometry(.077, .009, 6, 32), metal, [0, .06, .16])
  for (const x of [-.11, .11]) inms.box('INMS support foot', [.05, .08, .35], metal, [x, -.19, 0])
  inms.box('INMS pallet mounting pedestal', [.26, .16, .27], metal, [0, -.28, 0])
  fp.box('MIMI LEMMS sensor body', [.29, .3, .4], black, [-.30, .10, -.65])
  fp.add('MIMI LEMMS telescope', new T.CylinderGeometry(.11, .12, .26, 32), gold, [-.49, .1, -.68]).rotation.z = Math.PI / 2
  fp.add('MIMI LEMMS dark aperture', new T.CircleGeometry(.085, 24).rotateY(-Math.PI / 2), baffle, [-.625, .1, -.68])
  main.box('MIMI INCA insulated head', [.4, .36, .3], black, [-.53, -.75, -.96])
  main.box('MIMI INCA aperture', [.27, .20, .02], baffle, [-.53, -.75, -1.12])
  main.box('MIMI CHEMS head', [.31, .3, .35], gold, [.75, -.45, -.62])
  // CDA: articulated drum on a turntable, open recessed aperture with impact target and charge grids.
  const cda = assembly('Cassini_CDA', [1.05, -.05, .12])
  cda.root.userData = { instrument: 'Cosmic Dust Analyzer', diameterMetres: .8, labelAnchorLocal: [.48, .15, 0], pose: 'Representative articulated orientation' }
  cda.box('CDA spacecraft mounting bracket', [.30, .35, .46], metal, [0, -.2, 0])
  cda.add('CDA articulation turntable', new T.CylinderGeometry(.24, .24, .16, 40), metal, [.20, -.09, 0])
  const drum = assembly('CDA_sensor_drum', [.33, .16, 0], cda, [1, .22, .32])
  drum.add('CDA 0.8m drum blanket', new T.CylinderGeometry(.4, .4, .42, 64, 1, true), gold)
  drum.add('CDA rear electronics cap', new T.CylinderGeometry(.39, .35, .05, 48), black, [0, -.21, 0])
  ring(drum, 'CDA aperture rim', .387, .013, .21, metal, 64)
  drum.add('CDA aperture inner wall', new T.CylinderGeometry(.365, .29, .25, 48, 1, true), baffle, [0, .072, 0])
  drum.add('CDA recessed impact target', new T.CylinderGeometry(.287, .287, .014, 48), carbon, [0, -.05, 0])
  drum.add('CDA central chemical analyzer target', new T.CylinderGeometry(.11, .11, .015, 32), metal, [0, -.039, 0])
  for (let i = -4; i <= 4; i++) {
    const s = i * .072, d = Math.sqrt(.36 ** 2 - s ** 2)
    tube(drum, 'CDA charge detection grid', [-d, .19, s], [d, .19, s], .002, metal, 4)
    tube(drum, 'CDA charge detection grid', [s, .195, -d], [s, .195, d], .002, metal, 4)
  }
  // Retained side probe-support adapter: open triangle, umbilical and three release sockets. Huygens is absent.
  const pse = assembly('Cassini_Huygens_support_empty', [.20, -.85, -.93])
  const pads = [[-.62, -.60, -.36], [.62, -.60, -.36], [0, .64, -.36]]
  for (let i = 0; i < 3; i++) {
    const p = pads[i]; tube(pse, 'Huygens empty adapter triangular beam', p, pads[(i + 1) % 3], .035)
    tube(pse, 'Huygens support standoff', [p[0] * .65, p[1] * .65, .13], p, .035)
    pse.add('Huygens released separation socket', new T.CylinderGeometry(.075, .075, .08, 24), metal, p).rotation.x = Math.PI / 2
  }
  pse.box('Probe support equipment avionics', [.30, .28, .18], gold, [.39, -.15, -.12])
  tube(pse, 'Released Huygens umbilical harness', [.39, -.15, -.15], [.15, -.30, -.34], .025, black)
  // Three longitudinal eight-fin GPHS RTGs supported by lower-deck bipods; no solar arrays.
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 6, x = Math.sin(a), z = Math.cos(a), r = 1.65
    const rtg = assembly('Cassini_RTG_' + (i + 1), [x * r, -2.28, z * r])
    rtg.root.userData = { generator: 'GPHS RTG', coreDiameterMetres: .252, finEnvelopeDiameterMetres: .422, lengthMetres: 1.14, finCount: 8 }
    rtg.add('GPHS RTG black cylindrical housing', new T.CylinderGeometry(.126, .126, 1.1, 40), carbon)
    for (let j = 0; j < 8; j++) {
      const b = j * Math.PI / 4, fin = rtg.box('GPHS RTG longitudinal radiator fin', [.012, 1.02, .086], carbon, [Math.sin(b) * .168, 0, Math.cos(b) * .168]); fin.rotation.y = b
    }
    for (const y of [-.54, -.42, .42, .54]) ring(rtg, 'RTG end collar', .13, .009, y, carbon, 40)
    for (const y of [-.55, .55]) rtg.add('RTG end boss', new T.CylinderGeometry(.08, .08, .04, 24), metal, [0, y, 0])
    for (const side of [-1, 1]) {
      const tangent = [Math.cos(a) * side * .30, 0, -Math.sin(a) * side * .30]
      tube(main, 'RTG lower deck bipod', [x * .85 + tangent[0], -2.4, z * .85 + tangent[2]], [x * r, -2.22, z * r], .035)
      tube(main, 'RTG upper support brace', [x * .9 + tangent[0], -1.95, z * .9 + tangent[2]], [x * r, -2.45, z * r], .026)
    }
    tube(main, 'RTG power harness', [x * 1.01, -2.4, z * 1.01], [x * r, -2.53, z * r], .022, black)
  }
  // Main propulsion: separate prime/backup engines, gimbals, feed lines and exposed bell interiors.
  const engines = assembly('Cassini_twin_main_engines', [0, 0, 0])
  engines.box('Twin engine support crossbeam', [1.28, .12, .38], metal, [0, -2.59, 0])
  for (const [x, name] of [[-.39, 'prime'], [.39, 'backup']]) {
    engines.engine('Cassini 445N ' + name + ' main engine nozzle', [x, -3.10, 0], .235, .60)
    engines.add('Main engine gimbal bearing', new T.SphereGeometry(.11, 24, 16), metal, [x, -2.60, 0])
    for (const z of [-.14, .14]) tube(engines, 'Main engine propellant feed line', [x * 1.8, -2.28, z * 2], [x, -2.68, z], .018, gold)
  }
  // Retracted flexible cover stays off the engine exits, with its rails and folding canopy visible aft.
  const cover = assembly('Cassini_engine_cover_retracted', [0, -2.72, -.52])
  cover.box('Engine cover retraction crossbar', [1.35, .06, .08], metal, [0, 0, 0])
  for (const x of [-.64, .64]) tube(cover, 'Engine cover retracting rail', [x, .19, .19], [x, -.24, -.13], .021)
  for (let i = 0; i < 6; i++) cover.box('Retracted engine canopy folded MLI', [1.29, .025, .10], i % 2 ? black : amber, [0, -.035 - i * .033, -.025 + i * .012]).rotation.x = -.38
  // Four four-nozzle RCS clusters (16 thrusters), supported at lower equipment module corners.
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, x = Math.sin(a), z = Math.cos(a), at = [x * 1.12, -2.28, z * 1.12]
    const rcs = assembly('Cassini_RCS_cluster_' + (i + 1), at)
    tube(main, 'RCS cluster support', [x * .92, -2.27, z * .92], at, .045)
    rcs.box('RCS thruster mounting block', [.16, .13, .16], gold, [0, 0, 0])
    // Thrust only along mission +-Y and -Z (Henry 2002; PDS): exhausts aft (model -y) and sideways along model +-x,
    // a prime and a backup nozzle for each direction.
    const side = Math.sign(x)
    for (const [j, dir, off] of [[0, [0, -1, 0], [-.04, 0, 0]], [1, [0, -1, 0], [.04, 0, 0]], [2, [side, 0, 0], [0, 0, -.04]], [3, [side, 0, 0], [0, 0, .04]]]) rcs.jet('Cassini RCS hydrazine nozzle ' + (j + 1), V(dir).multiplyScalar(.08).add(V(off)).toArray(), dir, .036, .10)
  }
  // Aft low-gain antenna, star trackers, reaction wheels and sun sensors.
  tube(main, 'LGA2 support mast', [.70, -2.4, -.65], [.84, -2.88, -.76], .016)
  main.add('LGA2 antenna', new T.ConeGeometry(.065, .14, 24), dishWhite, [.84, -2.93, -.76]).rotation.x = Math.PI
  for (const x of [-.48, .48]) {
    main.box('Stellar reference unit housing', [.25, .23, .29], black, [x, 1.55, -.86])
    main.add('Star tracker open baffle', new T.CylinderGeometry(.075, .10, .19, 24, 1, true), baffle, [x, 1.55, -1.08]).rotation.x = Math.PI / 2
    main.add('Star tracker recessed lens', new T.CircleGeometry(.065, 24).rotateY(Math.PI), glass, [x, 1.55, -1.0])
  }
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, x = Math.sin(a), z = Math.cos(a)
    main.add('Reaction wheel housing', new T.CylinderGeometry(.17, .17, .13, 28), metal, [x * .92, -1.8, z * .92]).quaternion.setFromUnitVectors(Y, V([x, 0, z]))
    main.box('Sun sensor mounting block', [.14, .12, .10], gold, [x * 1.02, 1.75, z * 1.02]).rotation.y = a
    main.box('Sun sensor black window', [.09, .06, .012], glass, [x * 1.08, 1.75, z * 1.08]).rotation.y = a
  }
  main.add('Small harness clamps', mergeGeometries(clamps), metal); clamps.forEach(g => g.dispose())
  main.add('Cassini attachment bolts', mergeGeometries(bolts), metal); bolts.forEach(g => g.dispose())
  // Triangular non-metallic Astromast: 44 braced bays, three longerons, mid-boom FGM and tip V/SHM.
  // The canister sits on the electronics bus (Henry 2002), not on the propulsion module.
  tube(main, 'MAG canister mounting bracket', [-1.0, 2.25, 0], [-1.16, 2.25, 0], .06)
  const mag = assembly('Cassini_MAG_11m_boom', [-1.32, 2.25, 0], ca, [-1, 0, 0])
  mag.root.userData = { deployedLengthMetres: 11, sensorStationsMetres: [5.5, 11] }
  mag.add('MAG deployment canister', new T.CylinderGeometry(.19, .19, .34, 32), black, [0, .05, 0])
  const lattice = [], radius = .10, n = 44, step = 11 / n
  const point = (j, y) => [Math.sin(j * Math.PI * 2 / 3) * radius, y, Math.cos(j * Math.PI * 2 / 3) * radius]
  const beam = (a, b, r) => { const d = V(b).sub(V(a)); lattice.push(new T.CylinderGeometry(r, r, d.length(), 5).applyQuaternion(new T.Quaternion().setFromUnitVectors(Y, d.normalize())).translate(...V(a).add(V(b)).multiplyScalar(.5).toArray())) }
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    beam(point(j, i * step), point(j, (i + 1) * step), .006)
    beam(point(j, i * step), point((j + 1) % 3, i * step), .004)
    beam(point(j, i * step), point((j + 1) % 3, (i + 1) * step), .0035)
  }
  mag.add('MAG triangular Astromast lattice', mergeGeometries(lattice), graphite); lattice.forEach(g => g.dispose())
  for (const [station, label] of [[5.5, 'FGM_mid_boom_sensor'], [11, 'VSHM_tip_sensor']]) {
    mag.box('MAG ' + label + ' bracket', [.27, .055, .20], metal, [0, station - .04, 0])
    mag.box('MAG ' + label, [.19, .15, .16], black, [0, station + .035, 0])
  }
  tube(mag, 'MAG sensor harness', [.04, 0, -.055], [.04, 11, -.055], .004, gold, 6)
  // RPWS triad on an aft bracket 1.1 m below MAG. 28.6 mm diameter elements, exact ten-metre centre lines.
  const rpws = assembly('Cassini_RPWS_antenna_bracket', [-1.01, .54, 0], ca)
  rpws.root.rotation.y = Math.PI / 2
  rpws.box('RPWS boom deployment mounting', [.42, .28, .27], black, [0, 0, 0])
  tube(main, 'RPWS bracket support', [-.9, .54, 0], [-1.10, .54, 0], .055)
  // Viewer axes differ from SPICE: a representative deployed triad, not SPICE pointing data.
  const dirs = [[.8660254, .30, -.40], [-.8660254, .30, -.40], [0, -.8, -.6]]
  for (let i = 0; i < 3; i++) {
    const dir = V(dirs[i]).normalize(), start = dir.clone().multiplyScalar(.12), end = start.clone().addScaledVector(dir, 10)
    const element = tube(rpws, 'RPWS 10m electric antenna ' + (i + 1), start.toArray(), end.toArray(), .0143, metal, 8)
    element.userData = { lengthMetres: 10, diameterMetres: .0286, element: ['Eu', 'Ev', 'Ew'][i] }
    tube(rpws, 'RPWS antenna root insulator', [0, 0, 0], start.clone().addScaledVector(dir, .09).toArray(), .035, dishWhite)
  }
  // RPWS Langmuir probe and magnetic/search-coil heads are distinct from its long electric antennas.
  tube(main, 'RPWS Langmuir probe stalk', [.65, 1.35, -.65], [1.2, 1.4, -1.12], .012)
  main.add('RPWS Langmuir probe sphere', new T.SphereGeometry(.025, 16, 12), metal, [1.2, 1.4, -1.12])
  main.box('RPWS search coil sensor', [.16, .14, .22], black, [.78, 1.16, -.61])
  return ca
}
