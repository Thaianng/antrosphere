"""Split the BepiColombo cruise stack (public/models/bepicolombo.glb, ESA SPICE) into its post-cruise configurations.
  bepicolombo-mcs.glb : MPO + MOSIF sunshield + Mio, after the MTM (and the three monitoring cameras mounted on it) left on 3 Sep 2026
  bepi-mpo.glb        : MPO alone (with the MOSIF sunshield, which it sheds on 16 Dec 2026)
  bepi-mio.glb        : Mio (MMO) with its antenna, after separation on 9-10 Dec 2026
Run headless:  blender -b -P unreal/py/split_bepicolombo.py"""
import bpy, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
SRC = os.path.join(ROOT, 'public', 'models', 'bepicolombo.glb')
OUT = os.path.join(ROOT, 'public', 'models')
KEEP = {
    'bepicolombo-mcs': {'bepi_mpo_2', 'SunShield', 'SM_MMO', 'antena_ple'},
    'bepi-mpo': {'bepi_mpo_2', 'SunShield'},
    'bepi-mio': {'SM_MMO', 'antena_ple'},
}

for name, keep in KEEP.items():
    bpy.ops.wm.read_homefile(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=SRC)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    names = {o.name for o in meshes}
    missing = keep - names
    assert not missing, f'{name}: missing parts {missing} (have {sorted(names)})'
    for o in meshes:
        if o.name not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users == 0:
            bpy.data.meshes.remove(m)
    dst = os.path.join(OUT, name + '.glb')
    bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_yup=True)
    print('wrote', dst, sorted(o.name for o in bpy.data.objects if o.type == 'MESH'))
