"""Gắn chủ đề (content_tags) cho video Facebook của Page.

Meta báo video "không gắn chủ đề rõ" vì video đăng qua API không có content_tags. ID chủ đề lấy từ
GET /search?type=adinterest (đã tra 17/11/2026). Mọi video đều có Thiên văn + Khoa học; thêm Khoa học tự nhiên,
Vật lý, Hàng không vũ trụ, NASA theo từ khoá trong caption.

  python scripts/fb_topics.py --backfill        # gắn cho mọi video/Reel của Page chưa có chủ đề (kể cả đang hẹn giờ)
  python scripts/fb_topics.py <video_id> [...]   # gắn cho các id cụ thể
fb_schedule_video.py gọi tag(video_id, caption) ngay sau khi tải lên.
"""
import json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

G = "https://graph.facebook.com/v26.0"
ROOT = Path(__file__).resolve().parent.parent
ENV = dict(l.split("=", 1) for l in (ROOT / ".env").read_text(encoding="utf8").splitlines() if "=" in l)
TOK, PAGE = ENV["FB_PAGE_TOKEN"].strip(), ENV["PAGE_ID"].strip()

ASTRONOMY, SCIENCE, NATURAL, PHYSICS, AERO, NASA = "6003384251605", "6002866718622", "6003066211407", "6003072295829", "6003396832883", "6003865907678"
RULES = [
    (NASA, r"nasa|artemis|apollo|voyager|cassini|perseverance|juno"),
    (AERO, r"tàu|tên lửa|phi hành|trạm vũ trụ|iss|vệ tinh nhân tạo|saturn v|starship|mổ xẻ|đầu dò"),
    (PHYSICS, r"trọng lực|hấp dẫn|lực|neutrino|ánh sáng|nhiệt độ|năng lượng|quỹ đạo|vận tốc|tốc độ"),
    (NATURAL, r"trái đất|mặt trăng|mặt trời|sao hỏa|sao mộc|sao thổ|sao kim|hành tinh|mùa|thủy triều|cực quang|băng|khí hậu"),
]


def topics_for(text: str) -> list[str]:
    t, out = (text or "").lower(), [ASTRONOMY, SCIENCE]
    for tid, pat in RULES:
        if re.search(pat, t) and tid not in out:
            out.append(tid)
    return out[:5]


def _call(path, data=None, **q):
    q["access_token"] = TOK
    url = f"{G}/{path}?" + urllib.parse.urlencode(q) if data is None else f"{G}/{path}"
    body = None if data is None else urllib.parse.urlencode({**data, "access_token": TOK}).encode()
    for attempt in range(4):
        try:
            return json.load(urllib.request.urlopen(url, body, timeout=60))
        except urllib.error.HTTPError as e:
            return {"error": e.read().decode()[:300]}
        except (urllib.error.URLError, ConnectionError, TimeoutError) as e:
            if attempt == 3:
                return {"error": str(e)}
            time.sleep(3 * (attempt + 1))


def tag(video_id: str, caption: str | None = None) -> dict:
    if caption is None:
        caption = _call(video_id, fields="description").get("description", "")
    return _call(video_id, {"content_tags": json.dumps(topics_for(caption))})


def _all(edge, fields):
    r = _call(f"{PAGE}/{edge}", fields=fields, limit=100)
    while True:
        yield from r.get("data", [])
        nxt = r.get("paging", {}).get("next")
        if not nxt:
            break
        r = json.load(urllib.request.urlopen(nxt, timeout=60))


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--backfill"]:
        seen, done, skip = set(), 0, 0
        for edge in ("videos", "video_reels"):
            for v in _all(edge, "id,description,content_tags"):
                if v["id"] in seen:
                    continue
                seen.add(v["id"])
                if v.get("content_tags"):
                    skip += 1
                    continue
                res = tag(v["id"], v.get("description", ""))
                done += 1 if res.get("success") else 0
                if not res.get("success"):
                    print(v["id"], res)
        print(json.dumps({"videos": len(seen), "tagged": done, "already": skip}))
    elif args:
        for vid in args:
            print(vid, tag(vid))
    else:
        sys.exit(__doc__)
