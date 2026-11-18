#!/bin/sh
# Run a Python build script inside the Unreal editor as a commandlet (no window). Usage: ./run_py.sh py/script.py [args]
export MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL="*"
UE="/c/Program Files/Epic Games/UE_5.8/Engine/Binaries/Win64/UnrealEditor-Cmd.exe"
HERE="$(cd "$(dirname "$0")" && pwd -W)"
script="$HERE/$1"; shift
"$UE" "$HERE/Antrosphere/Antrosphere.uproject" -run=pythonscript -script="$script $*" -unattended -nop4 -nosplash -stdout -FullStdOutLogOutput 2>&1 | grep -E "SMOKE|BUILD|Error|LogPython|Traceback|  File" | grep -v "LogPython: Display: Running" 
