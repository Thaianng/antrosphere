"""Assets for the explorer app: one texture + material instance per Solar System body, the Sun, Saturn's ring.
Run after prep_universe.py and make_ring.py:  ./run_py.sh py/build_universe_assets.py
/Game/Universe/Textures/T_<id>, /Game/Universe/Materials/{M_Planet, M_Sun, M_Ring, MI_<id>}, /Game/Universe/Meshes/SM_Ring_<id>.
The C++ catalog finds a body's look as MI_<id> (and SM_Ring_<id> / MI_<id>_ring when it has rings)."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

D = "/Game/Universe"
SRC = SOURCE / "universe"
bodies = json.loads((UNREAL_DIR / "Antrosphere/Data/bodies.json").read_text())["bodies"]
MP = unreal.MaterialProperty
F1, F3 = unreal.CustomMaterialOutputType.CMOT_FLOAT1, unreal.CustomMaterialOutputType.CMOT_FLOAT3
MIF = unreal.MaterialInstanceConstantFactoryNew()


def tex(name, srgb=True):
    path = f"{D}/Textures/{name}"
    t = EAL.load_asset(path) if EAL.does_asset_exist(path) else import_file(SRC / f"{name}.png", f"{D}/Textures", name)
    t.set_editor_property("srgb", srgb)
    t.set_editor_property("address_x", unreal.TextureAddress.TA_WRAP)
    t.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
    EAL.save_loaded_asset(t)
    return t


def vec(mat, name, value, x, y):
    e = MEL.create_material_expression(mat, unreal.MaterialExpressionVectorParameter, x, y)
    e.set_editor_property("parameter_name", name)
    e.set_editor_property("default_value", unreal.LinearColor(*value))
    return e


def instance(name, parent, textures=(), scalars=(), vectors=()):
    path = f"{D}/Materials/{name}"
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    mi = AT.create_asset(name, f"{D}/Materials", unreal.MaterialInstanceConstant, MIF)
    MEL.set_material_instance_parent(mi, parent)
    for k, v in textures:
        MEL.set_material_instance_texture_parameter_value(mi, k, v)
    for k, v in scalars:
        MEL.set_material_instance_scalar_parameter_value(mi, k, v)
    for k, v in vectors:
        MEL.set_material_instance_vector_parameter_value(mi, k, unreal.LinearColor(*v))
    EAL.save_loaded_asset(mi)
    return mi


placeholder = tex("T_moon")

classic_mesh("/Game/Common/SM_Sphere_512")

# Rocky and gaseous bodies: albedo map × tint, rough dielectric. Atmospheres come from SkyAtmosphere, not the material.
m = fresh_material("M_Planet", f"{D}/Materials")
t_alb = tex_param(m, "Albedo", placeholder, -800, 0)
tint = vec(m, "Tint", (1, 1, 1, 1), -800, 300)
mul = MEL.create_material_expression(m, unreal.MaterialExpressionMultiply, -450, 0)
MEL.connect_material_expressions(t_alb, "RGB", mul, "A")
MEL.connect_material_expressions(tint, "", mul, "B")
MEL.connect_material_property(mul, "", MP.MP_BASE_COLOR)
MEL.connect_material_property(scalar(m, "Roughness", 0.9, -450, 200), "", MP.MP_ROUGHNESS)
MEL.connect_material_property(scalar(m, "Specular", 0.3, -450, 300), "", MP.MP_SPECULAR)
MEL.recompile_material(m); EAL.save_loaded_asset(m)

# The Sun: emissive photosphere with limb darkening (u = 0.6, Eddington), so it reads as a ball, not a disc.
s = fresh_material("M_Sun", f"{D}/Materials")
s.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
t_sun = tex_param(s, "Surface", placeholder, -800, 0)
i_sun = scalar(s, "Intensity", 2.0e5, -800, 300)
n_ws = MEL.create_material_expression(s, unreal.MaterialExpressionVertexNormalWS, -800, 400)
v_ws = MEL.create_material_expression(s, unreal.MaterialExpressionCameraVectorWS, -800, 500)
sun = custom(s, "float mu = saturate(dot(normalize(N), normalize(V)));\n"
                "return C * I * (1 - 0.6 * (1 - mu));", ["C", "I", "N", "V"], F3, -400, 0, "limb darkening")
for src, out, pin in [(t_sun, "RGB", "C"), (i_sun, "", "I"), (n_ws, "", "N"), (v_ws, "", "V")]:
    MEL.connect_material_expressions(src, out, sun, pin)
MEL.connect_material_property(sun, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(s); EAL.save_loaded_asset(s)

# Rings: lit translucent sheet, colour + opacity from the radial RGBA strip, seen from both faces.
r = fresh_material("M_Ring", f"{D}/Materials")
r.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
r.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
r.set_editor_property("two_sided", True)
t_ring = tex_param(r, "Strip", placeholder, -800, 0)
MEL.connect_material_property(t_ring, "RGB", MP.MP_BASE_COLOR)
op = custom(r, "return saturate(A * K);", ["A", "K"], F1, -400, 200, "opacity")
MEL.connect_material_expressions(t_ring, "A", op, "A")
MEL.connect_material_expressions(scalar(r, "Opacity", 1.0, -800, 300), "", op, "K")
MEL.connect_material_property(op, "", MP.MP_OPACITY)
MEL.connect_material_property(scalar(r, "Roughness", 1.0, -400, 400), "", MP.MP_ROUGHNESS)
MEL.recompile_material(r); EAL.save_loaded_asset(r)
log("materials ok")

made = []
for b in bodies:
    if b["kind"] not in ("star", "planet", "dwarf", "moon") or not (SRC / f"T_{b['id']}.png").exists():
        continue
    t = tex(f"T_{b['id']}")
    tint = b.get("tint")
    vectors = [("Tint", (*tint[:3], 1))] if isinstance(tint, list) and len(tint) >= 3 else []
    if b["kind"] == "star":
        instance(f"MI_{b['id']}", s, [("Surface", t)])
    else:
        instance(f"MI_{b['id']}", m, [("Albedo", t)], vectors=vectors)
    if b.get("rings") and (SRC / f"T_{b['id']}_ring.png").exists():
        mesh_path = f"{D}/Meshes/SM_Ring_{b['id']}"
        if EAL.does_asset_exist(mesh_path):
            EAL.delete_asset(mesh_path)
        import_file(SOURCE / f"SM_Ring_{b['id']}.obj", f"{D}/Meshes", f"SM_Ring_{b['id']}")
        classic_mesh(mesh_path, ((1.0, 1.0),))
        instance(f"MI_{b['id']}_ring", r, [("Strip", tex(f"T_{b['id']}_ring"))])
    made.append(b["id"])
log("bodies", len(made), " ".join(made))
