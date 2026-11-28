"""Download Poly Haven CC0 assets for lib3d scenes (textures: Diffuse/Rough/nor_gl jpg; models: gltf + textures; HDRIs: <id>.hdr).

    python lib3d/polyhaven.py --dest videos/CDKG/CDKG-01/assets/dl red_brick_03 roof_slates_02 island_tree_01 [--res 2k]

The asset type is looked up from the API; files already on disk are skipped. A generic User-Agent is sent
(the API returns 403 to the default Python one)."""
import argparse, json, os, urllib.request

UA = {'User-Agent': 'lib3d-asset-fetch/1.0'}
def get(u): return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60))
def fetch(url, path):
    if os.path.exists(path) and os.path.getsize(path) > 0: return
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300).read()
    open(path + '.part', 'wb').write(data); os.replace(path + '.part', path)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('ids', nargs='+'); ap.add_argument('--dest', required=True); ap.add_argument('--res', default='2k')
    a = ap.parse_args()
    for aid in a.ids:
        info = get(f'https://api.polyhaven.com/info/{aid}'); files = get(f'https://api.polyhaven.com/files/{aid}'); d = os.path.join(a.dest, aid)
        if info['type'] == 1:      # texture
            for key, name in (('Diffuse', 'Diffuse.jpg'), ('Rough', 'Rough.jpg'), ('nor_gl', 'nor_gl.jpg')):
                if key in files: fetch(files[key][a.res]['jpg']['url'], os.path.join(d, name))
        elif info['type'] == 2:    # model
            g = files['gltf'][a.res]['gltf']; fetch(g['url'], os.path.join(d, aid + '.gltf'))
            for rel, f in g.get('include', {}).items(): fetch(f['url'], os.path.join(d, rel))
        elif info['type'] == 0:    # hdri
            fetch(files['hdri'][a.res]['hdr']['url'], os.path.join(d, aid + '.hdr'))
        else:
            raise SystemExit(f'{aid}: unsupported type {info["type"]}')
        print(aid, 'ok')

if __name__ == '__main__':
    main()
