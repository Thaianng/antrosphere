// Surface detail sources: imagery + elevation tiles. `npm run check:tiles` verifies each level against the live servers.
import type { TileSource } from './tiles'

const TREK = (path: string, ext = 'jpg') => (z: number, r: number, c: number) => `https://trek.nasa.gov/tiles/${path}/1.0.0/default/default028mm/${z}/${r}/${c}.${ext}`
export const TILE_SOURCES: Record<string, TileSource & { credit: string; peak: number; shape?: boolean }> = {
  earth: {
    url: (z, r, c) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020/default/WGS84/${z}/${r}/${c}.jpg`, minLevel: 4, maxLevel: 13,
    dem: { kind: 'terrarium' }, radiusM: 6371e3, sea: true, peak: 8849,
    credit: 'Sentinel-2 cloudless 2020 by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2020), CC BY-NC-SA 4.0 · Terrain: Mapzen/AWS Terrain Tiles',
  },
  moon: {
    url: TREK('Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02'), minLevel: 3, maxLevel: 8, radiusM: 1737.4e3, peak: 10783,
    dem: { kind: 'gray8', url: TREK('Moon/EQ/LRO_LOLA_DEM_Global_128ppd_v04', 'png'), min: -9129, max: 10783, maxLevel: 5 },
    credit: 'NASA Moon Trek · LRO WAC mosaic, LOLA elevation (NASA/GSFC/ASU)',
  },
  mars: {
    url: TREK('Mars/EQ/Mars_Viking_MDIM21_ClrMosaic_global_232m'), minLevel: 3, maxLevel: 7, radiusM: 3389.5e3, peak: 21241,
    // Same lat/lon grid with 512 px tiles; level 12 is ~5 m/px, the mosaic's native resolution.
    detail: { url: (z, r, c) => `https://astro.arcgis.com/arcgis/rest/services/OnMars/CTX/MapServer/tile/${z}/${r}/${c}`, maxLevel: 12 },
    dem: { kind: 'gray8', url: TREK('Mars/EQ/Mars_MGS_MOLA_DEM_mosaic_global_463m_8', 'png'), min: -8201, max: 21241, maxLevel: 5 },
    credit: 'NASA Mars Trek · Viking MDIM 2.1 colour mosaic, MOLA elevation (NASA/USGS/GSFC) · CTX mosaic beta01 (NASA/JPL/MSSS/Caltech Murray Lab/Esri)',
  },
  mercury: {
    url: TREK('Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m'), minLevel: 3, maxLevel: 7, radiusM: 2439.4e3, peak: 8200,
    dem: { kind: 'arcgis', url: 'https://trek.nasa.gov/mercury/arcgis/rest/services/mercury/Mercury_Messenger_USGS_DEM_Global_665m_v2/ImageServer', offset: 0 },
    credit: 'NASA Mercury Trek · MESSENGER MDIS mosaic, USGS elevation (NASA/JHUAPL/CIW/USGS)',
  },
  vesta: {
    url: TREK('Vesta/EQ/Vesta_Dawn_HAMO_TrueClr_DLR_global_74ppd_IAU'), minLevel: 3, maxLevel: 6, radiusM: 262.7e3, peak: 28000, shape: true,
    dem: { kind: 'arcgis', url: 'https://trek.nasa.gov/vesta/trekarcgis/rest/services/vesta/Vesta_Dawn_HAMO_DTM_DLR_Global_48ppd_gcs/ImageServer', offset: 262.7e3 },
    credit: 'NASA Vesta Trek · Dawn FC colour mosaic, DLR elevation model (NASA/JPL/DLR)',
  },
  ceres: {
    url: TREK('Ceres/EQ/Ceres_Dawn_FC_DLR_global_59ppd_Feb2016'), minLevel: 4, maxLevel: 5, radiusM: 469.7e3, peak: 15000, shape: true,
    dem: { kind: 'arcgis', url: 'https://trek.nasa.gov/ceres/arcgis/rest/services/ceres/Ceres_Dawn_FC_HAMO_DTM_DLR_Global_60ppd_Oct2016/ImageServer', offset: 0 },
    credit: 'NASA Ceres Trek · Dawn FC mosaic, DLR elevation model (NASA/JPL/DLR)',
  },
}

