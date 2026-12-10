"""Apollo DSKY (Display and Keyboard, Block II, LM unit) — the 1202 hero prop of CDKG-05.

build(state='1202' | 'off' | 'run', prog='63', verb='05', noun='09', r=(' 01202', '', ''), glow=1.0, prog_lamp=None)
Metres, face in the XZ plane looking -Y, origin = centre of the face. Real unit: face ~20.3 x 20.3 cm, depth ~17.8 cm,
upper half = caution/status lamps (left) + electroluminescent display (right), lower half = 19-key keyboard.
On Apollo 11 the 1202 showed as the PROG lamp (amber) and, after V05N09, R1 = 01202 (octal alarm code, no sign).
Display segments are separate emissive bars (green EL ~ 510 nm) so they read as real 7-segment digits up close.
"""
import bpy, bmesh, math, os
from mathutils import Vector
from common import mat

W, H, D = 0.203, 0.203, 0.178
FONT = 'C:/Windows/Fonts/ARIALNB.TTF' if os.path.exists('C:/Windows/Fonts/ARIALNB.TTF') else None
EL = (0.42, 1.0, 0.55)           # EL green


def _link(o, root, col):
    col.objects.link(o); o.parent = root; return o


def box(name, cx, cz, w, h, d, m, y0=0.0, bevel=0.0006, segs=2):
    """Box whose FRONT face sits at y=y0 (towards -Y), extending back by d."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((cx + v.co.x * w, y0 + (v.co.y + 0.5) * d, cz + v.co.z * h))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); me.materials.append(m)
    if bevel:
        b = o.modifiers.new('bev', 'BEVEL'); b.width = bevel; b.segments = segs; b.limit_method = 'ANGLE'
        o.modifiers.new('wn', 'WEIGHTED_NORMAL')
    for p in me.polygons: p.use_smooth = True
    return o


def text(body, cx, cz, size, m, y=-0.0002, align='CENTER', font=None):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = body; cu.size = size; cu.align_x = align; cu.align_y = 'CENTER'
    if font or FONT: cu.font = bpy.data.fonts.load(font or FONT, check_existing=True)
    o = bpy.data.objects.new('txt_' + body[:8], cu); o.location = (cx, y, cz); o.rotation_euler = (math.radians(90), 0, 0)
    cu.materials.append(m); return o


def emit(name, col, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Emission Color'].default_value = (*col, 1)
    b.inputs['Emission Strength'].default_value = strength; b.inputs['Roughness'].default_value = 0.35
    return m


# 7-segment layout: a top, b top-right, c bottom-right, d bottom, e bottom-left, f top-left, g middle
SEG = {'0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc',
       '8': 'abcdefg', '9': 'abcdfg', '+': 'g|', '-': 'g', ' ': ''}


def digit(parts, ch, cx, cz, h, lit, dim, y):
    """One 7-seg digit of height h centred at (cx, cz); lit segments use `lit`, the rest `dim` (unpowered phosphor)."""
    w, t = h * 0.52, h * 0.11; on = SEG.get(ch, '')
    bars = {'a': (cx, cz + h / 2, w, t), 'd': (cx, cz - h / 2, w, t), 'g': (cx, cz, w, t),
            'f': (cx - w / 2, cz + h / 4, t, h / 2), 'b': (cx + w / 2, cz + h / 4, t, h / 2),
            'e': (cx - w / 2, cz - h / 4, t, h / 2), 'c': (cx + w / 2, cz - h / 4, t, h / 2)}
    for k, (x, z, bw, bh) in bars.items():
        o = k in on
        parts.append(box(f'seg{k}', x, z, bw * 0.86 if k in 'adg' else bw, bh * 0.82 if k in 'bcef' else bh, 0.0004 if o else 0.00005,
                         lit if o else dim, y0=y if o else y + 0.00035, bevel=0))
    if '|' in on:   # plus sign: vertical stroke through g
        parts.append(box('segv', cx, cz, t, w * 0.86, 0.0004, lit, y0=y, bevel=0))


def build(state='1202', prog='63', verb='05', noun='09', r=(' 01202', '', ''), glow=1.0, prog_lamp=None, comp_acty=False):
    col = bpy.data.collections.new('DSKY'); bpy.context.scene.collection.children.link(col)
    root = bpy.data.objects.new('DSKY', None); col.objects.link(root)
    P = []
    grey = mat('dsky_grey', (0.50, 0.51, 0.50), rough=0.55)                # Apollo panel grey (matte)
    dark = mat('dsky_bezel', (0.035, 0.037, 0.04), rough=0.4)
    screw = mat('dsky_screw', (0.55, 0.55, 0.56), rough=0.3, metal=1.0)
    keycap = mat('dsky_key', (0.80, 0.80, 0.77), rough=0.35)
    ink = mat('dsky_ink', (0.02, 0.02, 0.02), rough=0.6)
    white = mat('dsky_white', (0.85, 0.85, 0.82), rough=0.5)
    elbg = mat('dsky_elbg', (0.025, 0.04, 0.035), rough=0.15)               # EL panel: dark green-black glass
    on = state != 'off'
    seg_on = emit('dsky_seg', EL, 6.0 * glow) if on else mat('dsky_seg0', (0.05, 0.08, 0.06), rough=0.3)
    seg_dim = mat('dsky_segdim', (0.03, 0.045, 0.04), rough=0.15)
    lamp_off = mat('dsky_lampoff', (0.13, 0.13, 0.12), rough=0.2)
    amber = emit('dsky_amber', (1.0, 0.62, 0.12), 9.0 * glow)
    lampw = emit('dsky_lampw', (1.0, 0.96, 0.88), 5.0 * glow)
    lab_lit = emit('dsky_lablit', (0.75, 1.0, 0.8), 3.0 * glow) if on else white

    # housing: face plate + body behind, side mounting flanges with Dzus fasteners
    P.append(box('body', 0, 0, W - 0.004, H - 0.004, D, grey, y0=0.004, bevel=0.003, segs=3))
    P.append(box('face', 0, 0, W, H, 0.006, grey, y0=0.0, bevel=0.0015, segs=3))
    for sx in (-1, 1):
        P.append(box('flange', sx * (W / 2 + 0.009), 0, 0.018, H * 0.96, 0.004, grey, y0=0.002, bevel=0.0008))
        for zz in (-0.075, 0.0, 0.075):
            bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.0042, depth=0.0016, location=(sx * (W / 2 + 0.009), 0.0012, zz),
                                                rotation=(math.radians(90), 0, 0))
            o = bpy.context.active_object; o.data.materials.append(screw)
            for c in list(o.users_collection): c.objects.unlink(o)
            P.append(o)
            P.append(box('slot', sx * (W / 2 + 0.009), zz, 0.0052, 0.0008, 0.0004, ink, y0=0.0002, bevel=0))
    # divider ridge between display half and keyboard half
    P.append(box('ridge', 0, -0.004, W - 0.01, 0.003, 0.002, grey, y0=-0.0015, bevel=0.0006))

    # ---- left: caution/status lamp panel (14 lamps, 2 x 7) ----
    lx, top = -W / 4 - 0.002, H / 2 - 0.012
    P.append(box('lamp_bezel', lx, 0.052, 0.088, 0.090, 0.003, dark, y0=-0.0025, bevel=0.0008))
    L = ['UPLINK\nACTY', 'TEMP', 'NO ATT', 'GIMBAL\nLOCK', 'STBY', 'PROG', 'KEY REL', 'RESTART', 'OPR ERR', 'TRACKER',
         '', 'ALT', '', 'VEL']
    lit = set()
    if on: lit |= {'PROG'} if (prog_lamp if prog_lamp is not None else state == '1202') else set()
    for i, name in enumerate(L):
        cx = lx + (-0.0205 if i % 2 == 0 else 0.0205); cz = 0.052 + 0.0375 - (i // 2) * 0.0125
        m = amber if name in lit and name == 'PROG' else (lampw if name in lit else lamp_off)
        P.append(box('lamp', cx, cz, 0.037, 0.0105, 0.002, m, y0=-0.0035, bevel=0.0004))
        if name:
            P.append(text(name, cx, cz, 0.0042 if '\n' not in name else 0.0034, white if name not in lit else dark, y=-0.0037))

    # ---- right: EL display ----
    rx = W / 4 + 0.002
    P.append(box('el_bezel', rx, 0.052, 0.088, 0.090, 0.003, dark, y0=-0.0025, bevel=0.0008))
    P.append(box('el_glass', rx, 0.052, 0.082, 0.084, 0.001, elbg, y0=-0.0030, bevel=0))
    y = -0.0034; dh = 0.0105
    # COMP ACTY block (top-left of the EL panel)
    P.append(box('compacty', rx - 0.022, 0.0835, 0.026, 0.016, 0.0004, seg_on if (on and comp_acty) else seg_dim, y0=y, bevel=0))
    P.append(text('COMP\nACTY', rx - 0.022, 0.0835, 0.0034, dark if (on and comp_acty) else white, y=y - 0.0003))
    # PROG label + digits (top-right), VERB / NOUN (second row)
    def label(s, cx, cz):
        P.append(box('lab', cx, cz, 0.020, 0.0048, 0.0004, lab_lit, y0=y, bevel=0)); P.append(text(s, cx, cz, 0.0032, dark, y=y - 0.0003))
    def num(s, cx, cz, hh=dh):
        for k, ch in enumerate(s): digit(P, ch, cx + (k - (len(s) - 1) / 2) * hh * 0.78, cz, hh, seg_on, seg_dim, y)
    label('PROG', rx + 0.020, 0.0885); num(prog if on else '  ', rx + 0.020, 0.0785, dh * 0.9)
    label('VERB', rx - 0.020, 0.0675); num(verb if on else '  ', rx - 0.020, 0.0575, dh * 0.9)
    label('NOUN', rx + 0.020, 0.0675); num(noun if on else '  ', rx + 0.020, 0.0575, dh * 0.9)
    for k in range(3):   # three data registers R1..R3 (sign + 5 digits), separated by EL bars
        cz = 0.0400 - k * 0.0130
        P.append(box('bar', rx, cz + 0.0068, 0.072, 0.0012, 0.0004, seg_on if on else seg_dim, y0=y, bevel=0))
        num(((r[k] if k < len(r) else '') or '').rjust(6) if on else '      ', rx, cz, dh * 0.82)

    # ---- keyboard: 19 keys ----
    kz0, ks, kp = -0.030, 0.0215, 0.0265
    cols = [['VERB', 'NOUN'], ['+', '-', '0'], ['7', '4', '1'], ['8', '5', '2'], ['9', '6', '3'], ['CLR', 'PRO', 'KEY\nREL'], ['ENTR', 'RSET']]
    x0 = -3 * kp
    for ci, keys in enumerate(cols):
        cx = x0 + ci * kp
        rows = [kz0 - 0.5 * kp, kz0 - 1.5 * kp] if len(keys) == 2 else [kz0, kz0 - kp, kz0 - 2 * kp]
        for k, cz in zip(keys, rows):
            P.append(box('keywell', cx, cz, ks + 0.003, ks + 0.003, 0.002, dark, y0=-0.0005, bevel=0.0005))
            P.append(box('key_' + k.replace('\n', ''), cx, cz, ks, ks, 0.006, keycap, y0=-0.006, bevel=0.0018, segs=3))
            sz = 0.0085 if len(k) == 1 else (0.0042 if '\n' not in k else 0.0036)
            P.append(text(k, cx, cz, sz, ink, y=-0.0062))
    # small engraved label plate under the keyboard + corner screws
    P.append(box('plate', 0, -H / 2 + 0.0085, 0.07, 0.007, 0.0006, dark, y0=-0.0004, bevel=0.0002))
    P.append(text('DSKY', 0, -H / 2 + 0.0085, 0.0045, white, y=-0.0011))
    for sx in (-1, 1):
        for sz in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.0022, depth=0.001, location=(sx * (W / 2 - 0.006), -0.0002, sz * (H / 2 - 0.006)),
                                                rotation=(math.radians(90), 0, 0))
            o = bpy.context.active_object; o.data.materials.append(screw)
            for c in list(o.users_collection): c.objects.unlink(o)
            P.append(o)
    for o in P:
        if not o.users_collection: _link(o, root, col)
        else: o.parent = root
    return root
