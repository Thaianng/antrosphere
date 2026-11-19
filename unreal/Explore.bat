@echo off
rem Double-click to open the Antrosphere explorer (game window, no editor). Extra arguments pass through,
rem e.g.  Explore.bat -resx=2560 -resy=1440   or   Explore.bat -Tour=milkyway -Hole=m87 -DistM=30
start "" "C:\Program Files\Epic Games\UE_5.8\Engine\Binaries\Win64\UnrealEditor.exe" "%~dp0Antrosphere\Antrosphere.uproject" /Game/Universe/Explorer -game -windowed -resx=1600 -resy=900 -nosplash %*
