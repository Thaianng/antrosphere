#!/usr/bin/env python3
"""One-time YouTube OAuth (desktop loopback + PKCE) -> .yt-token.json (refresh token, chmod 600).

Usage: python3 scripts/yt_auth.py   then open the printed URL, pick the channel's account, allow.
Needs .yt-client.json (Google Cloud OAuth client, type Desktop app). Neither file is committed.
"""
import base64, hashlib, http.server, json, os, secrets, sys, urllib.parse
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
CLIENT, TOKEN = ROOT / '.yt-client.json', ROOT / '.yt-token.json'
SCOPES = 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl https://www.googleapis.com/auth/yt-analytics.readonly'
PORT = 8765


def main():
    c = json.loads(CLIENT.read_text())['installed']
    verifier = secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b'=').decode()
    state, redirect = secrets.token_urlsafe(16), f'http://localhost:{PORT}'
    url = c['auth_uri'] + '?' + urllib.parse.urlencode({'client_id': c['client_id'], 'redirect_uri': redirect, 'response_type': 'code', 'scope': SCOPES,
                                                         'access_type': 'offline', 'prompt': 'consent', 'code_challenge': challenge, 'code_challenge_method': 'S256', 'state': state})
    print('Open this URL in your browser:\n' + url, flush=True)
    got = {}

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(self.path).query))
            if q.get('state') == state and ('code' in q or 'error' in q):
                got.update(q)
            self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.end_headers()
            self.wfile.write('Xong, bạn có thể đóng tab này.'.encode() if 'code' in got else 'Chưa nhận được mã.'.encode())

        def log_message(self, *a):
            pass

    srv = http.server.HTTPServer(('0.0.0.0', PORT), H)
    while not got:
        srv.handle_request()
    if 'error' in got:
        sys.exit('Denied: ' + got['error'])
    r = requests.post(c['token_uri'], data={'client_id': c['client_id'], 'client_secret': c['client_secret'], 'code': got['code'], 'code_verifier': verifier,
                                            'grant_type': 'authorization_code', 'redirect_uri': redirect}, timeout=60)
    tok = r.json()
    if 'refresh_token' not in tok:
        sys.exit(f'Token exchange failed: {r.status_code} {tok.get("error")} {tok.get("error_description")}')
    TOKEN.write_text(json.dumps({'refresh_token': tok['refresh_token'], 'scope': tok.get('scope')}))
    os.chmod(TOKEN, 0o600)
    ch = requests.get('https://www.googleapis.com/youtube/v3/channels', params={'part': 'snippet,statistics', 'mine': 'true'},
                      headers={'Authorization': 'Bearer ' + tok['access_token']}, timeout=60).json()
    for it in ch.get('items', []):
        print('Connected channel:', it['snippet']['title'], it['id'], it['statistics'])
    print('saved', TOKEN.name)


if __name__ == '__main__':
    main()