// Self-hosted packs built by scripts/tiles/build.py: set VITE_TILE_BASE (/tiles in dev, the bucket URL in production).
// Float elevation (LOLA 118 m, HRSC–MOLA 200 m, MESSENGER 665 m) replaces the 8-bit Trek DEMs.
export const TILE_BASE = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_TILE_BASE
const pack = (layer: string) => (z: number, r: number, c: number) => `atp:${TILE_BASE}/${layer}@3#${z}/${r}/${c}`
if (TILE_BASE) {
  const S = TILE_SOURCES
  Object.assign(S.moon, { url: pack('moon/imagery'), dem: { kind: 'i16', url: pack('moon/dem'), maxLevel: 8 }, credit: 'LRO WAC mosaic, LOLA 118 m elevation (NASA/GSFC/ASU), via NASA Moon Trek and USGS Astrogeology' })
  Object.assign(S.mars, { url: pack('mars/imagery'), dem: { kind: 'i16', url: pack('mars/dem'), maxLevel: 8 }, credit: 'Viking MDIM 2.1 colour mosaic, highlights compressed (NASA/USGS) · HRSC–MOLA blended elevation (ESA/DLR/FU Berlin, NASA/GSFC) · CTX mosaic beta01 (NASA/JPL/MSSS/Caltech Murray Lab/Esri)' })
  Object.assign(S.mercury, { url: pack('mercury/imagery'), dem: { kind: 'i16', url: pack('mercury/dem'), maxLevel: 6 } })
  S.vesta.url = pack('vesta/imagery')
  S.ceres.url = pack('ceres/imagery')
  // Outer-system mosaics (USGS Astrogeology). Greyscale mosaics take their hue from the app's colour map at build time.
  const moon = (id: string, maxLevel: number, radiusKm: number, peak: number, credit: string, dem?: number): TileSource & { credit: string; peak: number } =>
    ({ url: pack(`${id}/imagery`), minLevel: 3, maxLevel, radiusM: radiusKm * 1e3, peak, credit, ...(dem ? { dem: { kind: 'i16', url: pack(`${id}/dem`), maxLevel: dem } as const } : {}) })
  const galileo = 'Galileo SSI / Voyager global mosaic (NASA/JPL/USGS Astrogeology)', cassini = 'Cassini ISS / Voyager global mosaic (NASA/JPL/SSI/USGS Astrogeology)'
  Object.assign(S, {
    io: moon('io', 5, 1821.6, 17000, 'Galileo SSI / Voyager colour-merged mosaic, 1 km (NASA/JPL/USGS Astrogeology)'),
    europa: moon('europa', 6, 1560.8, 1500, galileo + ', 500 m'),
    ganymede: moon('ganymede', 5, 2634.1, 3000, galileo + ', 1 km'),
    callisto: moon('callisto', 5, 2410.3, 3000, galileo + ', 1 km'),
    enceladus: moon('enceladus', 5, 252.1, 5000, 'Cassini ISS global mosaic, 100 m (NASA/JPL/SSI/LPI/USGS)'),
    tethys: moon('tethys', 5, 531.1, 9000, 'Cassini ISS global mosaic, 293 m (NASA/JPL/SSI/USGS Astrogeology)'),
    dione: moon('dione', 7, 561.4, 5000, cassini + ', 154 m'),
    rhea: moon('rhea', 5, 763.8, 10000, cassini + ', 417 m'),
    iapetus: moon('iapetus', 4, 734.5, 20000, cassini + ', 783 m'),
    triton: moon('triton', 5, 1353.4, 1000, 'Voyager 2 colour mosaic, 600 m (NASA/JPL/USGS Astrogeology)'),
    pluto: moon('pluto', 6, 1188.3, 6000, 'New Horizons LORRI/MVIC mosaic and elevation, 300 m (NASA/JHUAPL/SwRI/LPI/USGS)', 6),
  })
}
