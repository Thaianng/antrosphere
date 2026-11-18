#!/bin/sh
# Run a Python build script inside the Unreal editor as a commandlet (no window). Usage: ./run_py.sh py/script.py [args]
# Prints the script's BUILD/SMOKE lines and errors; exits 1 if the script raised.
export MSYS_NO_PATHCONV=1 MSYS2_ARG_CONV_EXCL="*"
UE="/c/Program Files/Epic Games/UE_5.8/Engine/Binaries/Win64/UnrealEditor-Cmd.exe"
HERE="$(cd "$(dirname "$0")" && pwd -W)"
script="$HERE/$1"; shift
log="$(mktemp)"
"$UE" "$HERE/Antrosphere/Antrosphere.uproject" -run=pythonscript -script="$script $*" -unattended -nop4 -nosplash -stdout -FullStdOutLogOutput > "$log" 2>&1
grep -E "LogPython: (BUILD|SMOKE)|LogPython: Error" "$log" | grep -v "LogInit" | sed -E 's/^\[[^]]*\]\[[^]]*\]LogPython: //'
if grep -q "Python script executed with errors" "$log"; then rm -f "$log"; exit 1; fi
rm -f "$log"
