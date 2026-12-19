"""Move a finished video's renders to drive E, keep src/assets/research here so the project still builds.

out/ is removed here after the copy is checked. The rendered frame folders (HEAVY) are replaced by a
junction to the copy on E, so every path keeps working while E is plugged in.
Safe to run again on an archived project: only new or changed files are copied.
Usage: python scripts/archive_video.py videos/HERA/HS-02 [...]"""
import datetime, filecmp, os, random, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEST = Path(os.environ.get('ARCHIVE_ROOT', r'E:\MotChutVuTru'))
HEAVY = ('assets/gl', 'assets/bl', 'assets/archive/seq')
SAMPLE = 80  # files per frame folder compared byte by byte before the local copy goes


def files(base):
    """Every real file under base; junctions (folders that already live on E) are not entered."""
    for p, ds, fs in os.walk(base):
        ds[:] = [d for d in ds if not os.path.isjunction(os.path.join(p, d)) and not os.path.islink(os.path.join(p, d))]
        for f in fs:
            yield Path(p) / f


def same(a, b):
    try:
        t = b.stat()
    except FileNotFoundError:
        return False
    s = a.stat()
    return s.st_size == t.st_size and abs(s.st_mtime - t.st_mtime) <= 2  # exFAT keeps 2 s steps


def offload(d, e):
    """Replace frame folder d by a junction to its checked copy e."""
    fs = list(files(d))
    bad = [f for f in fs if not same(f, e / f.relative_to(d))]
    bad += [f for f in random.sample(fs, min(SAMPLE, len(fs))) if not filecmp.cmp(f, e / f.relative_to(d), shallow=False)]
    if bad:
        sys.exit(f'verify failed, nothing removed: {d} ({len(bad)} files, e.g. {bad[0]})')
    size = sum(f.stat().st_size for f in fs)
    old = d.with_name(d.name + '.local-old')
    d.rename(old)  # fails if a program still has the folder open
    r = subprocess.run(['cmd', '/c', 'mklink', '/J', str(d), str(e)], capture_output=True, text=True)
    if r.returncode or not os.path.isjunction(d) or not os.path.samefile(d, e):
        if os.path.isjunction(d):
            os.rmdir(d)
        old.rename(d)
        sys.exit(f'junction failed, folder put back: {d} {r.stderr}')
    shutil.rmtree(old)
    print(f'  {d.relative_to(ROOT)} -> E ({size / 1e9:.1f} GB, {len(fs)} files)', flush=True)


def main():
    for p in sys.argv[1:]:
        src = (ROOT / p).resolve()
        if not src.is_dir() or not src.is_relative_to(ROOT / 'videos') or src == ROOT / 'videos':
            sys.exit(f'not a video project: {p}')
        dst = DEST / src.relative_to(ROOT)
        for f in files(src):
            g = dst / f.relative_to(src)
            if f.name != 'ARCHIVED.txt' and not same(f, g):
                g.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, g)
        # Verify by size before deleting anything.
        bad = [f for f in files(src) if f.name != 'ARCHIVED.txt' and (not (dst / f.relative_to(src)).is_file() or (dst / f.relative_to(src)).stat().st_size != f.stat().st_size)]
        if bad:
            sys.exit(f'verify failed: {p} ({len(bad)} files, e.g. {bad[0]})')
        if (src / 'out').is_dir() and not os.path.isjunction(src / 'out'):
            shutil.rmtree(src / 'out', ignore_errors=True)
        for h in HEAVY:
            if (src / h).is_dir() and not os.path.isjunction(src / h):
                offload(src / h, dst / h)
        (src / 'ARCHIVED.txt').write_text(f'{dst} ({datetime.date.today()})\n')
        print(f'archived {p} -> {dst}', flush=True)


if __name__ == '__main__':
    main()
