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

# M_CutCap: the cut faces of an illustrative cutaway (AUniverse::UpdateCutaway), layer colours in the vertex colours
c = fresh_material("M_CutCap", "/Game/Universe/Materials")
c.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
c.set_editor_property("two_sided", True)
# lit by the Sun on the cut face like a real slab (two-sided: the normal faces the viewer), never quite black
cem = custom(c, "float3 n = normalize(N); if (dot(n, V) < 0) n = -n;" + chr(10) +
                "return C.rgb * Nits * (0.3 + 0.7 * saturate(dot(n, normalize(S.xyz))));",
             ["C", "Nits", "N", "V", "S"], F3, -300, 0, "layer colour, cd/m2")
MEL.connect_material_expressions(MEL.create_material_expression(c, unreal.MaterialExpressionVertexNormalWS, -700, 300), "", cem, "N")
MEL.connect_material_expressions(MEL.create_material_expression(c, unreal.MaterialExpressionCameraVectorWS, -700, 400), "", cem, "V")
sd = MEL.create_material_expression(c, unreal.MaterialExpressionVectorParameter, -700, 500)
sd.set_editor_property("parameter_name", "SunDir")
MEL.connect_material_expressions(sd, "", cem, "S")
MEL.connect_material_expressions(MEL.create_material_expression(c, unreal.MaterialExpressionVertexColor, -700, 0), "", cem, "C")
MEL.connect_material_expressions(scalar(c, "Nits", 1.0, -700, 200), "", cem, "Nits")
MEL.connect_material_property(cem, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
MEL.recompile_material(c)
EAL.save_loaded_asset(c)
log("M_CutCap")
