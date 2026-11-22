"""A camera path recorded in the explorer (unreal/paths/<name>.json: keys P / R) → a Movie Render Queue shot.
Usage (via path_render.sh, or run_py.sh): make_path_render.py <path name or file> [width=1920] [height=1080] [temporal=8] [fps=30] [ev=0]
Makes /Game/Shots/<Shot>/<Shot>: an empty level with one AShotCamera (label ShotCam) that reads the path; the level
sequence keys its PathSeconds linearly from 0 to the path's length, so each MRQ sample (temporal sub-frames too) sets
the Universe to the path at that instant. The shot name is Path_<file name>. ev: exposure offset, + brighter."""
import sys, os, json, re; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *
import make_render

args = sys.argv[1:]
name = args[0]
width, height, temporal, fps = (int(a) for a in (args[1:5] + ["1920", "1080", "8", "30"][len(args[1:5]):]))
ev = float(args[5]) if len(args) > 5 else 0.0
path = Path(name if name.endswith(".json") else name + ".json")
if not path.is_absolute():
    path = UNREAL_DIR / "paths" / path
keys = json.loads(path.read_text(encoding="utf-8"))["keys"]
duration = keys[-1]["t"] - keys[0]["t"]
frames = int(round(duration * fps)) + 1
shot = "Path_" + re.sub(r"[^A-Za-z0-9_]", "_", path.stem)
D = f"/Game/Shots/{shot}"

new_level(f"{D}/{shot}")
EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
cam_class = unreal.load_class(None, "/Script/Antrosphere.ShotCamera")
assert cam_class, "ShotCamera not found: build the C++ module first"
cam = EAS.spawn_actor_from_class(cam_class, unreal.Vector(0, 0, 0))
cam.set_actor_label("ShotCam")
cam.set_editor_property("path_file", str(path).replace("\\", "/"))
cam.set_editor_property("output_width", width)
cam.set_editor_property("exposure_offset_ev", ev)
unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).save_current_level()

seq, binding = make_render.make(shot, frames, width, height, temporal, 32, 0, fps)
# console variables a path asks for (its root "console": ["r.BloomQuality 0", ...]), e.g. no bloom round a Sun on the horizon
console = json.loads(path.read_text(encoding="utf-8")).get("console", [])
if console:
    cfg = unreal.EditorAssetLibrary.load_asset(f"{D}/MRQ_{shot}")
    cv = cfg.find_or_add_setting_by_class(unreal.MoviePipelineConsoleVariableSetting)
    cv.set_editor_property("start_console_commands", console)
    unreal.EditorAssetLibrary.save_loaded_asset(cfg)
# the path's clock: linear from its first key's time, one second per second of film
track = binding.add_track(unreal.MovieSceneFloatTrack)
track.set_property_name_and_path("PathSeconds", "PathSeconds")
sec = track.add_section()
sec.set_range(0, frames)
ch = sec.get_channels_by_type(unreal.MovieSceneScriptingFloatChannel)[0]
t0 = keys[0]["t"]
for f in (0, frames):
    ch.add_key(unreal.FrameNumber(f), t0 + f / fps, 0.0, unreal.MovieSceneTimeUnit.DISPLAY_RATE, unreal.MovieSceneKeyInterpolation.LINEAR)
EAL.save_loaded_asset(seq)
log("path shot", shot, path.name, f"{len(keys)} keys", f"{duration:.2f} s", f"{frames} frames @ {fps}", width, height, temporal, f"ev {ev:+g}")
