"""Shared helpers for build scripts that run inside Unreal (run_py.sh)."""
import math
from pathlib import Path
import unreal

UNREAL_DIR = Path(__file__).resolve().parents[1]
SOURCE = UNREAL_DIR / "source"
AT = unreal.AssetToolsHelpers.get_asset_tools()
EAL = unreal.EditorAssetLibrary
MEL = unreal.MaterialEditingLibrary


def log(*a):
    print("BUILD", *a)


def import_file(path, dest, name, replace=True):
    task = unreal.AssetImportTask()
    task.set_editor_property("filename", str(path))
    task.set_editor_property("destination_path", dest)
    task.set_editor_property("destination_name", name)
    task.set_editor_property("automated", True)
    task.set_editor_property("replace_existing", replace)
    task.set_editor_property("save", True)
    AT.import_asset_tasks([task])
    asset = EAL.load_asset(f"{dest}/{name}")
    if not asset:
        objs = task.get_editor_property("imported_object_paths")
        log("import paths", list(objs))
        asset = EAL.load_asset(objs[0]) if objs else None
    if not asset:
        raise RuntimeError(f"import failed: {path}")
    return asset


def texture(name, dest, srgb=True, compression=None):
    path = f"{dest}/{name}"
    tex = EAL.load_asset(path) if EAL.does_asset_exist(path) else import_file(SOURCE / f"{name}.png", dest, name)
    tex.set_editor_property("srgb", srgb)
    if compression is not None:
        tex.set_editor_property("compression_settings", compression)
    tex.set_editor_property("address_x", unreal.TextureAddress.TA_WRAP)
    EAL.save_loaded_asset(tex)
    return tex


def fresh_material(name, dest):
    path = f"{dest}/{name}"
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    return AT.create_asset(name, dest, unreal.Material, unreal.MaterialFactoryNew())


def tex_param(mat, name, tex, x, y, sampler=unreal.MaterialSamplerType.SAMPLERTYPE_COLOR):
    e = MEL.create_material_expression(mat, unreal.MaterialExpressionTextureSampleParameter2D, x, y)
    e.set_editor_property("parameter_name", name)
    e.set_editor_property("texture", tex)
    e.set_editor_property("sampler_type", sampler)
    return e


def scalar(mat, name, value, x, y):
    e = MEL.create_material_expression(mat, unreal.MaterialExpressionScalarParameter, x, y)
    e.set_editor_property("parameter_name", name)
    e.set_editor_property("default_value", value)
    return e


def custom(mat, code, inputs, out_type, x, y, desc=""):
    e = MEL.create_material_expression(mat, unreal.MaterialExpressionCustom, x, y)
    e.set_editor_property("code", code)
    e.set_editor_property("output_type", out_type)
    e.set_editor_property("description", desc)
    ins = []
    for n in inputs:
        ci = unreal.CustomInput()
        ci.set_editor_property("input_name", n)
        ins.append(ci)
    e.set_editor_property("inputs", ins)
    return e


def geo(lat, lon):
    """Unit vector, right-handed geographic frame: x → (0°, 0°), y → (0°, 90°E), z → north."""
    la, lo = math.radians(lat), math.radians(lon)
    return (math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))


def shot_camera(eas, loc, rot, focal=24.0, exposure_bias=0.0):
    """CineCameraActor 'ShotCam': 16:9 full-frame width, no depth of field, physical exposure ISO 100 · 1/250 s · f/16 (EV 16)."""
    cam = eas.spawn_actor_from_class(unreal.CineCameraActor, loc, rot)
    cam.set_actor_label("ShotCam")
    cc = cam.get_cine_camera_component()
    fb = cc.get_editor_property("filmback")
    fb.set_editor_property("sensor_width", 36.0)
    fb.set_editor_property("sensor_height", 20.25)
    cc.set_editor_property("filmback", fb)
    cc.set_editor_property("current_focal_length", focal)
    cc.set_editor_property("current_aperture", 16.0)
    fs = cc.get_editor_property("focus_settings")
    fs.set_editor_property("focus_method", unreal.CameraFocusMethod.DISABLE)
    cc.set_editor_property("focus_settings", fs)
    pp = cc.get_editor_property("post_process_settings")
    for k, v in [("auto_exposure_method", unreal.AutoExposureMethod.AEM_MANUAL), ("auto_exposure_apply_physical_camera_exposure", True),
                 ("auto_exposure_bias", exposure_bias), ("camera_iso", 100.0), ("camera_shutter_speed", 250.0),
                 ("bloom_intensity", 0.35), ("vignette_intensity", 0.25), ("lens_flare_intensity", 0.0), ("motion_blur_amount", 0.0)]:
        pp.set_editor_property(k, v)
        pp.set_editor_property("override_" + k, True)
    cc.set_editor_property("post_process_settings", pp)
    return cam


