"""The web atlas's spacecraft models (public/models/*.glb) → one combined static mesh each, /Game/Spacecraft/<stem>/<stem>.
Interchange glTF import with every mesh node merged (materials and textures kept); skipped when the asset is newer than
its GLB. Which GLBs: Data/spacecraft.json's "model" fields (py/prep_spacecraft.py), or all with --all.
    ./run_py.sh py/build_spacecraft.py [--all] [stem ...]"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

MODELS = UNREAL_DIR.parent / "public" / "models"
args = [a for a in sys.argv[1:] if a]
data = UNREAL_DIR / "Antrosphere" / "Data" / "spacecraft.json"
if "--all" in args or not data.exists():
    stems = sorted(p.stem for p in MODELS.glob("*.glb"))
else:
    crafts = json.loads(data.read_text(encoding="utf-8"))["crafts"]
    stems = sorted({c["model"] for c in crafts} | {p["model"] for c in crafts for p in c.get("phases", [])})   # + later configurations
only = [a for a in args if not a.startswith("--")]
if only:
    stems = [s for s in stems if s in only]

pipe = unreal.InterchangeGenericAssetsPipeline()
mp = pipe.get_editor_property("mesh_pipeline")
bt = type(mp.get_editor_property("combine_static_meshes_behavior"))
mp.set_editor_property("combine_static_meshes_behavior", bt.ALL)
# rigged models (the rovers) come in as static meshes too
cp = pipe.get_editor_property("common_meshes_properties")
ft = type(cp.get_editor_property("force_all_mesh_as_type"))
cp.set_editor_property("force_all_mesh_as_type", next(getattr(ft, m) for m in dir(ft) if m.isupper() and "STATIC" in m))
cp.set_editor_property("bake_meshes", True)
mgr = unreal.InterchangeManager.get_interchange_manager_scripted()
done = skipped = failed = 0
for stem in stems:
    glb = SOURCE / "glb" / f"{stem}.glb"   # WebP textures re-encoded (py/glb_webp_to_png.py)
    glb = glb if glb.exists() else MODELS / f"{stem}.glb"
    dest = f"/Game/Spacecraft/{stem}"
    asset = UNREAL_DIR / "Antrosphere" / "Content" / "Spacecraft" / stem / f"{stem}.uasset"
    if asset.exists() and asset.stat().st_mtime > glb.stat().st_mtime and "--force" not in args:
        skipped += 1
        continue
    if EAL.does_directory_exist(dest):
        EAL.delete_directory(dest)
    params = unreal.ImportAssetParameters()
    params.set_editor_property("is_automated", True)
    params.set_editor_property("replace_existing", True)
    params.set_editor_property("destination_name", stem)
    params.set_editor_property("override_pipelines", [unreal.SoftObjectPath(pipe.get_path_name())])
    mgr.import_asset(dest, unreal.InterchangeManager.create_source_data(str(glb)), params)
    meshes = [a for a in unreal.AssetRegistryHelpers.get_asset_registry().get_assets_by_path(dest, True)
              if str(a.asset_class_path.asset_name) == "StaticMesh"]
    if not meshes:
        log("FAILED", stem)
        failed += 1
        continue
    sm = EAL.load_asset(str(meshes[0].package_name))
    if str(meshes[0].asset_name) != stem:
        EAL.rename_asset(str(meshes[0].package_name), f"{dest}/{stem}")
        sm = EAL.load_asset(f"{dest}/{stem}")
    # spacecraft are small and near: no Nanite (thin foils and wires), full-precision UVs, two-sided where the GLB says so
    b = sm.get_bounding_box()
    log("craft", stem, f"{len(meshes)} mesh", f"extent m {(b.max.x - b.min.x) / 100:.2f} {(b.max.y - b.min.y) / 100:.2f} {(b.max.z - b.min.z) / 100:.2f}",
        f"materials {len(sm.static_materials)}")
    EAL.save_directory(dest)
    done += 1
log("spacecraft imported", done, "skipped", skipped, "failed", failed)
