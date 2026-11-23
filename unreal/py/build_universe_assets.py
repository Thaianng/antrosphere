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
    png = SRC / f"{name}.png"
    asset = UNREAL_DIR / "Antrosphere/Content" / (path.removeprefix("/Game/") + ".uasset")
    stale = png.exists() and asset.exists() and png.stat().st_mtime > asset.stat().st_mtime   # the map was remade
    if stale:
        EAL.delete_asset(path)
    t = EAL.load_asset(path) if EAL.does_asset_exist(path) else import_file(png, f"{D}/Textures", name)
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

# ── phase LUT ── (py/phase_lut.py) one row per body: 16-bit grey = (log2 f + R) / 2R at α = 180°·u². Row −1 = no correction.
PROWS = json.loads((SRC / "phase_rows.json").read_text())
phase_lut = import_file(SRC / "T_PhaseLUT.png", f"{D}/Textures", "T_PhaseLUT")
phase_lut.set_editor_property("srgb", False)
phase_lut.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_GRAYSCALE)
phase_lut.set_editor_property("mip_gen_settings", unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
phase_lut.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
phase_lut.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
phase_lut.set_editor_property("filter", unreal.TextureFilter.TF_BILINEAR)
phase_lut.set_editor_property("never_stream", True)
EAL.save_loaded_asset(phase_lut)


def phase_node(mat, x, y):
    """f(α) at this pixel's phase angle (Sun–surface–camera) for the body in row PhaseRow (sampled in HLSL: a plain
    texture-sample node ignored its UV input here)."""
    t = MEL.create_material_expression(mat, unreal.MaterialExpressionTextureObjectParameter, x, y + 400)
    t.set_editor_property("parameter_name", "PhaseLUT")
    t.set_editor_property("texture", phase_lut)
    t.set_editor_property("sampler_type", unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_GRAYSCALE)
    f = custom(mat, "if (Row < 0) return 1.0;\n"
                    "float a = acos(clamp(dot(normalize(L), normalize(V)), -1.0, 1.0)) / 3.14159265;\n"
                    "float s = Lut.SampleLevel(LutSampler, float2(sqrt(a), (Row + 0.5) / Rows), 0).r;\n"
                    "return exp2((s * 2.0 - 1.0) * R);", ["L", "V", "Row", "Rows", "Lut", "R"], F1, x + 400, y, "phase factor f")
    wire(f, [(vec(mat, "SunDir", (1, 0, 0, 0), x, y), "", "L"), (node(mat, VWS, x, y + 100), "", "V"),
             (scalar(mat, "PhaseRow", -1.0, x, y + 200), "", "Row"),
             (scalar(mat, "PhaseRows", float(PROWS["height"]), x, y + 300), "", "Rows"), (t, "", "Lut"),
             (scalar(mat, "PhaseLogRange", float(PROWS["log_range"]), x, y + 500), "", "R")])
    return f


# ── bodies ──
# Every body is shaded from its TRUE direction to the Sun and its true sunlight (lux, 1/r²), not from the scene's one
# directional light: in the log-compressed scene, directions between far bodies are not real. Radiance in cd/m²:
#   Lommel–Seeliger (regolith):  L = p·E/π · 2μ0/(μ0+μ) · f(α)   (disc at zero phase = p·E/π: geometric albedo p. p is
#                                not the single-scattering albedo w: for isotropic scatterers p = w/8)
#   Lambert (clouds, air):       L = A·E/π · μ0 · f(α)            (geometric albedo p = 2A/3)
# The map is rescaled so its area-weighted mean equals p or A, keeping its contrast and colours.
# f(α) (py/phase_lut.py, one LUT row per body) bends each law's phase curve into the body's measured one at the local
# phase angle α, so quarter phases and the Bond albedo are right (an LS Moon alone would be 4× too bright at quarter).
# Lit = 1 hands shading to the engine's sun light instead (the body under the SkyAtmosphere; Lambert there too).
m = fresh_material("M_Planet", f"{D}/Materials")
t_alb = tex_param(m, "Albedo", placeholder, -1000, 0)
base = custom(m, "float y = dot(C, float3(0.2126, 0.7152, 0.0722));\n"
                 "return lerp(y.xxx, C, Sat) * T * S;", ["C", "T", "S", "Sat"], F3, -650, 0, "calibrated albedo")
wire(base, [(t_alb, "RGB", "C"), (vec(m, "Tint", (1, 1, 1, 1), -1000, 250), "", "T"), (scalar(m, "AlbedoScale", 1.0, -1000, 350), "", "S"),
            (scalar(m, "Saturation", 1.0, -1000, 400), "", "Sat")])
lit = scalar(m, "Lit", 0.0, -1000, 450)
ecl = eclipse_node(m, placeholder, -1000, 1200)
sun_l = vec(m, "SunDir", (1, 0, 0, 0), -1400, 2500)
shadow = cloud_shadow_node(m, placeholder, sun_l, -1000, 2500)
sun_v = custom(m, "return V * S;", ["V", "S"], F3, -600, 1200, "sunlight after eclipses and cloud shadows")
wire(sun_v, [(ecl, "", "V"), (shadow, "", "S")])
ecl = sun_v
bc = custom(m, "return saturate(B) * Lit * Vis;", ["B", "Lit", "Vis"], F3, -300, -200, "engine-lit base colour")
wire(bc, [(base, "", "B"), (lit, "", "Lit"), (ecl, "", "Vis")])
sp = custom(m, "return 0.3 * Lit * dot(Vis, float3(0.2126, 0.7152, 0.0722));", ["Lit", "Vis"], F1, -300, -100, "specular only when engine-lit")
wire(sp, [(lit, "", "Lit"), (ecl, "", "Vis")])
# A body smaller than a pixel is drawn a little larger and dimmer by the same factor (FluxScale = (true/drawn)²), so
# it keeps its true total brightness instead of flickering out between pixels.
flux = scalar(m, "FluxScale", 1.0, -1000, 1100)
phase = phase_node(m, -1000, 3000)
# City lights (Earth): night map in cd/m² (Data/photometry.json "earth"), on from 3° of Sun elevation down to −9°.
night = custom(m,
    "float d = dot(normalize(N), normalize(L)); float k = saturate((0.05 - d) / 0.2);\n"
    "return (1.0 - Lit) * pow(max(C - Floor, 0), G) * Nits * k * Flux;",
    ["C", "N", "L", "Floor", "G", "Nits", "Lit", "Flux"], F3, -300, 400, "city lights, cd/m2")
wire(night, [(tex_param(m, "Night", placeholder, -1400, 1700), "RGB", "C"), (node(m, NWS, -1400, 1950), "", "N"), (sun_l, "", "L"),
             (scalar(m, "NightFloor", 0.03, -1400, 2050), "", "Floor"), (scalar(m, "NightGamma", 1.5, -1400, 2100), "", "G"),
             (scalar(m, "NightNits", 0.0, -1400, 2150), "", "Nits"), (lit, "", "Lit"), (flux, "", "Flux")])
phot = custom(m,
    "float3 n = normalize(N);\n"
    "float mu0 = saturate(dot(n, normalize(L)));\n"
    "float mu = saturate(dot(n, normalize(V)));\n"
    "float f = Model > 0.5 ? 2.0 * mu0 / max(mu0 + mu, 1e-4) : mu0;\n"
    "return (1.0 - Lit) * B * E * (f / 3.14159265) * Ph * Vis * Flux + Night;",
    ["B", "N", "V", "L", "E", "Model", "Lit", "Vis", "Flux", "Night", "Ph"], F3, -300, 100, "photometric radiance + city lights, cd/m2")
wire(phot, [(base, "", "B"), (node(m, NWS, -1000, 550), "", "N"), (node(m, VWS, -1000, 650), "", "V"),
            (vec(m, "SunDir", (1, 0, 0, 0), -1000, 750), "", "L"), (scalar(m, "Irradiance", 128000.0, -1000, 900), "", "E"),
            (scalar(m, "Model", 1.0, -1000, 1000), "", "Model"), (lit, "", "Lit"), (ecl, "", "Vis"), (flux, "", "Flux"),
            (night, "", "Night"), (phase, "", "Ph")])
MEL.connect_material_property(bc, "", MP.MP_BASE_COLOR)
MEL.connect_material_property(sp, "", MP.MP_SPECULAR)
MEL.connect_material_property(scalar(m, "Roughness", 0.9, -300, 0), "", MP.MP_ROUGHNESS)
MEL.connect_material_property(phot, "", MP.MP_EMISSIVE_COLOR)
# A terrain site (py/prep_sites.py) draws its own ground over a cap of the globe: the globe leaves that cap out
# (HoleDir: the cap centre in the mesh frame, HoleCos: cos of its angular radius; 2 = no hole).
m.set_editor_property("blend_mode", unreal.BlendMode.BLEND_MASKED)
# An illustrative cutaway (AUniverse::UpdateCutaway) also leaves out the 90° wedge where both CutA·n > 0 and CutB·n > 0
# (mesh frame; CutOn = 1 turns it on).
hole = custom(m, "float3 n = normalize(P);" + chr(10) +
                 "if (On > 0.5 && dot(n, A.xyz) > 0.0 && dot(n, B.xyz) > 0.0) return 0.0;" + chr(10) +
                 "return dot(n, D.xyz) > C ? 0.0 : 1.0;", ["P", "D", "C", "A", "B", "On"], F1, -300, 700, "terrain-site hole, cutaway")
wire(hole, [(node(m, unreal.MaterialExpressionLocalPosition, -700, 700), "", "P"), (vec(m, "HoleDir", (0, 0, 1, 0), -700, 760), "", "D"),
            (scalar(m, "HoleCos", 2.0, -700, 820), "", "C"), (vec(m, "CutA", (0, 0, 0, 0), -700, 880), "", "A"),
            (vec(m, "CutB", (0, 0, 0, 0), -700, 940), "", "B"), (scalar(m, "CutOn", 0.0, -700, 1000), "", "On")])
MEL.connect_material_property(hole, "", MP.MP_OPACITY_MASK)
MEL.recompile_material(m); EAL.save_loaded_asset(m)

# ── the Sun ── Eddington limb darkening, colour of a 5772 K blackbody. Disc-centre luminance derived so the drawn disc
# gives exactly the sunlight that lights the bodies: E = L0 (1 − u/3) Ω at 1 AU (≈ 2.4e9 cd/m², the mean being 1.9e9).
# The map only supplies granulation (its luminance relative to its mean); its orange tint is an artist's choice, dropped.
SUN = PHOT["sun"]
_s = SUN["radius_km"] / 149597870.7
SUN_L0 = PHOT["solar_lux_1au"] / (2 * math.pi * (1 - math.sqrt(1 - _s * _s)) * (1 - SUN["limb_u"] / 3))
s = fresh_material("M_Sun", f"{D}/Materials")
s.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
sun = custom(s,
    "float mu = saturate(dot(normalize(N), normalize(V)));\n"
    "float g = 1.0 + (dot(C, float3(0.2126, 0.7152, 0.0722)) / Mean - 1.0) * Gran;\n"
    "return Rgb * (I * g * (1.0 - U * (1.0 - mu)));",
    ["C", "Mean", "Rgb", "I", "U", "N", "V", "Gran"], F3, -400, 0, "photosphere, cd/m2")
wire(sun, [(tex_param(s, "Surface", placeholder, -900, 0), "RGB", "C"), (scalar(s, "Mean", MEAN["mean"]["sun"], -900, 250), "", "Mean"),
           (vec(s, "BlackbodyRgb", (*MEAN["sun_rgb"], 1), -900, 350), "", "Rgb"),
           (scalar(s, "Intensity", SUN_L0, -900, 500), "", "I"), (scalar(s, "LimbU", SUN["limb_u"], -900, 600), "", "U"),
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
    "return C * S * E * (f / 3.14159265) * Vis * Flux;",
    ["C", "S", "E", "N", "V", "L", "Trans", "Vis", "Flux"], F3, -400, 0, "ring radiance, cd/m2")
ring_ecl = eclipse_node(r, placeholder, -1000, 1200)
wire(ring, [(t_ring, "RGB", "C"), (scalar(r, "AlbedoScale", 1.0, -1000, 250), "", "S"), (scalar(r, "Irradiance", 1400.0, -1000, 350), "", "E"),
            (node(r, NWS, -1000, 450), "", "N"), (node(r, VWS, -1000, 550), "", "V"),
            (vec(r, "SunDir", (1, 0, 0, 0), -1000, 650), "", "L"), (scalar(r, "Transmission", 0.15, -1000, 800), "", "Trans"),
            (ring_ecl, "", "Vis"), (scalar(r, "FluxScale", 1.0, -1000, 900), "", "Flux")])
MEL.connect_material_property(ring, "", MP.MP_EMISSIVE_COLOR)
# the strip's alpha is the opacity at normal incidence; along a slanted line of sight the path through the ring is longer
ring_op = custom(r, "float mu = abs(dot(normalize(N), normalize(V)));\nreturn 1.0 - pow(saturate(1.0 - A), 1.0 / max(mu, 1e-3));",
                 ["A", "N", "V"], F1, -400, 300, "slant opacity")
wire(ring_op, [(t_ring, "A", "A"), (node(r, NWS, -700, 400), "", "N"), (node(r, VWS, -700, 500), "", "V")])
MEL.connect_material_property(ring_op, "", MP.MP_OPACITY)
MEL.recompile_material(r); EAL.save_loaded_asset(r)

# ── sky ── the Milky Way map is galactic equirectangular (as in the web atlas). Sample it by view direction rotated
# Unreal → ecliptic → equatorial J2000 → galactic, scaled so the sky's mean luminance is ~1.5e-4 cd/m² (≈ 22 mag/arcsec²).
# The catalog's stars are drawn as points (below), so the map is the star-free one (py/prep_stars.py) carrying the rest:
# the sky's mean minus the catalog's and the deep-sky images' light spread over 4π.
STARS_META = json.loads((SRC / "stars_meta.json").read_text())
_dso = UNREAL_DIR / "Antrosphere/Data/dso.json"
DSO_LUX = sum(o["lux"] for o in json.loads(_dso.read_text(encoding="utf-8"))["objects"].values()) if _dso.exists() else 0.0
DIFFUSE_NITS = (PHOT["sky_mean_cd_m2"] - (STARS_META["catalog_lux"] + DSO_LUX) / (4 * math.pi)) / STARS_META["diffuse_map_mean"]
log("sky: deep-sky images", f"{DSO_LUX / (4 * math.pi):.3g} cd/m2")
log("sky: catalog", STARS_META["count"], "stars,", f"{STARS_META['catalog_lux'] / (4 * math.pi):.3g} of {PHOT['sky_mean_cd_m2']:.3g} cd/m2")
sky = fresh_material("M_SkyGalactic", f"{D}/Materials")
sky.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
sky.set_editor_property("two_sided", True)
sky.set_editor_property("is_sky", True)
tobj = node(sky, unreal.MaterialExpressionTextureObjectParameter, -1000, 0)
tobj.set_editor_property("parameter_name", "Map")
sky_map = import_file(SOURCE / "T_Sky_Diffuse.png", "/Game/Sky/Textures", "T_Sky_Diffuse")   # always re-imported (prep_stars.py)
sky_map.set_editor_property("address_x", unreal.TextureAddress.TA_WRAP)
sky_map.set_editor_property("srgb", False)                                # 16-bit linear (prep_stars.py)
sky_map.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_HDR_COMPRESSED)
EAL.save_loaded_asset(sky_map)
tobj.set_editor_property("texture", sky_map)
gal = custom(sky,
    "float3 d = -normalize(V);\n"
    "float3 e = float3(d.x, -d.y, d.z);\n"
    "const float c = 0.917482062, s = 0.397777156;\n"
    "float3 q = float3(e.x, e.y * c - e.z * s, e.y * s + e.z * c);\n"
    "float3 g = float3(-0.0548755604 * q.x - 0.8734370902 * q.y - 0.4838350155 * q.z,\n"
    "                   0.4941094279 * q.x - 0.44482963 * q.y + 0.7469822445 * q.z,\n"
    "                  -0.867666149 * q.x - 0.1980763734 * q.y + 0.4559837762 * q.z);\n"
    "float2 uv = float2(0.5 - atan2(g.y, g.x) / (2.0 * PI), 0.5 + asin(clamp(g.z, -1.0, 1.0)) / PI);\n"   # map: b = +90° at the bottom
    "return Map.SampleLevel(MapSampler, uv, 0).rgb * Nits + View + Disk;",
    ["V", "Map", "Nits", "View", "Disk"], F3, -400, 0, "galactic sky, cd/m2")
wire(gal, [(node(sky, VWS, -1000, -200), "", "V"), (tobj, "", "Map"),
           (scalar(sky, "Nits", DIFFUSE_NITS, -1000, 250), "", "Nits"),
           (node(sky, unreal.MaterialExpressionSkyAtmosphereViewLuminance, -1000, 350), "", "View"),
           (node(sky, unreal.MaterialExpressionSkyAtmosphereLightDiskLuminance, -1000, 450), "", "Disk")])
MEL.connect_material_property(gal, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(sky); EAL.save_loaded_asset(sky)

# ── catalog stars ── (C++ builds one quad per star from Data/stars.bin, at StarRadius around the camera, which stays at
# the origin). A star is a point source: illuminance E = 10^LogLux lux spread over a Gaussian PSF of Sigma pixels, so
# its peak luminance is E / (2π σ² Ω_px) and its total light is exactly E at any zoom. Colour: a blackbody at the star's
# temperature. With glare on (G), every point source also gets the eye's veiling glare, the same CIE 146:2002 equation
# as the Sun's: L = E · (10/θ³ + (5/θ² + 0.1p/θ)(1 + (A/62.5)⁴) + 0.0025p), θ in degrees (≥ 0.1°). The quad is resized
# in the vertex shader to where that glare falls to 0.1 % of white at the current exposure (WhiteNits = 1.2 · 2^EV100),
# so Jupiter in a night-sky exposure has its ~1° halo and a faint star none. The same material draws the glare of
# planets and moons (C++, one quad each, Core = 0: their disc is drawn by itself) from their illuminance at the camera.
st = fresh_material("M_StarPoints", f"{D}/Materials")
st.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
st.set_editor_property("blend_mode", unreal.BlendMode.BLEND_ADDITIVE)
st.set_editor_property("two_sided", True)
STAR_HALF = """float E = exp2(LogLux.x * 3.32192809);
float h = HalfPx;
if (GlareOn > 0.5) h = max(h, min(MaxPx, pow(10.0 * E / (0.001 * White), 1.0 / 3.0) * 0.01745329 / Px));
"""
st_px = scalar(st, "PixelRadians", 0.001, -1000, 300)
st_hp = scalar(st, "HalfPx", 3.0, -1000, 400)
st_r = scalar(st, "StarRadius", 5.0e12, -1000, 500)
st_h0 = scalar(st, "BakedHalf", 5.0e9, -1000, 600)
st_white = scalar(st, "WhiteNits", 1.0, -1000, 650)
st_gl = scalar(st, "GlareOn", 1.0, -1000, 700)
st_max = scalar(st, "MaxPx", 400.0, -1000, 750)
uv1_v = node(st, unreal.MaterialExpressionTextureCoordinate, -1000, 900)
uv1_v.set_editor_property("coordinate_index", 1)
wpo = custom(st, STAR_HALF +
    "float3 n = normalize(N);\n"
    "float3 a = abs(n.z) < 0.9 ? float3(0, 0, 1) : float3(1, 0, 0);\n"
    "float3 e1 = normalize(cross(n, a)), e2 = cross(n, e1);\n"
    "return (UV.x * e1 + UV.y * e2) * (h * Px * R - H0);",
    ["N", "UV", "HalfPx", "Px", "R", "H0", "LogLux", "White", "GlareOn", "MaxPx"], F3, -400, 600, "quad to ±h pixels")
wire(wpo, [(node(st, NWS, -1000, 800), "", "N"), (node(st, unreal.MaterialExpressionTextureCoordinate, -1000, 850), "", "UV"),
           (st_hp, "", "HalfPx"), (st_px, "", "Px"), (st_r, "", "R"), (st_h0, "", "H0"), (uv1_v, "", "LogLux"),
           (st_white, "", "White"), (st_gl, "", "GlareOn"), (st_max, "", "MaxPx")])
uv1 = node(st, unreal.MaterialExpressionTextureCoordinate, -1000, 0)
uv1.set_editor_property("coordinate_index", 1)
st_em = custom(st, STAR_HALF +
    "float r = length(UV) * h;\n"
    "float3 c = C / max(dot(C, float3(0.2126, 0.7152, 0.0722)), 1e-3);\n"
    "float L = Core * E / (6.2831853 * S * S * Px * Px) * exp(-0.5 * r * r / (S * S));\n"
    "if (GlareOn > 0.5)\n"
    "{\n"
    "    float t = max(r * Px * 57.2957795, 0.1);\n"
    "    float f = 10.0 / (t * t * t) + (5.0 / (t * t) + 0.1 * P / t) * (1.0 + pow(Age / 62.5, 4.0)) + 0.0025 * P;\n"
    "    L += E * f * smoothstep(0.0, 1.0, (1.0 - length(UV)) * 2.0);\n"
    "}\n"
    "return c * L * Gain;",
    ["UV", "LogLux", "C", "HalfPx", "Px", "S", "Gain", "Core", "White", "GlareOn", "MaxPx", "Age", "P"], F3, -400, 0, "star + glare, cd/m2")
wire(st_em, [(node(st, unreal.MaterialExpressionTextureCoordinate, -1000, -100), "", "UV"), (uv1, "", "LogLux"),
             (node(st, unreal.MaterialExpressionVertexColor, -1000, 100), "", "C"), (st_hp, "", "HalfPx"), (st_px, "", "Px"),
             (scalar(st, "Sigma", 0.8, -1000, 200), "", "S"), (scalar(st, "Gain", 1.0, -1000, 250), "", "Gain"),
             (scalar(st, "Core", 1.0, -1000, 275), "", "Core"), (st_white, "", "White"), (st_gl, "", "GlareOn"),
             (st_max, "", "MaxPx"), (scalar(st, "Age", PHOT["glare"]["age"], -1000, 1000), "", "Age"),
             (scalar(st, "Pigment", PHOT["glare"]["pigment"], -1000, 1050), "", "P")])
MEL.connect_material_property(st_em, "", MP.MP_EMISSIVE_COLOR)
MEL.connect_material_property(wpo, "", MP.MP_WORLD_POSITION_OFFSET)
MEL.recompile_material(st); EAL.save_loaded_asset(st)

# ── Earth's cloud layer ── a translucent shell at the cloud-top height. Reflectance = map · k, opacity = reflectance /
# thick-deck albedo: a Lambert deck of albedo CloudThick where thick, ground showing through where thin.
# Always shaded here (cd/m²), also under the SkyAtmosphere: the engine lights translucent surfaces with the atmosphere's
# transmittance for a viewer at the world origin, which in our moving space reddens and darkens them. The sunbeam's
# transmittance down to the cloud top is computed instead: Rayleigh and Mie optical depth from the Chapman function
# (Schüler 2012 approximation) with the same coefficients as the SkyAtmosphere, ozone as a thin layer at 25 km
# (Unreal's default profile, column optical depth 15 km × absorption), and none once the Sun is below the limb.
EARTH = PHOT["earth"]
ATMO = next(x for x in bodies if x["id"] == "earth")["atmo"]
TC = unreal.TextureCompressionSettings
earth_clouds = texture("T_Earth_Clouds", "/Game/Earth/Textures", srgb=False, compression=TC.TC_GRAYSCALE)
earth_night = texture("T_Earth_Night", "/Game/Earth/Textures")
cl = fresh_material("M_Cloud", f"{D}/Materials")
cl.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
cl.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
t_cl = tex_param(cl, "Clouds", earth_clouds, -1000, 0, unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_GRAYSCALE)
cl_ecl = eclipse_node(cl, placeholder, -1000, 1500)
cl_at = scalar(cl, "CloudThick", EARTH["cloud_thick_albedo"], -1000, 400)
op = custom(cl, "return saturate(C * K / At);", ["C", "K", "At"], F1, -400, 300, "cloud opacity")
wire(op, [(t_cl, "R", "C"), (scalar(cl, "CloudK", MEAN["earth"]["cloud_k"], -1000, 500), "", "K"), (cl_at, "", "At")])
cl_em = custom(cl, """struct FAir
{
    float Ch(float X, float h, float mu)
    {
        float c = sqrt(X + h);
        if (mu >= 0) return c / (c * mu + 1) * exp(-h);
        float x0 = sqrt(1 - mu * mu) * (X + h), c0 = sqrt(x0);
        return 2 * c0 * exp(X - x0) - c / (1 - c * mu) * exp(-h);
    }
};
FAir A;
float mu = dot(normalize(N), normalize(L));
float r = Rp + Hc;
if (mu <= -sqrt(max(0.0, 1 - (Rp / r) * (Rp / r)))) return 0;
float3 tau = BR * HR * A.Ch(Rp / HR, Hc / HR, mu) + BM * HM * A.Ch(Rp / HM, Hc / HM, mu);
float s = r / (Rp + 25.0);
tau += O3 / sqrt(max(1e-4, 1 - s * s * (1 - mu * mu)));
return At * E * saturate(mu) / 3.14159265 * exp(-tau) * Vis * Flux * lerp(1.0, Ph, PhaseOn);""",
    ["At", "E", "N", "L", "Vis", "Flux", "Rp", "Hc", "BR", "HR", "BM", "HM", "O3", "Ph", "PhaseOn"], F3, -400, 0,
    "cloud-top radiance, cd/m2 (sunlight through the air above)")
wire(cl_em, [(cl_at, "", "At"), (scalar(cl, "Irradiance", 128000.0, -1000, 600), "", "E"), (node(cl, NWS, -1000, 700), "", "N"),
             (vec(cl, "SunDir", (1, 0, 0, 0), -1000, 800), "", "L"), (cl_ecl, "", "Vis"),
             (scalar(cl, "FluxScale", 1.0, -1000, 900), "", "Flux"),
             (scalar(cl, "PlanetRadiusKm", 6371.0, -1000, 1000), "", "Rp"), (scalar(cl, "CloudTopKm", EARTH["cloud_top_km"], -1000, 1050), "", "Hc"),
             (vec(cl, "RayleighPerKm", (*[v * 1000 for v in ATMO["rayleigh"]], 0), -1000, 1100), "", "BR"),
             (scalar(cl, "RayleighHeightKm", ATMO["hR"] / 1000, -1000, 1150), "", "HR"),
             (scalar(cl, "MieExtinctionPerKm", ATMO["mie"] * 1000 * 1.11, -1000, 1200), "", "BM"),
             (scalar(cl, "MieHeightKm", ATMO["hM"] / 1000, -1000, 1250), "", "HM"),
             (vec(cl, "OzoneTau", (0.00065 * 15, 0.001881 * 15, 0.000085 * 15, 0), -1000, 1300), "", "O3"),
             # Earth's measured phase curve, off while the engine lights the ground (under the SkyAtmosphere)
             (phase_node(cl, -1000, 1700), "", "Ph"), (scalar(cl, "PhaseOn", 1.0, -1000, 1400), "", "PhaseOn")])
MEL.connect_material_property(cl_em, "", MP.MP_EMISSIVE_COLOR)
MEL.connect_material_property(op, "", MP.MP_OPACITY)
MEL.recompile_material(cl); EAL.save_loaded_asset(cl)

# ── glare ── the Sun's veiling glare in a human eye (CIE 146:2002, Data/photometry.json "glare"), drawn on a small sphere
# around the camera over everything. The Sun's disc is integrated with 19 samples (its own size matters up close).
GL = PHOT["glare"]
g = fresh_material("M_Glare", f"{D}/Materials")
g.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
g.set_editor_property("blend_mode", unreal.BlendMode.BLEND_ADDITIVE)
g.set_editor_property("two_sided", True)
for k, v in [("disable_depth_test", True), ("use_translucency_vertex_fog", False), ("apply_fogging", False)]:
    try:
        g.set_editor_property(k, v)
    except Exception as e:
        log("glare material: no", k, e)
glare = custom(g,
    "float3 d = -normalize(V), s = normalize(S);\n"
    "float3 a = normalize(cross(s, abs(s.z) < 0.9 ? float3(0, 0, 1) : float3(1, 0, 0))), b = cross(s, a);\n"
    "float ageK = 1.0 + pow(Age / 62.5, 4.0);\n"
    "float ph = atan2(dot(d, b), dot(d, a)) / 6.2831853 + 0.5;\n"
    "float u = ph * 240.0, i0 = floor(u), fr = smoothstep(0.0, 1.0, u - i0);\n"
    "float h0 = frac(sin(i0 * 12.9898) * 43758.5453), h1 = frac(sin(fmod(i0 + 1.0, 240.0) * 12.9898) * 43758.5453);\n"
    "float n = lerp(h0, h1, fr);\n"
    "float len = 1.0 + 5.0 * frac(sin(floor(ph * 60.0) * 78.233) * 12345.678);\n"
    "float f = 0;\n"
    "// 19 samples stand for the disc: each one's glare is smoothed over its share of it, and the needles (a point-source\n"
    "// effect) fade out once the disc is more than a degree or two wide\n"
    "float tmin = max(0.1, 0.3 * degrees(Rs));\n"
    "float cor = Corona * saturate(1.5 - degrees(Rs) / 2.0);\n"
    "for (int i = 0; i < 19; i++)\n"
    "{\n"
    "    // centre, 6 at 0.5 r, 12 at 0.87 r (equal-area rings)\n"
    "    float rr = i == 0 ? 0.0 : (i < 7 ? 0.5 : 0.87);\n"
    "    float ph = i == 0 ? 0.0 : (i < 7 ? (i - 1) * 1.0471976 : (i - 7) * 0.5235988 + 0.2617994);\n"
    "    float3 q = normalize(s + tan(Rs) * rr * (cos(ph) * a + sin(ph) * b));\n"
    "    float t = max(degrees(acos(clamp(dot(d, q), -1.0, 1.0))), tmin);\n"
    "    float m = 1.0 + cor *(4.0 * n * n * n - 1.0) * saturate(1.5 - t / len);\n"
    "    f += (10.0 / (t * t * t) * m + (5.0 / (t * t) + 0.1 * P / t) * ageK + 0.0025 * P) * saturate((100.0 - t) / 10.0);\n"
    "}\n"
    "return Rgb * (E * f / 19.0);",
    ["V", "S", "Rs", "E", "Age", "P", "Rgb", "Corona"], F3, -400, 0, "veiling glare, cd/m2")
wire(glare, [(node(g, VWS, -1000, 0), "", "V"), (vec(g, "SunDir", (1, 0, 0, 0), -1000, 100), "", "S"),
             (scalar(g, "SunRadius", 0.00465, -1000, 200), "", "Rs"), (scalar(g, "Illuminance", 0.0, -1000, 300), "", "E"),
             (scalar(g, "Age", GL["age"], -1000, 400), "", "Age"), (scalar(g, "Pigment", GL["pigment"], -1000, 500), "", "P"),
             (vec(g, "BlackbodyRgb", (*MEAN["sun_rgb"], 1), -1000, 600), "", "Rgb"),
             (scalar(g, "Corona", GL.get("ciliary_corona", 0.8), -1000, 700), "", "Corona")])
MEL.connect_material_property(glare, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(g); EAL.save_loaded_asset(g)
log("materials ok")

# ── comets ── (C++ Comets.cpp: coma, dust and ion tail as blobs of light, offsets from the nucleus in km). Each blob is
# placed in the scaled space like the bodies (camera-relative km, log-compressed beyond NearKm along its line of sight)
# and drawn as a Gaussian of σ km holding I candela: luminance I / (2π σ²), independent of distance, as surface
# brightness is (UV1 = log10 I, log10 σ: procedural-mesh UVs are half floats). Below a pixel σ is held at 0.8 px and the luminance drops with it, so the total light stays true.
cm = fresh_material("M_CometBlob", f"{D}/Materials")
cm.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
cm.set_editor_property("blend_mode", unreal.BlendMode.BLEND_ADDITIVE)
cm.set_editor_property("two_sided", True)
cm_uv1 = node(cm, unreal.MaterialExpressionTextureCoordinate, -1200, 300)
cm_uv1.set_editor_property("coordinate_index", 1)
cm_nuc = vec(cm, "NucleusKm", (1e8, 0, 0, 0), -1200, 400)
cm_near = scalar(cm, "NearKm", 4.0e6, -1200, 500)
cm_px = scalar(cm, "PixelRadians", 0.001, -1200, 600)
cm_uv0 = node(cm, unreal.MaterialExpressionTextureCoordinate, -1200, 700)
cm_local = node(cm, unreal.MaterialExpressionLocalPosition, -1200, 800)
COMET_VS = """float3 P = Nuc.xyz + Off;
float D = max(length(P), 1.0);
float S = D <= Near ? 1.0 : Near * (1.0 + log(D / Near)) / D;
float sig = max(exp2(I.y * 3.32192809), 0.8 * Px * D);
float3 n = P / D;
float3 a = abs(n.z) < 0.9 ? float3(0, 0, 1) : float3(1, 0, 0);
float3 e1 = normalize(cross(n, a)), e2 = cross(n, e1);
"""
cm_wpo = custom(cm, COMET_VS + "return (P + (UV.x * e1 + UV.y * e2) * min(3.0 * sig, 0.5 * D)) * S * 100000.0 - Off;",
                ["Nuc", "Off", "Near", "Px", "I", "UV"], F3, -700, 600, "blob in the scaled space")
wire(cm_wpo, [(cm_nuc, "", "Nuc"), (cm_local, "", "Off"), (cm_near, "", "Near"), (cm_px, "", "Px"), (cm_uv1, "", "I"), (cm_uv0, "", "UV")])
# In the pixel shader LocalPosition already carries the WPO, so the blob's distance is recovered from the pixel's own
# camera distance in the scaled space instead (inverse of the log compression; the quad spans only 3σ of it).
COMET_PS = """float Ds = length(W - Cam) / 100000.0;
float D = Ds <= Near ? Ds : Near * exp(Ds / Near - 1.0);
float sig = max(exp2(I.y * 3.32192809), 0.8 * Px * D);
float sm = sig * 1000.0;
float3 c = C / max(dot(C, float3(0.2126, 0.7152, 0.0722)), 1e-3);
float k = min(1.0, 0.5 * D / (3.0 * sig));   // the quad is held to half the blob's distance (camera inside a blob)
return c * exp2(I.x * 3.32192809) / (6.2831853 * sm * sm) * exp(-4.5 * k * k * dot(UV, UV)) * Gain;"""
cm_em = custom(cm, COMET_PS, ["W", "Cam", "Near", "Px", "I", "UV", "C", "Gain"], F3, -200, 0, "blob, cd/m2 (I / 2πσ² · Gaussian)")
wire(cm_em, [(node(cm, unreal.MaterialExpressionWorldPosition, -450, -100), "", "W"),
             (node(cm, unreal.MaterialExpressionCameraPositionWS, -450, -50), "", "Cam"), (cm_near, "", "Near"),
             (cm_px, "", "Px"), (cm_uv1, "", "I"), (node(cm, unreal.MaterialExpressionTextureCoordinate, -450, 150), "", "UV"),
             (node(cm, unreal.MaterialExpressionVertexColor, -450, 0), "", "C"), (scalar(cm, "Gain", 1.0, -450, 200), "", "Gain")])
MEL.connect_material_property(cm_em, "", MP.MP_EMISSIVE_COLOR)
MEL.connect_material_property(cm_wpo, "", MP.MP_WORLD_POSITION_OFFSET)
MEL.recompile_material(cm); EAL.save_loaded_asset(cm)

# ── deep sky ── (C++ LoadDeepSky; Data/dso.json from py/prep_dso.py): galaxies, nebulae and clusters as gnomonic
# images (north up, east left), linear 16-bit RGB. NitsPerUnit = E / (mean Y · W·H · Ω of the centre texel), so the image
# carries exactly the object's catalogue light; texels off-centre subtend Ω·cos³θ, hence the 1/cos³θ.
ds = fresh_material("M_DeepSky", f"{D}/Materials")
ds.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
ds.set_editor_property("blend_mode", unreal.BlendMode.BLEND_ADDITIVE)
ds.set_editor_property("two_sided", True)
ds_img = tex_param(ds, "Image", sky_map, -900, 0, unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_COLOR)
ds_em = custom(ds, "float2 t = (2.0 * UV - 1.0) * float2(Tw, Th);\n"
                   "float c = rsqrt(1.0 + dot(t, t));\n"
                   "return max(C, 0.0) * K / (c * c * c);",
               ["C", "UV", "Tw", "Th", "K"], F3, -400, 0, "catalogue light over the image, cd/m2")
wire(ds_em, [(ds_img, "RGB", "C"), (node(ds, unreal.MaterialExpressionTextureCoordinate, -900, 250), "", "UV"),
             (scalar(ds, "TanHalfW", 0.01, -900, 300), "", "Tw"), (scalar(ds, "TanHalfH", 0.01, -900, 350), "", "Th"),
             (scalar(ds, "NitsPerUnit", 1.0, -900, 400), "", "K")])
MEL.connect_material_property(ds_em, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(ds); EAL.save_loaded_asset(ds)
DSO_JSON = UNREAL_DIR / "Antrosphere/Data/dso.json"
for oid, orec in (json.loads(DSO_JSON.read_text(encoding="utf-8"))["objects"].items() if DSO_JSON.exists() else []):
    png = UNREAL_DIR / orec["file"]
    name = orec["texture"]
    if not png.exists():
        continue
    asset = UNREAL_DIR / "Antrosphere/Content/Universe/DeepSky" / f"{name}.uasset"
    if EAL.does_asset_exist(f"{D}/DeepSky/{name}") and asset.exists() and asset.stat().st_mtime > png.stat().st_mtime:
        continue
    if EAL.does_asset_exist(f"{D}/DeepSky/{name}"):
        EAL.delete_asset(f"{D}/DeepSky/{name}")
    t = import_file(png, f"{D}/DeepSky", name)
    t.set_editor_property("srgb", False)                                        # linear 16-bit (prep_dso.py)
    t.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_HDR_COMPRESSED)
    t.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
    t.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
    EAL.save_loaded_asset(t)

# ── the Milky Way from outside ── (C++ shows it once the camera leaves the Sun's neighbourhood; Data/milkyway.json and
# the volume atlas from py/prep_milkyway.py). Ray-marched on a shell around the camera: per step the light emitted
# (cd/m² per kpc) times the transmission of the dust before it, each channel through its own optical depth
# (CCM89 A_ch/A_V), the step treated exactly for constant emission and dust: ΔL = j (1 − e^(−κΔs)) / κ · e^(−τ).
# Steps follow the structure: ~¼ of the height above the plane (+60 pc) vertically, ≤ 120 pc (more far from the plane)
# along it, jittered per pixel within the step. Directions: Unreal → ecliptic (y flipped) → galactocentric (Row0..2).
MW_JSON = UNREAL_DIR / "Antrosphere/Data/milkyway.json"
if MW_JSON.exists() and (SOURCE / "T_MilkyWay.png").exists():
    MW = json.loads(MW_JSON.read_text(encoding="utf-8"))
    G_, E_ = MW["grid"], MW["encoding"]
    mw_tex_path = f"{D}/Textures/T_MilkyWay"
    mw_asset = UNREAL_DIR / "Antrosphere/Content/Universe/Textures/T_MilkyWay.uasset"
    if EAL.does_asset_exist(mw_tex_path) and mw_asset.exists() and mw_asset.stat().st_mtime > (SOURCE / "T_MilkyWay.png").stat().st_mtime:
        mw_tex = unreal.load_asset(mw_tex_path)
    else:
        if EAL.does_asset_exist(mw_tex_path):
            EAL.delete_asset(mw_tex_path)
        mw_tex = import_file(SOURCE / "T_MilkyWay.png", f"{D}/Textures", "T_MilkyWay")
        mw_tex.set_editor_property("srgb", False)
        mw_tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_HDR)   # RGBA16F, no blocks
        mw_tex.set_editor_property("mip_gen_settings", unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
        mw_tex.set_editor_property("never_stream", True)
        mw_tex.set_editor_property("filter", unreal.TextureFilter.TF_BILINEAR)
        mw_tex.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
        mw_tex.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
        EAL.save_loaded_asset(mw_tex)
    ls_path = f"{D}/Textures/T_LensStars"
    ls_asset = UNREAL_DIR / "Antrosphere/Content/Universe/Textures/T_LensStars.uasset"
    if (SOURCE / "T_LensStars.exr").exists() and not (EAL.does_asset_exist(ls_path) and ls_asset.exists()
                                                       and ls_asset.stat().st_mtime > (SOURCE / "T_LensStars.exr").stat().st_mtime):
        if EAL.does_asset_exist(ls_path):
            EAL.delete_asset(ls_path)
        ls_tex = import_file(SOURCE / "T_LensStars.exr", f"{D}/Textures", "T_LensStars")
        ls_tex.set_editor_property("srgb", False)
        ls_tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_HDR_COMPRESSED)   # BC6H
        ls_tex.set_editor_property("address_x", unreal.TextureAddress.TA_WRAP)
        ls_tex.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
        EAL.save_loaded_asset(ls_tex)
    ls_tex = unreal.load_asset(ls_path) if EAL.does_asset_exist(ls_path) else mw_tex
    gx = fresh_material("M_Galaxy", f"{D}/Materials")
    gx.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
    gx.set_editor_property("blend_mode", unreal.BlendMode.BLEND_ADDITIVE)
    gx.set_editor_property("two_sided", True)
    gvol = node(gx, unreal.MaterialExpressionTextureObjectParameter, -1000, 0)
    gvol.set_editor_property("parameter_name", "Volume")
    gvol.set_editor_property("texture", mw_tex)
    n_, nz_, tl_ = G_["n"], G_["nz"], G_["tiles"]
    kr = MW["dust_rgb_over_v"]
    # Sgr A* (py/prep_blackhole.py): flow model constants, the NSC sky table, the disc axis
    BHJ = json.loads((UNREAL_DIR / "Antrosphere/Data/blackhole.json").read_text(encoding="utf-8"))
    bh_spin, FL_ = BHJ["spin_galactic"], BHJ["flow"]
    bh_mu, bh_sig, bh_f = 2.0, FL_["sigma"], FL_["f_later"]
    bh_col = FL_["colour_visible"]
    NS_, HS_ = BHJ["nsc"], BHJ["m87"]["host"]
    bh_nr, bh_nc = len(NS_["r_pc"]), len(NS_["cos"])
    assert (len(HS_["r_pc"]), len(HS_["cos"])) == (bh_nr, bh_nc) and NS_["r_pc"][0] == HS_["r_pc"][0] == 1e-3
    bh_table = ", ".join(f"{v:.5g}" for T_ in (NS_, HS_) for row in T_["cd_m2"] for v in row)
    bh_front = ", ".join(f"{v:.5g}" for T_ in (NS_, HS_) for v in T_["front_cd_m2"])
    bh_ncol, bh_rgpc = NS_["colour"], BHJ["rg_km"] / 3.0856775814913673e13
    TD_ = json.loads((UNREAL_DIR / "Antrosphere/Data/thindisc.json").read_text(encoding="utf-8"))
    td_n = len(next(iter(TD_["spins"].values()))["F_quarter"])
    td_ns = len(TD_["spins"])   # spins in table order (DiscSel), py/blackhole/thin_disc.py SPINS
    td_fq = ", ".join(f"{v:.5g}" for k in TD_["spins"] for v in TD_["spins"][k]["F_quarter"])
    td_bb = TD_["blackbody"]
    td_nt = len(td_bb["log10_cd_m2"])
    td_ll = ", ".join(f"{v:.5g}" for v in td_bb["log10_cd_m2"])
    td_rgb = ", ".join(f"float3({c[0]:.5g}, {c[1]:.5g}, {c[2]:.5g})" for c in td_bb["rgb"])

    def disc_eval(rc, gk, mu, phi):
        """HLSL: the thin disc's light where a ray crosses the equator at BL radius rc, seen with total shift gk (emitter →
        camera) at limb cosine mu; adds to Ldisc behind the transmission so far, then dims it (opacity α, outer taper)."""
        return f"""{{
                                float xd = clamp(log(max({rc}, dRI) / dRI) / log({TD_['r_max_M']} / dRI) * {td_n - 1}.0, 0.0, {td_n - 1}.0 - 1e-4);
                                int id = (int)xd;
                                int ib = (int)(DiscSel + 0.5) * {td_n} + id;
                                float Teff = DiscT * lerp(DFQ[ib], DFQ[ib + 1], xd - id);
                                float lt = log10(max(({gk}) * Teff, 1.0));
                                float xt = (lt - {td_bb['logT0']}) / ({td_bb['logT1'] - td_bb['logT0']}) * {td_nt - 1}.0;
                                if (xt > 0.0)
                                {{
                                    xt = min(xt, {td_nt - 1}.0 - 1e-4);
                                    int it = (int)xt;
                                    float ft = xt - it;
                                    float mu = saturate({mu});
                                    // turbulent streaks (X; illustrative, labelled): ±log-normal light, ragged outer edge
                                    float nz = 0.0;
                                    if (DiscTex > 0.0)
                                    {{
                                        float dph_ = {phi};
                                        float om_ = 1.0 / (pow({rc}, 1.5) + aK), lr_ = log({rc});
                                        nz = DiscTex * lerp(DN.at(lr_, dph_, om_, DiscAge2, DiscSeed2), DN.at(lr_, dph_, om_, DiscAge1, DiscSeed1), DiscW1);
                                    }}
                                    float tp = saturate((DiscRout * (1.0 + 0.06 * nz) - ({rc})) / ({TD_['taper']} * DiscRout));
                                    float al = tp * tp * (3.0 - 2.0 * tp);
                                    Ldisc += trans * al * pow(10.0, lerp(DLL[it], DLL[it + 1], ft)) * (1.0 + 2.06 * mu) / 2.373
                                             * lerp(DRGB[it], DRGB[it + 1], ft) * exp(1.6 * nz);
                                    trans *= 1.0 - al;
                                }}
                            }}"""

    # a straight leg (outside the traced region: bending < 1e-3 rad) from point P0 along direction Dl (galactic axes or
    # the spin frame, as the caller's SPN-dot says), length smax: its crossing of the disc plane, with the geodesic's own
    # E, L (Lz/E = λ) and the camera factor gk0
    def disc_leg(P0, Dl, zof, smax, lam, gk0, phi):
        return f"""if (dOn && trans >= 1e-3)
        {{
            float zz0 = {zof.format(P0)}, zzd = {zof.format(Dl)};
            float sx = abs(zzd) > 1e-6 ? -zz0 / zzd : -1.0;
            if (sx > 0.0 && sx < {smax})
            {{
                float3 Pc = {P0} + sx * {Dl};
                float rc = length(Pc);
                if (rc > dRI && rc < DiscRout)
                {{
                    float ut = (pow(rc, 1.5) + aK) / (pow(rc, 0.75) * sqrt(pow(rc, 1.5) - 3.0 * sqrt(rc) + 2.0 * aK));
                    float gk = ({gk0}) / (ut * (1.0 - ({lam}) / (pow(rc, 1.5) + aK)));
                    if (gk > 0.0)
                    {disc_eval("rc", "gk", "abs(zzd)", phi)}
                }}
            }}
        }}"""
    leg_near = disc_leg("o", "rd0", "dot({}, SPN)", "length(ko - o)", "KF.L / KF.E", "kgf / KF.E", "atan2(dot(Pc, ky), dot(Pc, kx))")
    ev_traced = disc_eval("rc", "g * kgf", "abs(pt + s * (ptn - pt)) * g / rc", "ph + s * (phn - ph)")
    leg_far = disc_leg("X", "Vv", "{}.z", "1e30", "KF.L / KF.E", "kgf / KF.E", "atan2(Pc.y, Pc.x)")
    leg_flat = disc_leg("o", "rd0", "dot({}, SPN)", "1e30", "dot(Lv, SPN)", "gcam", "atan2(dot(Pc, ky), dot(Pc, kx))")
    GALAXY_PS = f"""if (W <= 0.0) return 0;
float3 v = -normalize(V);
float3 e = float3(v.x, -v.y, v.z);
float3 rd = normalize(float3(dot(R0.xyz, e), dot(R1.xyz, e), dot(R2.xyz, e)));
float3 ro = Cam.xyz;
// Sgr A*: Schwarzschild null geodesics. BH = camera − hole in units of M = GM/c² (galactocentric axes), BHOn = on.
// In the ray's plane u = M/r obeys u'' = 3u² − u (φ the azimuth from the camera); integrated with RK4 until the ray
// escapes (u ≤ 0: its direction at infinity is the azimuth reached) or falls through the horizon (u ≥ 0.5: black).
// b = r0 sin α / √(1 − 2/r0) for a static observer. Far rays (b > 3000 M) use the weak-field deflection 2(1 − cos α)/b.
float3 Lflow = 0, Lstar = 0, Lnsc = 0;
float bgOn = 1.0, gcam = 1.0, gbg = 1.0;
float pix = length(fwidth(rd));   // the pixel's angular size, for star images
if (BHOn > 0.5)
{{
    float3 o = BH.xyz;
    float r0 = length(o);
    float3 n = o / r0;
    float3 rd0 = rd;
    float ca = dot(rd, n);
    float3 pe = rd - n * ca;
    float sa = length(pe);
    gcam = rsqrt(max(1.0 - 2.0 / r0, 1e-3));   // a static camera sees light blueshifted by (1 − 2/r)^−½
    gbg = gcam;
    int fm = (int)(FlowMode + 0.5);
    if (fm == 2) bgOn = 0.0;                    // the radio view shows the flow alone
    float3 D = rd, T = 0, PA = 0;
    float b = 0;
    bool lensed = false;
    float aK = KerrA;
    // the thin disc (V, py/blackhole/thin_disc.py; kerr.py disc_light is the reference): an opaque Novikov–Thorne disc
    // from the ISCO to DiscRout (tapered over the last 15 %) at DiscT = T scale of the chosen accretion rate; each crossing
    // shows a blackbody at g·T_eff(r) with Chandrasekhar limb darkening, μ = |p_θ|·g/r. Traced in the Kerr loop; outside it
    // (the camera's leg before r_s, the escaping asymptote, rays with b > 3000 M) on straight lines, which bend < 1e-3 rad.
    bool dOn = DiscOn > 0.5 && fm == 1;
    float3 Ldisc = 0;
    float trans = 1.0;
    const float DFQ[{td_ns} * {td_n}] = {{{td_fq}}};
    const float DLL[{td_nt}] = {{{td_ll}}};
    const float3 DRGB[{td_nt}] = {{{td_rgb}}};
    // the streaks: value-noise fbm over (ln r, cos φ′, sin φ′), φ′ = φ − Ω(r)·age, i.e. a pattern born DiscAge (GM/c³) ago
    // and sheared since by the Keplerian rotation; two staggered generations cross-fade (DiscW1) so it renews smoothly.
    // Real discs are turbulent (MRI) and shear it into such streaks; this pattern only illustrates that.
    struct DiscNoise
    {{
        float h(float3 p) {{ p = frac(p * 0.3183099 + 0.1); p *= 17.0; return frac(p.x * p.y * p.z * (p.x + p.y + p.z)); }}
        float vn(float3 x)
        {{
            float3 i = floor(x), f = frac(x);
            f = f * f * (3.0 - 2.0 * f);
            return lerp(lerp(lerp(h(i), h(i + float3(1, 0, 0)), f.x), lerp(h(i + float3(0, 1, 0)), h(i + float3(1, 1, 0)), f.x), f.y),
                        lerp(lerp(h(i + float3(0, 0, 1)), h(i + float3(1, 0, 1)), f.x), lerp(h(i + float3(0, 1, 1)), h(i + float3(1, 1, 1)), f.x), f.y), f.z);
        }}
        float at(float lr, float ph, float om, float age, float seed)
        {{
            float a = ph - om * age;
            float3 q = float3(lr * 7.0, cos(a) * 1.6, sin(a) * 1.6) + seed * float3(3.1, 7.7, 1.3);
            float sm = 0.0, w = 0.5;
            for (int o = 0; o < 4; o++) {{ sm += w * (vn(q) - 0.5); q = q * float3(2.03, 2.0, 2.0) + 11.3; w *= 0.5; }}
            return sm * 2.0;
        }}
    }};
    DiscNoise DN;
    float dRI;
    {{
        float z1 = 1.0 + pow(1.0 - aK * aK, 1.0 / 3.0) * (pow(1.0 + aK, 1.0 / 3.0) + pow(1.0 - aK, 1.0 / 3.0));
        float z2 = sqrt(3.0 * aK * aK + z1 * z1);
        dRI = 3.0 + z2 - sqrt((3.0 - z1) * (3.0 + z1 + 2.0 * z2));
    }}
    bool kerr = aK > 1e-4 && sa > 1e-7 && r0 > 1.0 + sqrt(1.0 - aK * aK) + 0.05
                && r0 * sa / sqrt(max(1.0 - 2.0 / r0, 1e-6)) <= 3000.0;
    if (kerr)
    {{
        // Kerr (py/blackhole/kerr.py is the numpy reference, checked against Bardeen's critical curve and the a → 0 limit):
        // Boyer–Lindquist, Carter-separated Hamiltonian, p_t = −E, p_φ = L; camera = ZAMO; traced backwards with RK4,
        // step bounded so r, θ and φ change by ≤ 4 % (θ by ≤ 12 % of sin θ near the axis; 4 % vs kerr.py's 2 %: escape
        // directions within 0.06 px, flow 2e-4, Bardeen/Iyer–Hansen checks unchanged, half the steps); ends in the
        // horizon or past R_esc with the weak-field bend left.
        struct KerrF
        {{
            float a, E, L, K;
            // ṗ_r with the null constraint substituted (no r²-sized terms cancel: float32-safe out to 1e5 M)
            void d(float r, float th, float pr, float pt, out float dr, out float dth, out float dph, out float dpr, out float dpt)
            {{
                float sn = sin(th), cs = cos(th);
                float st = max(abs(sn), 1e-7) * (sn < 0.0 ? -1.0 : 1.0);
                float Sg = r * r + a * a * cs * cs, Dl = r * r - 2.0 * r + a * a, Pp = (r * r + a * a) * E - a * L;
                float Nn = 2.0 * E * (r * r - a * a) - 2.0 * (r - 1.0) * a * L;
                dr = Dl * pr / Sg;
                dth = pt / Sg;
                dph = (a * (2.0 * r * E - a * L) / Dl + (L == 0.0 ? 0.0 : L / (st * st))) / Sg;
                dpr = -(Pp * Nn / (Dl * Dl) - (r - 1.0) * K / Dl) / Sg;
                dpt = ((L == 0.0 ? 0.0 : L * L * cs / (st * st * st)) - a * a * E * E * st * cs) / Sg;
            }}
        }};
        const float3 SPN = HoleAxis.xyz;
        float3 kx = normalize(abs(SPN.z) < 0.9 ? cross(SPN, float3(0, 0, 1)) : cross(SPN, float3(1, 0, 0)));
        float3 ky = cross(SPN, kx);
        float ka = aK, kaa = aK * aK;
        // A far camera: GPU acos/atan2/sin are good to ~1e-6–1e-5 rad, which at r = 1e5 moves the camera sideways by
        // ~1 M (seen in tests). Start the BL trace where the camera's straight ray reaches r_s = max(1000, 4b) instead:
        // the bend gathered outside r_s is ~b/r_s² rad (≤ 5e-6 for b = 5). A ZAMO at r_s sees g larger by 1/kgf.
        float3 ko = o;
        float kgf = 1.0;
        {{
            float3 bv = cross(o, rd0);
            float kb2 = dot(bv, bv);
            float rS = max(1000.0, 4.0 * sqrt(kb2));
            if (r0 > rS)
            {{
                ko = o + (-dot(o, rd0) - sqrt(rS * rS - kb2)) * rd0;
                kgf = sqrt((1.0 - 2.0 / rS) / (1.0 - 2.0 / r0));
            }}
        }}
        float3 kc = float3(dot(ko, kx), dot(ko, ky), dot(ko, SPN));
        float3 kv = -float3(dot(rd0, kx), dot(rd0, ky), dot(rd0, SPN));   // the photon arrives along −rd
        float kR2 = dot(kc, kc);
        float r = sqrt(0.5 * ((kR2 - kaa) + sqrt((kR2 - kaa) * (kR2 - kaa) + 4.0 * kaa * kc.z * kc.z)));
        float th = acos(clamp(kc.z / r, -1.0, 1.0)), ph = atan2(kc.y, kc.x);
        float kq = sqrt(r * r + kaa), kst = sin(th), kct = cos(th), ksp = sin(ph), kcp = cos(ph);
        float3 er = normalize(float3(r / kq * kst * kcp, r / kq * kst * ksp, kct));
        float3 et = normalize(float3(kq * kct * kcp, kq * kct * ksp, -r * kst));
        float3 ep = float3(-ksp, kcp, 0.0);
        float kS = r * r + kaa * kct * kct, kD = r * r - 2.0 * r + kaa, kA = (r * r + kaa) * (r * r + kaa) - kaa * kD * kst * kst;
        KerrF KF;
        KF.a = ka;
        KF.L = kst * sqrt(kA / kS) * dot(kv, ep);
        if (abs(KF.L) < 3e-3) KF.L = 0.0;   // over the pole: cross the axis smoothly
        KF.E = sqrt(kS * kD / kA) + 2.0 * ka * r / kA * KF.L;
        float pr = sqrt(kS / kD) * dot(kv, er), pt = sqrt(kS) * dot(kv, et);
        KF.K = pt * pt + (KF.L - ka * KF.E * kst * kst) * (KF.L - ka * KF.E * kst * kst) / max(kst * kst, 1e-12);   // Carter, θ side
        gbg = kgf / KF.E;
        float rp = 1.0 + sqrt(1.0 - kaa);
        float z1 = 1.0 + pow(1.0 - kaa, 1.0 / 3.0) * (pow(1.0 + ka, 1.0 / 3.0) + pow(1.0 - ka, 1.0 / 3.0));
        float z2 = sqrt(3.0 * kaa + z1 * z1);
        float RI = 3.0 + z2 - sqrt((3.0 - z1) * (3.0 + z1 + 2.0 * z2));
        float dI = pow(RI, 0.75) * sqrt(pow(RI, 1.5) - 3.0 * sqrt(RI) + 2.0 * ka);
        float EI = (pow(RI, 1.5) - 2.0 * sqrt(RI) + ka) / dI, LI = (RI * RI - 2.0 * ka * sqrt(RI) + kaa) / dI;
        float resc = max(1000.0, 1.5 * r);
        float gp = fm == 2 ? 3.0 : FlowGPow;   // I_nu ∝ g^(3 − α)
        float fsum = 0.0, nc = 0.0;
        bool esc = false;
        // the disc on the camera's straight leg, camera → r_s (galactic axes; λ = L/E of the geodesic, kgf the camera)
        {leg_near}
        for (int k = 0; k < 3000; k++)
        {{
            float a1, b1, c1, d1, e1, a2, b2, c2, d2, e2_, a3, b3, c3, d3, e3, a4, b4, c4, d4, e4;
            KF.d(r, th, pr, pt, a1, b1, c1, d1, e1);
            // θ also by ≤ 3κ|sin θ| when L ≠ 0: rays skimming the spin axis meet a stiff L²/sin³θ barrier (kerr.py)
            float h = -0.04 / max(max(max(abs(a1) / min(r, max(r - rp, 1e-6) * 4.0), abs(b1)), max(abs(c1), 1e-9)),
                                  KF.L == 0.0 ? 0.0 : abs(b1) / (3.0 * max(abs(sin(th)), 1e-7)));
            KF.d(r + 0.5 * h * a1, th + 0.5 * h * b1, pr + 0.5 * h * d1, pt + 0.5 * h * e1, a2, b2, c2, d2, e2_);
            KF.d(r + 0.5 * h * a2, th + 0.5 * h * b2, pr + 0.5 * h * d2, pt + 0.5 * h * e2_, a3, b3, c3, d3, e3);
            KF.d(r + h * a3, th + h * b3, pr + h * d3, pt + h * e3, a4, b4, c4, d4, e4);
            float rn = r + h / 6.0 * (a1 + 2.0 * a2 + 2.0 * a3 + a4);
            float thn = th + h / 6.0 * (b1 + 2.0 * b2 + 2.0 * b3 + b4);
            float phn = ph + h / 6.0 * (c1 + 2.0 * c2 + 2.0 * c3 + c4);
            float prn = pr + h / 6.0 * (d1 + 2.0 * d2 + 2.0 * d3 + d4);
            float ptn = pt + h / 6.0 * (e1 + 2.0 * e2_ + 2.0 * e3 + e4);
            if (fm > 0)
            {{
                float c0 = cos(th), cn = cos(thn);
                if (c0 * cn <= 0.0 && c0 != cn)
                {{
                    float s = c0 / (c0 - cn);
                    float rc = r + s * (rn - r), prc = pr + s * (prn - pr);
                    if (rc > rp)
                    {{
                        float g;
                        if (rc >= RI)
                        {{
                            float ut = (pow(rc, 1.5) + ka) / (pow(rc, 0.75) * sqrt(pow(rc, 1.5) - 3.0 * sqrt(rc) + 2.0 * ka));
                            g = 1.0 / (ut * (KF.E - KF.L / (pow(rc, 1.5) + ka)));
                        }}
                        else
                        {{
                            float Dc = rc * rc - 2.0 * rc + kaa, Pm = EI * (rc * rc + kaa) - ka * LI;
                            float ur = -sqrt(max(Pm * Pm - Dc * (rc * rc + (LI - ka * EI) * (LI - ka * EI)), 0.0)) / (rc * rc);
                            float ut = ((rc * rc + kaa) / Dc * Pm - ka * (ka * EI - LI)) / (rc * rc);
                            float uph = (ka / Dc * Pm - (ka * EI - LI)) / (rc * rc);
                            g = 1.0 / (KF.E * ut - prc * ur - KF.L * uph);
                        }}
                        if (dOn)
                        {{
                            if (rc >= RI && rc < DiscRout && g > 0.0)
                            {ev_traced}
                        }}
                        else
                        {{
                            float xx = (rc - rp) / {bh_sig};
                            float aa = FlowGamma + log(xx + sqrt(xx * xx + 1.0));
                            float J = exp(-0.5 * aa * aa) / ({bh_sig} * sqrt(xx * xx + 1.0));
                            if (g > 0.0) fsum += (nc > 0.0 ? {bh_f} : 1.0) * pow(g, gp) * J;
                        }}
                    }}
                    nc += 1.0;
                }}
            }}
            r = rn; th = thn; ph = phn; pr = prn; pt = ptn;
            if (r < rp + 0.01 || trans < 1e-3) {{ bgOn = 0.0; break; }}   // the horizon, or the opaque disc
            if (r > resc) {{ esc = true; break; }}
        }}
        if (!esc) bgOn = 0.0;
        // the Kerr g already includes the camera's own blueshift
        fsum *= pow(kgf, gp);
        if (fm == 1) Lflow = FlowAmp * fsum * FlowCol.rgb;
        if (fm == 2) Lflow = fsum / EhtRef;
        if (esc)
        {{
            float a1, b1, c1, d1, e1;
            KF.d(r, th, pr, pt, a1, b1, c1, d1, e1);
            a1 = -a1; b1 = -b1; c1 = -c1;   // travel direction of the backward trace
            float q = sqrt(r * r + kaa), st = sin(th), ct = cos(th), sp = sin(ph), cp = cos(ph);
            float3 X = float3(q * st * cp, q * st * sp, r * ct);
            float3 Vv = normalize(float3(r / q * a1 * st * cp + q * (ct * b1 * cp - st * sp * c1),
                                         r / q * a1 * st * sp + q * (ct * b1 * sp + st * cp * c1), a1 * ct - r * st * b1));
            // the disc beyond R_esc, on the escaping asymptote (spin-frame axes)
            {leg_far}
            float Rx = length(X);
            float3 xh = X / Rx;
            float cps = dot(Vv, xh);
            float bb = Rx * sqrt(max(1.0 - cps * cps, 1e-30));
            float dd = 2.0 * (1.0 - cps) / bb;
            float3 tt = -(xh - cps * Vv);
            tt = length(tt) > 1e-12 ? normalize(tt) : 0;
            Vv = cos(dd) * Vv + sin(dd) * tt;
            float3 Xg = X.x * kx + X.y * ky + X.z * SPN;
            D = normalize(Vv.x * kx + Vv.y * ky + Vv.z * SPN);
            PA = Xg - dot(Xg, D) * D;
            lensed = true;
        }}
    }}
    else if (r0 > 2.0 && sa > 1e-7)
    {{
        float3 e2 = pe / sa;
        b = r0 * sa / sqrt(max(1.0 - 2.0 / r0, 1e-6));
        float phiEnd = atan2(sa, ca);
        if (b > 3000.0)
        {{
            phiEnd += 2.0 * (1.0 - ca) / b;
        }}
        else
        {{
            // accretion flow (Gralla, Lupsasca & Marrone 2020, a = 0): at each crossing of the disc plane add f·g^p·J(r),
            // g = ν_obs/ν_em for Keplerian gas outside the ISCO and the Cunningham plunge inside; λ = photon L_z/E.
            const float3 SPIN = HoleAxis.xyz;
            float lam = -b * dot(cross(n, e2), SPIN);
            float zn = dot(n, SPIN), ze = dot(e2, SPIN);
            float gp = fm == 2 ? 3.0 : FlowGPow;   // I_nu ∝ g^(3 − α)
            float fsum = 0.0, nc = 0.0;
            float u = 1.0 / r0;
            float w = (ca >= 0.0 ? -1.0 : 1.0) * sqrt(max(1.0 / (b * b) - u * u * (1.0 - 2.0 * u), 0.0));
            float phi = 0.0;
            bool done = false;
            for (int k = 0; k < 2000; k++)
            {{
                float h = clamp(0.25 * max(u, 0.02) / max(abs(w), 0.02), 0.002, 0.03);
                float k1u = w, k1w = 3.0 * u * u - u;
                float u2 = u + 0.5 * h * k1u, w2 = w + 0.5 * h * k1w;
                float k2u = w2, k2w = 3.0 * u2 * u2 - u2;
                float u3 = u + 0.5 * h * k2u, w3 = w + 0.5 * h * k2w;
                float k3u = w3, k3w = 3.0 * u3 * u3 - u3;
                float u4 = u + h * k3u, w4 = w + h * k3w;
                float k4u = w4, k4w = 3.0 * u4 * u4 - u4;
                float un = u + h / 6.0 * (k1u + 2.0 * k2u + 2.0 * k3u + k4u);
                float wn = w + h / 6.0 * (k1w + 2.0 * k2w + 2.0 * k3w + k4w);
                if (fm > 0)
                {{
                    float z0 = cos(phi) * zn + sin(phi) * ze, z1 = cos(phi + h) * zn + sin(phi + h) * ze;
                    if (z0 * z1 <= 0.0 && z0 != z1)
                    {{
                        float s = z0 / (z0 - z1), s2 = s * s, s3 = s * s * s;
                        float uc = (2.0 * s3 - 3.0 * s2 + 1.0) * u + (s3 - 2.0 * s2 + s) * h * w + (3.0 * s2 - 2.0 * s3) * un + (s3 - s2) * h * wn;
                        if (uc > 1e-9 && uc < 0.5)
                        {{
                            float rc = 1.0 / uc, g;
                            if (rc >= 6.0) g = sqrt(1.0 - 3.0 / rc) / (1.0 - lam * pow(rc, -1.5));
                            else
                            {{
                                float ut = 0.94280904 / (1.0 - 2.0 / rc), uph = 3.46410162 / (rc * rc);
                                float ur = -0.33333333 * pow(max(6.0 / rc - 1.0, 0.0), 1.5);
                                float sg = (w + s * (wn - w)) > 0.0 ? 1.0 : -1.0;
                                float pr = sg * sqrt(max(1.0 - b * b * (1.0 - 2.0 / rc) / (rc * rc), 0.0)) / (1.0 - 2.0 / rc);
                                g = 1.0 / (ut - lam * uph - pr * ur);
                            }}
                            float xx = (rc - {bh_mu}) / {bh_sig};
                            float aa = FlowGamma + log(xx + sqrt(xx * xx + 1.0));
                            float J = exp(-0.5 * aa * aa) / ({bh_sig} * sqrt(xx * xx + 1.0));
                            if (g > 0.0) fsum += (nc > 0.0 ? {bh_f} : 1.0) * pow(g, gp) * J;
                            nc += 1.0;
                        }}
                    }}
                }}
                if (un >= 0.5) {{ bgOn = 0.0; done = true; break; }}   // through the horizon: no background
                if (un <= 0.0)
                {{
                    phiEnd = phi + h * u / max(u - un, 1e-12);
                    done = true;
                    break;
                }}
                u = un; w = wn; phi += h;
            }}
            if (!done) bgOn = 0.0;   // still circling the photon sphere
            if (fm == 1) Lflow = FlowAmp * fsum * pow(gcam, gp) * FlowCol.rgb;
            if (fm == 2) Lflow = fsum * gcam * gcam * gcam / EhtRef;   // intensity; PP_EHT blurs and false-colours it
        }}
        D = normalize(cos(phiEnd) * n + sin(phiEnd) * e2);
        T = sin(phiEnd) * n - cos(phiEnd) * e2;   // the escaping ray's asymptote is the line b·T + s·D
        PA = b * T;
        lensed = true;
    }}
    if (!kerr && r0 > 2.0)
    {{
        // a far ray (b > 3000 M, deflection < 1e-3 rad): the disc on the straight line from the camera; λ = (P × p)·axis
        float3 SPN = HoleAxis.xyz;
        float3 kx = normalize(abs(SPN.z) < 0.9 ? cross(SPN, float3(0, 0, 1)) : cross(SPN, float3(1, 0, 0)));
        float3 ky = cross(SPN, kx);
        float3 Lv = cross(o, -rd0);
        {leg_flat}
    }}
    if (dOn)
    {{
        bgOn *= trans;
        Lflow = Ldisc;
    }}
    rd = D;
    if (fm != 2)
    {{
        bool capt = bgOn <= 0.0;
        // the host's starlight: Sgr A*'s nuclear cluster (1e-3–100 pc) or M87's galaxy (1e-3–1e4 pc); HostDec = decades
        float rp = max(r0 * HoleRgPc, 1e-3);
        float rmax = 1e-3 * pow(10.0, HostDec);
        if (rp < rmax)
        {{
            float fade = smoothstep(rmax, 0.5 * rmax, rp);
            // the diffuse light (Sgr A*: Nuker law less the old stars drawn below): table over log radius × direction;
            // a captured ray sees only the column between the camera and the hole
            const float NT[2 * {bh_nr} * {bh_nc}] = {{{bh_table}}};
            const float NF[2 * {bh_nr}] = {{{bh_front}}};
            int hs = HostSel > 0.5 ? 1 : 0;
            float xr = clamp(log10(rp / 1e-3) / HostDec * {bh_nr - 1}.0, 0.0, {bh_nr - 1}.0 - 1e-4);
            int ir = (int)xr;
            float fr = xr - ir;
            float lt;
            if (capt)   // inside the table's first radius (the 1e-3 pc softened core) the column grows ∝ r
                lt = exp(lerp(log(NF[hs * {bh_nr} + ir]), log(NF[hs * {bh_nr} + ir + 1]), fr)) * min(1.0, r0 * HoleRgPc / 1e-3);
            else
            {{
                float xc = clamp((dot(rd, n) + 1.0) * 0.5 * {bh_nc - 1}.0, 0.0, {bh_nc - 1}.0 - 1e-4);
                int ic = (int)xc;
                float fc = xc - ic;
                int i0 = (hs * {bh_nr} + ir) * {bh_nc} + ic;
                float l00 = NT[i0], l01 = NT[i0 + 1], l10 = NT[i0 + {bh_nc}], l11 = NT[i0 + {bh_nc} + 1];
                lt = exp(lerp(lerp(log(l00), log(l01), fc), lerp(log(l10), log(l11), fc), fr));
            }}
            Lnsc = lt * HostCol.rgb * fade;
            // Stars (C++ writes NscTex: the S-stars on their GRAVITY orbits, then the cluster's bright stars from
            // tests/gc_stars_m87.json; row 0 position in M + radius in M, row 1 cd per M², linear sRGB) as spheres tested
            // on the ray's two straight legs: camera → periapsis (a) and periapsis → infinity (b, lensed rays only); valid
            // for stars far outside the bending region. A captured ray still sees what lies between the camera and the
            // hole. Each sphere is widened to ~a pixel (surface brightness conserved: magnification and light stay right).
            // Flat on purpose: a heavier loop here pushed the shader's registers past an occupancy step (Kerr 3× slower).
            bool lz = lensed && !capt;
            float smaxA = (lz && ca >= 0.0) ? -1.0 : (lz || capt) ? -dot(o, rd0) : 1e30;
            float sminB = lz ? (ca >= 0.0 ? dot(o - PA, D) : 0.0) : 1e30;
            float pathB = ca >= 0.0 ? 0.0 : -dot(o, rd0);
            float pk = 0.6 * pix;
            float3 acc = 0;
            int nN = (int)(NscN + 0.5);
            [loop] for (int j = 0; j < nN; j++)
            {{
                float4 pr = NscTex.Load(int3(j, 0, 0));
                float sa = dot(pr.xyz - o, rd0);
                float3 qa = pr.xyz - o - sa * rd0;
                float Ra = max(pr.w, pk * sa);
                float sb = dot(pr.xyz - PA, D);
                float3 qb = pr.xyz - PA - sb * D;
                float Rb = max(pr.w, pk * (pathB + sb - sminB));
                // a star wider than ~3 pixels (a companion seen up close: Cygnus X-1's supergiant spans tens of degrees)
                // is a solid sphere with linear limb darkening (u = 0.6, mean 1 over the disc), its edge antialiased;
                // behind the thin disc it is dimmed by the disc's transmission
                float qa2 = dot(qa, qa), qb2 = dot(qb, qb);
                float wa = Ra * Ra > 9.0 * pk * pk * sa * sa
                         ? saturate((pr.w - sqrt(qa2)) / (pk * sa) + 0.5) * (1.0 - 0.6 * (1.0 - sqrt(saturate(1.0 - qa2 / (Ra * Ra))))) / 0.8 / (Ra * Ra)
                         : exp(-qa2 / (Ra * Ra)) / (Ra * Ra);
                float wb = Rb * Rb > 9.0 * pk * pk * (pathB + sb - sminB) * (pathB + sb - sminB)
                         ? saturate((pr.w - sqrt(qb2)) / (pk * (pathB + sb - sminB)) + 0.5) * (1.0 - 0.6 * (1.0 - sqrt(saturate(1.0 - qb2 / (Rb * Rb))))) / 0.8 / (Rb * Rb)
                         : exp(-qb2 / (Rb * Rb)) / (Rb * Rb);
                float w = (sa >= 0.0 && sa <= smaxA ? wa : 0.0) + (sb >= sminB ? wb * trans : 0.0);
                if (w > 0.0) acc += NscTex.Load(int3(j, 1, 0)).rgb * w;
            }}
            Lstar = acc * (fade / 3.14159265);
        }}
    }}
}}
// Near a hole within a few kpc of the Sun (Cygnus X-1, the Gaia holes, the lone OGLE-2011-BLG-0462) the background is
// the sky as seen from the Sun, bent: the star-free Milky Way map (×SkyNits) plus the catalog's stars (T_LensStars, cd/m²),
// galactic l, b through GS0..2 (galactocentric → heliocentric galactic axes). LocalMix fades it in from 1 to 0.01 pc.
float3 Lloc = 0;
if (LocalMix > 0.0 && bgOn > 0.0)
{{
    float3 gd = float3(dot(GS0.xyz, rd), dot(GS1.xyz, rd), dot(GS2.xyz, rd));
    float2 uvs = float2(0.5 - atan2(gd.y, gd.x) / (2.0 * PI), 0.5 + asin(clamp(gd.z, -1.0, 1.0)) / PI);
    Lloc = LensStars.SampleLevel(LensStarsSampler, uvs, 0).rgb + SkyDiff.SampleLevel(SkyDiffSampler, uvs, 0).rgb * SkyNits;
}}
const float B = {G_['half_kpc']}, ZM = {G_['zmax_kpc']}, Z0 = {G_['z0_kpc']}, N = {n_}.0, NZ = {nz_}.0, TL = {tl_}.0;
const float AZ = {math.asinh(G_['zmax_kpc'] / G_['z0_kpc'])};
float3 rs = float3(abs(rd.x) > 1e-7 ? rd.x : 1e-7, abs(rd.y) > 1e-7 ? rd.y : 1e-7, abs(rd.z) > 1e-7 ? rd.z : 1e-7);
float3 ta = (float3(-B, -B, -ZM) - ro) / rs, tb = (float3(B, B, ZM) - ro) / rs;
float3 tn = min(ta, tb), tf = max(ta, tb);
float t = max(max(tn.x, tn.y), max(tn.z, 0.0)), t1 = min(min(tf.x, tf.y), tf.z);
float2 jp = Parameters.SvPosition.xy + 5.588238 * float(View.StateFrameIndexMod8);
float jit = frac(52.9829189 * frac(dot(jp, float2(0.06711056, 0.00583715))));
const float3 KR = float3({kr[0]}, {kr[1]}, {kr[2]});
float3 Lsum = 0, tau = 0;
for (int i = 0; i < 900 && t < t1 && bgOn > 0.0 && LocalMix < 0.999; i++)
{{
    float3 p = ro + rd * t;
    float ds = min(0.25 * (abs(p.z) + 0.06) / max(abs(rd.z), 1e-4), 0.12 * (1.0 + abs(p.z) / 0.4));
    ds = min(clamp(ds, 0.006, 2.0), t1 - t);
    float3 q = ro + rd * (t + ds * jit);
    float2 xy = clamp((q.xy + B) / (2.0 * B) * N, 0.5, N - 0.5);
    float zs = sign(q.z) * log(abs(q.z) / Z0 + sqrt(q.z * q.z / (Z0 * Z0) + 1.0));
    float s = clamp((zs / AZ + 1.0) * 0.5 * NZ - 0.5, 0.0, NZ - 1.0);
    float k0 = floor(s), k1 = min(k0 + 1.0, NZ - 1.0), f = s - k0;
    float2 o0 = float2(fmod(k0, TL), floor(k0 / TL)) * N, o1 = float2(fmod(k1, TL), floor(k1 / TL)) * N;
    float4 a0 = Volume.SampleLevel(VolumeSampler, (o0 + xy) / (N * TL), 0);
    float4 a1 = Volume.SampleLevel(VolumeSampler, (o1 + xy) / (N * TL), 0);
    float4 c = lerp(a0, a1, f) * 65535.0;
    float3 em = step(0.5, c.rgb) * exp2(({E_['rgb_hi'] - E_['rgb_range']} + (c.rgb - 1.0) / 65534.0 * {E_['rgb_range']}) * 3.32192809);
    float kap = c.a > 0.5 ? exp2(({E_['dust_hi'] - E_['dust_range']} + (c.a - 1.0) / 65534.0 * {E_['dust_range']}) * 3.32192809) : 0;
    float3 a = kap * KR * ds;
    float3 T = exp(-tau);
    float3 g = float3(a.x > 1e-4 ? (1.0 - exp(-a.x)) / a.x : 1.0 - 0.5 * a.x, a.y > 1e-4 ? (1.0 - exp(-a.y)) / a.y : 1.0 - 0.5 * a.y,
                      a.z > 1e-4 ? (1.0 - exp(-a.z)) / a.z : 1.0 - 0.5 * a.z);
    Lsum += T * em * ds * g;
    tau += a;
    t += ds;
    if (max(T.x, max(T.y, T.z)) < 1e-4) break;
}}
if (BHOn > 0.5 && FlowMode > 1.5) return float3(Lflow.x, 1.0, 0.0) * W;   // 1.3 mm: intensity in R, a unit reference in G (PP_EHT_*)
return ((lerp(Lsum, Lloc, LocalMix) * bgOn + Lnsc + Lstar) * gbg * gbg * gbg * gbg + Lflow) * W;"""
    gem = custom(gx, GALAXY_PS, ["V", "Volume", "Cam", "R0", "R1", "R2", "W", "BH", "BHOn", "FlowMode",
                                       "KerrA", "FlowGamma", "FlowAmp", "EhtRef", "NscTex", "NscN",
                                       "HoleAxis", "FlowCol", "HostCol", "HoleRgPc", "HostSel", "FlowGPow", "HostDec",
                                       "DiscOn", "DiscT", "DiscSel", "DiscRout",
                                       "LensStars", "SkyDiff", "SkyNits", "LocalMix", "GS0", "GS1", "GS2",
                                       "DiscTex", "DiscAge1", "DiscAge2", "DiscSeed1", "DiscSeed2", "DiscW1"], F3, -400, 0, "Milky Way volume, cd/m2")
    wire(gem, [(node(gx, VWS, -1000, -200), "", "V"), (gvol, "", "Volume"),
               (vec(gx, "CamKpc", (-8.275, 0, 0.02, 0), -1000, 200), "", "Cam"),
               (vec(gx, "Row0", (1, 0, 0, 0), -1000, 300), "", "R0"), (vec(gx, "Row1", (0, 1, 0, 0), -1000, 400), "", "R1"),
               (vec(gx, "Row2", (0, 0, 1, 0), -1000, 500), "", "R2"), (scalar(gx, "Weight", 0.0, -1000, 600), "", "W"),
               (vec(gx, "BH", (0, 0, 0, 0), -1000, 700), "", "BH"),
               (scalar(gx, "BHOn", 0.0, -1000, 800), "", "BHOn"), (scalar(gx, "FlowMode", 1.0, -1000, 900), "", "FlowMode")]
         + [(scalar(gx, nm, dv, -1600, 100 * i), "", nm) for i, (nm, dv) in
            enumerate((("KerrA", 0.0), ("FlowGamma", -0.8), ("FlowAmp", 1.0), ("EhtRef", 1.0), ("NscN", 0.0),
                       ("HoleRgPc", bh_rgpc), ("HostSel", 0.0), ("FlowGPow", 5.0), ("HostDec", 5.0),
                       ("DiscOn", 0.0), ("DiscT", 1e5), ("DiscSel", 0.0), ("DiscRout", 36.0),
                       ("SkyNits", DIFFUSE_NITS), ("LocalMix", 0.0), ("DiscTex", 0.0), ("DiscAge1", 0.0),
                       ("DiscAge2", 300.0), ("DiscSeed1", 0.0), ("DiscSeed2", 0.37), ("DiscW1", 0.0)))]
         # per hole (C++ sets them; defaults are Sgr A*'s): disc axis, flow colour, host colour
         + [(vec(gx, "HoleAxis", (*bh_spin, 0), -1600, 800), "", "HoleAxis"),
            (vec(gx, "FlowCol", (*bh_col, 0), -1600, 900), "", "FlowCol"),
            (vec(gx, "HostCol", (*bh_ncol, 0), -1600, 1000), "", "HostCol"),
            (vec(gx, "GalToSky0", (1, 0, 0, 0), -2200, 0), "", "GS0"), (vec(gx, "GalToSky1", (0, 1, 0, 0), -2200, 100), "", "GS1"),
            (vec(gx, "GalToSky2", (0, 0, 1, 0), -2200, 200), "", "GS2")])
    for nm, tx in (("LensStars", ls_tex), ("SkyDiff", sky_map)):
        to = node(gx, unreal.MaterialExpressionTextureObjectParameter, -2200, 400 if nm == "LensStars" else 600)
        to.set_editor_property("parameter_name", nm)
        to.set_editor_property("texture", tx)
        wire(gem, [(to, "", nm)])
    # the NSC stars' positions and colours: a float texture the C++ writes (a placeholder here; NscN = 0 draws none)
    gns = node(gx, unreal.MaterialExpressionTextureObjectParameter, -1600, 600)
    gns.set_editor_property("parameter_name", "NscTex")
    gns.set_editor_property("texture", mw_tex)
    wire(gem, [(gns, "", "NscTex")])
    MEL.connect_material_property(gem, "", MP.MP_EMISSIVE_COLOR)
    MEL.recompile_material(gx); EAL.save_loaded_asset(gx)
    log("milky way volume", mw_tex.blueprint_get_size_x(), "x", mw_tex.blueprint_get_size_y())

# ── the 1.3 mm view of Sgr A* (FlowMode 2): M_Galaxy writes the radio intensity in R and a unit reference in G; two
# post-process passes blur both with a Gaussian (σ in pixels from the C++: the EHT's 20 µas FWHM, scaled to the camera;
# 0 = unblurred) and map R/G — the blurred intensity, independent of exposure — through an afmhot ramp, white = G.
BL_ = unreal.BlendableLocation
PP_LOC = next(getattr(BL_, n) for n in ("BL_SCENE_COLOR_BEFORE_BLOOM", "BL_BEFORE_TONEMAPPING", "BL_SCENE_COLOR_BEFORE_DOF") if hasattr(BL_, n))
for pp_name, axis, final, prio in (("PP_EHT_H", "float2(1, 0)", False, 0), ("PP_EHT_V", "float2(0, 1)", True, 1)):
    pm = fresh_material(pp_name, f"{D}/Materials")
    pm.set_editor_property("material_domain", unreal.MaterialDomain.MD_POST_PROCESS)
    pm.set_editor_property("blendable_location", PP_LOC)
    pm.set_editor_property("blendable_priority", prio)
    st_ = node(pm, unreal.MaterialExpressionSceneTexture, -900, 0)
    st_.set_editor_property("scene_texture_id", unreal.SceneTextureId.PPI_POST_PROCESS_INPUT0)
    code = f"""float2 uv = GetDefaultSceneTextureUV(Parameters, 14);
float3 c = SceneTextureLookup(uv, 14, false).rgb;
if (Sigma > 1e-4)
{{
    // 129 taps over ±4σ, Gaussian weights, bilinear between taps
    // Sigma is a fraction of the view's width; in this input's own pixels (render resolution may differ from the screen)
    float sp = Sigma * PostProcessInput_0_UVViewportSize.x / Inv.x;
    float step = max(8.0 * sp / 128.0, 1.0);
    float3 acc = 0; float wsum = 0;
    for (int i = -64; i <= 64; i++)
    {{
        float x = i * step;
        float w = exp(-0.5 * x * x / (sp * sp));
        // stay inside the view rectangle: the buffer around it holds stale pixels
        acc += w * SceneTextureLookup(ClampSceneTextureUV(uv + {axis} * x * Inv, 14), 14, false).rgb;
        wsum += w;
    }}
    c = acc / wsum;
}}
"""
    if final:
        code += """float x = c.g > 1e-12 ? saturate(c.r / c.g) : 0.0;
return float3(saturate(2.0 * x), saturate(2.0 * x - 0.5), saturate(2.0 * x - 1.0)) * c.g;"""
    else:
        code += "return c;"
    cn = custom(pm, code, ["Inv", "Sigma", "Col"], F3, -500, 0, "EHT blur / false colour")
    # the Color pin must be used, or SceneTextureLookup is not compiled into the shader
    wire(cn, [(st_, "InvSize", "Inv"), (scalar(pm, "Sigma", 0.0, -900, 200), "", "Sigma"), (st_, "Color", "Col")])
    MEL.connect_material_property(cn, "", MP.MP_EMISSIVE_COLOR)
    MEL.recompile_material(pm); EAL.save_loaded_asset(pm)
log("EHT post process", PP_LOC)

# ── real shapes of small bodies ── (py/prep_shapes.py): SM_Shape_<id>, same units and frame as SM_Sphere_512
SHAPES_JSON = UNREAL_DIR / "Antrosphere/Data/shapes.json"
for sid, srec in (json.loads(SHAPES_JSON.read_text(encoding="utf-8"))["bodies"].items() if SHAPES_JSON.exists() else []):
    obj = SRC / f"SM_Shape_{sid}.obj"
    if not srec.get("obj") or not obj.exists():
        continue
    mesh_path = f"{D}/Meshes/SM_Shape_{sid}"
    if EAL.does_asset_exist(mesh_path):
        EAL.delete_asset(mesh_path)
    import_file(obj, f"{D}/Meshes", f"SM_Shape_{sid}")
    classic_mesh(mesh_path)

TRUE_COLORS_JSON = UNREAL_DIR / "Antrosphere/Data/true_colors.json"
TRUE_COLORS = ({k: v["rgb"] for k, v in json.loads(TRUE_COLORS_JSON.read_text(encoding="utf-8"))["bodies"].items()}
               if TRUE_COLORS_JSON.exists() else {})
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
    if b["id"] in TRUE_COLORS:
        # measured disc colour (Data/true_colors.json, linear sRGB, luminance 1, sunlight included): a per-channel gain
        # moves the map's own disc colour onto it, keeping the map's colour variations (bands, maria) and its luminance
        sat = ph.get("saturation", 1.0)   # the material desaturates first: lerp(Y, C, Sat)
        mc = [1 + sat * (c - 1) for c in MEAN["mean_rgb"][b["id"] if own else "moon"]]
        tc = TRUE_COLORS[b["id"]]
        vectors = [("Tint", (tc[0] / mc[0], tc[1] / mc[1], tc[2] / mc[2], 1))]
    elif "true_srgb" in ph:
        # a measured disc colour replaces the map's hue: linear, normalised to luminance 1 so the albedo scale still holds
        lin = [(c / 255 / 12.92) if c / 255 <= 0.04045 else ((c / 255 + 0.055) / 1.055) ** 2.4 for c in ph["true_srgb"]]
        y = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]
        vectors = [("Tint", (lin[0] / y, lin[1] / y, lin[2] / y, 1))]
    extra_t, extra_s = [], []
    if b["id"] == "earth":
        extra_t = [("Clouds", earth_clouds), ("Night", earth_night)]
        extra_s = [("CloudK", MEAN["earth"]["cloud_k"]), ("CloudThick", EARTH["cloud_thick_albedo"]),
                   ("CloudHeightRatio", EARTH["cloud_top_km"] / b["radius"]),
                   ("NightNits", EARTH["night_cd_m2"]), ("NightFloor", EARTH["night_floor"]), ("NightGamma", EARTH["night_gamma"])]
        instance("MI_earth_clouds", cl, (), [("PhaseRow", PROWS["rows"]["earth"])])
    instance(f"MI_{b['id']}", m, [("Albedo", t)] + extra_t, [("AlbedoScale", scale), ("Model", 1.0 if ph["model"] == "ls" else 0.0),
                                                    ("Saturation", ph.get("saturation", 1.0)),
                                                    ("PhaseRow", PROWS["rows"].get(b["id"], -1))] + extra_s, vectors)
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