def add_component(actor, cls):
    """Add an instance component to an actor placed in the editor level (saved with the level)."""
    sds = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
    root = sds.k2_gather_subobject_data_for_instance(actor)[0]
    handle, fail = sds.add_new_subobject(unreal.AddNewSubobjectParams(parent_handle=root, new_class=cls, blueprint_context=None))
    if not fail.is_empty():
        raise RuntimeError(f"add_component {cls}: {fail}")
    return unreal.SubobjectDataBlueprintFunctionLibrary.get_object(unreal.SubobjectDataBlueprintFunctionLibrary.get_data(handle))


def enum_member(value_or_type, name):
    """Enum member by name, without hard-coding the Python enum's spelling."""
    t = value_or_type if isinstance(value_or_type, type) else type(value_or_type)
    for m in dir(t):
        if m.upper() == name.upper():
            return getattr(t, m)
    raise KeyError(f"{t.__name__} has no {name}: {[m for m in dir(t) if m.isupper()]}")


def new_level(path):
    """Start a fresh level at /Game/...; an old map file is removed first (the commandlet's asset registry may not know it yet)."""
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    f = UNREAL_DIR / "Antrosphere" / "Content" / (path.removeprefix("/Game/") + ".umap")
    if f.exists():
        f.unlink()
    folder = path.rsplit("/", 1)[0]
    unreal.AssetRegistryHelpers.get_asset_registry().scan_paths_synchronous([folder], True)
    if not unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).new_level(path):
        raise RuntimeError(f"new_level failed: {path}")


def classic_mesh(path, lods=((1.0, 1.0), (0.3, 0.25), (0.08, 0.06), (0.02, 0.015))):
    """No Nanite (at planetary scale its clusters show as facets on the limb): classic LODs (screen size, triangle share)."""
    mesh = EAL.load_asset(path)
    ns = mesh.get_editor_property("nanite_settings")
    ns.set_editor_property("enabled", False)
    mesh.set_editor_property("nanite_settings", ns)
    opts = unreal.EditorScriptingMeshReductionOptions()
    opts.set_editor_property("auto_compute_lod_screen_size", False)
    opts.set_editor_property("reduction_settings", [unreal.EditorScriptingMeshReductionSettings(percent_triangles=t, screen_size=s) for s, t in lods])
    sms = unreal.get_editor_subsystem(unreal.StaticMeshEditorSubsystem)   # None inside a commandlet
    (sms or unreal.EditorStaticMeshLibrary).set_lods(mesh, opts)
    EAL.save_loaded_asset(mesh)
    log("mesh", path, "lods", mesh.get_num_lods())


