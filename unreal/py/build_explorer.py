"""The explorer app's level: empty space whose GameMode spawns the Universe, the explorer pawn and the HUD.
Needs the C++ module built, build_universe_assets.py and build_earth_orbit.py (M_Earth, M_Stars, SM_Sphere_512) first.
./run_py.sh py/build_explorer.py   →  /Game/Universe/Explorer  (play: ./explore.sh)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import unreal
from ue_common import *

LEVEL = "/Game/Universe/Explorer"
new_level(LEVEL)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
gm = unreal.load_class(None, "/Script/Antrosphere.ExplorerGameMode")
assert gm, "ExplorerGameMode not found: build the C++ module first"
world.get_world_settings().set_editor_property("default_game_mode", gm)
unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).save_current_level()
log("explorer level", LEVEL)
