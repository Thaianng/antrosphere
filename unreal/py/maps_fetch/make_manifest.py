"""Write c:/space_web/unreal/tests/maps_manifest.json for every delivered map.
Image size and bytes are read from the delivered PNG; everything else is recorded here by hand from the
conversion logs (conv.py / titan.py / opal.py / big.py output) and the research notes (maps_research.md).
Trust tags: [src] read in the source/label, [calc] computed, [summary] from search summaries / secondary pages,
[unverified] not checked."""
import json, os
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
R = "c:/space_web/unreal/source/maps_dl/"
OUT = "c:/space_web/unreal/tests/maps_manifest.json"
S3 = "https://asc-pds-services.s3.us-west-2.amazonaws.com/"
PJ = "https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia18/{p}/{P}.tif"
OPAL = "https://archive.stsci.edu/hlsps/opal/"

USGS_PD = "Public domain (USGS Astrogeology product of NASA mission data) [summary]"
OPAL_LIC = "CC BY 4.0 (OPAL HLSP, DOI 10.17909/T9G593) [summary]"
PJ_LIC = "NASA/JPL Photojournal image use policy: not copyrighted, credit requested [summary]"
JPL_LIC = "JPL image use policy (credit NASA/JPL-Caltech); underlying USGS Voyager mosaic is public domain [summary]"

CONV_G = ("area-average (PIL BOX, no-data excluded by normalised convolution) to target size; integer column "
          "roll to left edge -180; unimaged pixels -> flat mean of imaged pixels; 8-bit greyscale")


def schenk(pia, body, native, out_note=""):
    return dict(
        source=f"Schenk/LPI 2014 Cassini ISS global colour map {pia} (IR-G-UV, ~930/568/338 nm); G (568 nm) channel",
        url=PJ.format(p=pia.lower(), P=pia),
        licence=PJ_LIC,
        attribution="NASA/JPL-Caltech/Space Science Institute/Lunar and Planetary Institute (Paul Schenk)",
        kind="visible greyscale (568 nm), albedo preserved, shading partly baked",
        native_m_per_px=native,
        convention_in="0..360 E, left edge 0 E, east to the right (verified by features), planetocentric [src+calc]",
        conversion="G channel; clean_edges (1-3 px dark frame lines replaced); area-average or Lanczos (<=1.3x); "
                   "roll left edge 0 E -> -180; fix_seam cross-fades the 0/360 brightness step (+-96 columns)" + out_note,
    )


