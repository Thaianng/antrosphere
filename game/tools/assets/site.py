"""The launch site: pad table, tower bay, arm, tank farm, masts, buildings -> game/public/models/site.glb. Imaginary site, real proportions.
Nodes: table (scaled to the rocket), bay (3 m, stacked by the game), cap, arm (4 m, hinge at x = 0), static."""
import os, sys; sys.path.insert(0, os.path.dirname(__file__))
from bl import *
clean(); T = os.path.join(SRC, 'paint')
def tint(m, c):
    """multiply the colour map by a tint (exported as baseColorFactor)"""
    t = m.node_tree; p = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); s = p.inputs['Base Color'].links[0].from_socket; x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; t.links.new(s, x.inputs[6]); x.inputs[7].default_value = (*c, 1); t.links.new(x.outputs[2], p.inputs['Base Color']); return m
P = lambda n, c, metal=0: tint(mat(n, tex=T, metal=metal), c)
CL = os.path.join(SRC, 'clean'); tow = P('tower', (1, 1, 1)); gry = tint(mat('steel', tex=CL, metal=.3), (.5, .53, .56)); drk = P('dark', (.13, .14, .155), .2); yel = P('yellow', (.80, .40, .025)); wht = tint(mat('white', tex=CL), (.8, .8, .78)); red = P('red', (.62, .07, .035)); con = tint(mat('concrete', tex='concrete_wall_008'), (.8, .84, .95)); cfl = tint(mat('slab', tex='concrete_pavement_02'), (.92, .9, .86)); grt = mat('grate', tex='metal_grate_rusty', metal=.3); sht = tint(mat('sheet', tex=os.path.join(SRC, 'sheet')), (.62, .72, .8)); ctr = mat('container', tex='container_side'); ss = mat('stainless', (.72, .74, .76), .28, 1); rub = mat('rubber', (.018, .018, .02), .55); blk = mat('void', (.008, .008, .009), .9); lamp = mat('lamp', (1, .97, .88), .3, emit=(1, .93, .78, 6)); gls = mat('glass', (.03, .05, .06), .06, .4); bra = mat('brass', (.6, .42, .16), .35, 1); sco = tint(mat('scorched', tex='corrugated_iron_03', metal=.3), (.4, .36, .33))
tiles = dict(concrete=3, slab=4, grate=.8, sheet=3, container=2.6, scorched=3, tower=1.7, steel=1.7, dark=1.7, yellow=1.7, white=2.5, red=1.7)
S2 = math.sqrt(.5)
# --- launch table: box-girder ring, four braced legs, hold-down clamps, deluge ring, steel flame wedge ---
t = Node('table'); H0 = 2.4; ring = [(2.02, -.1), (2.02, -.62), (2.12, -.7), (3.02, -.7), (3.12, -.62), (3.12, -.1), (3.02, -.04), (2.12, -.04), (2.02, -.1)]
t.lathe(gry, (0, H0 - .12, 0), ring, 40, smooth=False); t.lathe(drk, (0, H0 - .12, 0), [(2.0, -.02), (2.0, -.72), (1.93, -.72), (1.93, -.02), (2.0, -.02)], 40, smooth=False)
for k in range(20): a = k * math.pi / 10 + .08; c, s = math.cos(a), math.sin(a); t.box(gry, (c * 3.14, H0 - .49, s * 3.14), (.12, .5, .03), -a)
for k in range(4):
    a = math.pi / 4 + k * math.pi / 2; c, s = math.cos(a), math.sin(a); n = (-s, 0, c)
    for q in (-.42, .42):
        t.H(gry, (c * 2.6 + n[0] * q, H0 - .8, s * 2.6 + n[2] * q), (c * 3.05 + n[0] * q * 1.5, .3, s * 3.05 + n[2] * q * 1.5), .26, .26, .03); t.L(gry, (c * 2.62 + n[0] * q, H0 - .9, s * 2.62 + n[2] * q), (c * 3.0 - n[0] * q * 1.4, .42, s * 3.0 - n[2] * q * 1.4), .1, .014)
    t.box(con, (c * 3.05, .13, s * 3.05), (1.9, .34, 1.3), -a + math.pi / 2, .04); t.box(gry, (c * 3.05, .32, s * 3.05), (1.6, .05, .8), -a + math.pi / 2)
    for q in (-.7, -.25, .25, .7): t.cyl(drk, (c * 3.05 + n[0] * q + c * .3, .33, s * 3.05 + n[2] * q + s * .3), (c * 3.05 + n[0] * q + c * .3, .42, s * 3.05 + n[2] * q + s * .3), .035, n=6, smooth=False)
    # hold-down clamp between the legs: pedestal, jaw, actuator
    a2 = k * math.pi / 2; c, s = math.cos(a2), math.sin(a2); R = lambda r, y, w=0: (c * r - s * w, y, s * r + c * w)
    t.box(yel, R(2.62, H0 + .12), (.62, .46, .5), -a2, .02); t.box(yel, R(2.3, H0 + .42), (.62, .2, .34), -a2, .03); t.box(drk, R(2.02, H0 + .33), (.16, .2, .4), -a2, .02); t.cyl(ss, R(2.95, H0 + .05), R(2.5, H0 + .42), .05); t.cyl(gry, R(3.1, H0 - .06), R(2.82, H0 + .17), .085); t.pipe(rub, [R(3.0, H0 - .02, .16), R(3.3, H0 - .1, .2), R(3.3, .5, .3), R(3.6, .1, .4)], .028, 8)
