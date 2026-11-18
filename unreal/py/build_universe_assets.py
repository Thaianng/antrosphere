"""Assets for the explorer app: one texture + material instance per Solar System body, the Sun, Saturn's ring, the sky.
Run after prep_universe.py, photometry.py and make_ring.py:  ./run_py.sh py/build_universe_assets.py
/Game/Universe/Textures/T_<id>, /Game/Universe/Materials/{M_Planet, M_Sun, M_Ring, M_SkyGalactic, MI_<id>},
/Game/Universe/Meshes/SM_Ring_<id>. The C++ catalog finds a body's look as MI_<id> (and SM_Ring_<id> / MI_<id>_ring)."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

D = "/Game/Universe"
SRC = SOURCE / "universe"
bodies = json.loads((UNREAL_DIR / "Antrosphere/Data/bodies.json").read_text())["bodies"]
PHOT = json.loads((UNREAL_DIR / "Antrosphere/Data/photometry.json").read_text())
MEAN = json.loads((SRC / "photometry.json").read_text())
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


def node(mat, cls, x, y):
    return MEL.create_material_expression(mat, cls, x, y)


def wire(c, pins):
    for src, out, pin in pins:
        MEL.connect_material_expressions(src, out, c, pin)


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
NWS, VWS = unreal.MaterialExpressionVertexNormalWS, unreal.MaterialExpressionCameraVectorWS

# ── bodies ──
# Every body is shaded from its TRUE direction to the Sun and its true sunlight (lux, 1/r²), not from the scene's one
# directional light: in the log-compressed scene, directions between far bodies are not real. Radiance in cd/m²:
#   Lommel–Seeliger (regolith):  L = w·E/π · 2μ0/(μ0+μ)    (disc at zero phase = w·E/π, so geometric albedo p = w)
#   Lambert (clouds, air):       L = A·E/π · μ0            (geometric albedo p = 2A/3)
# The map is rescaled so its area-weighted mean equals w or A, keeping its contrast and colours.
# Lit = 1 hands shading to the engine's sun light instead (the body under the SkyAtmosphere; Lambert there too).
m = fresh_material("M_Planet", f"{D}/Materials")
t_alb = tex_param(m, "Albedo", placeholder, -1000, 0)
base = custom(m, "float y = dot(C, float3(0.2126, 0.7152, 0.0722));\n"
                 "return lerp(y.xxx, C, Sat) * T * S;", ["C", "T", "S", "Sat"], F3, -650, 0, "calibrated albedo")
wire(base, [(t_alb, "RGB", "C"), (vec(m, "Tint", (1, 1, 1, 1), -1000, 250), "", "T"), (scalar(m, "AlbedoScale", 1.0, -1000, 350), "", "S"),
            (scalar(m, "Saturation", 1.0, -1000, 400), "", "Sat")])
lit = scalar(m, "Lit", 0.0, -1000, 450)
ecl = eclipse_node(m, placeholder, -1000, 1200)
bc = custom(m, "return saturate(B) * Lit * Vis;", ["B", "Lit", "Vis"], F3, -300, -200, "engine-lit base colour")
wire(bc, [(base, "", "B"), (lit, "", "Lit"), (ecl, "", "Vis")])
sp = custom(m, "return 0.3 * Lit * dot(Vis, float3(0.2126, 0.7152, 0.0722));", ["Lit", "Vis"], F1, -300, -100, "specular only when engine-lit")
wire(sp, [(lit, "", "Lit"), (ecl, "", "Vis")])
phot = custom(m,
    "float3 n = normalize(N);\n"
    "float mu0 = saturate(dot(n, normalize(L)));\n"
    "float mu = saturate(dot(n, normalize(V)));\n"
    "float f = Model > 0.5 ? 2.0 * mu0 / max(mu0 + mu, 1e-4) : mu0;\n"
    "return (1.0 - Lit) * B * E * (f / 3.14159265) * Vis;",
    ["B", "N", "V", "L", "E", "Model", "Lit", "Vis"], F3, -300, 100, "photometric radiance, cd/m2")
wire(phot, [(base, "", "B"), (node(m, NWS, -1000, 550), "", "N"), (node(m, VWS, -1000, 650), "", "V"),
            (vec(m, "SunDir", (1, 0, 0, 0), -1000, 750), "", "L"), (scalar(m, "Irradiance", 128000.0, -1000, 900), "", "E"),
            (scalar(m, "Model", 1.0, -1000, 1000), "", "Model"), (lit, "", "Lit"), (ecl, "", "Vis")])
MEL.connect_material_property(bc, "", MP.MP_BASE_COLOR)
MEL.connect_material_property(sp, "", MP.MP_SPECULAR)
MEL.connect_material_property(scalar(m, "Roughness", 0.9, -300, 0), "", MP.MP_ROUGHNESS)
MEL.connect_material_property(phot, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(m); EAL.save_loaded_asset(m)

# ── the Sun ── photosphere 2.0e9 cd/m² at disc centre, Eddington limb darkening, colour of a 5772 K blackbody.
# The map only supplies granulation (its luminance relative to its mean); its orange tint is an artist's choice, dropped.
SUN = PHOT["sun"]
s = fresh_material("M_Sun", f"{D}/Materials")
s.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
sun = custom(s,
    "float mu = saturate(dot(normalize(N), normalize(V)));\n"
    "float g = 1.0 + (dot(C, float3(0.2126, 0.7152, 0.0722)) / Mean - 1.0) * Gran;\n"
    "return Rgb * (I * g * (1.0 - U * (1.0 - mu)));",
    ["C", "Mean", "Rgb", "I", "U", "N", "V", "Gran"], F3, -400, 0, "photosphere, cd/m2")
wire(sun, [(tex_param(s, "Surface", placeholder, -900, 0), "RGB", "C"), (scalar(s, "Mean", MEAN["mean"]["sun"], -900, 250), "", "Mean"),
           (vec(s, "BlackbodyRgb", (*MEAN["sun_rgb"], 1), -900, 350), "", "Rgb"),
           (scalar(s, "Intensity", SUN["center_luminance_cd_m2"], -900, 500), "", "I"), (scalar(s, "LimbU", SUN["limb_u"], -900, 600), "", "U"),
           (node(s, NWS, -900, 700), "", "N"), (node(s, VWS, -900, 800), "", "V"),
           # white-light granulation is ~10–15 % rms on 1000 km cells, invisible on the full disc; the map's blotches are art
           (scalar(s, "Granulation", SUN.get("granulation", 0.06), -900, 900), "", "Gran")])
MEL.connect_material_property(sun, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(s); EAL.save_loaded_asset(s)

# ── rings ── a layer of icy particles. Single scattering off a particulate layer goes as μ0/(μ0+μ): that is why Saturn's
# rings stay bright when the Sun is only a few degrees above them. The unlit face only gets diffusely transmitted light.
r = fresh_material("M_Ring", f"{D}/Materials")
r.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
r.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
r.set_editor_property("two_sided", True)
t_ring = tex_param(r, "Strip", placeholder, -1000, 0)
ring = custom(r,
    "float3 n = normalize(N); float a = dot(n, normalize(L)), b = dot(n, normalize(V));\n"
    "float mu0 = abs(a), mu = abs(b);\n"
    "float f = 2.0 * mu0 / max(mu0 + mu, 1e-4) * (a * b >= 0 ? 1.0 : Trans);\n"
    "return C * S * E * (f / 3.14159265) * Vis;",
    ["C", "S", "E", "N", "V", "L", "Trans", "Vis"], F3, -400, 0, "ring radiance, cd/m2")
ring_ecl = eclipse_node(r, placeholder, -1000, 1200)
wire(ring, [(t_ring, "RGB", "C"), (scalar(r, "AlbedoScale", 1.0, -1000, 250), "", "S"), (scalar(r, "Irradiance", 1400.0, -1000, 350), "", "E"),
            (node(r, NWS, -1000, 450), "", "N"), (node(r, VWS, -1000, 550), "", "V"),
            (vec(r, "SunDir", (1, 0, 0, 0), -1000, 650), "", "L"), (scalar(r, "Transmission", 0.15, -1000, 800), "", "Trans"),
            (ring_ecl, "", "Vis")])
MEL.connect_material_property(ring, "", MP.MP_EMISSIVE_COLOR)
# the strip's alpha is the opacity at normal incidence; along a slanted line of sight the path through the ring is longer
ring_op = custom(r, "float mu = abs(dot(normalize(N), normalize(V)));\nreturn 1.0 - pow(saturate(1.0 - A), 1.0 / max(mu, 1e-3));",
                 ["A", "N", "V"], F1, -400, 300, "slant opacity")
wire(ring_op, [(t_ring, "A", "A"), (node(r, NWS, -700, 400), "", "N"), (node(r, VWS, -700, 500), "", "V")])
MEL.connect_material_property(ring_op, "", MP.MP_OPACITY)
MEL.recompile_material(r); EAL.save_loaded_asset(r)

# ── sky ── the Milky Way map is galactic equirectangular (as in the web atlas). Sample it by view direction rotated
# Unreal → ecliptic → equatorial J2000 → galactic, scaled so the sky's mean luminance is ~1.5e-4 cd/m² (≈ 22 mag/arcsec²).
sky = fresh_material("M_SkyGalactic", f"{D}/Materials")
sky.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
sky.set_editor_property("two_sided", True)
sky.set_editor_property("is_sky", True)
tobj = node(sky, unreal.MaterialExpressionTextureObjectParameter, -1000, 0)
tobj.set_editor_property("parameter_name", "Map")
tobj.set_editor_property("texture", texture("T_Sky_Stars", "/Game/Sky/Textures"))
gal = custom(sky,
    "float3 d = -normalize(V);\n"
    "float3 e = float3(d.x, -d.y, d.z);\n"
    "const float c = 0.917482062, s = 0.397777156;\n"
    "float3 q = float3(e.x, e.y * c - e.z * s, e.y * s + e.z * c);\n"
    "float3 g = float3(-0.0548755604 * q.x - 0.8734370902 * q.y - 0.4838350155 * q.z,\n"
    "                   0.4941094279 * q.x - 0.44482963 * q.y + 0.7469822445 * q.z,\n"
    "                  -0.867666149 * q.x - 0.1980763734 * q.y + 0.4559837762 * q.z);\n"
    "float2 uv = float2(0.5 - atan2(g.y, g.x) / (2.0 * PI), 0.5 - asin(clamp(g.z, -1.0, 1.0)) / PI);\n"
    "return Map.SampleLevel(MapSampler, uv, 0).rgb * Nits + View + Disk;",
    ["V", "Map", "Nits", "View", "Disk"], F3, -400, 0, "galactic sky, cd/m2")
wire(gal, [(node(sky, VWS, -1000, -200), "", "V"), (tobj, "", "Map"),
           (scalar(sky, "Nits", PHOT["sky_mean_cd_m2"] / MEAN["sky_mean"], -1000, 250), "", "Nits"),
           (node(sky, unreal.MaterialExpressionSkyAtmosphereViewLuminance, -1000, 350), "", "View"),
           (node(sky, unreal.MaterialExpressionSkyAtmosphereLightDiskLuminance, -1000, 450), "", "Disk")])
MEL.connect_material_property(gal, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(sky); EAL.save_loaded_asset(sky)
log("materials ok")

made = []
for b in bodies:
    if b["kind"] not in ("star", "planet", "dwarf", "moon", "asteroid", "comet"):
        continue
    own = (SRC / f"T_{b['id']}.png").exists()
    t = tex(f"T_{b['id']}" if own else "T_moon")
    if b["kind"] == "star":
        instance(f"MI_{b['id']}", s, [("Surface", t)])
        made.append(b["id"])
        continue
    ph = PHOT["bodies"].get(b["id"], {"p": 0.1, "model": "ls"})
    target = ph["p"] if ph["model"] == "ls" else min(1.0, 1.5 * ph["p"])
    scale = 1.0 if b["id"] == "earth" else target / MEAN["mean"][b["id"] if own else "moon"]
    tint = b.get("tint")
    vectors = [("Tint", (*tint[:3], 1))] if not own and isinstance(tint, list) and len(tint) >= 3 else []
    if not own and b["kind"] == "comet":
        vectors = [("Tint", (0.9, 0.85, 0.8, 1))]
    if "true_srgb" in ph:
        # a measured disc colour replaces the map's hue: linear, normalised to luminance 1 so the albedo scale still holds
        lin = [(c / 255 / 12.92) if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in ph["true_srgb"]]
        y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
        vectors = [("Tint", (lin[0] / y, lin[1] / y, lin[2] / y, 1))]
    instance(f"MI_{b['id']}", m, [("Albedo", t)], [("AlbedoScale", scale), ("Model", 1.0 if ph["model"] == "ls" else 0.0),
                                                    ("Saturation", ph.get("saturation", 1.0))], vectors)
    if b.get("rings") and (SRC / f"T_{b['id']}_ring.png").exists():
        mesh_path = f"{D}/Meshes/SM_Ring_{b['id']}"
        if EAL.does_asset_exist(mesh_path):
            EAL.delete_asset(mesh_path)
        import_file(SOURCE / f"SM_Ring_{b['id']}.obj", f"{D}/Meshes", f"SM_Ring_{b['id']}")
        classic_mesh(mesh_path, ((1.0, 1.0),))
        rs = PHOT["rings"][b["id"]]["mean_if"] / MEAN["ring_mean"][b["id"]]
        instance(f"MI_{b['id']}_ring", r, [("Strip", tex(f"T_{b['id']}_ring"))], [("AlbedoScale", rs)])
    made.append(f"{b['id']}:{scale:.2f}")
log("bodies", len(made), " ".join(made))
