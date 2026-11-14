#!/usr/bin/env python3
"""Turn a short-lived user token from Graph API Explorer into a non-expiring Page token and store it in .env.

1. Put the Explorer token in .env as FB_USER_TOKEN=... (never paste it into chat).
2. python scripts/fb_refresh_token.py
   -> exchanges it for a long-lived user token (FB_APP_ID / FB_APP_SECRET), reads the token of PAGE_ID from
      /me/accounts, checks its scopes, backs .env up to .env.bak, replaces FB_PAGE_TOKEN and drops FB_USER_TOKEN.
Prints only token type, expiry and scopes, never a token.
"""
import os, re, shutil, sys
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[1]
ENV = ROOT / '.env'
G = 'https://graph.facebook.com/v26.0/'
NEED = {'pages_show_list', 'business_management', 'pages_read_engagement', 'pages_manage_metadata',
        'pages_read_user_content', 'pages_manage_posts', 'pages_manage_engagement', 'read_insights'}


def env(name):
    m = re.search(r'^\s*' + name + r'\s*=\s*["\']?(.*?)["\']?\s*$', ENV.read_text(encoding='utf8'), re.M)
    return m[1] if m else None


def call(path, **q):
    r = requests.get(G + path, params=q, timeout=60).json()
    if 'error' in r:
        sys.exit(f"{path}: {r['error'].get('message')}")
    return r


def main():
    short = env('FB_USER_TOKEN')
    if not short:
        sys.exit('FB_USER_TOKEN is not in .env')
    app, secret, page = env('FB_APP_ID'), env('FB_APP_SECRET'), env('PAGE_ID')
    long_user = call('oauth/access_token', grant_type='fb_exchange_token', client_id=app,
                     client_secret=secret, fb_exchange_token=short)['access_token']
    url, params, token = G + 'me/accounts', {'fields': 'id,access_token', 'limit': 100, 'access_token': long_user}, None
    while url and not token:
        r = requests.get(url, params=params, timeout=60).json()
        if 'error' in r:
            sys.exit(f"me/accounts: {r['error'].get('message')}")
        token = next((a['access_token'] for a in r.get('data', []) if a['id'] == page), None)
        url, params = r.get('paging', {}).get('next'), None
    if not token:
        sys.exit('PAGE_ID not among the pages this user manages')
    d = call('debug_token', input_token=token, access_token=token)['data']
    scopes = set(d.get('scopes', []))
    print('type', d.get('type'), '| expires_at', d.get('expires_at'), '| scopes', sorted(scopes))
    if d.get('type') != 'PAGE' or d.get('expires_at') not in (0, None):
        sys.exit('not a non-expiring page token; .env left unchanged')
    if NEED - scopes:
        sys.exit(f'missing scopes {sorted(NEED - scopes)}: tick them in Explorer and retry; .env left unchanged')
    text = ENV.read_text(encoding='utf8')
    shutil.copy(ENV, str(ENV) + '.bak')
    text = re.sub(r'^\s*FB_USER_TOKEN\s*=.*\n?', '', text, flags=re.M)
    text = re.sub(r'^(\s*FB_PAGE_TOKEN\s*=).*$', lambda m: m[1] + token, text, flags=re.M)
    with open(str(ENV) + '.tmp', 'w', encoding='utf8', newline='') as f:
        f.write(text)
    os.replace(str(ENV) + '.tmp', ENV)
    print('FB_PAGE_TOKEN updated (old .env kept as .env.bak); FB_USER_TOKEN removed')


if __name__ == '__main__':
    main()
