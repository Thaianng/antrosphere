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
