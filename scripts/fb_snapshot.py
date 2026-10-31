#!/usr/bin/env python3
"""Chụp số liệu Page Facebook ra 3 file JSON (page, posts, comments) để dựng dashboard.
Dùng: python3 scripts/fb_snapshot.py <thư-mục-ra>   (đọc FB_PAGE_TOKEN, PAGE_ID từ .env)
"""
import json, os, sys, urllib.parse, urllib.request
from pathlib import Path

G = "https://graph.facebook.com/v26.0"
env = dict(l.split("=", 1) for l in Path(__file__).resolve().parents[1].joinpath(".env").read_text().splitlines() if "=" in l)
TOKEN, PAGE = env["FB_PAGE_TOKEN"], env["PAGE_ID"]


def get(path, **params):
    req = urllib.request.Request(f"{G}/{path}?{urllib.parse.urlencode(params)}", headers={"Authorization": f"Bearer {TOKEN}"})
    return json.load(urllib.request.urlopen(req))


def short(s, n):
    s = " ".join((s or "").split())
    return s if len(s) <= n else s[: n - 1] + "…"


page = get(PAGE, fields="name,followers_count,fan_count")
posts_raw = get(f"{PAGE}/posts", limit=50, fields="id,created_time,message,permalink_url,shares,"
                "comments.summary(true).limit(0),reactions.summary(true).limit(0)")["data"]
scheduled = get(f"{PAGE}/scheduled_posts", fields="id,message,scheduled_publish_time").get("data", [])

posts, comments = [], []
for p in posts_raw:
    title = short((p.get("message") or "").split("\n")[0], 70)
    posts.append({
        "id": p["id"], "date": p["created_time"][:10], "time": p["created_time"],
        "kind": "Reel" if "/reel/" in p["permalink_url"] else "Bài viết",
        "title": title, "reactions": p["reactions"]["summary"]["total_count"],
        "comments": p["comments"]["summary"]["total_count"], "shares": (p.get("shares") or {}).get("count", 0),
        "url": p["permalink_url"],
    })
    if not p["comments"]["summary"]["total_count"]:
        continue
    for c in get(f"{p['id']}/comments", limit=50, filter="toplevel", fields="id,message,created_time,like_count,comment_count,from")["data"]:
        if (c.get("from") or {}).get("id") == PAGE:
            continue
        comments.append({
            "id": c["id"], "time": c["created_time"], "post": title, "post_url": p["permalink_url"],
            "text": short(c.get("message"), 240), "likes": c["like_count"], "replies": c["comment_count"],
            "status": "Đã trả lời" if c["comment_count"] else "Chờ trả lời",
        })

out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
(out / "page.json").write_text(json.dumps([{"name": page["name"], "followers": page["followers_count"], "posts_loaded": len(posts), "scheduled": len(scheduled)}], ensure_ascii=False))
(out / "posts.json").write_text(json.dumps(posts, ensure_ascii=False))
(out / "comments.json").write_text(json.dumps(sorted(comments, key=lambda c: c["time"], reverse=True), ensure_ascii=False))
print(f"posts={len(posts)} comments={len(comments)} scheduled={len(scheduled)} followers={page['followers_count']}")
