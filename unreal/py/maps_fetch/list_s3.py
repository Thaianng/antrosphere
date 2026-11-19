"""List the USGS Astrogeology public S3 bucket (asc-pds-services) under a prefix -> TSV key<TAB>size."""
import sys, urllib.request, urllib.parse, re
prefix = sys.argv[1] if len(sys.argv) > 1 else "mosaic/"
out = open(sys.argv[2] if len(sys.argv) > 2 else "s3_listing.tsv", "w")
tok = None
n = 0
while True:
    q = {"list-type": "2", "prefix": prefix, "max-keys": "1000"}
    if tok: q["continuation-token"] = tok
    url = "https://asc-pds-services.s3.us-west-2.amazonaws.com/?" + urllib.parse.urlencode(q)
    x = urllib.request.urlopen(url, timeout=60).read().decode()
    for k, s in re.findall(r"<Key>(.*?)</Key>.*?<Size>(\d+)</Size>", x, re.S):
        out.write(f"{k}\t{s}\n"); n += 1
    m = re.search(r"<NextContinuationToken>(.*?)</NextContinuationToken>", x)
    if not m: break
    tok = m.group(1)
print(n)