# Fraction of the Sun's disc visible from a surface point, for eclipses computed geometrically (shadow maps break down
# on planet-sized casters). Uniform-disc overlap of the Sun (angular radius As, true for the receiving body) with up to
# four occluding spheres (xyz centre in camera-relative cm, w radius; w = 0 unused), times the slant transmission of a
# ring plane (normal-incidence transmission 1 − alpha of the ring strip, (1 − a)^(1/|μ0|) along the sunlight).
ECLIPSE_HLSL = r"""
struct FEclipse
{
    float Vis(float3 P, float3 L, float As, float4 O)
    {
        if (O.w <= 0) return 1;
        float3 D = O.xyz - P; float dist = length(D);
        if (dist <= O.w * 1.0001) return 1;
        float3 Dn = D / dist;
        float c = dot(Dn, L);
        if (c <= 0) return 1;
        float th = atan2(length(cross(Dn, L)), c);
        float ao = asin(saturate(O.w / dist));
        if (th >= As + ao) return 1;
        if (th <= abs(ao - As)) return ao >= As ? 0 : 1 - (ao * ao) / (As * As);
        float k1 = As * As * acos(clamp((th * th + As * As - ao * ao) / (2 * th * As), -1, 1));
        float k2 = ao * ao * acos(clamp((th * th + ao * ao - As * As) / (2 * th * ao), -1, 1));
        float k3 = 0.5 * sqrt(max(0, (-th + As + ao) * (th + As - ao) * (th - As + ao) * (th + As + ao)));
        return saturate(1 - (k1 + k2 - k3) / (3.14159265 * As * As));
    }
};
FEclipse E;
float3 l = normalize(L);
float4 vk = float4(E.Vis(P, l, As, O0), E.Vis(P, l, As, O1), E.Vis(P, l, As, O2), E.Vis(P, l, As, O3));
float v = vk.x * vk.y * vk.z * vk.w;
// Sunlight refracted by Earth's atmosphere into its umbra (lunar eclipses): ~1e-4 of full sunlight on the shadow axis
// rising to ~1e-3 at the umbra's edge (Danjon L 2-3), reddened by the long air path. Empirical, Earth only (OccAtmo).
float3 red = 0;
[unroll] for (int k = 0; k < 4; k++)
{
    float4 O = k == 0 ? O0 : k == 1 ? O1 : k == 2 ? O2 : O3;
    if (Atmo[k] > 0 && vk[k] < 1)
    {
        float3 D = O.xyz - P; float dist = length(D);
        float th = atan2(length(cross(D / dist, l)), dot(D / dist, l));
        float ao = asin(saturate(O.w / dist));
        float edge = saturate(th / max(ao - As, 1e-6));
        red += (1 - vk[k]) * lerp(1e-4, 1e-3, edge * edge) * float3(1.0, 0.32, 0.10) * 2.4;
    }
}
if (ROut > 0)
{
    float3 n = normalize(RN); float dn = dot(l, n);
    if (abs(dn) > 1e-5)
    {
        float t = dot(RC - P, n) / dn;
        if (t > 0)
        {
            float r = length(P + l * t - RC);
            if (r > RIn && r < ROut)
            {
                float a = Ring.SampleLevel(RingSampler, float2((r - RIn) / (ROut - RIn), 0.5), 0).a;
                v *= pow(saturate(1 - a), 1 / abs(dn));
            }
        }
    }
}
return v.xxx + red;
"""


def eclipse_node(mat, ring_texture, x, y):
    """Custom node 'sunlight visible' (0..1) with its parameters: SunDir, SunRadius (rad), Occ0..Occ3, RingCenter,
    RingNormal, RingInner, RingOuter (cm), RingStrip. All default to 'no eclipse'."""
    F3 = unreal.CustomMaterialOutputType.CMOT_FLOAT3
    c = custom(mat, ECLIPSE_HLSL, ["P", "L", "As", "O0", "O1", "O2", "O3", "RC", "RN", "RIn", "ROut", "Ring", "Atmo"], F3, x, y,
               "sunlight reaching the surface (eclipses), RGB")
    wp = MEL.create_material_expression(mat, unreal.MaterialExpressionWorldPosition, x - 400, y - 100)
    wp.set_editor_property("world_position_shader_offset", unreal.WorldPositionIncludedOffsets.WPT_CAMERA_RELATIVE)

    def v4(name, val, yy):
        e = MEL.create_material_expression(mat, unreal.MaterialExpressionVectorParameter, x - 400, yy)
        e.set_editor_property("parameter_name", name)
        e.set_editor_property("default_value", unreal.LinearColor(*val))
        return e

    ring = MEL.create_material_expression(mat, unreal.MaterialExpressionTextureObjectParameter, x - 400, y + 1000)
    ring.set_editor_property("parameter_name", "RingStrip")
    ring.set_editor_property("texture", ring_texture)
    pins = [(wp, "", "P"), (v4("SunDir", (1, 0, 0, 0), y), "", "L"), (scalar(mat, "SunRadius", 0.00465, x - 400, y + 100), "", "As")]
    for k in range(4):
        pins.append((v4(f"Occ{k}", (0, 0, 0, 0), y + 200 + 100 * k), "RGBA", f"O{k}"))   # centre + radius: all four channels
    pins += [(v4("RingCenter", (0, 0, 0, 0), y + 650), "", "RC"), (v4("RingNormal", (0, 0, 1, 0), y + 750), "", "RN"),
             (scalar(mat, "RingInner", 0.0, x - 400, y + 850), "", "RIn"), (scalar(mat, "RingOuter", 0.0, x - 400, y + 900), "", "ROut"),
             (ring, "", "Ring"), (v4("OccAtmo", (0, 0, 0, 0), y + 1100), "RGBA", "Atmo")]
    for src, out, pin in pins:
        MEL.connect_material_expressions(src, out, c, pin)
    return c


