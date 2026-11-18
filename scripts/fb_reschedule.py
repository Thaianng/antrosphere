#!/usr/bin/env python3
"""Move an already scheduled Facebook video/reel to a new time.
Usage: python scripts/fb_reschedule.py <video_id> "YYYY-MM-DD HH:MM"   (Vietnam time, UTC+7)
Prints the new scheduled_publish_time read back from Facebook. The token stays in .env and is never printed."""
import json, sys, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
env = dict(l.strip().split('=', 1) for l in open(Path(__file__).resolve().parents[1] / '.env', encoding='utf8') if '=' in l and not l.startswith('#'))
tok = env['FB_PAGE_TOKEN'].strip('"')
vid, at = sys.argv[1], sys.argv[2]
ts = int(datetime.strptime(at, '%Y-%m-%d %H:%M').replace(tzinfo=timezone(timedelta(hours=7))).timestamp())
G = 'https://graph.facebook.com/v26.0/'
try:
    urllib.request.urlopen(urllib.request.Request(G + vid, data=urllib.parse.urlencode({'scheduled_publish_time': ts, 'published': 'false', 'access_token': tok}).encode()))
except urllib.error.HTTPError as e:
    sys.exit(f'HTTP {e.code}: {e.read().decode()[:300]}')
d = json.load(urllib.request.urlopen(G + vid + '?' + urllib.parse.urlencode({'fields': 'scheduled_publish_time,status', 'access_token': tok})))
print(json.dumps({'id': vid, 'scheduled_publish_time': d.get('scheduled_publish_time'), 'publish': d.get('status', {}).get('publishing_phase')}))
