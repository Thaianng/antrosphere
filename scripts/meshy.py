"""Meshy API client: retexture an existing model, image-to-3D, text-to-3D.

Key: MESHY_API_KEY in .env (never printed). Meshy keeps outputs only 3 days on Pro,
so every finished task is downloaded straight away into --out with meta.json.

  python scripts/meshy.py balance
  python scripts/meshy.py retexture public/models/cassini-orbiter.glb --image ref.jpg --out out/meshy/cassini
  python scripts/meshy.py retexture model.glb --prompt "gold kapton MLI ..." --res 4k --out out/meshy/x
  python scripts/meshy.py image3d photo.png --out out/meshy/rock
  python scripts/meshy.py text3d "weathered basalt boulder" --out out/meshy/boulder
  python scripts/meshy.py get retexture <task_id> --out out/meshy/x     # resume a download
  python scripts/meshy.py image3d front.png left.png back.png --pose a-pose --out out/meshy/suit   # multi-view, rig-ready
  python scripts/meshy.py rig <image3d/multi3d task_id | model.glb> --height 1.9 --out out/meshy/suit-rig
  python scripts/meshy.py anim <rig_task_id> --action 466 --out out/meshy/suit-rig --name jump
  python scripts/meshy.py lib jump                                       # search the animation library (free)
"""
import argparse, base64, json, mimetypes, os, sys, time, urllib.request, urllib.error
from pathlib import Path

API = "https://api.meshy.ai"
ROOT = Path(__file__).resolve().parent.parent
PATHS = {"retexture": "/openapi/v1/retexture", "image3d": "/openapi/v1/image-to-3d",
         "text3d": "/openapi/v2/text-to-3d", "multi3d": "/openapi/v1/multi-image-to-3d",
         "rig": "/openapi/v1/rigging", "anim": "/openapi/v1/animations"}


def key():
    k = os.environ.get("MESHY_API_KEY")
    if not k:
        for line in (ROOT / ".env").read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("MESHY_API_KEY"):
                k = line.split("=", 1)[1].strip().strip('"').strip("'")
    if not k:
        sys.exit("MESHY_API_KEY missing in .env")
    return k


