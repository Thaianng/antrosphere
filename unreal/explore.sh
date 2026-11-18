#!/bin/sh
# Open the explorer app (a game window, no editor UI).   ./explore.sh [extra args]
# Stills / self-test:  ./explore.sh -Tour=earth,moon,saturn -ShotDir=C:/space_web/unreal/renders/Tour -Date=2026-11-18T01:30:00
export MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL="*"
UE="/c/Program Files/Epic Games/UE_5.8/Engine/Binaries/Win64/UnrealEditor.exe"
PROJECT="C:/space_web/unreal/Antrosphere/Antrosphere.uproject"
case "$*" in *-Tour=*) OFF=-RenderOffscreen ;; *) OFF= ;; esac   # tours render without a window
exec "$UE" "$PROJECT" /Game/Universe/Explorer -game -windowed -resx=1600 -resy=900 -nosplash -log $OFF "$@"
