#!/usr/bin/env python3
"""Hẹn giờ một bài nhiều ảnh (album) lên Page Facebook (đọc FB_PAGE_TOKEN, PAGE_ID từ .env, không in ra).
Dùng: python scripts/fb_schedule_album.py "<giờ VN YYYY-MM-DD HH:MM|now>" <caption.txt> <ảnh1.jpg> [ảnh2.jpg ...]
Mỗi ảnh tải lên /photos với published=false + temporary=true, rồi /feed gắn attached_media
(scheduled_publish_time nếu có giờ). Chú thích từng ảnh: file cạnh ảnh cùng tên đuôi .txt (tuỳ chọn). In ra id bài.
"""
import json, os, sys, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

G = "https://graph.facebook.com/v26.0"
env = dict(l.split("=", 1) for l in Path(__file__).resolve().parents[1].joinpath(".env").read_text().splitlines() if "=" in l)
TOKEN, PAGE = env["FB_PAGE_TOKEN"], env["PAGE_ID"]


def post(url, data=None, headers=None, body=None):
    if data is not None:
        body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, headers={"Authorization": f"OAuth {TOKEN}", **(headers or {})}, method="POST")
    try:
        return json.load(urllib.request.urlopen(req, timeout=600))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:500]}")


def upload(p, scheduled):
    bnd = "----mcvt" + os.urandom(8).hex()
    fields = {"published": "false"}
    if scheduled:
        fields["temporary"] = "true"        # ảnh cho bài hẹn giờ phải là temporary
    cap = p.with_suffix(".txt")
    if cap.exists():
        fields["caption"] = cap.read_text(encoding="utf-8").strip()
    body = b"".join(f'--{bnd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
    body += (f'--{bnd}\r\nContent-Disposition: form-data; name="source"; filename="{p.name}"\r\n'
             f'Content-Type: image/{"png" if p.suffix.lower() == ".png" else "jpeg"}\r\n\r\n').encode()
    body += p.read_bytes() + f"\r\n--{bnd}--\r\n".encode()
    return post(f"{G}/{PAGE}/photos", headers={"Content-Type": f"multipart/form-data; boundary={bnd}"}, body=body)["id"]


when, caption = sys.argv[1], Path(sys.argv[2]).read_text(encoding="utf-8").strip()
imgs = [Path(a) for a in sys.argv[3:]]
for p in imgs:
    if not p.exists():
        sys.exit(f"thiếu ảnh: {p}")
scheduled = when != "now"
ids = [upload(p, scheduled) for p in imgs]
data = {"message": caption}
for i, pid in enumerate(ids):
    data[f"attached_media[{i}]"] = json.dumps({"media_fbid": pid})
if scheduled:
    ts = int(datetime.strptime(when, "%Y-%m-%d %H:%M").replace(tzinfo=timezone(timedelta(hours=7))).timestamp())
    data.update(published="false", scheduled_publish_time=str(ts))
res = post(f"{G}/{PAGE}/feed", data)
print(json.dumps({"route": "album", "at": when, "photos": ids, "res": res}, ensure_ascii=False))