t.lathe(ss, (0, H0 - .95, 0), [(3.3 + .07 * math.cos(i * math.pi / 4), .07 * math.sin(i * math.pi / 4)) for i in range(9)], 40)
for k in range(12): a = k * math.pi / 6 + .26; c, s = math.cos(a), math.sin(a); t.cyl(ss, (c * 3.28, H0 - .93, s * 3.28), (c * 2.85, H0 - 1.08, s * 2.85), .035, .055, n=8)
w = 1.7; pr = []
for i in range(9): u = i / 8; pr.append((1.9 * u ** 1.55 + .04, 1.35 * (1 - u) ** 1.7 + .03))
for sg in (-1, 1):
    v = [(sg * x, y, z) for x, y in pr for z in (-w, w)]; t.raw(sco, [B(*q) for q in v], [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(8)], True)
for z in (-w, w): v = [(x, y, z) for x, y in pr[::-1]] + [(-x, y, z) for x, y in pr]; t.raw(drk, [B(*q) for q in [(-1.94, 0, z)] + [(-x, y, z) for x, y in pr[::-1]] + [(x, y, z) for x, y in pr] + [(1.94, 0, z)]], [list(range(20))])
t.build(tiles)
# --- one 3 m bay of the service tower (4 m square) ---
b = Node('bay'); w = 2.0; h = 3.0; co = [(-w, -w), (w, -w), (w, w), (-w, w)]
for i, (x, z) in enumerate(co):
    x2, z2 = co[(i + 1) % 4]; b.H(tow, (x, 0, z), (x, h, z), .24, .24, .026, up=(1, 0, 0)); b.H(tow, (x, h - .12, z), (x2, h - .12, z2), .14, .22, .018); b.box(tow, (x, h - .14, z), (.4, .34, .4), 0, .01)
    if i != 1:   # the side facing the rocket stays open for the arm
        for p, q in (((x, .1, z), (x2, h - .25, z2)), ((x2, .1, z2), (x, h - .25, z))): b.L(tow, p, q, .1, .014)
        cx, cz = (x + x2) / 2, (z + z2) / 2; b.box(tow, (cx, h / 2 - .08, cz), (.42 if z == z2 else .03, .42, .42 if x == x2 else .03))
