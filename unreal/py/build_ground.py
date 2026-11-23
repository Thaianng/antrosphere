"""Run in Unreal (./run_py.sh py/build_ground.py): the close-up ground under landers and rovers (AUniverse's ground patch).
Scanned CC0 Poly Haven sets the web atlas already uses (public/textures/{moon,mars}-ground: "Moon 01" regolith, "Gravelly
Sand"). The material takes its colour and mean albedo from the body's own global map at each point (the same calibrated
albedo the planet is drawn with, so the patch meets the globe without a seam) and only the detail's RELATIVE luminance
(its value over its mean) and its normal map from the scan, at three tile sizes rotated against each other, each fading
out with distance before it would shimmer. Engine-lit (Default Lit): the Sun light there, and the craft's shadow.
    MI_Ground_Moon (regolith; also Venus's plates), MI_Ground_Sand (Mars, Titan)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

D = "/Game/Ground"
WEB = UNREAL_DIR.parent / "public" / "textures"
F1, F3 = unreal.CustomMaterialOutputType.CMOT_FLOAT1, unreal.CustomMaterialOutputType.CMOT_FLOAT3
MP = unreal.MaterialProperty
# linear-luminance means of the diffuse maps (system Python, PIL): moon_01_diff_grey 0.1866, gravelly_sand 0.1842
KITS = {"Moon": ("moon-ground/moon_01_diff_grey_2k.jpg", "moon-ground/moon_01_nor_gl_2k.jpg", 0.1866, 1.0),
        "Sand": ("mars-ground/gravelly_sand_diff_2k.jpg", "mars-ground/gravelly_sand_nor_gl_2k.jpg", 0.1842, 1.0)}


def load_tex(rel, name, normal):
    t = import_file(WEB / rel, f"{D}/Textures", name)
    t.set_editor_property("srgb", not normal)
    if normal:
        t.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
        t.set_editor_property("flip_green_channel", True)   # OpenGL (+Y up) normals → Unreal's DirectX convention
    t.set_editor_property("address_x", unreal.TextureAddress.TA_WRAP)
    t.set_editor_property("address_y", unreal.TextureAddress.TA_WRAP)
    EAL.save_loaded_asset(t)
    return t


def tex_obj(mat, name, tex, x, y, sampler):
    e = MEL.create_material_expression(mat, unreal.MaterialExpressionTextureObjectParameter, x, y)
    e.set_editor_property("parameter_name", name)
    e.set_editor_property("texture", tex)
    e.set_editor_property("sampler_type", sampler)
    return e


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


tex = {k: (load_tex(d, f"T_Ground_{k}_D", False), load_tex(n, f"T_Ground_{k}_N", True)) for k, (d, n, _, _) in KITS.items()}
moon_d, moon_n = tex["Moon"]
placeholder = moon_d

# tile sizes T (m), rotated A (rad) against each other; each fades out by F (cm), ~8 px per tile at 1600 px across 50°
m = fresh_material("M_Ground", f"{D}/Materials")
cs = unreal.MaterialSamplerType
mp = tex_obj(m, "Map", placeholder, -1400, -200, cs.SAMPLERTYPE_COLOR)
dt = tex_obj(m, "Detail", moon_d, -1400, 100, cs.SAMPLERTYPE_COLOR)
nt = tex_obj(m, "DetailN", moon_n, -1400, 400, cs.SAMPLERTYPE_NORMAL)
depth = node(m, unreal.MaterialExpressionPixelDepth, -1400, 900)
# Coordinates from the pixel's local position (float32, cm from the site in the body's mesh frame (x, -y, z) of the
# geographic axes), not from mesh UVs: the procedural mesh keeps UVs at half precision, which over a 100 km disc steps the
# global map by ~8 texels (staircases) and the scan's metre coordinates by tens of cm.
#   UV0: metres east and north of the site (tangent plane); UV1: the map's equirectangular u, v (u unwrapped around
#   the site's, the map wraps)
lp = node(m, unreal.MaterialExpressionLocalPosition, -1800, 700)
coords = custom(m,
    "float3 g = float3(P.x, -P.y, P.z);\n"
    "float3 d = normalize(N.xyz * RCm + g);\n"
    "float u = atan2(d.y, d.x) / 6.28318531 + 0.5;\n"
    "u += round(USite - u);\n"
    "return float4(dot(g, E.xyz) / 100.0, dot(g, No.xyz) / 100.0, u, 0.5 - asin(clamp(d.z, -1.0, 1.0)) / 3.14159265);",
    ["P", "N", "E", "No", "RCm", "USite"], unreal.CustomMaterialOutputType.CMOT_FLOAT4, -1400, 650, "site coordinates")
site_n, site_e, site_no = vec(m, "SiteN", (1, 0, 0, 0), -1800, 800), vec(m, "SiteE", (0, 1, 0, 0), -1800, 850), vec(m, "SiteNo", (0, 0, 1, 0), -1800, 900)
wire(coords, [(lp, "", "P"), (site_n, "", "N"), (site_e, "", "E"),
              (site_no, "", "No"), (scalar(m, "RadiusCm", 3.4e8, -1800, 950), "", "RCm"),
              (scalar(m, "SiteU", 0.5, -1800, 1000), "", "USite")])


def mask(src, ch, y):
    e = node(m, unreal.MaterialExpressionComponentMask, -1100, y)
    for c in "rgba":
        e.set_editor_property(c, c in ch)
    MEL.connect_material_expressions(src, "", e, "")
    return e


uv0, uv1 = mask(coords, "rg", 700), mask(coords, "ba", 800)
use_site, datum, half = scalar(m, "UseSite", 0.0, -1100, 450), scalar(m, "DatumCm", 2.4394e8, -1100, 500), scalar(m, "SiteHalfCm", 1.0e7, -1100, 550)

base = custom(m,
    "const float3 T = float3(3.7, 41.0, 460.0); const float3 F = T * 100.0 * 25.0;\n"
    "const float3 A = float3(0.0, 0.83, 2.1);\n"
    # the global map magnified ~1000×: cubic B-spline (4 bilinear taps) instead of bilinear, whose texel-wide creases
    # show as staircases along sharp map features (crater rims)
    "float3 m = Colour;\n"
    "if (UseMap > 0.5) {\n"
    "  float2 t = UV1 * Size.xy - 0.5, f = frac(t); t -= f;\n"
    "  float2 f2 = f * f, f3 = f2 * f;\n"
    "  float2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0, w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0;\n"
    "  float2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0, w3 = f3 / 6.0;\n"
    "  float2 s0 = w0 + w1, s1 = w2 + w3;\n"
    "  float2 a = (t - 0.5 + w1 / s0) / Size.xy, b = (t + 1.5 + w3 / s1) / Size.xy;\n"
    "  m = s0.y * (s0.x * Map.Sample(MapSampler, a).rgb + s1.x * Map.Sample(MapSampler, float2(b.x, a.y)).rgb)\n"
    "    + s1.y * (s0.x * Map.Sample(MapSampler, float2(a.x, b.y)).rgb + s1.x * Map.Sample(MapSampler, b).rgb);\n"
    "}\n"
    "if (UseSite > 0.5) {\n"
    "  float3 p = N.xyz * DCm + float3(LP.x, -LP.y, LP.z);\n"
    "  float k = DCm / dot(p, N.xyz);\n"
    "  float2 st = float2(dot(p, E.xyz), dot(p, No.xyz)) * k / HalfCm;\n"
    "  float2 uv = float2(0.5 + 0.5 * st.x, 0.5 - 0.5 * st.y);\n"
    "  float e = saturate((1.0 - max(abs(st.x), abs(st.y))) / 0.03);\n"
    "  float3 sm = SiteMap.SampleLevel(SiteMapSampler, uv, 0).rgb;\n"
    "  float3 sc = SiteCol.SampleLevel(SiteColSampler, uv, 0).rgb;\n"
    "  m = lerp(m, sm, e);\n"
    "  float yc = dot(sc, float3(0.2126, 0.7152, 0.0722));\n"
    "  float ym = dot(m, float3(0.2126, 0.7152, 0.0722));\n"
    "  float3 en = sc / max(yc, 1e-3) * ym;\n"
    "  m = lerp(m, en / max(Tint * max(Sat, 1e-3), 1e-3), Enhanced * e);\n"
    "}\n"
    "float y = dot(m, float3(0.2126, 0.7152, 0.0722));\n"
    "m = lerp(y.xxx, m, Sat) * Tint * S;\n"
    "float d = 1.0;\n"
    "[unroll] for (int i = 0; i < 3; i++) {\n"
    "  float c = cos(A[i]), s = sin(A[i]);\n"
    "  float2 p = float2(c * UV0.x - s * UV0.y, s * UV0.x + c * UV0.y) / T[i] + i * 0.37;\n"
    "  float l = dot(Detail.Sample(DetailSampler, p).rgb, float3(0.2126, 0.7152, 0.0722)) / Mean;\n"
    "  float w = saturate(2.0 - Depth / F[i]);\n"
    "  d *= lerp(1.0, pow(max(l, 0.0), Contrast * float3(1.0, 0.7, 0.5)[i]), w);\n"
    "}\n"
    "return saturate(m * d);",
    ["UV0", "UV1", "Depth", "Map", "Detail", "UseMap", "Colour", "Tint", "S", "Sat", "Mean", "Contrast", "Size",
     "UseSite", "LP", "N", "E", "No", "DCm", "HalfCm", "SiteMap", "SiteCol", "Enhanced"], F3, -700, 0, "albedo: map × scan detail")
wire(base, [(uv0, "", "UV0"), (uv1, "", "UV1"), (depth, "", "Depth"), (mp, "", "Map"), (dt, "", "Detail"),
            (scalar(m, "UseMap", 1.0, -1100, -100), "", "UseMap"), (vec(m, "Colour", (0.12, 0.12, 0.12, 1), -1100, 0), "", "Colour"),
            (vec(m, "Tint", (1, 1, 1, 1), -1100, 100), "", "Tint"), (scalar(m, "AlbedoScale", 1.0, -1100, 200), "", "S"),
            (scalar(m, "Saturation", 1.0, -1100, 250), "", "Sat"), (scalar(m, "DetailMean", 0.1866, -1100, 300), "", "Mean"),
            (scalar(m, "DetailContrast", 1.0, -1100, 350), "", "Contrast"), (vec(m, "MapSize", (16384, 8192, 0, 0), -1100, 400), "", "Size"),
            (use_site, "", "UseSite"), (lp, "", "LP"), (site_n, "", "N"), (site_e, "", "E"), (site_no, "", "No"),
            (datum, "", "DCm"), (half, "", "HalfCm"),
            (tex_obj(m, "SiteMap", placeholder, -1400, -500, cs.SAMPLERTYPE_COLOR), "", "SiteMap"),
            (tex_obj(m, "SiteCol", placeholder, -1400, -800, cs.SAMPLERTYPE_COLOR), "", "SiteCol"),
            (scalar(m, "Enhanced", 0.0, -1100, 600), "", "Enhanced")])
nrm = custom(m,
    "const float3 T = float3(3.7, 41.0, 460.0); const float3 F = T * 100.0 * 25.0;\n"
    "const float3 A = float3(0.0, 0.83, 2.1);\n"
    "float2 xy = 0;\n"
    "[unroll] for (int i = 0; i < 3; i++) {\n"
    "  float c = cos(A[i]), s = sin(A[i]);\n"
    "  float2 p = float2(c * UV0.x - s * UV0.y, s * UV0.x + c * UV0.y) / T[i] + i * 0.37;\n"
    "  float2 n = DetailN.Sample(DetailNSampler, p).rg * 2.0 - 1.0;\n"
    "  n = float2(c * n.x + s * n.y, -s * n.x + c * n.y);\n"      # back into the patch's tangent axes
    "  xy += n * saturate(2.0 - Depth / F[i]) * K * float3(1.0, 0.45, 0.2)[i];\n"
    "}\n"
    "float3 n = float3(xy, 1.0);\n"
    # a terrain site's DEM normals (py/prep_sites.py), in the mesh's tangent frame: the scans ride on them
    "if (UseSite > 0.5) {\n"
    "  float3 p = N.xyz * DCm + float3(LP.x, -LP.y, LP.z);\n"
    "  float2 st = float2(dot(p, E.xyz), dot(p, No.xyz)) * (DCm / dot(p, N.xyz)) / HalfCm;\n"
    "  float e = saturate((1.0 - max(abs(st.x), abs(st.y))) / 0.03);\n"
    "  float2 d = SiteNrm.SampleLevel(SiteNrmSampler, float2(0.5 + 0.5 * st.x, 0.5 - 0.5 * st.y), 0).rg * 2.0 - 1.0;\n"
    "  n.xy += d * e * Flip.xy / max(sqrt(saturate(1.0 - dot(d, d))), 0.2);\n"
    "}\n"
    "return normalize(n);",
    ["UV0", "Depth", "DetailN", "K", "UseSite", "LP", "N", "E", "No", "DCm", "HalfCm", "SiteNrm", "Flip"], F3, -700, 400, "scan normals, three scales")
wire(nrm, [(uv0, "", "UV0"), (depth, "", "Depth"), (nt, "", "DetailN"), (scalar(m, "NormalStrength", 1.0, -1100, 450), "", "K"),
           (use_site, "", "UseSite"), (lp, "", "LP"), (site_n, "", "N"), (site_e, "", "E"), (site_no, "", "No"), (datum, "", "DCm"),
           (half, "", "HalfCm"), (tex_obj(m, "SiteNrm", placeholder, -1400, -1100, cs.SAMPLERTYPE_NORMAL), "", "SiteNrm"),
           (vec(m, "SiteNrmFlip", (1, 1, 0, 0), -1100, 650), "", "Flip")])
MEL.connect_material_property(base, "", MP.MP_BASE_COLOR)
# light scattered off sunlit terrain into the shadows (the Universe sets FillNits = albedo-free ρ·E·f/π each frame; 0 = off)
# it comes from the sunlit slopes on the far side from the Sun (FillDir, world): surfaces facing them get more; a flat
# floor gets exactly FillNits (FillNorm = the flat floor's weight, from the C++ side)
fill = custom(m, "float d = saturate(dot(Parameters.WorldNormal, normalize(Dir.xyz)));" + chr(10) +
                 "return Base * Fill * (0.2 + 0.8 * d) / max(Norm, 0.05);",
             ["Base", "Fill", "Dir", "Norm"], F3, -300, 500, "terrain bounce fill")
wire(fill, [(base, "", "Base"), (scalar(m, "FillNits", 0.0, -600, 550), "", "Fill"),
            (vec(m, "FillDir", (0, 0, 1, 0), -600, 600), "", "Dir"), (scalar(m, "FillNorm", 1.0, -600, 650), "", "Norm")])
# Arecibo radar of the north pole (py/prep_radar.py, polar stereographic, R 2439.7 km, 287.575 m/px, 2904²) as an
# illustrative glow (RadarOn; RadarNits from the C++ side = a fraction of the exposure's white): radar-bright = ice
radar_tex = import_file(UNREAL_DIR / "source" / "universe" / "T_Radar_NPole.png", f"{D}/Textures", "T_Radar_NPole")
radar_tex.set_editor_property("srgb", False)
radar_tex.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_GRAYSCALE)
radar_tex.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
radar_tex.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
radar_tex.set_editor_property("never_stream", True)
EAL.save_loaded_asset(radar_tex)
radar = custom(m, "float3 g = float3(P.x, -P.y, P.z);" + chr(10) + ""
                  "float3 d = normalize(N.xyz * RCm + g);" + chr(10) + ""
                  "float colat = acos(clamp(d.z, -1.0, 1.0)); float lon = atan2(d.y, d.x);" + chr(10) + ""
                  "float rho = 2.0 * 2439700.0 * tan(colat * 0.5);" + chr(10) + ""
                  "float2 uv = float2((rho * sin(lon) + 417558.89) / 287.575, (417558.89 + rho * cos(lon)) / 287.575) / 2904.0;" + chr(10) + ""
                  "if (On < 0.5 || d.z < 0.98 || any(uv < 0.0) || any(uv > 1.0)) return float3(0, 0, 0);" + chr(10) + ""
                  "float r = Tex.SampleLevel(TexSampler, uv, 0).r;" + chr(10) + ""
                  "return float3(1.0, 0.72, 0.18) * r * Nits;",
               ["P", "N", "RCm", "Tex", "On", "Nits"], F3, -300, 800, "Arecibo radar glow (illustrative)")
wire(radar, [(lp, "", "P"), (site_n, "", "N"), (scalar(m, "RadiusCm", 3.4e8, -1800, 950), "", "RCm"),
             (tex_obj(m, "RadarMap", radar_tex, -700, 900, cs.SAMPLERTYPE_LINEAR_GRAYSCALE), "", "Tex"),
             (scalar(m, "RadarOn", 0.0, -700, 1000), "", "On"), (scalar(m, "RadarNits", 0.0, -700, 1050), "", "Nits")])
emis = custom(m, "return A + B;", ["A", "B"], F3, -100, 600, "fill + radar")
wire(emis, [(fill, "", "A"), (radar, "", "B")])
MEL.connect_material_property(emis, "", MP.MP_EMISSIVE_COLOR)
MEL.connect_material_property(nrm, "", MP.MP_NORMAL)
MEL.connect_material_property(scalar(m, "Roughness", 0.95, -300, 300), "", MP.MP_ROUGHNESS)
MEL.connect_material_property(scalar(m, "Specular", 0.3, -300, 350), "", MP.MP_SPECULAR)
MEL.recompile_material(m)
EAL.save_loaded_asset(m)

# terrain sites' drapes (py/prep_sites.py): grey true albedo (sRGB-encoded linear, like the globe map) and MD3 colour
for png in sorted((UNREAL_DIR / "source" / "universe").glob("T_SiteN_*.png")):
    st = import_file(png, f"{D}/Textures", png.stem)
    st.set_editor_property("srgb", False)
    st.set_editor_property("compression_settings", unreal.TextureCompressionSettings.TC_NORMALMAP)
    st.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
    st.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
    st.set_editor_property("never_stream", True)
    EAL.save_loaded_asset(st)
    log("site normals", png.stem)
for png in sorted((UNREAL_DIR / "source" / "universe").glob("T_Site_*.png")):
    st = import_file(png, f"{D}/Textures", png.stem)
    st.set_editor_property("srgb", True)
    st.set_editor_property("address_x", unreal.TextureAddress.TA_CLAMP)
    st.set_editor_property("address_y", unreal.TextureAddress.TA_CLAMP)
    st.set_editor_property("mip_gen_settings", unreal.TextureMipGenSettings.TMGS_FROM_TEXTURE_GROUP)
    st.set_editor_property("never_stream", True)
    EAL.save_loaded_asset(st)
    log("site drape", png.stem)

MIF = unreal.MaterialInstanceConstantFactoryNew()
for k, (_, _, mean, contrast) in KITS.items():
    path = f"{D}/Materials/MI_Ground_{k}"
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    mi = AT.create_asset(f"MI_Ground_{k}", f"{D}/Materials", unreal.MaterialInstanceConstant, MIF)
    MEL.set_material_instance_parent(mi, m)
    MEL.set_material_instance_texture_parameter_value(mi, "Detail", tex[k][0])
    MEL.set_material_instance_texture_parameter_value(mi, "DetailN", tex[k][1])
    MEL.set_material_instance_scalar_parameter_value(mi, "DetailMean", mean)
    MEL.set_material_instance_scalar_parameter_value(mi, "DetailContrast", contrast)
    EAL.save_loaded_asset(mi)
    log("ground kit", k)
log("ground done")
