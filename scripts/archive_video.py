"""Move a finished video's renders (out/) to drive E, keep src/assets/research here so the project still builds.
Usage: python scripts/archive_video.py videos/HERA/HS-02 [...]"""
import datetime, os, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = Path(os.environ.get('ARCHIVE_ROOT', r'E:\MotChutVuTru'))

for p in sys.argv[1:]:
    src = (ROOT / p).resolve()
    dst = DEST / src.relative_to(ROOT)
    shutil.copytree(src, dst, dirs_exist_ok=True)
    # Verify by size before deleting anything.
    bad = [f for f in src.rglob('*') if f.is_file() and (not (dst / f.relative_to(src)).is_file() or (dst / f.relative_to(src)).stat().st_size != f.stat().st_size)]
    if bad:
        sys.exit(f'verify failed: {p} ({len(bad)} files, e.g. {bad[0]})')
    shutil.rmtree(src / 'out', ignore_errors=True)
    (src / 'ARCHIVED.txt').write_text(f'{dst} ({datetime.date.today()})\n')
    print(f'archived {p} -> {dst}')
