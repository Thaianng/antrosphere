"""Shot CesiumTest: the Da Nang coast from 25 km, Cesium ellipsoid + EOX Sentinel-2 imagery (no ion token needed).
Checks that Cesium streaming works under Movie Render Queue. Terrain relief needs Cesium ion (see README)."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

LEVEL = "/Game/Shots/CesiumTest/CesiumTest"
ORIGIN = (108.22, 16.05, 0.0)       # lon, lat, height m: Da Nang
CAM = (108.75, 15.85, 25000.0)      # offshore, south-east of the city
CAM_YAW = 200.0                     # ESU frame: yaw 180 = looking west
CAM_PITCH = float(os.environ.get("PITCH", "-32"))

LES = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
new_level(LEVEL)
O = unreal.Vector(0, 0, 0)

# One georeference for everything: CesiumSunSky and tilesets fall back to the level's default one (origin Denver unless set).
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
geo = unreal.CesiumGeoreference.get_default_georeference(world)
geo.set_actor_label("Georeference")
geo.set_origin_longitude_latitude_height(unreal.Vector(*ORIGIN))

ts = EAS.spawn_actor_from_class(unreal.Cesium3DTileset, O)
ts.set_actor_label("Globe")
ts.set_editor_property("tileset_source", unreal.TilesetSource.FROM_ELLIPSOID)
ts.set_editor_property("georeference", geo)
ts.set_editor_property("maximum_screen_space_error", 4.0)
if os.environ.get("NO_OVERLAY"):
    ov = None
else:
    ov = add_component(ts, unreal.CesiumUrlTemplateRasterOverlay)
ov and ov.set_editor_property("template_url", "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/GoogleMapsCompatible/{z}/{reverseY}/{x}.jpg")  # Cesium {y} counts from the south (TMS)
ov and ov.set_editor_property("projection", enum_member(ov.get_editor_property("projection"), "WEB_MERCATOR"))
ov and ov.set_editor_property("maximum_level", 14)
ov and ov.set_editor_property("maximum_screen_space_error", 1.5)

sky = EAS.spawn_actor_from_class(unreal.CesiumSunSky, O)
sky.set_actor_label("SunSky")
for k, v in [("time_zone", 7.0), ("year", 2026), ("month", 11), ("day", 18), ("solar_time", 8.5), ("use_daylight_saving_time", False)]:
    sky.set_editor_property(k, v)

loc = geo.transform_longitude_latitude_height_position_to_unreal(unreal.Vector(*CAM))
rot = geo.transform_east_south_up_rotator_to_unreal(unreal.Rotator(roll=0, pitch=CAM_PITCH, yaw=CAM_YAW), loc)
shot_camera(EAS, loc, rot, focal=24.0, exposure_bias=float(os.environ.get("EXPOSURE_BIAS", "1.5")))
log("camera", loc, rot)
assert LES.save_current_level()
EAL.save_directory("/Game")
log("level saved", LEVEL)
