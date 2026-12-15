"""A cosmonaut in Gagarin's orange SK-1 pressure suit and white helmet: the rigged suit from R-044
(videos/REELS-T12/R-044/assets/rig/meshy-rig/suit_rigged_character_glb.glb, Meshy) recoloured and posed.
Height ~1.75 m, feet at z = 0, facing -y.

    import cosmonaut; arm, body = cosmonaut.build(pose='hang')   # 'hang' (under a canopy, hands on the risers), 'seat' (ejection seat)
    cosmonaut.HARNESS                                            # harness attach point (chest, local) for the risers

Reconstruction [E]: the suit is a generic model in SK-1 colours (orange over-suit, white helmet with a dark visor)."""
import bpy, os, math
from mathutils import Vector, Matrix, Quaternion
GLB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'videos', 'REELS-T12', 'R-044', 'assets', 'rig', 'meshy-rig', 'suit_rigged_character_glb.glb')
HARNESS = Vector((0.0, -0.05, 1.42))

def _recolour(mat, axis='Z', h0=1.47, h1=1.50):
    nt = mat.node_tree; L = nt.links
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    src = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].is_linked else None
    geo = nt.nodes.new('ShaderNodeNewGeometry'); tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
    helm = nt.nodes.new('ShaderNodeMapRange'); helm.inputs['From Min'].default_value = h0; helm.inputs['From Max'].default_value = h1
    L.new(sep.outputs[axis], helm.inputs['Value'])
    orange = nt.nodes.new('ShaderNodeMix'); orange.data_type = 'RGBA'; orange.blend_type = 'MULTIPLY'; orange.inputs['Factor'].default_value = 1.0
    orange.inputs['B'].default_value = (1.0, 0.30, 0.05, 1)
    if src: L.new(src, orange.inputs['A'])
    else: orange.inputs['A'].default_value = (0.8, 0.8, 0.8, 1)
    white = nt.nodes.new('ShaderNodeMix'); white.data_type = 'RGBA'; white.blend_type = 'MULTIPLY'; white.inputs['Factor'].default_value = 1.0
    white.inputs['B'].default_value = (1.05, 1.03, 1.0, 1)
    if src: L.new(src, white.inputs['A'])
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; L.new(helm.outputs[0], mx.inputs['Factor'])
    L.new(orange.outputs['Result'], mx.inputs['A']); L.new(white.outputs['Result'], mx.inputs['B'])
    L.new(mx.outputs['Result'], b.inputs['Base Color'])

def _aim(arm, name, d):
    """turn pose bone `name` so its axis points along d (armature space), keeping its head."""
    pb = arm.pose.bones[name]; bpy.context.view_layer.update()
    M = pb.matrix.copy(); y = (M.to_3x3() @ Vector((0, 1, 0))).normalized()
    q = y.rotation_difference(Vector(d).normalized())
    R = q.to_matrix().to_4x4(); h = M.translation.copy()
    pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ M
    bpy.context.view_layer.update()

POSES = {
    # armature space directions (x = figure's left, -y = front, z = up)
    'hang': [('LeftArm', (0.35, 0.05, 1.0)), ('LeftForeArm', (0.1, -0.05, 1.0)), ('RightArm', (-0.35, 0.05, 1.0)), ('RightForeArm', (-0.1, -0.05, 1.0)),
             ('LeftUpLeg', (0.06, -0.12, -1.0)), ('LeftLeg', (0.02, 0.1, -1.0)), ('RightUpLeg', (-0.08, -0.05, -1.0)), ('RightLeg', (-0.02, 0.18, -1.0))],
    'seat': [('LeftArm', (0.2, -0.25, -1.0)), ('LeftForeArm', (0.05, -1.0, -0.15)), ('RightArm', (-0.2, -0.25, -1.0)), ('RightForeArm', (-0.05, -1.0, -0.15)),
             ('LeftUpLeg', (0.08, -1.0, 0.05)), ('LeftLeg', (0.0, -0.15, -1.0)), ('RightUpLeg', (-0.08, -1.0, 0.05)), ('RightLeg', (0.0, -0.15, -1.0))],
}

def build(col=None, name='Cosmonaut', pose='hang', suit='orange'):
    """suit='orange' (SK-1 recolour) or 'white' (the Meshy suit as textured: white with red stripes, dark visor)."""
    col = col or bpy.context.scene.collection
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(GLB))
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE'); body = next(o for o in new if o.type == 'MESH' and len(o.data.polygons) > 1000)
    for o in new:
        if o.type == 'MESH' and o is not body: bpy.data.objects.remove(o, do_unlink=True)
    for o in (arm, body):
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    arm.name = name; body.name = name + '_Body'
    if arm.animation_data: arm.animation_data.action = None
    # the mesh's own vertical axis and the helmet line (neck at ~84 % of the height), whatever units/orientation the import used
    import numpy as np
    bb = np.array([list(c) for c in body.bound_box]); lo, hi = bb.min(0), bb.max(0); k = int(np.argmax(hi - lo))
    wz = [(body.matrix_world @ Vector(tuple(lo + (hi - lo) * np.eye(3)[k] * f))).z for f in (0.0, 1.0)]
    up = wz[1] > wz[0]; f0, f1 = (0.835, 0.85) if up else (0.15, 0.165)
    a0, a1 = lo[k] + (hi[k] - lo[k]) * f0, lo[k] + (hi[k] - lo[k]) * f1
    if not up: a0, a1 = a1, a0
    if suit == 'orange':
        for m in body.data.materials: _recolour(m, 'XYZ'[k], a0, a1)
    for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
    sc = arm.matrix_world.to_3x3().inverted()
    for bone, d in POSES.get(pose, []) if pose else []:
        _aim(arm, bone, sc @ Vector(d))
    for p in body.data.polygons: p.use_smooth = True
    return arm, body