# Cloud shadows on the ground. The cloud that shades a ground point sits where the sunbeam crosses the cloud layer:
# displaced towards the Sun by h·tan(z) along the surface. The displacement is turned into a UV offset with the
# sphere's own mapping (u grows eastwards over 2π·cos φ, v southwards over π, in units of the radius), so it holds at
# any scale. A thick deck (opacity 1) lets through diffusely 1 − its albedo. CloudK = 0 turns it off.
CLOUD_SHADOW_HLSL = r"""
float3 n = normalize(N), l = normalize(L), p = normalize(Pole);
float mu0 = dot(n, l);
if (K <= 0 || mu0 <= 0) return 1;
float3 D = (l - n * mu0) * (HR / max(mu0, 0.05));
float3 north = p - n * dot(n, p);
float cphi = length(north);
if (cphi < 0.02) return 1;
north /= cphi;
float3 east = normalize(cross(n, p));
float2 uv = UV + float2(dot(D, east) / (2 * PI * cphi), -dot(D, north) / PI);
float a = saturate(K * Clouds.SampleGrad(CloudsSampler, uv, ddx(UV), ddy(UV)).r / At);
return 1 - a * At;
"""


def cloud_shadow_node(mat, clouds_texture, light, x, y, k=0.0, thick=0.8, height_ratio=0.0):
    """Sunlight let through by the cloud layer above a ground point (0..1). light: a node giving the direction to the Sun.
    Parameters: Clouds (texture), CloudK, CloudThick, CloudHeightRatio (cloud height / radius), Pole (world, +Z default)."""
    F1 = unreal.CustomMaterialOutputType.CMOT_FLOAT1
    c = custom(mat, CLOUD_SHADOW_HLSL, ["N", "L", "Pole", "UV", "Clouds", "K", "At", "HR"], F1, x, y, "cloud shadow")
    tobj = MEL.create_material_expression(mat, unreal.MaterialExpressionTextureObjectParameter, x - 400, y + 300)
    tobj.set_editor_property("parameter_name", "Clouds")
    tobj.set_editor_property("texture", clouds_texture)
    pole = MEL.create_material_expression(mat, unreal.MaterialExpressionVectorParameter, x - 400, y + 200)
    pole.set_editor_property("parameter_name", "Pole")
    pole.set_editor_property("default_value", unreal.LinearColor(0, 0, 1, 0))
    for src, out, pin in [(MEL.create_material_expression(mat, unreal.MaterialExpressionVertexNormalWS, x - 400, y), "", "N"),
                          (light, "", "L"), (pole, "", "Pole"),
                          (MEL.create_material_expression(mat, unreal.MaterialExpressionTextureCoordinate, x - 400, y + 100), "", "UV"),
                          (tobj, "", "Clouds"), (scalar(mat, "CloudK", k, x - 400, y + 400), "", "K"),
                          (scalar(mat, "CloudThick", thick, x - 400, y + 450), "", "At"),
                          (scalar(mat, "CloudHeightRatio", height_ratio, x - 400, y + 500), "", "HR")]:
        MEL.connect_material_expressions(src, out, c, pin)
    return c
