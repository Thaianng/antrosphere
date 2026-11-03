#!/usr/bin/env python3
"""Gửi câu trả lời cho các comment (sau khi đã lọc và viết sẵn).

Dùng: python scripts/fb_post_replies.py replies.json [unreplied.json] [posted.json]
  replies.json: {"<comment_id>": "câu trả lời", ...}
                hoặc kiểu cũ {"<số thứ tự trong unreplied.json>": "câu trả lời"} (khi đó cần unreplied.json)
  Comment không có trong replies.json = bỏ qua (troll, spam, tag bạn bè…).
posted.json (mặc định cạnh replies.json) ghi lại comment đã gửi, nên chạy lại không bị trả lời hai lần.
Cách nhau 6 giây; gặp lỗi giới hạn/khoá (368, 613, 4, 17, 32) thì dừng để chạy lại sau.
"""
import json, sys, time, urllib.parse, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
env = dict(l.split("=", 1) for l in (ROOT / ".env").read_text().splitlines() if "=" in l)
TOKEN = env["FB_PAGE_TOKEN"].strip().strip('"')
STOP = {368, 613, 4, 17, 32}


def main():
    rp = Path(sys.argv[1])
    R = json.loads(rp.read_text(encoding="utf8"))
    U = json.loads(Path(sys.argv[2]).read_text(encoding="utf8")) if len(sys.argv) > 2 else None
    pp = Path(sys.argv[3]) if len(sys.argv) > 3 else rp.with_name("posted.json")
    done = json.loads(pp.read_text(encoding="utf8")) if pp.exists() else {}
    for k, msg in R.items():
        cid = U[int(k)]["id"] if k.isdigit() and U else k
        if cid in done or not msg.strip():
            continue
        req = urllib.request.Request(f"https://graph.facebook.com/v26.0/{cid}/comments", data=urllib.parse.urlencode({"message": msg}).encode(),
                                     headers={"Authorization": f"Bearer {TOKEN}"})
        try:
            done[cid] = json.load(urllib.request.urlopen(req)).get("id")
            print(k, "ok", flush=True)
        except urllib.error.HTTPError as e:
            print(k, "LỖI", e.code, e.read()[:200], flush=True)
            if e.code in STOP:
                break
        pp.write_text(json.dumps(done, ensure_ascii=False), encoding="utf8")
        time.sleep(6)
    print("đã gửi", len(done))


if __name__ == "__main__":
    main()