B = {
 "titan": dict(file="titan/T_titan.png",
   source="USGS/SSI Titan ISS 938 nm global map PIA19658 (4 km) + USGS Titan ISS globe 65S-45N 450 m average mosaic",
   url=S3 + "mosaic/Titan_ISS_P19658_Mosaic_Global_4km.tif ; " + S3 + "wms_basemaps/Saturn/Titan/Cassini/Titan_ISS_Globe_65Sto45N_450M_AvgMsg_8bit_dd0.tif",
   licence=USGS_PD, attribution="NASA/JPL-Caltech/Space Science Institute; mosaics USGS Astrogeology",
   kind="near-IR surface (Cassini ISS CB3 938 nm window) -- NOT what the eye sees (visible = opaque orange haze)",
   coverage_real=0.99, native_m_per_px="base 4005 [calc: 16177 km / 4040 px]; detail 449 (0.01 deg) [src]",
   convention_in="4 km: 0..360 E left 0 E; 450 m: -180..180 E, top 45.008 N, bottom ~65 S; both east to the right, planetocentric [src label + verified]",
   conversion="base Lanczos-upsampled 2.03x to 8192 (exceeds 2x by 1.5 %); detail area-averaged; detail gain/offset fitted to base "
              "(0.715, 28.1) [calc]; result = base lowpass (1/64 scale) + detail highpass, feathered weight (detail on 74.5 % of area); "
              "detail excluded S of 48 S between 60-180 E (south-polar cloud)",
   meridian_check="Menrva (-87.2 E, 20.1 N), Sinlap, Selk (161 E), Kraken Mare all on the marks; Ontario Lacus mark ~7 deg off centre but inside the lake",
   better_than_current="yes (current is a flat 512x256 orange field)",
   note="Use only for a labelled 'surface (938 nm)' view or under the haze; in visible light Titan's surface is invisible. Base gaps flat-filled on 1.0 % of area."),
 "phobos": dict(file="phobos/T_phobos.png",
   source="USGS Phobos Viking global mosaic 40 ppd, DLR control network", url=S3 + "mosaic/Phobos_Viking_Mosaic_40ppd_DLRcontrol.tif",
   licence=USGS_PD, attribution="NASA/JPL Viking Orbiter; DLR control; USGS Astrogeology",
   kind="visible greyscale, mixed illumination (shading baked)", coverage_real=0.9997,
   native_m_per_px="4.84 grid [calc: 69.6 km / 14400]; real Viking image resolution is tens of m, so the grid is oversampled",
   convention_in="-180..180 E, east to the right, planetocentric [src label]", conversion=CONV_G + "; 14400 -> 8192",
   meridian_check="Stickney (-49 E, 1 N) found at ~-51.7 E, 0.3 N (3 deg, within the crater's 9 km)",
   better_than_current="yes (current 1440x720)", note=""),
 "deimos": dict(file="deimos/T_deimos.png",
   source="P. Stooke Deimos cylindrical map from Viking images (USGS WMS basemap deimoscyl4)", url=S3 + "wms_basemaps/Deimos/deimoscyl4_cog.tif",
   licence="UNCLEAR: distributed by USGS Astrogeology; author P. Stooke; Solarviews calls it public domain but the site carries its own copyright [summary]",
   attribution="Philip J. Stooke (Viking Orbiter data, NASA/JPL); USGS Astrogeology",
   kind="visible greyscale, shading baked (hand-assembled map)", coverage_real=1.0,
   native_m_per_px="10.8 grid [calc: 38.9 km / 3600]; real resolution coarser",
   convention_in="0..360 E, left edge 0 E per the USGS world file [src]; east direction NOT verified",
   conversion="Lanczos upsample 1.14x to 4096 (no no-data value); roll left 0 -> -180",
   meridian_check="UNVERIFIED: only tiny named craters (Voltaire, Swift); cross-correlation with the current map inconclusive; a mirror error is possible",
   better_than_current="partly (larger, but same kind of data; licence unclear)",
   note="coverage 1.0 is 'no no-data pixels' [calc]; how much was hand-filled is unknown [unverified]."),
 "io": dict(file="io/T_io.png", source="USGS Io Galileo SSI + Voyager global mosaic 1 km", url=S3 + "mosaic/Io_GalileoSSI-Voyager_Global_Mosaic_1km.tif",
   licence=USGS_PD, attribution="NASA/JPL/Galileo SSI, Voyager; USGS Astrogeology (Becker et al.)",
   kind="visible greyscale", coverage_real=1.0, native_m_per_px=1000,
   convention_in="-180..180 E, east to the right [src label]", conversion=CONV_G + "; 11445 -> 8192",
   meridian_check="Loki, Pele, Prometheus, Tvashtar on the marks", better_than_current="yes (current 2048 colour)", note=""),
 "europa": dict(file="europa/T_europa.png", source="USGS Europa Voyager + Galileo SSI global mosaic 500 m",
   url=S3 + "mosaic/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif", licence=USGS_PD,
   attribution="NASA/JPL/Galileo SSI, Voyager; USGS Astrogeology", kind="visible greyscale", coverage_real=0.9951,
   native_m_per_px=500, convention_in="0..360 E, left 0 E, east to the right [src label]", conversion=CONV_G + "; 19631 -> 8192",
   meridian_check="Pwyll, Conamara, Callanish on the marks", better_than_current="yes (current 2048)", note="Patchy mosaic: resolution varies 0.5-10+ km by region."),
 "ganymede": dict(file="ganymede/T_ganymede.png", source="USGS Ganymede Voyager + Galileo SSI global mosaic 1 km",
   url=S3 + "mosaic/Ganymede_Voyager_GalileoSSI_global_mosaic_1km.tif", licence=USGS_PD,
   attribution="NASA/JPL/Galileo SSI, Voyager; USGS Astrogeology", kind="visible greyscale", coverage_real=0.996,
   native_m_per_px=1000, convention_in="0..360 E, left 0 E, east to the right [src label]", conversion=CONV_G + "; 16539 -> 8192",
   meridian_check="Tros, Osiris, Galileo Regio on the marks", better_than_current="yes (current 2048)", note=""),
 "callisto": dict(file="callisto/T_callisto.png", source="USGS Callisto Voyager + Galileo SSI global mosaic 1 km",
   url=S3 + "mosaic/Callisto_Voyager_GalileoSSI_global_mosaic_1km.tif", licence=USGS_PD,
   attribution="NASA/JPL/Galileo SSI, Voyager; USGS Astrogeology", kind="visible greyscale", coverage_real=0.9914,
   native_m_per_px=1000, convention_in="0..360 E, left 0 E, east to the right [src label]", conversion=CONV_G + "; 15138 -> 8192",
   meridian_check="Valhalla, Asgard on the marks", better_than_current="yes (current 2048)", note="North-polar gap filled flat."),
 "mimas": dict(file="mimas/T_mimas.png", coverage_real=1.0, **schenk("PIA18437", "mimas", "196 [calc: 1245 km / 6356]", "; Lanczos 1.29x up"),
   meridian_check="Herschel (-111.8 E) on the mark", better_than_current="yes (current 2048)", note="coverage = no no-data pixels; polar caps are the mosaic's own smooth low-res fill [unverified fraction]"),
 "enceladus": dict(file="enceladus/T_enceladus.png", coverage_real=1.0, **schenk("PIA18435", "enceladus", "99 [calc: 1584 km / 15960]"),
   meridian_check="Ali Baba, Samarkand, Baghdad Sulcus on the marks", better_than_current="yes (current 2048)", note="see mimas note"),
 "tethys": dict(file="tethys/T_tethys.png", coverage_real=1.0, **schenk("PIA18439", "tethys", "248 [calc: 3337 km / 13467]"),
   meridian_check="Odysseus, Penelope on the marks", better_than_current="yes (current 2048)", note="see mimas note; leading/trailing albedo dichotomy preserved"),
 "dione": dict(file="dione/T_dione.png", coverage_real=1.0, **schenk("PIA18434", "dione", "250 [calc: 3527 km / 14134]"),
   meridian_check="Creusa, Aeneas on the marks; wispy terrain centred near +90 E (trailing hemisphere, 270 W) as expected", better_than_current="yes (current 2048)", note="see mimas note"),
 "rhea": dict(file="rhea/T_rhea.png", coverage_real=1.0, **schenk("PIA18438", "rhea", "399 [calc: 4799 km / 12015]"),
   meridian_check="Inktomi (-112 E) on the mark", better_than_current="yes (current 2048)", note="one slightly bright column remains at the old seam (minor)"),
 "iapetus": dict(file="iapetus/T_iapetus.png", coverage_real=1.0, **schenk("PIA18436", "iapetus", "393 [calc: 4615 km / 11741]"),
   meridian_check="Cassini Regio dark, centred near -90 E (leading side); Engelier on the mark", better_than_current="yes (current 2048)",
   note="albedo ratio dark/bright ~10x in the real body; the 8-bit stretch may compress it [unverified]"),
 "jupiter": dict(file="jupiter/T_jupiter.png",
   source="Hubble OPAL 2025a (cycle 32, 2025-12-11) F631N/F502N/F467M global maps", url=OPAL + "cycle32/jupiter/",
   licence=OPAL_LIC, attribution="NASA, ESA, A.A. Simon (GSFC), M.H. Wong (UC Berkeley) and the OPAL team",
   kind="calibrated colour (I/F, Minnaert-corrected), approx. visible RGB", coverage_real=0.9828,
   native_m_per_px="~125 km at the equator (10 px/deg) [calc]",
   convention_in="left edge 0 deg W System III, W decreasing to the right (=east to the right); planetographic latitude [src README]",
   conversion="FITS x I/F scale; green interpolated to 550 nm between 502/631; mask eroded 3 deg; lon area-resample, rows "
              "planetographic->planetocentric; roll 0->-180; data feathered over 2 deg into zonal-mean fill (polar caps: "
              "mean of the 3 deg next to the edge); one exposure (99.8th pct of max channel = I/F 0.95 -> 1.0); sRGB",
   meridian_check="Great Red Spot at -22 deg lat, ~36 E (324 W System III) [calc from the README longitude convention; matches the earlier web pipeline]",
   better_than_current="marginal (same OPAL data; ours I/F-calibrated, honest zonal polar fill instead of SSS art poles)",
   note="System III longitude: the GRS drifts ~1-2 deg/month, so the map is valid for its date. 4096 = 1.14x upsampled."),
 "saturn": dict(file="saturn/T_saturn.png",
   source="Hubble OPAL 2026a (cycle 33, 2026-09-14) F631N/F502N/F467M global maps", url=OPAL + "cycle33/saturn/",
   licence=OPAL_LIC, attribution="NASA, ESA, A.A. Simon, M.H. Wong and the OPAL team",
   kind="calibrated colour (I/F), approx. visible RGB", coverage_real=0.8065, native_m_per_px="~210 km at the equator (5 px/deg) [calc]",
   convention_in="as Jupiter (System III W, planetographic) [src README]",
   conversion="as Jupiter; mask eroded 5 deg; north of 66.7 N hidden by rings/limb -> zonal fill; 2048 = 1.14x up",
   meridian_check="no fixed features on Saturn; longitude convention from README [src]",
   better_than_current="yes for truth (real 2026 data) though lower resolution than the SSS 4096 art map",
   note="high latitudes come out lavender: real seasonal haze colour at F467M relative to F631N, possibly exaggerated by the 3-filter approximation [unverified]"),
 "uranus": dict(file="uranus/T_uranus.png",
   source="Hubble OPAL 2026a (cycle 34, 2026-10-19) F657N/F547M/F467M global maps", url=OPAL + "cycle34/uranus/",
   licence=OPAL_LIC, attribution="NASA, ESA, A.A. Simon, M.H. Wong and the OPAL team",
   kind="calibrated colour (I/F), approx. visible RGB", coverage_real=0.4864, native_m_per_px="~700 km (2 px/deg) [calc]",
   convention_in="right edge 0 E, east increasing to the LEFT (mirrored vs. the others), planetographic [src README]",
   conversion="mirror; mask eroded 10 deg; feather 4 deg; colour ratio smoothed over 4 deg (filter-timing fringes), luminance per pixel; 721 -> 1024 (1.42x)",
   meridian_check="no fixed features; convention from README [src]",
   better_than_current="yes (real 2026 data vs SSS art)",
   note="Only the northern hemisphere (to ~3 N) is seen in 2026 (northern summer); the south is a flat zonal fill from the 3 deg next to the equator."),
 "neptune": dict(file="neptune/T_neptune.png",
   source="Hubble OPAL 2026a (cycle 33, 2026-08-31) F657N/F547M/F467M global maps", url=OPAL + "cycle33/neptune/",
   licence=OPAL_LIC, attribution="NASA, ESA, A.A. Simon, M.H. Wong and the OPAL team",
   kind="calibrated colour (I/F), approx. visible RGB", coverage_real=0.8947, native_m_per_px="~690 km (2 px/deg) [calc]",
   convention_in="left edge 0 W, east to the right, planetographic [src README]",
   conversion="mask eroded 10 deg; feather 4 deg; colour ratio smoothed 4 deg; 721 -> 1024 (1.42x)",
   meridian_check="no fixed features; convention from README [src]",
   better_than_current="yes (current SSS map shows the 1989 Great Dark Spot, long gone, and a deep-blue Voyager colour now known to be over-saturated)",
   note="north of ~53 N not visible -> zonal fill. Small bright clouds near 40-50 N keep faint dark halos (filter-timing misregistration)."),
 "pluto": dict(file="pluto/T_pluto.png", source="USGS Pluto New Horizons global mosaic 300 m (Jul 2017)",
   url=S3 + "mosaic/Pluto_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif", licence=USGS_PD,
   attribution="NASA/JHUAPL/SwRI; mosaic USGS Astrogeology / LPI", kind="visible greyscale (LORRI + MVIC)", coverage_real=0.7686,
   native_m_per_px="300 grid; real 0.3-40 km (encounter hemisphere best) [summary]",
   convention_in="0..360 E, left 0 E, east to the right [src label]", conversion=CONV_G + "; unimaged south (S of ~-30) -> flat 109 DN",
   meridian_check="Sputnik Planitia (178.7 E) straddles the +-180 edge as expected; Burney, Tombaugh Regio on the marks",
   better_than_current="yes for honesty (current map invents a blurred south); higher resolution", note="Unseen south is a flat mean (real data never existed)."),
 "charon": dict(file="charon/T_charon.png", source="USGS Charon New Horizons global mosaic 300 m (Jul 2017)",
   url=S3 + "mosaic/Charon_NewHorizons_Global_Mosaic_300m_Jul2017_8bit.tif", licence=USGS_PD,
   attribution="NASA/JHUAPL/SwRI; USGS Astrogeology", kind="visible greyscale", coverage_real=0.74,
   native_m_per_px="300 grid [src]", convention_in="-180..180 E, east to the right [src label]", conversion=CONV_G + "; 12693 -> 8192",
   meridian_check="Mordor Macula (dark north cap, Dorothy) in place; plausible", better_than_current="yes (current 2048, invented south)",
   note="Unseen south flat-filled."),
 "triton": dict(file="triton/T_triton.png", source="USGS Triton Voyager 2 colour mosaic, global fill, 600 m",
   url=S3 + "mosaic/Triton_Voyager2_ClrMosaic_GlobalFill_600m.tif", licence=USGS_PD,
   attribution="NASA/JPL Voyager 2; USGS Astrogeology", kind="visible greyscale (Rec.709 luma of the colour mosaic)", coverage_real=0.6694,
   native_m_per_px="600 grid; real 0.4-10+ km [summary]", convention_in="-180..180 E, east to the right [src label]",
   conversion="luma of RGB; area-average; unimaged (north and the mosaic's own grey fill) -> flat 156 DN",
   meridian_check="Leviathan Patera, Ruach Planitia, Mahilani plausible", better_than_current="yes (current 2048 colour)",
   note="The 'GlobalFill' product's own fill was treated as no-data and replaced by the flat mean."),
 "ceres": dict(file="ceres/T_ceres.png", source="DLR/USGS Ceres Dawn FC global mosaic 59 ppd (Feb 2016, HAMO)",
   url=S3 + "wms_basemaps/asteroid_belt/Ceres/Ceres_Dawn_FC_DLR_global_59ppd_Feb2016.tif", licence=USGS_PD,
   attribution="NASA/JPL-Caltech/UCLA/MPS/DLR/IDA; mosaic DLR (Roatsch et al.)", kind="visible greyscale (clear filter), shading strongly baked",
   coverage_real=0.9599, native_m_per_px="140 [calc: 2953 km / 21093]", convention_in="-180..180 E, east to the right [src]",
   conversion=CONV_G + "; 21093 -> 8192", meridian_check="Occator bright spots, Kerwan, Ahuna Mons on the marks",
   better_than_current="yes (current 4096)", note="Topographic shading dominates over albedo; with the app's shape model, lighting is doubled. No public low-incidence albedo global map found."),
 "vesta": dict(file="vesta/T_vesta.png", source="DLR/USGS Vesta Dawn FC global mosaic (IAU / Claudia Double-Prime coordinates)",
   url=S3 + "wms_basemaps/asteroid_belt/Vesta/Vesta_global.iau.clon180.DLR.tif", licence=USGS_PD,
   attribution="NASA/JPL-Caltech/UCLA/MPS/DLR/IDA; mosaic DLR", kind="visible greyscale (clear filter), shading baked", coverage_real=0.9886,
   native_m_per_px="62 [calc: 1651 km / 26704]", convention_in="0..360 E, left 0 E (clon 180), Claudia Double-Prime [src name + verified]",
   conversion=CONV_G + "; nodata 0 and 1 (polar night); 26704 -> 8192",
   meridian_check="Marcia, Calpurnia on the marks (Claudia Double-Prime, same system as the app's shape: W0 = 285.39)",
   better_than_current="yes (no current map)", note="North-polar night unimaged -> flat fill."),
 "mercury": dict(file="mercury/T_mercury.png",
   source="USGS/ACT MESSENGER MDIS MD3 3-colour basemap 64 ppd (665 m); 749 nm band",
   url=S3 + "mosaic/Mercury_MESSENGER_MDIS_Basemap_MD3Color_Mosaic_Global_64ppd.tif", licence=USGS_PD,
   attribution="NASA/JHUAPL/Carnegie Institution of Washington; USGS Astrogeology", kind="visible/near-IR greyscale albedo (749 nm), photometrically normalised",
   coverage_real=0.9985, native_m_per_px=665, convention_in="-180..180 E, east, planetocentric [src label]",
   conversion=CONV_G + "; band 2 of 3 (749 nm) [summary: band order R,G,B = 996,749,433 nm]; 23040 -> 8192",
   meridian_check="Hun Kal (-20.0 E), Kuiper, Debussy, Hokusai, Nathair Facula, Caloris all on the marks",
   better_than_current="yes for physics (rays and albedo units, little baked shading) at the same 8192 size",
   note="Alternative T_mercury_bdr_shaded.png (16384, 166 m BDR morphology basemap, baked shading) for a labelled detail toggle. DN linearity of the 8-bit stretch not verified."),
 "moon": dict(file="moon/T_moon.png",
   source="NASA SVS CGI Moon Kit (SVS 4720) lroc_color_16bit_srgb_16k.tif: LROC WAC Hapke-normalised 643/566/415 nm colour, poles LOLA",
   url="https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_16bit_srgb_16k.tif",
   licence="NASA SVS: public domain, credit requested [summary]",
   attribution="NASA's Scientific Visualization Studio (Ernie Wright); LROC WAC NASA/GSFC/Arizona State University; LOLA",
   kind="visible greyscale albedo (luminance in linear light), Hapke-normalised (no shading)", coverage_real=1.0,
   native_m_per_px="666 grid at 16k [calc]; WAC data 400 m [summary]",
   convention_in="-180..180 E (centre 0), 16-bit sRGB [summary + verified]",
   conversion="16-bit sRGB -> linear -> Rec.709 luminance -> sRGB 8-bit at 16384; T_moon_color.png = 2x2 linear average, 8192 RGB",
   meridian_check="Mare Crisium (59 E, 16 N), Tycho on the marks",
   better_than_current="yes (16384 vs 8192, albedo without shading)",
   note="Absolute level is relative (SVS exposure); WAC covers 70N-70S (94 % of area [calc]); poles from LOLA 1064 nm albedo."),
 "mars": dict(file="mars/T_mars.png",
   source="USGS Viking MDIM 2.1, NASA Ames recolour (MDIM21_AMES_recolor_dd360_jpeg_cog.tif), overview level 1 read by HTTP range",
   url=S3 + "wms_basemaps/Mars/MDIM21_AMESColor/MDIM21_AMES_recolor_dd360_jpeg_cog.tif", licence=USGS_PD,
   attribution="NASA/JPL Viking; USGS Astrogeology MDIM 2.1; colour NASA Ames", kind="visible greyscale albedo (linear-light luminance of the colour map)",
   coverage_real=1.0, native_m_per_px="232 (MDIM 2.1); used at 463 (overview) [calc]",
   convention_in="0..360 E, left 0 E, planetocentric [src]",
   conversion="linear-light Rec.709 luminance, area-average 46080 -> 16384, roll 0 -> -180; T_mars_color.png = 8192 linear RGB average",
   meridian_check="Olympus Mons, Airy-0 (0 E), Syrtis Major, Hellas on the marks",
   better_than_current="yes (16384, real data; current SSS map is an artistic re-colour)",
   note="Baked seasonal frost in Hellas and seasonal polar-cap extents; JPEG tiles. MDIM 2.1 greyscale rejected (albedo removed)."),
 "venus": dict(file="venus/T_venus_surface_radar.png",
   source="USGS Magellan C3-MDIR global SAR mosaic 2025 m", url=S3 + "mosaic/Venus_Magellan_C3-MDIR_Global_Mosaic_2025m.tif", licence=USGS_PD,
   attribution="NASA/JPL Magellan; USGS Astrogeology", kind="RADAR (12.6 cm backscatter) -- not visible light", coverage_real=0.9714,
   native_m_per_px=2025, convention_in="-180..180 E, east [src label]", conversion=CONV_G + "; 18775 -> 8192",
   meridian_check="Maxwell Montes (3.3 E, 65 N), Alpha Regio, Aphrodite Terra on the marks",
   better_than_current="n/a -- recommendation: render the visible planet with a uniform cloud deck (no texture, measured colour); use this map only as a labelled 'surface (radar)' toggle",
   note="Current SSS 'atmosphere' map shows UV-like markings the eye cannot see."),
}
for k, m in (("ariel", ("ura1", 0.338, "Kachina, Laica plausible", "2.53 km [calc: 3637 km / 1440]")),
             ("umbriel", ("ura2", 0.369, "Wunda (bright ring) on the mark", "2.55 km [calc]")),
             ("titania", ("ura3", 0.318, "Gertrude, Ursula, Messina on the marks", "3.44 km [calc]")),
             ("oberon", ("ura4", 0.341, "Hamlet, Othello on the marks", "3.32 km [calc]")),
             ("miranda", ("ura5", 0.399, "Arden, Elsinore, Inverness on the marks", "1.03 km [calc]"))):
    B[k] = dict(file=f"{k}/T_{k}.png", source=f"JPL Solar System Simulator map {m[0]}vuu2 (USGS Voyager 2 mosaic, T. Becker)",
                url=f"https://maps.jpl.nasa.gov/tmaps/pix/{m[0]}vuu2.tif", licence=JPL_LIC,
                attribution="NASA/JPL-Caltech; Voyager 2 mosaic USGS (Tammy Becker)", kind="visible greyscale",
                coverage_real=m[1], native_m_per_px=m[3] + "; Voyager images 0.25-6 km",
                convention_in="-180..180 E (centre 0), east to the right [verified with features]",
                conversion="Lanczos upsample 1.42x (1440 -> 2048); unimaged north -> flat mean",
                meridian_check=m[2], better_than_current="same data (current maps are this mosaic, coloured); ours greyscale, honest flat fill",
                note="Voyager 2 saw only the southern hemispheres (1986). A new USGS Uranian-satellite mosaic project is in progress [summary]. Ariel: NASA 3D copy missing.")

