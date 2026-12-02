#!/usr/bin/env python3
"""Post a photo story on the Facebook Page now (stories cannot be scheduled through the API; they live 24 h).
Usage: python scripts/fb_story.py <image.jpg|png>     (1080x1920 works best)
Upload unpublished photo -> /{page}/photo_stories. Prints the story post id. The token stays in .env and is never printed."""
import json, mimetypes, sys, uuid, urllib.parse, urllib.request
from pathlib import Path
env = dict(l.strip().split('=', 1) for l in open(Path(__file__).resolve().parents[1] / '.env', encoding='utf8') if '=' in l and not l.startswith('#'))
tok = env['FB_PAGE_TOKEN'].strip('"'); PAGE = env['PAGE_ID'].strip('"')
G = 'https://graph.facebook.com/v26.0/'

def call(url, data=None, headers=None):
    req = urllib.request.Request(url, data=data, headers=headers or {})
    try:
        return json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        sys.exit(f'HTTP {e.code}: {e.read().decode("utf8", "replace")[:500]}')

img = Path(sys.argv[1]); bnd = uuid.uuid4().hex
body = b''.join([
    f'--{bnd}\r\nContent-Disposition: form-data; name="published"\r\n\r\nfalse\r\n'.encode(),
    f'--{bnd}\r\nContent-Disposition: form-data; name="access_token"\r\n\r\n{tok}\r\n'.encode(),
    f'--{bnd}\r\nContent-Disposition: form-data; name="source"; filename="{img.name}"\r\nContent-Type: {mimetypes.guess_type(img.name)[0] or "image/jpeg"}\r\n\r\n'.encode(),
    img.read_bytes(), f'\r\n--{bnd}--\r\n'.encode()])
pid = call(f'{G}{PAGE}/photos', body, {'Content-Type': f'multipart/form-data; boundary={bnd}'})['id']
res = call(f'{G}{PAGE}/photo_stories', urllib.parse.urlencode({'photo_id': pid, 'access_token': tok}).encode())
print(json.dumps({'photo': pid, 'story': res}))