for z in (-1.2, -.4, .4, 1.2): b.C(gry, (-w, h - .13, z), (w, h - .13, z), .1, .1, .012)
b.box(grt, (.55, h, 0), (2.9, .035, 3.9)); b.box(grt, (-1.45, h, -1.5), (1.1, .035, .9)); b.box(grt, (-1.45, h, 1.55), (1.1, .035, .8))
b.rail(yel, [(-1.9, h, -1.92), (1.9, h, -1.92), (1.9, h, 1.92), (-1.9, h, 1.92)], post=1.27); b.rail(yel, [(-.88, h, -1.02), (-.88, h, 1.1)], post=1.06)
for i in range(14): y = .1 + i * (h - .1) / 14; z = -1.0 + i * 2.1 / 14; b.box(grt, (-1.42, y + .1, z), (.92, .03, .24))
for x in (-1.9, -.94): b.C(gry, (x, .02, -1.1), (x, h, 1.12), .2, .06, .012); b.cyl(yel, (x, 1.0, -1.05), (x, h + .98, 1.12), .02, n=6)
for q, r, m in ((-1.55, .085, wht), (-1.25, .06, ss), (-1.02, .06, ss), (-.82, .04, bra)): b.cyl(m, (w + .22, 0, q), (w + .22, h, q), r, n=12, cap=False); b.box(gry, (w + .14, h * .5, q), (.22, .05, r * 2.6)); b.lathe(m, (w + .22, 1.1, q), [(r, -.05), (r * 1.6, -.05), (r * 1.6, .05), (r, .05)], 12, smooth=False)
b.C(gry, (w + .2, 0, 1.2), (w + .2, h, 1.2), .5, .12, .012, up=(-1, 0, 0))
for q in range(5): b.cyl(rub, (w + .16, 0, 1.02 + q * .09), (w + .16, h, 1.02 + q * .09), .03, n=6, cap=False)
for q in range(4): b.box(gry, (w + .2, .4 + q * .75, 1.2), (.08, .04, .52))
b.box(drk, (1.7, h - .34, -1.7), (.18, .12, .5)); b.box(lamp, (1.7, h - .41, -1.7), (.13, .02, .44)); b.build(tiles)
c_ = Node('cap')
for i, (x, z) in enumerate(co): x2, z2 = co[(i + 1) % 4]; c_.H(tow, (x, 0, z), (x * .25, 4.2, z * .25), .16, .16, .02, up=(1, 0, 0)); c_.H(tow, (x * .6, 2.25, z * .6), (x2 * .6, 2.25, z2 * .6), .1, .12, .014)
c_.box(tow, (0, 4.25, 0), (1.3, .16, 1.3), 0, .02); c_.cyl(gry, (0, 4.3, 0), (0, 10.5, 0), .09, .03); c_.lathe(red, (0, 6.2, 0), [(0, -.16), (.15, -.12), (.17, 0), (.12, .13), (0, .17)], 16)
for z in (-.45, .45): c_.H(yel, (-2.6, 4.45, z), (6.2, 4.45, z), .12, .22, .018)
for i in range(9): x = -2.4 + i * 1.05; c_.L(yel, (x, 4.42, -.45), (min(6.2, x + 1.05), 4.42, .45), .06)
c_.box(gry, (5.1, 4.2, 0), (.8, .34, .9), 0, .03); c_.box(drk, (-2.2, 4.8, 0), (.9, .5, .9), 0, .03); c_.cyl(drk, (5.1, 4.1, 0), (5.1, 2.6, 0), .015, n=6); c_.box(yel, (5.1, 2.45, 0), (.2, .32, .12), 0, .02); c_.build(tiles)
# --- umbilical arm, hinge at x = 0, 4 m long ---
m_ = Node('arm')
for z in (-.55, .55):
    for y in (0, 1.15): m_.H(yel, (0, y, z), (4, y, z), .1, .12, .014)
    for i in range(5): x = i; m_.L(yel, (x, 0, z), (x, 1.15, z), .07, .01, up=(1, 0, 0))
    for i in range(4): m_.L(yel, (i, 0, z), (i + 1, 1.15, z), .06, .01)
