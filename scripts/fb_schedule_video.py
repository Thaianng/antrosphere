#!/usr/bin/env python3
"""Lên lịch một video dọc hoặc ảnh đơn (.png/.jpg) lên Page Facebook (đọc FB_PAGE_TOKEN, PAGE_ID từ .env).
Dùng: python3 scripts/fb_schedule_video.py <file.mp4|.png> "<giờ VN YYYY-MM-DD HH:MM>" <caption.txt>
≤90 giây đi đường Reels; dài hơn đi /videos (Reels API giới hạn 90 giây). In ra id video.
"""
import json, os, subprocess, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

G = "https://graph.facebook.com/v26.0"
FFPROBE = os.path.expanduser("~/.local/share/tt-ffmpeg/usr/bin/ffprobe")
env = dict(l.split("=", 1) for l in Path(__file__).resolve().parents[1].joinpath(".env").read_text().splitlines() if "=" in l)
TOKEN, PAGE = env["FB_PAGE_TOKEN"], env["PAGE_ID"]


def post(url, data=None, headers=None, body=None):
    if data is not None:
        body = urllib.parse.urlencode(data).encode()
    req = urllib.request.Request(url, data=body, headers={"Authorization": f"OAuth {TOKEN}", **(headers or {})}, method="POST")
    try:
        return json.load(urllib.request.urlopen(req, timeout=1800))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code}: {e.read().decode()[:500]}")


path, when, caption = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]).read_text().strip()
ts = int(datetime.strptime(when, "%Y-%m-%d %H:%M").replace(tzinfo=timezone(timedelta(hours=7))).timestamp())
if path.suffix.lower() in (".png", ".jpg", ".jpeg"):  # ảnh đơn: /photos, hẹn giờ bằng published=false
    bnd = "----mcvt" + os.urandom(8).hex()
    fields = {"caption": caption, "published": "false", "scheduled_publish_time": str(ts)}
    body = b"".join(f'--{bnd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in fields.items())
    body += f'--{bnd}\r\nContent-Disposition: form-data; name="source"; filename="{path.name}"\r\nContent-Type: image/{"png" if path.suffix.lower() == ".png" else "jpeg"}\r\n\r\n'.encode() + path.read_bytes() + f"\r\n--{bnd}--\r\n".encode()
    res = post(f"{G}/{PAGE}/photos", headers={"Content-Type": f"multipart/form-data; boundary={bnd}"}, body=body)
    sys.exit(print(json.dumps({"file": path.name, "route": "photo", "at": when, "res": res}, ensure_ascii=False)))
dur = float(subprocess.check_output([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))
size = path.stat().st_size

if dur <= 90:
    vid = post(f"{G}/{PAGE}/video_reels", {"upload_phase": "start"})["video_id"]
    up = post(f"https://rupload.facebook.com/video-upload/v26.0/{vid}",
              headers={"offset": "0", "file_size": str(size), "Content-Type": "application/octet-stream"}, body=path.read_bytes())
    if not up.get("success"):
        sys.exit(f"upload failed: {up}")
    res = post(f"{G}/{PAGE}/video_reels", {"upload_phase": "finish", "video_id": vid, "video_state": "SCHEDULED",
                                          "scheduled_publish_time": ts, "description": caption})
    print(json.dumps({"file": path.name, "route": "reel", "id": vid, "at": when, "dur": round(dur, 1), "res": res}, ensure_ascii=False))
else:
    # /videos phiên resumable: start → transfer (một mẩu) → finish
    s = post(f"https://graph-video.facebook.com/v26.0/{PAGE}/videos", {"upload_phase": "start", "file_size": size})
    sess, vid = s["upload_session_id"], s["video_id"]
    with path.open("rb") as f:
        start = int(s["start_offset"]); end = int(s["end_offset"])
        while start < end:
            f.seek(start); chunk = f.read(end - start)
            bnd = "----fbup"
            body = (f"--{bnd}\r\nContent-Disposition: form-data; name=\"upload_phase\"\r\n\r\ntransfer\r\n"
                    f"--{bnd}\r\nContent-Disposition: form-data; name=\"upload_session_id\"\r\n\r\n{sess}\r\n"
                    f"--{bnd}\r\nContent-Disposition: form-data; name=\"start_offset\"\r\n\r\n{start}\r\n"
                    f"--{bnd}\r\nContent-Disposition: form-data; name=\"video_file_chunk\"; filename=\"c\"\r\n"
                    f"Content-Type: application/octet-stream\r\n\r\n").encode() + chunk + f"\r\n--{bnd}--\r\n".encode()
            r = post(f"https://graph-video.facebook.com/v26.0/{PAGE}/videos", headers={"Content-Type": f"multipart/form-data; boundary={bnd}"}, body=body)
            start, end = int(r["start_offset"]), int(r["end_offset"])
    res = post(f"https://graph-video.facebook.com/v26.0/{PAGE}/videos", {"upload_phase": "finish", "upload_session_id": sess,
                                                                        "description": caption, "published": "false",
                                                                        "scheduled_publish_time": ts})
    print(json.dumps({"file": path.name, "route": "video", "id": vid, "at": when, "dur": round(dur, 1), "res": res}, ensure_ascii=False))
