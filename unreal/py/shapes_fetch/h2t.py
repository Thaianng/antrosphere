"""Print visible text of an HTML file (ascii-safe) plus its links. usage: h2t.py file [start_marker] [nchars]"""
import html
import re
import sys

h = open(sys.argv[1], encoding="utf-8", errors="replace").read()
links = sorted(set(re.findall(r'href="([^"]+)"', h)))
t = re.sub(r"<script.*?</script>|<style.*?</style>", "", h, flags=re.S)
t = html.unescape(re.sub(r"<[^>]+>", " ", t))
t = re.sub(r"[ \t]+", " ", t)
t = re.sub(r"\n\s*\n+", "\n", t)
start = 0
if len(sys.argv) > 2 and sys.argv[2]:
    start = max(0, t.find(sys.argv[2]))
n = int(sys.argv[3]) if len(sys.argv) > 3 else 4000
sys.stdout.write(t[start:start + n].encode("ascii", "replace").decode() + "\n")
if "--links" in sys.argv:
    for l in links:
        print("LINK", l.encode("ascii", "replace").decode())
