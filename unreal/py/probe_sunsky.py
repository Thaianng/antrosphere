import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *
LES = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem); EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
LES.load_level("/Game/Shots/CesiumTest/CesiumTest")
for a in EAS.get_all_level_actors():
    log("actor", a.get_actor_label(), a.get_class().get_name(), a.get_actor_location())
    if isinstance(a, unreal.CesiumSunSky):
        for k in ["elevation", "azimuth", "corrected_elevation", "solar_time", "use_level_directional_light", "directional_light", "sky_atmosphere"]:
            log("sunsky", k, a.get_editor_property(k))
        dl = a.get_editor_property("directional_light")
        log("light", dl.get_editor_property("intensity"), dl.get_world_rotation(), dl.get_editor_property("atmosphere_sun_light"))
        sa = a.get_editor_property("sky_atmosphere")
        log("atmo", sa.get_editor_property("transform_mode"), sa.get_editor_property("bottom_radius"), sa.get_world_location())
    if isinstance(a, unreal.Cesium3DTileset):
        log("overlays", [c.get_class().get_name() for c in a.get_components_by_class(unreal.ActorComponent)])
