"""Run in Unreal (./run_py.sh py/build_markers.py): M_Marker, the unlit emissive material of the illustrative markers
(AUniverse::SetMarkers: spin axes, stakes, equators). Emissive = Colour × Nits; the Universe sets Nits from the exposure
so a marker reads at the same brightness under any EV."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

m = fresh_material("M_Marker", "/Game/Universe/Materials")
m.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
m.set_editor_property("used_with_instanced_static_meshes", True)
F3 = unreal.CustomMaterialOutputType.CMOT_FLOAT3
em = custom(m, "return Col.rgb * Nits;", ["Col", "Nits"], F3, -300, 0, "marker, cd/m2")
col = MEL.create_material_expression(m, unreal.MaterialExpressionVectorParameter, -700, 0)
col.set_editor_property("parameter_name", "Colour")
col.set_editor_property("default_value", unreal.LinearColor(1, 0.1, 0.05, 1))
MEL.connect_material_expressions(col, "", em, "Col")
MEL.connect_material_expressions(scalar(m, "Nits", 1.0, -700, 200), "", em, "Nits")
MEL.connect_material_property(em, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
MEL.recompile_material(m)
EAL.save_loaded_asset(m)
log("M_Marker")
