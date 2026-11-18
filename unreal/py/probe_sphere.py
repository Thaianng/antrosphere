"""Import the OBJ sphere and report where geographic directions land in Unreal space (axes + handedness)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

sm = EAL.load_asset("/Game/Common/SM_Sphere_512") if EAL.does_asset_exist("/Game/Common/SM_Sphere_512") else import_file(SOURCE / "SM_Sphere_512.obj", "/Game/Common", "SM_Sphere_512")
log("mesh", sm.get_name(), sm.get_bounds().box_extent, "nanite", sm.get_editor_property("nanite_settings").enabled if hasattr(sm.get_editor_property("nanite_settings"), "enabled") else "?")
d = sm.get_static_mesh_description(0)
n = d.get_vertex_instance_count()
log("instances", n, "vertices", d.get_vertex_count())
targets = {"lon0": (0.5, 0.5), "lon90E": (0.75, 0.5), "north": (0.25, 0.0005), "lon180": (0.0, 0.5)}
found = {}
for i in range(n):
    vi = unreal.VertexInstanceID(i)
    uv = d.get_vertex_instance_uv(vi, 0)
    for k, (u, v) in targets.items():
        if k not in found and abs(uv.x - u) < 1e-3 and abs(uv.y - v) < 2e-3:
            found[k] = (uv, d.get_vertex_position(d.get_vertex_instance_vertex(vi)))
    if len(found) == len(targets):
        break
for k, (uv, p) in found.items():
    log("probe", k, f"uv=({uv.x:.4f},{uv.y:.4f})", f"pos=({p.x:.2f},{p.y:.2f},{p.z:.2f})")
