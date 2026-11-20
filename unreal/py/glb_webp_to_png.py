"""Run with system Python (Pillow): rewrite GLBs whose textures need EXT_texture_webp (Unreal's glTF importer cannot read
WebP) with PNG images instead → source/glb/<stem>.glb, which build_spacecraft.py prefers over public/models.
    python py/glb_webp_to_png.py [stem ...]   (default: every public/models GLB that requires the extension)"""
import io
import json
import struct
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MODELS = ROOT.parent / "public" / "models"
OUT = ROOT / "source" / "glb"


def read_glb(path):
    b = path.read_bytes()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + n])
    bin_ = b[20 + n + 8:] if len(b) > 20 + n else b""
    return j, bin_


def write_glb(path, j, bin_):
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    bin_ += b"\0" * (-len(bin_) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    path.write_bytes(struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<I4s", len(js), b"JSON") + js
                     + struct.pack("<I4s", len(bin_), b"BIN\0") + bin_)


def convert(stem):
    j, bin_ = read_glb(MODELS / f"{stem}.glb")
    views = j["bufferViews"]
    chunks = [bin_[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]] for v in views]
    for img in j.get("images", []):
        if img.get("mimeType") == "image/webp" and "bufferView" in img:
            png = io.BytesIO()
            Image.open(io.BytesIO(chunks[img["bufferView"]])).save(png, "PNG", optimize=False)
            chunks[img["bufferView"]] = png.getvalue()
            img["mimeType"] = "image/png"
    for t in j.get("textures", []):
        ext = t.get("extensions", {}).pop("EXT_texture_webp", None)
        if ext is not None:
            t["source"] = ext["source"]
        if "extensions" in t and not t["extensions"]:
            del t["extensions"]
    # repack the buffer, 4-byte aligned views
    out = bytearray()
    for v, c in zip(views, chunks):
        out += b"\0" * (-len(out) % 4)
        v["byteOffset"] = len(out)
        v["byteLength"] = len(c)
        out += c
    j["buffers"][0]["byteLength"] = len(out)
    for key in ("extensionsUsed", "extensionsRequired"):
        if key in j:
            j[key] = [e for e in j[key] if e != "EXT_texture_webp"]
            if not j[key]:
                del j[key]
    OUT.mkdir(parents=True, exist_ok=True)
    write_glb(OUT / f"{stem}.glb", j, bytes(out))
    print(f"{stem}: {sum(1 for i in j.get('images', []) if i.get('mimeType') == 'image/png')} PNG images → source/glb/{stem}.glb")


if __name__ == "__main__":
    stems = sys.argv[1:] or [p.stem for p in sorted(MODELS.glob("*.glb")) if "EXT_texture_webp" in read_glb(p)[0].get("extensionsRequired", [])]
    for s in stems:
        convert(s)
