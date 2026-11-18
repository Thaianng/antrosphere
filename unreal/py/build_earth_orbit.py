"""Shot EarthOrbit: dawn over Vietnam and the East Sea from a 420 km orbit. Unreal SkyAtmosphere + Blue Marble
(same maps as the atlas) + city lights + a cloud shell. Re-run to rebuild everything from unreal/source."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import math
import unreal
from ue_common import *

R_KM = 6371.0
KM = 1e5  # Unreal units (cm) per km
D = "/Game/Earth"
LEVEL = "/Game/Shots/EarthOrbit/EarthOrbit"

# ── shot parameters ──
SUB_LAT, SUB_LON = 15.5, 101.5       # camera ground point (Laos, west of central Vietnam)
ALT_KM = 420.0                       # ISS altitude
CAM_AZ, CAM_PITCH = 100.0, -25.0     # look ESE over the coast, horizon in the upper part of frame
SUN_AZ = 108.0                       # sunrise azimuth at 16°N in late November
SUN_ABOVE_LIMB = float(os.environ.get("SUN_ABOVE", "2.5"))  # degrees above the limb, seen from the camera
FOCAL = 18.0
EXPOSURE_BIAS = float(os.environ.get("EXPOSURE_BIAS", "5"))  # +stops over EV16 (sunlit ground); dawn from orbit ≈ +5
NIGHT = float(os.environ.get("NIGHT", "500"))   # city lights, emissive scale
STARS = float(os.environ.get("STARS", "300"))   # star map, emissive scale (artistic)


def ue(v):  # geographic frame → Unreal (see make_sphere.py)
    return unreal.Vector(v[0], -v[1], v[2])


def local_frame(lat, lon):
    la, lo = math.radians(lat), math.radians(lon)
    up = (math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))
    east = (-math.sin(lo), math.cos(lo), 0.0)
    north = (-math.sin(la) * math.cos(lo), -math.sin(la) * math.sin(lo), math.cos(la))
    return up, east, north


def direction(up, east, north, az, el):
    a, e = math.radians(az), math.radians(el)
    return tuple(math.cos(e) * (math.sin(a) * east[i] + math.cos(a) * north[i]) + math.sin(e) * up[i] for i in range(3))


# ── assets ──
if EAL.does_asset_exist("/Game/Common/SM_Sphere_512"):
    EAL.delete_asset("/Game/Common/SM_Sphere_512")
sphere = import_file(SOURCE / "SM_Sphere_512.obj", "/Game/Common", "SM_Sphere_512")
classic_mesh("/Game/Common/SM_Sphere_512")
TC = unreal.TextureCompressionSettings
day = texture("T_Earth_Day", f"{D}/Textures")
night = texture("T_Earth_Night", f"{D}/Textures")
clouds = texture("T_Earth_Clouds", f"{D}/Textures", srgb=False, compression=TC.TC_GRAYSCALE)
ocean = texture("T_Earth_Ocean", f"{D}/Textures", srgb=False, compression=TC.TC_GRAYSCALE)
stars = texture("T_Sky_Stars", "/Game/Sky/Textures")
G = unreal.MaterialSamplerType.SAMPLERTYPE_LINEAR_GRAYSCALE
MP = unreal.MaterialProperty
F1, F3 = unreal.CustomMaterialOutputType.CMOT_FLOAT1, unreal.CustomMaterialOutputType.CMOT_FLOAT3

# Earth surface
m = fresh_material("M_Earth", f"{D}/Materials")
t_day = tex_param(m, "Day", day, -900, -300)
t_ocean = tex_param(m, "Ocean", ocean, -900, 0, G)
t_night = tex_param(m, "Night", night, -900, 300)
n_ws = MEL.create_material_expression(m, unreal.MaterialExpressionVertexNormalWS, -900, 600)
l_ws = MEL.create_material_expression(m, unreal.MaterialExpressionAtmosphericLightVector, -900, 700)
i_night = scalar(m, "NightIntensity", NIGHT, -900, 800)
rough = custom(m, "return lerp(0.88, 0.32, saturate(O));", ["O"], F1, -500, 0, "ocean glint")
MEL.connect_material_expressions(t_ocean, "R", rough, "O")
spec = custom(m, "return lerp(0.35, 0.6, saturate(O));", ["O"], F1, -500, 100, "ocean specular")
MEL.connect_material_expressions(t_ocean, "R", spec, "O")
# City lights only on the night side, fading through the terminator; a gamma of 1.5 keeps small towns but drops the map's grey haze.
glow = custom(m, "float d = dot(normalize(N), normalize(L)); float k = saturate((0.05 - d) / 0.2);\n"
                 "float3 c = max(Night - 0.03, 0); return pow(c, 1.5) * I * k;",
              ["Night", "N", "L", "I"], F3, -500, 400, "city lights")
for src, out, pin in [(t_night, "RGB", "Night"), (n_ws, "", "N"), (l_ws, "", "L"), (i_night, "", "I")]:
    MEL.connect_material_expressions(src, out, glow, pin)
# eclipses (the Moon's shadow on Earth) and cloud shadows dim the sunlit terms; city lights are unaffected
ecl = eclipse_node(m, ocean, -900, 1000)
EARTH = json.loads((UNREAL_DIR / "Antrosphere/Data/photometry.json").read_text(encoding="utf-8"))["earth"]
CLOUD_K = json.loads((SOURCE / "universe/photometry.json").read_text())["earth"]["cloud_k"]
shadow = cloud_shadow_node(m, clouds, l_ws, -900, 2300, CLOUD_K, EARTH["cloud_thick_albedo"], EARTH["cloud_top_km"] / R_KM)
sun_v = custom(m, "return V * S;", ["V", "S"], F3, -500, 900, "sunlight after eclipse and cloud shadow")
MEL.connect_material_expressions(ecl, "", sun_v, "V"); MEL.connect_material_expressions(shadow, "", sun_v, "S")
sun_bc = custom(m, "return C * V;", ["C", "V"], F3, -300, -100, "base colour in eclipse")
MEL.connect_material_expressions(t_day, "RGB", sun_bc, "C"); MEL.connect_material_expressions(sun_v, "", sun_bc, "V")
sun_sp = custom(m, "return S * dot(V, float3(0.2126, 0.7152, 0.0722));", ["S", "V"], F1, -300, 150, "specular in eclipse")
MEL.connect_material_expressions(spec, "", sun_sp, "S"); MEL.connect_material_expressions(sun_v, "", sun_sp, "V")
MEL.connect_material_property(sun_bc, "", MP.MP_BASE_COLOR)
MEL.connect_material_property(rough, "", MP.MP_ROUGHNESS)
MEL.connect_material_property(sun_sp, "", MP.MP_SPECULAR)
MEL.connect_material_property(glow, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(m); EAL.save_loaded_asset(m)

# Cloud shell (step 1; volumetric clouds come next)
c = fresh_material("M_CloudShell", f"{D}/Materials")
c.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
c.set_editor_property("translucency_lighting_mode", unreal.TranslucencyLightingMode.TLM_SURFACE_PER_PIXEL_LIGHTING)
t_cl = tex_param(c, "Clouds", clouds, -700, 0, G)
# reflectance = map · k; opacity = reflectance / thick-deck albedo (see Data/photometry.json "earth")
op = custom(c, f"return saturate(C * {CLOUD_K} / {EARTH['cloud_thick_albedo']});", ["C"], F1, -350, 0, "cloud opacity")
MEL.connect_material_expressions(t_cl, "R", op, "C")
white = MEL.create_material_expression(c, unreal.MaterialExpressionConstant3Vector, -350, -200)
At = EARTH["cloud_thick_albedo"]
white.set_editor_property("constant", unreal.LinearColor(At, At, At, 1))
MEL.connect_material_property(white, "", MP.MP_BASE_COLOR)
MEL.connect_material_property(op, "", MP.MP_OPACITY)
MEL.recompile_material(c); EAL.save_loaded_asset(c)

# Star sky (Milky Way map from the atlas); brightness is artistic: real stars vanish at a sunlit exposure
s = fresh_material("M_Stars", "/Game/Sky/Materials")
s.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT)
s.set_editor_property("two_sided", True)
s.set_editor_property("is_sky", True)
t_st = tex_param(s, "Stars", stars, -700, 0)
i_st = scalar(s, "StarIntensity", STARS, -700, 300)
# A sky mesh replaces the atmosphere's own sky pass, so the material draws it back: in-scattered light and the Sun's disk.
v_lum = MEL.create_material_expression(s, unreal.MaterialExpressionSkyAtmosphereViewLuminance, -700, 500)
d_lum = MEL.create_material_expression(s, unreal.MaterialExpressionSkyAtmosphereLightDiskLuminance, -700, 600)
sky_sum = custom(s, "return Stars * I + View + Disk;", ["Stars", "I", "View", "Disk"], F3, -350, 0, "stars + atmosphere + sun disk")
for src, out, pin in [(t_st, "RGB", "Stars"), (i_st, "", "I"), (v_lum, "", "View"), (d_lum, "", "Disk")]:
    MEL.connect_material_expressions(src, out, sky_sum, pin)
MEL.connect_material_property(sky_sum, "", MP.MP_EMISSIVE_COLOR)
MEL.recompile_material(s); EAL.save_loaded_asset(s)
log("materials ok")

# ── level ──
LES = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
new_level(LEVEL)
O = unreal.Vector(0, 0, 0)


def spawn(cls, name, loc=O, rot=unreal.Rotator(0, 0, 0)):
    a = EAS.spawn_actor_from_class(cls, loc, rot)
    a.set_actor_label(name)
    return a


def ball(name, mat, radius_uu):
    a = spawn(unreal.StaticMeshActor, name)
    a.static_mesh_component.set_static_mesh(sphere)
    a.static_mesh_component.set_material(0, mat)
    a.static_mesh_component.set_editor_property("cast_shadow", False)
    a.set_actor_scale3d(unreal.Vector(1, 1, 1) * (radius_uu / 100))
    return a


ball("Earth", m, R_KM * KM)
ball("CloudShell", c, (R_KM + 6) * KM)
ball("StarSky", s, 1e11)

atmo = spawn(unreal.SkyAtmosphere, "SkyAtmosphere")
ac = atmo.get_component_by_class(unreal.SkyAtmosphereComponent)
ac.set_editor_property("transform_mode", unreal.SkyAtmosphereTransformMode.PLANET_CENTER_AT_COMPONENT_TRANSFORM)
ac.set_editor_property("bottom_radius", R_KM)
ac.set_editor_property("atmosphere_height", 100.0)

up, east, north = local_frame(SUB_LAT, SUB_LON)
dip = math.degrees(math.acos(R_KM / (R_KM + ALT_KM)))
sun_dir = direction(up, east, north, SUN_AZ, -dip + SUN_ABOVE_LIMB)  # from the camera towards the Sun
sun = spawn(unreal.DirectionalLight, "Sun", O, unreal.MathLibrary.make_rot_from_x(ue([-x for x in sun_dir])))
sc = sun.get_component_by_class(unreal.DirectionalLightComponent)
sc.set_mobility(unreal.ComponentMobility.MOVABLE)
sc.set_editor_property("atmosphere_sun_light", True)
sc.set_editor_property("intensity", 120000.0)
sc.set_editor_property("light_source_angle", 0.5357)

skyl = spawn(unreal.SkyLight, "SkyLight")
slc = skyl.get_component_by_class(unreal.SkyLightComponent)
slc.set_mobility(unreal.ComponentMobility.MOVABLE)
slc.set_editor_property("real_time_capture", True)

cam_pos = ue([(R_KM + ALT_KM) * KM * x for x in up])
fwd = direction(up, east, north, CAM_AZ, CAM_PITCH)
cam = spawn(unreal.CineCameraActor, "ShotCam", cam_pos, unreal.MathLibrary.make_rot_from_xz(ue(fwd), ue(up)))
cc = cam.get_cine_camera_component()
fb = cc.get_editor_property("filmback")
fb.set_editor_property("sensor_width", 36.0)
fb.set_editor_property("sensor_height", 20.25)
cc.set_editor_property("filmback", fb)
cc.set_editor_property("current_focal_length", FOCAL)
cc.set_editor_property("current_aperture", 16.0)
fs = cc.get_editor_property("focus_settings")
fs.set_editor_property("focus_method", unreal.CameraFocusMethod.DISABLE)
cc.set_editor_property("focus_settings", fs)
pp = cc.get_editor_property("post_process_settings")
for k, v in [("auto_exposure_method", unreal.AutoExposureMethod.AEM_MANUAL), ("auto_exposure_apply_physical_camera_exposure", True),
             ("auto_exposure_bias", EXPOSURE_BIAS), ("camera_iso", 100.0), ("camera_shutter_speed", 250.0),
             ("bloom_intensity", 0.35), ("vignette_intensity", 0.25), ("lens_flare_intensity", 0.0), ("motion_blur_amount", 0.0)]:
    pp.set_editor_property(k, v)
    pp.set_editor_property("override_" + k, True)
cc.set_editor_property("post_process_settings", pp)
log("camera", cam_pos, "dip", round(dip, 2), "sun", sun_dir)

assert LES.save_current_level(), "save level failed"
EAL.save_directory("/Game")
log("level saved", LEVEL)
mrq = sorted(n for n in dir(unreal) if "MoviePipeline" in n and ("Factory" in n or "Queue" in n or "Config" in n))
log("mrq classes", mrq)
