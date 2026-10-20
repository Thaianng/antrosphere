"""Bake illustrative gas, dust and transmitted light around the NASA/STScI Pillars geometry.

Run: .venv-nebula/bin/python scripts/pillars-clouds.py public/nebulae/m16-sdf.bin
The four channels store dust extinction, ionized gas, starlight transmission and a colour index.
The seeded field remains fixed in space: camera parallax reveals its layers without boiling noise.
"""
import gzip
import struct
import sys
from pathlib import Path

import numpy as np
from numpy.typing import NDArray
from scipy import ndimage

SIZE = 160
BOUNDS = np.array([1.25, 1.45, 1.15], dtype=np.float32)


def read_distance(path: Path) -> NDArray[np.float32]:
    data = gzip.decompress(path.read_bytes())
    if len(data) != 8 + 256 ** 3 * 2 or data[:4] != b'M16F' or struct.unpack_from('<I', data, 4)[0] != 256:
        raise ValueError(f"{path}: expected M16F header and 256³ half-float samples; received {len(data)} bytes")
    distance = np.frombuffer(data, dtype='<f2', offset=8).reshape((256, 256, 256)).astype(np.float32)
    if not np.isfinite(distance).all() or distance.min() < 0 or distance.max() > 1:
        raise ValueError(f"{path}: distance samples must be finite and in [0, 1]")
    return distance


def noise(grid: NDArray[np.float32], points: NDArray[np.float32]) -> NDArray[np.float32]:
    integer = np.floor(points)
    fraction = points - integer
    coordinates = integer + fraction * fraction * (3 - 2 * fraction)
    return ndimage.map_coordinates(grid, coordinates[[2, 1, 0]], order=1, mode='grid-wrap', prefilter=False)


def fractal(grid: NDArray[np.float32], points: NDArray[np.float32]) -> NDArray[np.float32]:
    result = np.zeros(points.shape[1:], dtype=np.float32)
    for scale, offset, weight in [(1, 0, .5), (2.03, 11, .27), (4.13, 29, .14), (8.37, 7, .07), (16.97, 0, .02)]:
        result += noise(grid, points * scale + offset) * weight
    return result


def smooth(low: float, high: float, values: NDArray[np.float32]) -> NDArray[np.float32]:
    t = np.clip((values - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def bake_clouds(distance: NDArray[np.float32]) -> NDArray[np.uint8]:
    axis = (np.arange(SIZE, dtype=np.float32) + .5) / SIZE * 2 - 1
    z, y, x = np.meshgrid(axis, axis, axis, indexing='ij')
    points = np.stack((x * BOUNDS[0], y * BOUNDS[1], z * BOUNDS[2]))
    grid = np.random.default_rng(514).random((32, 32, 32), dtype=np.float32)
    warp = np.stack([noise(grid, points * 6 + k) for k in (0, 17, 31)]) * .11 - .055
    warped = points + warp
    sdf = (ndimage.map_coordinates(distance, (warped[[2, 1, 0]] * .5 + .5) * 255, order=1, mode='constant', cval=1, prefilter=False) - .5) * .32
    billow = fractal(grid, points * 17)
    envelope = 1 - smooth(-.018, .028, sdf + (.5 - billow) * .09)
    clumps = smooth(.2, .8, billow) ** 1.8
    stretch = np.array([23, 6, 23], dtype=np.float32)[:, None, None, None]
    filaments = (1 - np.abs(2 * fractal(grid, points * stretch + 8) - 1)) ** 5
    dust = envelope * (.08 + clumps * 1.1 + filaments * .32)
    structure = fractal(grid, points * 2.8 + np.array([4, 1, 11], dtype=np.float32)[:, None, None, None])
    cloud = fractal(grid, points * 5 + np.stack((structure, noise(grid, points * 3 + 7), noise(grid, points * 3 + 23))) * 2.5)
    edge = 1 - smooth(.65, 1, np.max(np.abs(points) / BOUNDS[:, None, None, None], axis=0))
    haze = smooth(.32, .7, cloud) * edge * .48
    streams = np.array([35, 7, 35], dtype=np.float32)[:, None, None, None]
    haze += np.exp(-np.abs(sdf - .025) * 35) * smooth(.43, .72, fractal(grid, points * streams + 3)) * .65 * edge
    light = np.array([-.55, 1, -.65], dtype=np.float32)
    direction = light / np.linalg.norm(light)
    optical_depth = np.zeros_like(dust)
    for distance_to_light in np.linspace(.025, .55, 12):
        sample = points + direction[:, None, None, None] * distance_to_light
        coordinates = (sample[[2, 1, 0]] / BOUNDS[[2, 1, 0], None, None, None] * .5 + .5) * SIZE - .5
        optical_depth += ndimage.map_coordinates(dust, coordinates, order=1, mode='constant', cval=0, prefilter=False) * (.55 / 12) * 22
    transmission = np.exp(-optical_depth)
    colour = smooth(.38, .7, structure + points[0] * .13 - points[1] * .09)
    channels = np.stack((dust, haze, transmission, colour), axis=-1)
    return np.rint(np.clip(channels, 0, 1) * 255).astype(np.uint8)


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise ValueError("Usage: python scripts/pillars-clouds.py public/nebulae/m16-sdf.bin")
    volume = bake_clouds(read_distance(Path(sys.argv[1])))
    output = Path('public/nebulae/m16-clouds.bin')
    output.write_bytes(gzip.compress(b'M16C' + struct.pack('<I', SIZE) + volume.tobytes(), compresslevel=9, mtime=0))
    print(f"{output}: {output.stat().st_size:,} bytes; {SIZE}³ layered dust, gas and starlight samples", flush=True)