for i in range(5): m_.L(yel, (i, 0, -.55), (i, 0, .55), .07, .01)
m_.box(grt, (2, .075, 0), (4, .03, 1.05)); m_.box(gry, (-.05, .57, 0), (.18, 1.6, 1.3), 0, .015); m_.cyl(gry, (-.12, -.35, 0), (-.12, 1.5, 0), .13); m_.box(drk, (3.95, .75, 0), (.16, .75, .95), 0, .03)
for q, r, mm in ((-.3, .06, ss), (0, .075, wht), (.3, .045, rub)): m_.pipe(mm, [(-.1, 1.4, q), (.5, 1.34, q), (1.5, .95, q), (2.6, .92, q), (3.5, 1.1, q), (3.9, .78, q)], r, 10, 5); m_.cyl(bra, (3.9, .78, q), (4.1, .78, q), r * 1.5, n=12)
m_.build(tiles)
# --- engine test stand: engine axis at y = 2 m along x, nozzle exit at x = 0.95 firing towards +x (the game adds the engine) ---
e = Node('stand'); e.box(con, (-1.2, .2, 0), (8.4, .5, 5.6), 0, .05); e.box(con, (-4.0, 2.4, 0), (1.1, 4.0, 4.4), 0, .06); e.box(gry, (-3.4, 2, 0), (.1, 1.9, 1.9), 0, .015); e.box(gry, (-2.55, 2, 0), (.12, 1.1, 1.1), 0, .015)
for y in (-.38, .38):
    for z in (-.38, .38): e.H(gry, (-3.4, 2 + y * 2, z * 2), (-2.6, 2 + y, z), .14, .14, .016); e.cyl(ss, (-2.55, 2 + y, z), (-2.2, 2 + y * .55, z * .55), .035, n=10)
for k in range(12): a = k * math.pi / 6; e.cyl(drk, (-3.34, 2 + .82 * math.cos(a), .82 * math.sin(a)), (-3.28, 2 + .82 * math.cos(a), .82 * math.sin(a)), .035, n=6, smooth=False)
for z in (-1.75, 1.75):
    for a, b2 in (((-3.4, .45, z), (-3.4, 4.1, z)), ((.4, .45, z), (.4, 4.1, z)), ((-1.5, .45, z), (-1.5, 4.1, z))): e.H(yel, a, b2, .2, .2, .022, up=(1, 0, 0))
    for y in (4.1, .58): e.H(yel, (-3.5, y, z), (.5, y, z), .16, .2, .02)
    e.L(yel, (-3.4, .6, z), (-1.5, 4, z), .09, .012); e.L(yel, (-1.5, .6, z), (.4, 4, z), .09, .012); e.L(yel, (.4, .6, z), (-1.5, 4, z), .09, .012)
for x in (-3.4, -1.5, .4): e.H(yel, (x, 4.1, -1.75), (x, 4.1, 1.75), .16, .2, .02)
e.box(grt, (-1.5, 4.22, 0), (4.1, .035, 3.7)); e.rail(yel, [(-3.5, 4.22, -1.82), (.5, 4.22, -1.82), (.5, 4.22, 1.82), (-3.5, 4.22, 1.82), (-3.5, 4.22, -1.82)], post=1.0)
for z, m in ((-.95, wht), (.95, ss)):
    r = .62; e.lathe(m, (-2.3, 4.75, z), [(0, -.3)] + [(r * math.sin(k * math.pi / 16), .32 - .62 * math.cos(k * math.pi / 16)) for k in range(1, 9)] + [(r, 2.2)] + [(r * math.cos(k * math.pi / 16), 2.2 + .5 * math.sin(k * math.pi / 16)) for k in range(1, 9)], 40)
    for h in (.45, 1.95): e.lathe(gry, (-2.3, 4.75 + h, z), [(r + .005, 0), (r + .035, 0), (r + .035, .09), (r + .005, .09)], 40, smooth=False)
    for k in range(4): a = k * math.pi / 2 + .785; e.cyl(gry, (-2.3 + .5 * math.cos(a), 4.22, z + .5 * math.sin(a)), (-2.3 + .56 * math.cos(a), 5.2, z + .56 * math.sin(a)), .035, n=8)
    e.pipe(m, [(-2.3, 4.6, z), (-2.3, 3.5, z), (-1.1, 3.5, z * .75), (-1.1, 2.75, z * .45), (-1.1, 2.5, z * .3)], .075, 14, 2.5, flange=.9); e.cyl(red, (-2.3, 3.9, z + .12), (-2.3, 3.9, z + .34), .11, n=14); e.pipe(gry, [(-2.3, 7.4, z), (-2.3, 7.9, z), (-2.75, 7.9, z)], .035, 8)
