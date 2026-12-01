r"""Move bulky regenerable folders (Blender caches, intermediate frames) to drive E, keeping the same path under E:\MotChutVuTru.
Copies, verifies every file by size, then deletes the local copy and leaves MOVED-TO-E.txt.
Usage: python scripts/move_to_e.py lib3d/scenes/cache videos/_lab/saturn-launch/cache [...]"""
import datetime, os, shutil, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
DEST = Path(os.environ.get('ARCHIVE_ROOT', r'E:\MotChutVuTru'))
for p in sys.argv[1:]:
    src = (ROOT / p).resolve(); dst = DEST / src.relative_to(ROOT)
    if not src.is_dir(): print('skip (missing)', p); continue
    shutil.copytree(src, dst, dirs_exist_ok=True)
    files = [f for f in src.rglob('*') if f.is_file()]
    bad = [f for f in files if not (dst / f.relative_to(src)).is_file() or (dst / f.relative_to(src)).stat().st_size != f.stat().st_size]
    if bad: sys.exit(f'verify failed: {p} ({len(bad)} files, e.g. {bad[0]})')
    gb = sum(f.stat().st_size for f in files) / 1e9
    shutil.rmtree(src)
    src.mkdir(); (src / 'MOVED-TO-E.txt').write_text(f'{dst} ({datetime.date.today()}, {gb:.1f} GB)\n', encoding='utf8')
    print(f'moved {p} -> {dst} ({gb:.1f} GB)', flush=True)
