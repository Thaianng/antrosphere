# Teardown flicker / glare QC

1. `bash scripts/teardown-qc/run.sh` renders every `teardown/*-film` to `teardown-out/qc/<film>.mp4` (960x540, 30 fps) and every lab as stills.
2. `cd teardown-out/qc && python ../../scripts/teardown-qc/scan.py <film>.mp4` lists flicker (a block alternating frame to frame, pixel-level), one-frame flashes, global flashes and clipped-white runs (> 4 % of pixels with min(R,G,B) >= 250).
3. `python ../../scripts/teardown-qc/sheet.py <film>` draws the 5 strongest hits: a thumbnail plus 3 consecutive zoomed crops. Most hits are fast motion or cuts; real faults so far were z-fighting (coplanar faces), alphaTest on fine textures, NaN pixels smeared by bloom, time-lapsed periodic motion and fine ground detail moving more than its size per frame.
