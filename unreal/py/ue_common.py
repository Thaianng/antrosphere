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