def call(method, path, body=None, queue_wait=3600):
    """POST that hits a full plan queue (429 NoMorePendingTasks) waits and retries up to queue_wait s."""
    data = json.dumps(body).encode() if body is not None else None
    t0 = time.time()
    while True:
        req = urllib.request.Request(API + path, data=data, method=method, headers={
            "Authorization": "Bearer " + key(), "Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                return json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:600]
            if e.code == 429 and time.time() - t0 < queue_wait:
                print(f"  queue full ({msg[:60]}), retry in 60 s", flush=True)
                time.sleep(60)
                continue
            sys.exit(f"HTTP {e.code} {method} {path}: {msg}")


def data_uri(p, mime=None):
    p = Path(p)
    if str(p).startswith(("http://", "https://")):
        return str(p)
    mime = mime or mimetypes.guess_type(p.name)[0] or "application/octet-stream"
    b = p.read_bytes()
    lim = 100 << 20 if mime == "application/octet-stream" else 20 << 20
    if len(b) > lim:
        sys.exit(f"{p} is {len(b) >> 20} MB, over the {lim >> 20} MB data-URI limit")
    return f"data:{mime};base64," + base64.b64encode(b).decode()


def wait(kind, tid):
    last = -1
    while True:
        t = call("GET", f"{PATHS[kind]}/{tid}")
        s, p = t.get("status"), t.get("progress", 0)
        if p != last:
            print(f"  {kind} {tid} {s} {p}%", flush=True)
            last = p
        if s == "SUCCEEDED":
            return t
        if s in ("FAILED", "CANCELED"):
            sys.exit(f"{kind} {tid} {s}: {t.get('task_error')}")
        time.sleep(8)


def fetch(url, dst, tries=4):
    """Stream to disk; retry when the transfer comes back empty or shorter than Content-Length."""
    import shutil
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=600) as r, open(dst, "wb") as f:
                want = int(r.headers.get("Content-Length") or 0)
                shutil.copyfileobj(r, f, 1 << 20)
            got = Path(dst).stat().st_size
            if got > 0 and (not want or got == want):
                return dst
            print(f"  short download {Path(dst).name}: {got}/{want} bytes, retry", flush=True)
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            print(f"  download error {Path(dst).name}: {e}, retry", flush=True)
        time.sleep(5 * (i + 1))
    sys.exit(f"could not download {Path(dst).name}")


def save(t, out, name):
    out = Path(out)
    out.mkdir(parents=True, exist_ok=True)
    got = []
    mu = t.get("model_urls") or {}
    if mu.get("glb"):
        got.append(fetch(mu["glb"], out / f"{name}.glb"))
    for i, tx in enumerate(t.get("texture_urls") or []):
        for ch, u in tx.items():
            if u:
                got.append(fetch(u, out / f"{name}_{ch}{'' if i == 0 else i}.png"))
    if t.get("thumbnail_url"):
        got.append(fetch(t["thumbnail_url"], out / f"{name}_thumb.png"))
    meta = {k: v for k, v in t.items() if k not in ("model_urls", "texture_urls", "thumbnail_url")}
    (out / f"{name}.meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"saved {len(got)} files to {out}  credits={t.get('consumed_credits')}")


def save_result(t, out, name):
    """Rig/animation tasks: download every *_url in result (and nested dicts such as basic_animations)."""
    out = Path(out); out.mkdir(parents=True, exist_ok=True); got = []
    def walk(d, pre):
        for k, v in (d or {}).items():
            if isinstance(v, dict): walk(v, pre + k + "_")
            elif isinstance(v, str) and k.endswith("_url") and v.startswith("http") and (".glb" in v or ".fbx" in v or k.endswith("glb_url") or k.endswith("fbx_url")):
                ext = "fbx" if "fbx" in k else "glb"
                got.append(fetch(v, out / f"{name}_{pre}{k[:-4]}.{ext}"))
    walk(t.get("result"), "")
    meta = {k: v for k, v in t.items() if k != "result"}
    (out / f"{name}.meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"saved {len(got)} files to {out}  credits={t.get('consumed_credits')}")


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("balance")
    r = sub.add_parser("retexture"); r.add_argument("model")
    i = sub.add_parser("image3d"); i.add_argument("image", nargs="+")
    i.add_argument("--pose", choices=["a-pose", "t-pose"], help="rig-ready pose_mode")
    rg = sub.add_parser("rig"); rg.add_argument("src"); rg.add_argument("--height", type=float, default=1.8)
    an = sub.add_parser("anim"); an.add_argument("rig_id"); an.add_argument("--action", type=int, required=True)
    lb = sub.add_parser("lib"); lb.add_argument("query")
    for s in (rg, an):
        s.add_argument("--out", required=True); s.add_argument("--name", default="rig")
    x = sub.add_parser("text3d"); x.add_argument("prompt")
    g = sub.add_parser("get"); g.add_argument("kind", choices=list(PATHS)); g.add_argument("id")
    for s in (r, i, x, g):
        s.add_argument("--out", required=True)
        s.add_argument("--name", default="model")
    for s in (r, i, x):
        s.add_argument("--res", default="4k", choices=["2k", "4k", "8k"])
        s.add_argument("--no-pbr", action="store_true")
        s.add_argument("--model-ai", default="latest")
    r.add_argument("--prompt"); r.add_argument("--image", nargs="+")
    r.add_argument("--keep-uv", action="store_true")
    i.add_argument("--texture-prompt"); i.add_argument("--polycount", type=int)
    i.add_argument("--geo", choices=["standard", "2k", "4k"], help="geometry_resolution (2k/4k = Ultra, +5 credits)")
    x.add_argument("--texture-prompt"); x.add_argument("--polycount", type=int)
    a = ap.parse_args()

    if a.cmd == "balance":
        print(call("GET", "/openapi/v1/balance"))
        return
    if a.cmd == "lib":
        import urllib.parse
        r = call("GET", "/openapi/v1/animations/library?search=" + urllib.parse.quote(a.query))
        rows = r if isinstance(r, list) else (r.get("result") or r.get("data") or r.get("animations") or [])
        for x in rows: print(x.get("action_id", x.get("id")), x.get("name"), "|", x.get("category"), x.get("sub_category"))
        return
    if a.cmd in ("rig", "anim"):
        if a.cmd == "rig":
            src = Path(a.src)
            body = {"model_url": data_uri(src, "application/octet-stream")} if src.suffix == ".glb" else {"input_task_id": a.src}
            body["height_meters"] = a.height
        else:
            body = {"rig_task_id": a.rig_id, "action_id": a.action}
        tid = call("POST", PATHS[a.cmd], body)["result"]
        print(a.cmd, "task", tid, flush=True)
        Path(a.out).mkdir(parents=True, exist_ok=True)
        (Path(a.out) / f"{a.name}.task").write_text(f"{a.cmd} {tid}"+chr(10), encoding="utf-8")
        save_result(wait(a.cmd, tid), a.out, a.name)
        return
    if a.cmd == "get":
        save(wait(a.kind, a.id), a.out, a.name)
        return

    tex = {"enable_pbr": not a.no_pbr, "texture_resolution": a.res}
    if a.cmd == "retexture":
        body = {"model_url": data_uri(a.model, "application/octet-stream"),
                "enable_original_uv": a.keep_uv, "ai_model": a.model_ai, **tex}
        if a.image and len(a.image) > 1:
            body["multiview_image_urls"] = [data_uri(p) for p in a.image[:4]]
            if body["ai_model"] == "latest":
                body["ai_model"] = "meshy-7"
        elif a.image:
            body["image_style_url"] = data_uri(a.image[0])
        elif a.prompt:
            body["text_style_prompt"] = a.prompt[:800]
        else:
            sys.exit("retexture needs --prompt or --image")
        kind = "retexture"
    elif a.cmd == "image3d":
        body = {"should_texture": True, "should_remesh": bool(a.polycount), **tex}
        if len(a.image) > 1: body["image_urls"] = [data_uri(p) for p in a.image[:4]]
        else: body["image_url"] = data_uri(a.image[0])
        if a.pose: body["pose_mode"] = a.pose
        if a.polycount: body["target_polycount"] = a.polycount
        if a.geo: body["geometry_resolution"] = a.geo
        if a.texture_prompt: body["texture_prompt"] = a.texture_prompt[:800]
        kind = "multi3d" if len(a.image) > 1 else "image3d"
    else:
        body = {"mode": "preview", "prompt": a.prompt[:800], "should_remesh": bool(a.polycount)}
        if a.polycount: body["target_polycount"] = a.polycount
        pid = call("POST", PATHS["text3d"], body)["result"]
        print("preview", pid)
        wait("text3d", pid)
        body = {"mode": "refine", "preview_task_id": pid, **tex}
        if a.texture_prompt: body["texture_prompt"] = a.texture_prompt[:800]
        kind = "text3d"

    tid = call("POST", PATHS[kind], body)["result"]
    print(kind, "task", tid, flush=True)
    Path(a.out).mkdir(parents=True, exist_ok=True)
    (Path(a.out) / f"{a.name}.task").write_text(f"{kind} {tid}\n", encoding="utf-8")
    save(wait(kind, tid), a.out, a.name)


if __name__ == "__main__":
    main()
