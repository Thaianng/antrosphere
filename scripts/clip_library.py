"""Shot library: every rendered Unreal clip and film illustration in one browsable page, so a new film starts by
reusing what exists and only shoots what the story needs.

    python scripts/clip_library.py            # → out/clip-library/index.html (+ library.json, thumbs/)

For each unreal/renders/Path_<clip>.mp4: three thumbnails (start, middle, end), length, the path's subject
(focus body, markers, cutaway, radar, sodium, date) from unreal/paths/<clip>.json, the shot's docstring from any
videos/*/*/tools/film_shots.py, and which films use it (grep of videos/*/*/tools/film.py). Illustrations (gfx:<name>)
are listed with the module that draws them. Thumbnails are cached by file size + mtime."""
import ast
import html
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REN, PATHS = ROOT / "unreal/renders", ROOT / "unreal/paths"
OUT = ROOT / "out/clip-library"


def frames(p):
    o = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries",
                        "stream=nb_read_packets", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout
    return int(o.strip() or 0)


def thumbs(clip, p, n, cache):
    key = f"{p.stat().st_size}:{int(p.stat().st_mtime)}"
    out = [OUT / "thumbs" / f"{clip}_{k}.jpg" for k in range(3)]
    if cache.get(clip) != key or not all(o.exists() for o in out):
        for k, o in enumerate(out):
            fr = [0, n // 2, max(0, n - 2)][k]
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p), "-vf", f"select=eq(n\\,{fr}),scale=320:-2",
                            "-frames:v", "1", "-q:v", "4", str(o)], check=False)
        cache[clip] = key
    return [o.name for o in out]


def docstrings():
    """shot name → (film, docstring) from every film_shots.py (function f → clip f_<name> or what it returns)"""
    out = {}
    for f in ROOT.glob("videos/*/*/tools/film_shots.py"):
        film = f.parents[1].name
        tree = ast.parse(f.read_text(encoding="utf-8"))
        for fn in tree.body:
            if isinstance(fn, ast.FunctionDef) and ast.get_docstring(fn):
                doc = ast.get_docstring(fn).split("\n")[0]
                src = ast.get_source_segment(f.read_text(encoding="utf-8"), fn) or ""
                names = set(re.findall(r'"(f_[a-z0-9_]+)"', src)) or {f"f_{fn.name}"}
                for n in names:
                    out[n] = (film, doc)
    return out


def users():
    """clip → films whose film.py uses it"""
    out = {}
    for f in ROOT.glob("videos/*/*/tools/film.py"):
        for c in set(re.findall(r'clip="([^"]+)"', f.read_text(encoding="utf-8"))):
            out.setdefault(c, []).append(f.parents[1].name)
    return out


def subject(clip):
    p = PATHS / f"{clip}.json"
    if not p.exists():
        return ""
    k = json.loads(p.read_text(encoding="utf-8"))["keys"]
    k0, k1 = k[0], k[-1]
    bits = [k0.get("focus", "")]
    for key in ("markers", "cutaway"):
        if k0.get(key):
            bits.append(f"{key}={k0[key]}")
    for key in ("radar", "sodium", "craters", "enhanced", "lock"):
        if k0.get(key):
            bits.append(key)
    if k0.get("jd") and k1.get("jd") and abs(k1["jd"] - k0["jd"]) > 0.5:
        bits.append(f"time-lapse {k1['jd'] - k0['jd']:.0f} d")
    bits.append(f"{k1.get('t', 0):.0f} s path")
    return " · ".join(b for b in bits if b)


def gfx_list():
    out = []
    for f in ROOT.glob("videos/*/*/tools/gfx*.py"):
        src = f.read_text(encoding="utf-8")
        for fn in ast.parse(src).body:
            if isinstance(fn, ast.FunctionDef) and [x.arg for x in fn.args.args[:4]] == ["u", "ev", "W", "H"]:
                out.append((f"gfx:{fn.name}", f.parents[1].name, f.name, (ast.get_docstring(fn) or "").split("\n")[0]))
    return out


def main():
    (OUT / "thumbs").mkdir(parents=True, exist_ok=True)
    cache_p = OUT / "thumbs.json"
    cache = json.loads(cache_p.read_text()) if cache_p.exists() else {}
    docs, use = docstrings(), users()
    rows = []
    for p in sorted(REN.glob("Path_*.mp4")):
        clip = p.stem[5:]
        n = frames(p)
        if n < 2:
            continue
        film, doc = docs.get(clip, ("", ""))
        rows.append(dict(clip=clip, frames=n, seconds=round(n / 30, 1), subject=subject(clip), doc=doc, made_for=film,
                         used_in=sorted(use.get(clip, [])), thumbs=thumbs(clip, p, n, cache)))
    cache_p.write_text(json.dumps(cache))
    g = [dict(clip=c, made_for=film, module=m, doc=d, used_in=sorted(use.get(c, []))) for c, film, m, d in gfx_list()]
    (OUT / "library.json").write_text(json.dumps(dict(clips=rows, gfx=g), ensure_ascii=False, indent=1),
                                      encoding="utf-8")
    e = html.escape
    cards = "".join(
        f'<div class=c><div class=t>{"".join(f"<img src=thumbs/{t} loading=lazy>" for t in r["thumbs"])}</div>'
        f'<b>{e(r["clip"])}</b> <span>{r["seconds"]} s</span><p>{e(r["doc"])}</p><small>{e(r["subject"])}</small>'
        f'<small>dùng trong: {e(", ".join(r["used_in"]) or "—")}</small></div>' for r in rows)
    gl = "".join(f'<tr><td>{e(x["clip"])}</td><td>{e(x["doc"])}</td><td>{e(x["made_for"])}/{e(x["module"])}</td>'
                 f'<td>{e(", ".join(x["used_in"]) or "—")}</td></tr>' for x in g)
    (OUT / "index.html").write_text(f"""<!doctype html><meta charset=utf-8><title>Thư viện cảnh</title><style>
body{{background:#111;color:#ddd;font:14px system-ui;margin:16px}}input{{width:100%;padding:8px;margin:8px 0;
background:#222;color:#eee;border:1px solid #444}}.g{{display:grid;grid-template-columns:repeat(auto-fill,minmax(480px,1fr));
gap:12px}}.c{{background:#1b1b1b;padding:8px;border-radius:6px}}.t{{display:flex;gap:2px}}.t img{{width:33%}}
small{{display:block;color:#999}}p{{margin:4px 0}}table{{border-collapse:collapse}}td{{border-bottom:1px solid #333;
padding:4px 8px;vertical-align:top}}</style><h1>Thư viện cảnh ({len(rows)} clip · {len(g)} hình minh hoạ)</h1>
<input id=q placeholder="lọc: mercury, cutaway, kandinsky, TT-02…"><div class=g id=g>{cards}</div>
<h2>Hình minh hoạ</h2><table>{gl}</table><script>q.oninput=()=>{{const v=q.value.toLowerCase();
for(const c of g.children)c.style.display=c.textContent.toLowerCase().includes(v)?'':'none'}}</script>""",
                                    encoding="utf-8")
    print(f"{OUT / 'index.html'}: {len(rows)} clips, {len(g)} illustrations")


if __name__ == "__main__":
    main()
