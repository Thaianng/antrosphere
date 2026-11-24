#!/usr/bin/env python3
"""Lên lịch một video dọc hoặc ảnh đơn (.png/.jpg) lên Page Facebook (đọc FB_PAGE_TOKEN, PAGE_ID từ .env).
Dùng: python3 scripts/fb_schedule_video.py <file.mp4|.png> "<giờ VN YYYY-MM-DD HH:MM>" <caption.txt> [ảnh_bìa.jpg]
Ảnh bìa (tuỳ chọn) gửi lên /{video_id}/thumbnails với is_preferred=true sau khi tải video.
≤90 giây đi đường Reels; dài hơn đi /videos (Reels API giới hạn 90 giây). In ra id video.
"""
import http.client, json, os, subprocess, sys, time, urllib.error, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fb_topics import tag  # noqa: E402  gắn chủ đề ngay sau khi tải lên
G = "https://graph.facebook.com/v26.0"
FFPROBE = "ffprobe"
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


def post_chunk(url, headers, body):
    """A dropped connection only loses this chunk: Facebook keeps the session, so send it again."""
    for attempt in range(6):
        try:
            return post(url, headers=headers, body=body)
        except (http.client.HTTPException, urllib.error.URLError, OSError) as e:
            if attempt == 5:
                raise
            print(f"chunk retry {attempt + 1}: {e}", file=sys.stderr)
            time.sleep(15 * (attempt + 1))


path, when, caption = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]).read_text(encoding="utf-8").strip()
thumb = Path(sys.argv[4]) if len(sys.argv) > 4 else None
if thumb and not thumb.exists():
    sys.exit(f"thiếu ảnh bìa: {thumb}")


def set_thumb(vid):
    """Ảnh bìa video/Reel: multipart source + is_preferred=true."""
    if not thumb:
        return None
    bnd = "----mcvt" + os.urandom(8).hex()
    body = f'--{bnd}\r\nContent-Disposition: form-data; name="is_preferred"\r\n\r\ntrue\r\n'.encode()
    body += (f'--{bnd}\r\nContent-Disposition: form-data; name="source"; filename="{thumb.name}"\r\n'
             f'Content-Type: image/{"png" if thumb.suffix.lower() == ".png" else "jpeg"}\r\n\r\n').encode()
    body += thumb.read_bytes() + f"\r\n--{bnd}--\r\n".encode()
    try:                                   # video is already scheduled: a failed cover must not hide its id
        return post(f"{G}/{vid}/thumbnails", headers={"Content-Type": f"multipart/form-data; boundary={bnd}"}, body=body)
    except SystemExit as e:
        return {"error": str(e)}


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
    res["topics"] = tag(vid, caption)
    res["thumb"] = set_thumb(vid)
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
            r = post_chunk(f"https://graph-video.facebook.com/v26.0/{PAGE}/videos", {"Content-Type": f"multipart/form-data; boundary={bnd}"}, body)
            start, end = int(r["start_offset"]), int(r["end_offset"])
    res = post(f"https://graph-video.facebook.com/v26.0/{PAGE}/videos", {"upload_phase": "finish", "upload_session_id": sess,
                                                                        "description": caption, "published": "false",
                                                                        "scheduled_publish_time": ts})
    res["topics"] = tag(vid, caption)
    res["thumb"] = set_thumb(vid)
    print(json.dumps({"file": path.name, "route": "video", "id": vid, "at": when, "dur": round(dur, 1), "res": res}, ensure_ascii=False))
