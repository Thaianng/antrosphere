"""Sound effects from ElevenLabs (text → sound, /v1/sound-generation) for trailer-style cuts: booms, risers, whooshes.
Key: ELEVENLAB_API2 only (key 1 is pay-as-you-go since 12/2026: never used); never printed.

    python scripts/sfx.py --out videos/SFX/boom_deep.mp3 --seconds 4 "deep cinematic sub boom, trailer hit, long tail"
    python scripts/sfx.py --credits          # characters left on each key
A library of what was made (prompt, seconds, file) goes to videos/SFX/library.json, so a sound is reused, not remade."""
import argparse
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "videos" / "SFX" / "library.json"


def keys():
    env = {}
    for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return [(n, env[n]) for n in ("ELEVENLAB_API2",) if env.get(n)]   # key 1 is pay-as-you-go: never use it


def credits():
    for name, key in keys():
        req = urllib.request.Request("https://api.elevenlabs.io/v1/user/subscription", headers={"xi-api-key": key})
        try:
            s = json.load(urllib.request.urlopen(req, timeout=30))
            print(f"{name}: {s.get('character_count')}/{s.get('character_limit')} used, tier {s.get('tier')}, "
                  f"resets {s.get('next_character_count_reset_unix')}")
        except urllib.error.HTTPError as e:
            print(f"{name}: HTTP {e.code}")


def make(prompt, seconds, out, influence):
    body = {"text": prompt, "prompt_influence": influence}
    if seconds:
        body["duration_seconds"] = seconds
    data = json.dumps(body).encode()
    for name, key in keys():
        req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", data=data, method="POST",
                                     headers={"xi-api-key": key, "Content-Type": "application/json",
                                              "Accept": "audio/mpeg"})
        try:
            audio = urllib.request.urlopen(req, timeout=180).read()
        except urllib.error.HTTPError as e:
            msg = e.read()[:300].decode("utf-8", "replace")
            if "quota_exceeded" not in msg:
                print(f"{name}: HTTP {e.code} {msg}", file=sys.stderr)
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(audio)
        lib = json.loads(LIB.read_text(encoding="utf-8")) if LIB.exists() else []
        lib.append({"file": str(out.relative_to(ROOT)).replace("\\", "/"), "prompt": prompt, "seconds": seconds,
                    "influence": influence, "key": name})
        LIB.parent.mkdir(parents=True, exist_ok=True)
        LIB.write_text(json.dumps(lib, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{out} ({len(audio) // 1024} kB, {name})")
        return True
    return False


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("prompt", nargs="?")
    ap.add_argument("--out", type=Path)
    ap.add_argument("--seconds", type=float, default=None)
    ap.add_argument("--influence", type=float, default=0.5)
    ap.add_argument("--credits", action="store_true")
    a = ap.parse_args()
    if a.credits:
        credits()
    elif a.prompt and a.out:
        sys.exit(0 if make(a.prompt, a.seconds, ROOT / a.out if not a.out.is_absolute() else a.out, a.influence) else 1)
    else:
        ap.print_help()