for q in range(4): e.pipe(rub, [(-3.3, 3.2, -.5 + q * .1), (-2.2, 3.35 - q * .05, -.6 + q * .1), (-1.6, 2.6, -.35 + q * .08), (-1.3, 2.35, -.3 + q * .08)], .02, 6)
for k in range(6): e.box(drk, (-.6 + .02 * k, 1.1, -1.2 + k * .48), (.22, .34, .3), 0, .02)
for i in range(11): y = .45 + i * .36; e.box(grt, (-4.9 + .0 * i, y, 2.6 - i * .3), (.8, .03, .26))
for x in (-5.3, -4.5): e.C(gry, (x, .2, 2.75), (x, 4.15, -.5), .2, .06, .012); e.cyl(yel, (x, 1.2, 2.75), (x, 5.15, -.5), .02, n=6)
v = []
for i in range(11): u = i / 10; v += [(5.2 + 2.4 * math.sin(u * 1.45), .2 + 3.6 * u ** 1.8, z) for z in (-2.3, 2.3)]
e.raw(sco, [B(*q) for q in v], [[2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2] for i in range(10)], True); e.raw(sco, [B(q[0] + .12, q[1], q[2]) for q in v], [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(10)], True)
for z in (-2.2, 0, 2.2): e.H(gry, (8.7, .05, z), (7.55, 3.3, z), .2, .2, .02); e.H(gry, (8.7, .1, z), (5.6, .1, z), .2, .2, .02)
e.build(tiles)
# --- everything that never moves ---
s = Node('static')
def lattice(x, z, h, w0, w1, m=gry, bay=3.0):
    n = int(h // bay); W = lambda y: (w0 + (w1 - w0) * y / h) / 2
    for i in range(n):
        y0, y1 = i * h / n, (i + 1) * h / n; a, c = W(y0), W(y1)
        for (p, q), (p2, q2) in zip(((-1, -1), (1, -1), (1, 1), (-1, 1)), ((1, -1), (1, 1), (-1, 1), (-1, -1))):
            s.L(m, (x + p * a, y0, z + q * a), (x + p * c, y1, z + q * c), .11, .016); s.L(m, (x + p * a, y0, z + q * a), (x + p2 * c, y1, z + q2 * c), .055, .008); s.L(m, (x + p * c, y1, z + q * c), (x + p2 * c, y1, z + q2 * c), .055, .008)
    s.box(con, (x, .15, z), (w0 + .9, .5, w0 + .9), 0, .04)
MA = [(-50, -24), (50, -30), (-56, 48)]
for x, z in MA: lattice(x, z, 46, 2.6, .7); s.cyl(wht, (x, 46, z), (x, 54, z), .12, .04, n=10)
# tank farm: liquid-oxygen sphere pair and a bank of insulated horizontal tanks inside a low bund
for i, x in enumerate((-38, -27)):
    z = -42; R = 3.7; y = 5.6; s.lathe(wht, (x, y, z), [(R * math.sin(k * math.pi / 32), -R * math.cos(k * math.pi / 32)) for k in range(33)], 64)
    for k in range(8):
        a = k * math.pi / 4 + .2; c, d = math.cos(a), math.sin(a); s.cyl(wht, (x + c * 3.45, 0, z + d * 3.45), (x + c * 3.45, y + .3, z + d * 3.45), .19, n=14); s.box(con, (x + c * 3.45, .12, z + d * 3.45), (.9, .4, .9), 0, .03); e = a + math.pi / 4; s.cyl(gry, (x + c * 3.45, .5, z + d * 3.45), (x + math.cos(e) * 3.45, y - 1, z + math.sin(e) * 3.45), .035, n=6); s.cyl(gry, (x + math.cos(e) * 3.45, .5, z + math.sin(e) * 3.45), (x + c * 3.45, y - 1, z + d * 3.45), .035, n=6)
    s.rail(yel, [(x + 1.1 * math.cos(k * math.pi / 5), y + R - .12, z + 1.1 * math.sin(k * math.pi / 5)) for k in range(11)], .95); s.cyl(gry, (x, y + R - .1, z), (x, y + R + .7, z), .22); s.pipe(ss, [(x, y - R, z), (x, 1.0, z), (x, 1.0, z + 6), (x, .9, z + 9)], .16, 14, flange=3)
    for k in range(26): u = k / 25; a = .9 + u * 2.6; e = -1.35 + u * 2.75; rr = R * math.cos(e) + .5; s.box(grt, (x + math.cos(a) * rr, y + R * math.sin(e) + .1, z + math.sin(a) * rr), (.85, .035, .3), -a)
    pts = [(x + math.cos(.9 + u * 2.6) * (R * math.cos(-1.35 + u * 2.75) + .9), y + R * math.sin(-1.35 + u * 2.75) + .12, z + math.sin(.9 + u * 2.6) * (R * math.cos(-1.35 + u * 2.75) + .9)) for u in [k / 12 for k in range(13)]]; s.rail(yel, pts, 1.0, post=1.6)
for i in range(4):
    x = -14 + i * 4.4; z = -43; r = 1.55; s.lathe(wht, (x, 2.5, z - 5), [(0, 0), (.6, .06), (1.1, .25), (1.42, .6), (r, 1.05), (r, 8.95), (1.42, 9.4), (1.1, 9.75), (.6, 9.94), (0, 10)], 48, axis=(0, 0, 1))
    for q in (-2.6, 2.6): s.box(con, (x, .7, z + q), (2.7, 1.4, .55), 0, .05); s.lathe(gry, (x, 2.5, z + q - .08), [(r + .015, 0), (r + .05, 0), (r + .05, .16), (r + .015, .16)], 48, axis=(0, 0, 1), smooth=False)
    s.pipe(ss, [(x, 1.0, z + 5.0), (x, .8, z + 6.2), (x + .9, .8, z + 6.2)], .07, 10); s.cyl(red, (x, 4.0, z - 2), (x, 4.5, z - 2), .12, n=10); s.cyl(gry, (x + .6, 4.0, z + 1), (x + .6, 4.9, z + 1), .05, n=8); s.box(drk, (x, 1.7, z + 5.1), (.7, .6, .25), 0, .02)
for a, b_ in (((-46, -50), (4.5, -50)), ((4.5, -50), (4.5, -35)), ((4.5, -35), (-46, -35)), ((-46, -35), (-46, -50))): s.box(con, ((a[0] + b_[0]) / 2, .35, (a[1] + b_[1]) / 2), (abs(a[0] - b_[0]) + .3, .8, abs(a[1] - b_[1]) + .3), 0, .03)
# insulated feed lines on a low rack to the pad
L1 = [(-27, .9, -33), (-27, .9, -20), (-11, .9, -20), (-11, .9, -3.2), (-8.6, .9, -3.2)]; off = 0
for r, m, d in ((.2, wht, 0), (.14, ss, .55), (.1, wht, .95), (.06, red, 1.25)): s.pipe(m, [(x - (d if i < 2 else -d * 0 if i == 2 else d), y, z - (0 if i == 0 else d)) for i, (x, y, z) in enumerate(L1)], r, 14, 3, flange=4)
for x, z, ax in [(-27.6, z, 0) for z in (-31, -27, -23)] + [(x, -20.6, 1) for x in (-24, -20, -16, -13)] + [(-11.6, z, 0) for z in (-16, -12, -8, -5)]:
    d = (2.0, .12, .12) if not ax else (.12, .12, 2.0); s.box(gry, (x, .62, z), d); [s.H(gry, (x + (q if not ax else 0), 0, z + (q if ax else 0)), (x + (q if not ax else 0), .6, z + (q if ax else 0)), .1, .1, .012, up=(1, 0, 0)) for q in (-.8, .8)]
# control bunker, earth-sheltered look, and the assembly hall with its big door
def rot(cx, cz, a): return lambda x, y, z: (cx + x * math.cos(a) - z * math.sin(a), y, cz + x * math.sin(a) + z * math.cos(a))
A = .35; Q = rot(-52, 34, -A); s.box(con, Q(0, 1.9, 0), (17, 3.8, 10), A, .12); s.box(con, Q(0, 3.95, 0), (18, .35, 11), A, .05)
for k in range(5): s.box(blk, Q(-6 + k * 2.4, 2.5, -5.02), (1.5, .5, .06), A); s.box(gls, Q(-6 + k * 2.4, 2.5, -5.04), (1.4, .4, .04), A); s.box(con, Q(-6 + k * 2.4, 2.95, -5.25), (1.9, .12, .5), A)
s.box(gry, Q(6.6, 1.15, -5.03), (1.2, 2.3, .08), A, .02)
for k in range(3): s.box(wht, Q(-5 + k * 3, 4.6, 1.5), (1.6, .95, 1.2), A, .03); s.cyl(drk, Q(-5 + k * 3, 5.08, 1.5), Q(-5 + k * 3, 5.12, 1.5), .5, n=20)
s.cyl(gry, Q(6, 4.1, 3), Q(6, 10.5, 3), .06, .03); s.lathe(wht, Q(3.5, 5.6, 2.5), [(1.25 * math.sin(k * .09), -1.6 * math.cos(k * .09) + 1.6) for k in range(13)], 40, axis=(-.5, .8, -.4)); s.cyl(gry, Q(3.5, 4.1, 2.5), Q(3.5, 5.6, 2.5), .09)
A = -.12; Q = rot(-150, -95, -A); s.box(sht, Q(0, 12, 0), (58, 24, 34), A); s.box(con, Q(0, .5, 0), (58.6, 1.2, 34.6), A); s.box(gry, Q(0, 24.3, 0), (59, .8, 35), A); s.box(wht, Q(29.1, 10.5, 0), (.3, 21, 20), A)
for k in range(7): s.box(gry, Q(29.3, 1.6 + k * 3, 0), (.16, .22, 20), A)
for k in range(8): s.box(gry, Q(-27 + k * 7.6, 12, 17.1), (.4, 23.5, .3), A); s.box(gls, Q(-23.2 + k * 7.6, 20, 17.05), (4.4, 1.5, .1), A)
Q2 = rot(-150, -95, -A); s.box(sht, Q2(6, 4, 23), (40, 8, 12), A); [s.box(gls, Q2(-10 + k * 4, 5.6, 29.05), (2.4, 1.4, .1), A) for k in range(9)]
# containers, cable drums and barriers around the apron
for x, z, a, m in ((-44, 14, .02, ctr), (-44, 17.2, .0, ctr), (33, -42, 1.2, ctr), (37, -39, 1.25, ctr)):
    s.box(m, (x, 1.42, z), (6.06, 2.45, 2.44), a); q = rot(x, z, -a); [s.box(gry, q(i * 3.0, 1.42, j * 1.2), (.14, 2.6, .14), a) for i in (-1, 1) for j in (-1, 1)]; [s.box(gry, q(0, y, j * 1.2), (6.1, .14, .1), a) for y in (.16, 2.66) for j in (-1, 1)]
for x, z in ((-34, 20), (-32, 21.5), (30, 25)): s.lathe(yel, (x, .8, z), [(.1, -.45), (.8, -.45), (.8, -.38), (.42, -.38), (.42, .38), (.8, .38), (.8, .45), (.1, .45)], 28, axis=(.8, 0, .6), smooth=False); s.lathe(rub, (x, .8, z), [(.42, -.37), (.66, -.37), (.66, .37), (.42, .37)], 28, axis=(.8, 0, .6), smooth=False)
# floodlight towers
for x, z, a in ((-26, 44, .5), (40, 12, -1.3), (27, -26, -2.5)):
    lattice(x, z, 12, 1.2, .6, gry, 1.5); q = rot(x, z, -a); s.box(gry, (x, 12.1, z), (1.6, .08, 1.6), a); s.rail(yel, [q(-.8, 12.1, -.8), q(.8, 12.1, -.8), q(.8, 12.1, .8), q(-.8, 12.1, .8), q(-.8, 12.1, -.8)], .9, post=.8); s.box(drk, q(0, 13.1, -.75), (3.4, .1, .1), a); s.box(drk, q(0, 13.8, -.75), (3.4, .1, .1), a)
    for i in range(6): X = -1.45 + i * .58; [(s.box(drk, q(X, y, -.9), (.46, .46, .26), a, .03), s.box(lamp, q(X, y, -1.04), (.38, .38, .02), a)) for y in (13.05, 13.75)]
st = s.build(tiles)
def prop(i, name, places, res=None, scale=1):
    b4 = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, 'ph', i, i + '.gltf')); new = [o for o in bpy.data.objects if o not in b4 and o.type == 'MESH' and (not res or o.name.startswith(res))]
    for o in new: w_ = o.matrix_world.copy(); o.parent = None; o.matrix_world = w_; o.data = o.data.copy()
    sel(new); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); o = bpy.context.object; t_ = len(o.data.polygons)
    if t_ > 5000: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = 5000 / t_; bpy.ops.object.modifier_apply(modifier='d')
    for o2 in [q for q in bpy.data.objects if q not in b4 and q is not o]: bpy.data.objects.remove(o2)
    for im in bpy.data.images:
        if im.size[0] > 512 and i.split('_')[0].lower() in im.name.lower(): im.scale(512, 512)
    for m in o.data.materials:
        for n in list(m.node_tree.nodes):
            if n.type == 'TEX_IMAGE' and (n.image is None or 'spec' in n.image.name): m.node_tree.nodes.remove(n)
    lo = Vector([min(v.co[k] for v in o.data.vertices) for k in range(3)]); hi = Vector([max(v.co[k] for v in o.data.vertices) for k in range(3)]); o.data.transform(Matrix.Scale(scale, 4) @ Matrix.Translation((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    for k, (x, z, a) in enumerate(places): q = o if not k else o.copy(); (k and bpy.context.collection.objects.link(q)); q.matrix_world = Matrix.Translation(B(x, .02, z)) @ Matrix.Rotation(a, 4, 'Z'); q.name = f'{name}_{k}'; q.parent = st
prop('concrete_road_barrier_02', 'barrier', [(-30 + i * 1.75, 31, 0) for i in range(8)] + [(34, 4 + i * 1.75, 1.57) for i in range(7)] + [(-36, 4.5, .1), (-36, 19, -.1)])
prop('portable_generator', 'gen', [(-30, 18, .4), (24, -20, 2)], None, 1.6); prop('Barrel_01', 'barrel', [(-40.5, 21, 0), (-39.8, 21.2, 1), (-40.1, 20.4, 2), (29, -36, 0), (29.7, -36.2, 1)])
prop('power_box_01', 'box', [(-9.2, -5.2, 1.57)], None, 2.2)
# occlusion per group, so no part shades another that the game moves
for nd, dist in (('table', 1.6), ('bay', 1.5), ('cap', 1.5), ('arm', .8), ('stand', 1.6), ('static', 3)):
    e = bpy.data.objects[nd]; obs = [o for o in e.children if o.name.startswith(nd + '_')]; ao(obs, dist, 64, floor=nd in ('table', 'static', 'stand')); print('AO', nd, sum(len(o.data.polygons) for o in obs), flush=True)
export(os.path.join(PUB, 'site.glb'), None, 84)
