"""Convert NASA/STScI's positioned Pillars STL into a gzip-compressed signed-distance volume.

Source: https://science.nasa.gov/asset/webb/pillars-of-creation-model-for-3d-printing/
Geometry: Leah Hustak and Ralf Crawford (STScI), NASA's Universe of Learning.
Run: .venv-nebula/bin/python scripts/pillars-volume.py positioned-pillars.stl
Install the offline dependencies from scripts/nebula-requirements.txt in .venv-nebula.
The 3-ly height follows NASA's 2024 visualization; gas shading remains illustrative.
"""
import gzip
import struct
import sys
from pathlib import Path

import numpy as np
from numpy.typing import NDArray
from scipy import ndimage

SIZE = 256
RANGE = 0.08


def read_triangles(path: Path) -> NDArray[np.float32]:
    data = path.read_bytes()
    if len(data) < 84:
        raise ValueError(f"{path}: binary STL header is incomplete ({len(data)} bytes)")
    count = struct.unpack_from('<I', data, 80)[0]
    if count == 0 or len(data) != 84 + count * 50:
        raise ValueError(f"{path}: invalid binary STL size for {count} triangles: {len(data)} bytes")
    dtype = np.dtype([('normal', '<f4', (3,)), ('vertices', '<f4', (3, 3)), ('attribute', '<u2')])
    triangles = np.frombuffer(data, dtype=dtype, offset=84)['vertices'].copy()
    if not np.isfinite(triangles).all():
        raise ValueError(f"{path}: STL contains non-finite coordinates")
    return triangles


def signed_distance(triangles: NDArray[np.float32]) -> NDArray[np.float16]:
    """Conservatively rasterize the closed print geometry, then measure inside/outside distances."""
    low = triangles.min(axis=(0, 1))
    high = triangles.max(axis=(0, 1))
    span = float((high - low).max())
    if span <= 0:
        raise ValueError("Positioned pillars STL has no spatial extent")
    # STL z is up; x-z is the familiar telescope view. Store x-y-z in Three.js coordinates.
    points = (triangles - (low + high) / 2) / (span / 0.9) + 0.5
    points = points[:, :, [0, 2, 1]] * (SIZE - 1)
    points[:, :, 2] = SIZE - 1 - points[:, :, 2]
    edge = np.maximum.reduce([np.linalg.norm(points[:, a] - points[:, b], axis=1) for a, b in [(0, 1), (1, 2), (2, 0)]])
    divisions = np.maximum(1, np.ceil(edge * 1.5).astype(np.int32))
    surface = np.zeros((SIZE, SIZE, SIZE), dtype=np.bool_)
    for steps in np.unique(divisions):
        faces = points[divisions == steps]
        for a in range(int(steps) + 1):
            for b in range(int(steps) - a + 1):
                sample = np.rint(faces[:, 0] + (faces[:, 1] - faces[:, 0]) * a / steps + (faces[:, 2] - faces[:, 0]) * b / steps).astype(np.int32)
                surface[sample[:, 2], sample[:, 1], sample[:, 0]] = True
    closed = ndimage.binary_dilation(surface)
    filled = ndimage.binary_erosion(ndimage.binary_fill_holes(closed))
    inside = ndimage.distance_transform_edt(filled)
    outside = ndimage.distance_transform_edt(~filled)
    distance = ndimage.gaussian_filter((outside - inside) / (SIZE - 1), sigma=1.1)
    if int(filled.sum()) < int(surface.sum()):
        raise ValueError("Pillars voxelization failed to produce filled interiors")
    print(f"Filled {int(filled.sum())} voxels from {len(triangles)} source triangles", flush=True)
    return np.clip(distance / RANGE * 0.5 + 0.5, 0, 1).astype('<f2')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise ValueError("Usage: python scripts/pillars-volume.py positioned-pillars.stl")
    volume = signed_distance(read_triangles(Path(sys.argv[1])))
    output = Path('public/nebulae/m16-sdf.bin')
    output.parent.mkdir(parents=True, exist_ok=True)
    header = b'M16F' + struct.pack('<I', SIZE)
    packed = gzip.compress(header + volume.tobytes(), compresslevel=9, mtime=0)
    output.write_bytes(packed)
    print(f"{output}: {len(packed):,} bytes", flush=True)
