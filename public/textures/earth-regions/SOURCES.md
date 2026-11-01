# Earth regional patches

Equirectangular (EPSG:4326) patches that sit over the global monthly Blue Marble when the camera is close to a region.

## Indochina, 4–28°N, 96–120°E

- `indochina-bmng-4N28N-96E120E.jpg`: 2880 × 2880 px (120 px/deg). NASA Blue Marble Next Generation (`BlueMarble_NextGeneration`) from the [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) WMS, EPSG:4326, BBOX 4,96,28,120. NASA imagery is public domain. Credit: NASA Earth Observatory / GIBS.
- `indochina-relief-normal-4N28N-96E120E.png`: 1440 × 1440 px (60 px/deg). The RGB channels hold a tangent-space normal (x east, y north, z up) with the relief exaggerated 3×. The alpha channel holds the land mask (DEM > 0 m, 3 × 3 box-softened coast). It was computed from the NOAA NCEI `DEM_mosaics/DEM_global_mosaic` ImageServer (`exportImage`, `format=bsq`, `pixelType=F32`, bilinear). The server appends 45 rows of NaN padding after the 1440 × 1440 grid; they were dropped. The georeference was checked against the Cà Mau tip (8.43°N) and Hainan (18.2–19.7°N at 109.5°E). NOAA data is public domain.

Use: sample the patch by `((lon-96)/24, (lat-4)/24)`, feather about 1° at the edges, and perturb the sphere normal in its local east/north/up frame.
