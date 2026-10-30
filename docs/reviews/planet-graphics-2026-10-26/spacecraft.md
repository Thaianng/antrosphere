# Artificial-satellite asset coverage audit

Read-only audit; no model, satellite catalogue, ephemeris or renderer edits by this worker. All figures are static CPU inspections, not browser visual QA.

The catalogue contains 50 named spacecraft. 28 entries reference 26 unique bundled GLB files (Voyager 1/2 and Pioneer 10/11 share their respective geometry). Every referenced file exists. All 26 files have valid glTF 2 container headers, declared total lengths, in-bounds binary buffer views and valid texture-image references. No external buffer or image dependency is referenced. All 26 files are referenced; no orphan GLB was found.

## Missing body-specific models

| Catalogue ID | Name | Position source |
| --- | --- | --- |
| `css` | Tiangong | TLE |
| `xmm` | XMM-Newton | TLE |
| `nustar` | NuSTAR | TLE |
| `ixpe` | IXPE | TLE |
| `iris` | IRIS | TLE |
| `astrosat` | AstroSat | TLE |
| `hxmt` | Insight-HXMT | TLE |
| `gaia` | Gaia | L2 |
| `euclid` | Euclid | L2 |
| `bepicolombo` | BepiColombo | deep-space |
| `juice` | JUICE | deep-space |
| `europaclipper` | Europa Clipper | deep-space |
| `lucy` | Lucy | deep-space |
| `psyche` | Psyche | deep-space |
| `maven` | MAVEN | deep-space |
| `odyssey` | Mars Odyssey | deep-space |
| `marsexpress` | Mars Express | deep-space |
| `stardust` | Stardust | deep-space |
| `hayabusa2` | Hayabusa2 | deep-space |
| `dart` | DART | deep-space |
| `ulysses` | Ulysses | deep-space |
| `solarorbiter` | Solar Orbiter | deep-space |

The additional bulk satellite groups (GPS, Galileo constellation, weather, science, GEO and Starlink) use the existing point/orbit representation; there are no individual model assets associated with those dynamic group entries. None should be replaced with an invented specific spacecraft.

## Existing model inventory

| File | Triangles | Embedded images | Bytes |
| --- | ---: | ---: | ---: |
| `cassini.glb` | 9,199 | 0 | 413,640 |
| `chandra.glb` | 30,132 | 6 | 998,500 |
| `dawn.glb` | 32,096 | 6 | 927,020 |
| `deepimpact.glb` | 7,059 | 4 | 1,537,224 |
| `fermi.glb` | 172,788 | 0 | 1,379,016 |
| `galileo.glb` | 13,414 | 0 | 248,532 |
| `hinode.glb` | 125,548 | 0 | 276,248 |
| `hubble.glb` | 7,672 | 10 | 1,694,988 |
| `iss.glb` | 6,642 | 0 | 39,708 |
| `juno.glb` | 29,856 | 0 | 262,360 |
| `jwst.glb` | 99,239 | 0 | 1,004,248 |
| `kepler.glb` | 9,042 | 10 | 2,003,276 |
| `lro.glb` | 76,349 | 0 | 654,500 |
| `messenger.glb` | 11,572 | 18 | 2,673,396 |
| `mro.glb` | 14,753 | 8 | 1,219,800 |
| `near.glb` | 9,312 | 6 | 701,808 |
| `newhorizons.glb` | 8,280 | 6 | 3,293,532 |
| `osirisrex.glb` | 184,407 | 0 | 1,281,308 |
| `parker.glb` | 39,257 | 4 | 443,572 |
| `pioneer.glb` | 8,189 | 16 | 2,049,840 |
| `rosetta.glb` | 17,432 | 10 | 2,262,728 |
| `sdo.glb` | 272,770 | 0 | 497,844 |
| `spitzer.glb` | 62,256 | 0 | 251,388 |
| `swift.glb` | 38,032 | 0 | 211,404 |
| `tess.glb` | 18,314 | 0 | 206,576 |
| `voyager.glb` | 29,911 | 0 | 285,936 |

SDO (272,770 triangles), OSIRIS-REx (184,407), Fermi (172,788), Hinode (125,548) and JWST (99,239) are the heaviest meshes. This is a read-only cost observation, not a request to increase model cost or eagerly instantiate them in lite/balanced. Twelve GLBs contain embedded images; the remaining fourteen use material colours or untextured geometry, which is not a missing-file condition. The repository comments credit NASA 3D Resources but do not provide per-model source/license manifests; exact mesh fidelity, material appearance and provenance require a separate audit if needed.

Primary resource catalogue: https://science.nasa.gov/3d-resources/ . No new spacecraft assets were downloaded or constructed.
