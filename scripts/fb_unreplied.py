#!/usr/bin/env python3
"""Gom comment cấp 1 mà Page chưa trả lời (bài đăng + Reels) → JSON.

Dùng: python scripts/fb_unreplied.py [out.json]   (mặc định out/fb/unreplied.json)
Đọc FB_PAGE_TOKEN, PAGE_ID từ .env (không in ra). Comment chỉ tính là đã trả lời khi chính Page có reply bên dưới.
Mỗi dòng: id comment, giờ, caption bài (120 ký tự), nội dung, và tối đa 5 reply của người khác (để hiểu ngữ cảnh).
"""
import json, sys, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
G = "https://graph.facebook.com/v26.0"
env = dict(l.split("=", 1) for l in (ROOT / ".env").read_text().splitlines() if "=" in l)
TOKEN, PAGE = env["FB_PAGE_TOKEN"].strip().strip('"'), env["PAGE_ID"].strip().strip('"')


def get(path, **params):
    """GET có phân trang; trả về list data (hoặc object nếu không phải danh sách)."""
    url, out = f"{G}/{path}?{urllib.parse.urlencode(params)}", []
    while url:
        j = json.load(urllib.request.urlopen(urllib.request.Request(url, headers={"Authorization": f"Bearer {TOKEN}"})))
        if "data" not in j:
            return j
        out += j["data"]
        url = (j.get("paging") or {}).get("next")
    return out


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "out/fb/unreplied.json"
    objs = {}  # post/reel id -> caption (bài và Reels có thể trùng id: gộp lại)
    for p in get(f"{PAGE}/posts", limit=100, fields="id,message,created_time"):
        objs[p["id"]] = (p.get("message") or "")[:120]
    for v in get(f"{PAGE}/video_reels", limit=100, fields="id,description,created_time"):
        objs[v["id"]] = (v.get("description") or "")[:120]
    rows, seen = [], set()  # một Reel vừa là bài vừa là video: cùng comment trả về hai lần
    for oid, cap in objs.items():
        try:
            cs = get(f"{oid}/comments", limit=100, filter="toplevel", fields="id,message,created_time,from,comments.limit(50){from,message}")
        except Exception as e:  # bài đã xoá / Reel chưa đăng
            print("bỏ qua", oid, e, file=sys.stderr)
            continue
        for c in cs:
            if c["id"] in seen or (c.get("from") or {}).get("id") == PAGE:
                continue
            seen.add(c["id"])
            replies = (c.get("comments") or {}).get("data", [])
            if any((r.get("from") or {}).get("id") == PAGE for r in replies):
                continue
            rows.append({"id": c["id"], "time": c["created_time"], "post": cap, "text": c.get("message", ""),
                         "others": [r.get("message", "") for r in replies][:5]})
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(sorted(rows, key=lambda r: r["time"]), ensure_ascii=False, indent=1), encoding="utf8")
    print(f"{len(objs)} bài/Reel · {len(rows)} comment chưa trả lời → {out}")


if __name__ == "__main__":
    main()