man = {"convention": "equirectangular, planetocentric latitude, east-positive longitude, left edge -180 E, centre 0, right edge +180, "
                     "top +90 N; 8-bit PNG (L = greyscale, RGB = colour); pixel j covers lat 90-180*j/H .. 90-180*(j+1)/H",
       "trust_tags": "[src] read in source/label, [calc] computed, [summary] search summary / secondary page, [unverified]",
       "extras": {"moon_color": "moon/T_moon_color.png (8192 RGB, same source as moon)",
                  "mars_color": "mars/T_mars_color.png (8192 RGB, Ames recolour)",
                  "mercury_bdr_shaded": "mercury/T_mercury_bdr_shaded.png (16384, MDIS BDR 256 ppd overview, morphology basemap with baked shading; coverage 0.9998)"},
       "bodies": {}}
order = ["titan", "phobos", "deimos", "umbriel", "io", "europa", "ganymede", "callisto", "mimas", "enceladus", "tethys", "dione",
         "rhea", "iapetus", "jupiter", "saturn", "uranus", "neptune", "pluto", "charon", "triton", "ariel", "titania", "oberon",
         "miranda", "ceres", "vesta", "mercury", "moon", "mars", "venus"]
KEYS = ["file", "size", "source", "url", "licence", "attribution", "kind", "coverage_real", "native_m_per_px", "convention_in",
        "conversion", "meridian_check", "better_than_current", "note"]
for b in order:
    e = B[b]
    p = R + e["file"]
    im = Image.open(p)
    e["size"] = [im.size[0], im.size[1]]
    e["bytes"] = os.path.getsize(p)
    e["file"] = "source/maps_dl/" + e["file"]
    man["bodies"][b] = {k: e[k] for k in KEYS} | {"mode": im.mode, "bytes": e["bytes"]}
assert set(order) == set(B)
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(man, f, indent=1, ensure_ascii=False)
print(len(man["bodies"]), "bodies ->", OUT)
