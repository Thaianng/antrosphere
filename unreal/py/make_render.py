"""Make (or remake) a shot's LevelSequence and Movie Render Queue config, for render.sh.
Usage (via run_py.sh): make_render.py <Shot> [frames=1] [width=1920] [height=1080] [temporal=8] [warmup=32] [maxfps=0]
Streamed shots (Cesium) need a long warm-up so tiles finish loading before the first frame; maxfps caps the engine loop
(t.MaxFPS) so that warm-up and each frame last long enough in wall time for tiles to arrive.
The sequence possesses the level's 'ShotCam' and cuts to it; camera animation, if any, is added by the shot's script."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *



def make(shot, frames=1, width=1920, height=1080, temporal=8, warmup=32, maxfps=0, fps=30):
  """Returns the sequence and the ShotCam binding (make_path_render.py keys the camera's path time on it)."""
  D = f"/Game/Shots/{shot}"
  LES = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
  EAS = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
  assert LES.load_level(f"{D}/{shot}"), "load_level failed"
  cam = next(a for a in EAS.get_all_level_actors() if a.get_actor_label() == "ShotCam")

  seq_path = f"{D}/SEQ_{shot}"
  if EAL.does_asset_exist(seq_path):
      EAL.delete_asset(seq_path)
  seq = AT.create_asset(f"SEQ_{shot}", D, unreal.LevelSequence, unreal.LevelSequenceFactoryNew())
  seq.set_display_rate(unreal.FrameRate(fps, 1))
  seq.set_tick_resolution(unreal.FrameRate(30000, 1))
  seq.set_playback_start(0)
  seq.set_playback_end(frames)
  binding = seq.add_possessable(cam)
  cuts = seq.add_track(unreal.MovieSceneCameraCutTrack)
  cut = cuts.add_section()
  cut.set_range(0, frames)
  try:
      bid = seq.get_portable_binding_id(seq, binding)
  except Exception:
      bid = seq.get_binding_id(binding)
  cut.set_camera_binding_id(bid)
  EAL.save_loaded_asset(seq)

  cfg_path = f"{D}/MRQ_{shot}"
  if EAL.does_asset_exist(cfg_path):
      EAL.delete_asset(cfg_path)
  cfg = AT.create_asset(f"MRQ_{shot}", D, unreal.MoviePipelinePrimaryConfig, unreal.MoviePipelinePrimaryConfigFactory())
  out = cfg.find_or_add_setting_by_class(unreal.MoviePipelineOutputSetting)
  out.set_editor_property("output_resolution", unreal.IntPoint(width, height))
  out.set_editor_property("output_directory", unreal.DirectoryPath(str(UNREAL_DIR / "renders" / shot).replace("\\", "/")))
  out.set_editor_property("file_name_format", shot + ".{frame_number}")
  out.set_editor_property("zero_pad_frame_numbers", 4)
  out.set_editor_property("override_existing_output", True)
  cfg.find_or_add_setting_by_class(unreal.MoviePipelineDeferredPassBase)
  cfg.find_or_add_setting_by_class(unreal.MoviePipelineImageSequenceOutput_PNG)
  aa = cfg.find_or_add_setting_by_class(unreal.MoviePipelineAntiAliasingSetting)
  aa.set_editor_property("spatial_sample_count", 1)
  aa.set_editor_property("temporal_sample_count", temporal)
  aa.set_editor_property("override_anti_aliasing", True)
  aa.set_editor_property("anti_aliasing_method", unreal.AntiAliasingMethod.AAM_NONE)
  aa.set_editor_property("engine_warm_up_count", warmup)
  aa.set_editor_property("render_warm_up_count", warmup)
  # Rendered warm-up frames take real GPU time, so streamed tiles (Cesium) arrive before the first kept frame.
  aa.set_editor_property("render_warm_up_frames", warmup > 32)
  if maxfps:
      cv = cfg.find_or_add_setting_by_class(unreal.MoviePipelineConsoleVariableSetting)
      cv.set_editor_property("start_console_commands", [f"t.MaxFPS {maxfps}"])
      cv.set_editor_property("end_console_commands", ["t.MaxFPS 0"])
  go = cfg.find_or_add_setting_by_class(unreal.MoviePipelineGameOverrideSetting)
  go.set_editor_property("cinematic_quality_settings", True)
  EAL.save_loaded_asset(cfg)
  log("render setup", seq_path, cfg_path, frames, width, height, temporal, warmup, maxfps)
  return seq, binding


if sys.argv and sys.argv[0].endswith("make_render.py"):
    args = sys.argv[1:]
    defaults = ["1", "1920", "1080", "8", "32", "0"]
    make(args[0], *(int(a) for a in (args[1:] + defaults[len(args) - 1:])[:6]))
