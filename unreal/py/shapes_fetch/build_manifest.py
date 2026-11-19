"""Re-verify every shapes_dl/<id>/shape.obj and write tests/shapes_manifest.json.

usage: python -I build_manifest.py
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import numpy as np  # noqa: E402

import meshtools as mt  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))  # .../unreal
SDL = os.path.join(ROOT, "source", "shapes_dl")

NAIF = "https://naif.jpl.nasa.gov/pub/naif/"
ESA = "https://spiftp.esac.esa.int/data/SPICE/"

# literature volume-equivalent radii (km) used for the comparison column
LIT = {
    "phobos": (11.08, "Willner+2014: V = 5742 +/- 35 km^3 -> R 11.10; IAU mean radius 11.08"),
    "deimos": (6.2, "IAU 2015 mean radius 6.2 km (Thomas)"),
    "eros": (8.42, "Thomas+2002: V = 2503 +/- 25 km^3 -> R 8.42"),
    "bennu": (0.2449, "Barnouin+2019 / Daly+2020: mean radius 244.9 m, V ~ 0.0615 km^3"),
    "apophis": (0.170, "Brozovic+2018: equivalent diameter 0.34 +/- 0.04 km"),
    "67p": (1.65, "Jorda+2016: V = 18.8 +/- 0.3 km^3 -> R 1.65"),
    "vesta": (261.4, "Russell+2012: V = 7.497e7 km^3 -> R 261.5"),
    "pallas": (256.5, "Marsset+2020: D = 513 +/- 6 km"),
    "ceres": (469.7, "Park+2016 / Russell+2016: mean radius 469.7 km"),
}

BODIES = {
    "phobos": dict(
        shape_source="Willner, Shi & Oberst 2014 (PSS 102:51) DLR stereo model v4.1 from Mars Express HRSC; "
                     "NAIF generic DSK phobos_2014_09_22.bds (frame IAU_PHOBOS)",
        shape_url=NAIF + "generic_kernels/dsk/satellites/phobos_2014_09_22.bds",
        pole_ra=317.67071657, pole_dec=52.88627266, pole_ra_rate=-0.10844326, pole_dec_rate=-0.06134706,
        w0=35.18774440, w_dot=1128.84475928, w_ddot=9.536137031212154e-09,
        rotation_source="Archinal et al. 2018 (IAU WGCCRE 2015) as corrected (Archinal+2019 erratum), via NAIF pck00011.tpc "
                        "BODY401; w_ddot = 12.72192797 deg/T^2 / 36525^2",
        notes="Mean model only. Omitted periodic terms (deg; T in Julian centuries): "
              "RA += -1.78428399 sin M1 +0.02212824 sin M2 -0.01028251 sin M3 -0.00475595 sin M4; "
              "Dec += -1.07516537 cos M1 +0.00668626 cos M2 -0.00648740 cos M3 +0.00281576 cos M4; "
              "W += 1.42421769 sin M1 -0.02273783 sin M2 +0.00410711 sin M3 +0.00631964 sin M4 -1.143 sin M5; "
              "M1=190.72646643+15917.10818695T, M2=21.46892470+31834.27934054T, M3=332.86082793+19139.89694742T, "
              "M4=394.93256437+38280.79631835T, M5=189.63271560+41215158.18420050T+12.711923222T^2. "
              "So the pole wobbles up to ~1.8 deg (2.26-yr period, from the orbit-node precession) and W librates "
              "1.42 deg (2.26 yr) plus the 1.14 deg forced libration at the 7.65-h orbital period. "
              "Shape is a different team (DLR) from the rotation model (IAU), but both use the IAU_PHOBOS frame "
              "(long axis at lon ~0 = towards Mars; check: long axis lon 2.2 deg, max-inertia axis 0.6 deg from +Z). "
              "Model origin is the frame origin, not the figure centroid: centroid offset (-0.31,-0.38,+0.12) km, kept as published.",
    ),
    "deimos": dict(
        shape_source="Thomas (Viking Orbiter images), PDS EAR-A-5-DDR-SHAPE-MODELS (Thomas Deimos), as ESA SPICE "
                     "DSK DEIMOS_K005_THO_V02.BDS (2023 version with corrected 180-deg rotation, frame IAU_DEIMOS)",
        shape_url=ESA + "MARS-EXPRESS/kernels/dsk/DEIMOS_K005_THO_V02.BDS",
        pole_ra=316.65705808, pole_dec=53.50992033, pole_ra_rate=-0.10518014, pole_dec_rate=-0.05979094,
        w0=79.39932954, w_dot=285.16188899, w_ddot=0.0,
        rotation_source="Archinal et al. 2018 (IAU WGCCRE 2015, corrected), via NAIF pck00011.tpc BODY402",
        notes="Only 5,040 triangles: no higher-resolution global Deimos model is reachable here (any newer SPC "
              "models would be on PDS SBN, which is behind a Cloudflare wall); do not subdivide expecting detail. Omitted periodic terms: "
              "RA += 3.09217726 sin M6 +0.22980637 sin M7 +0.06418655 sin M8 +0.02533537 sin M9 +0.00778695 sin M10; "
              "Dec += 1.83936004 cos M6 +0.14325320 cos M7 +0.01911409 cos M8 -0.01482590 cos M9 +0.00192430 cos M10; "
              "W += -2.73954829 sin M6 -0.39968606 sin M7 -0.06563259 sin M8 -0.02912940 sin M9 +0.01699160 sin M10; "
              "M6=121.46893664+660.22803474T, M7=231.05028581+660.99123540T, M8=251.37314025+1320.50145245T, "
              "M9=217.98635955+38279.96125550T, M10=196.19729402+19139.83628608T. Pole offset up to ~3.6 deg and W up to "
              "~2.7 deg on a ~54.5-yr cycle (Deimos node precession), so for a given decade it is nearly a constant tilt. "
              "Long axis lon 175 deg (i.e. along the Mars-facing X axis).",
    ),
    "eros": dict(
        shape_source="Gaskell, NEAR MSI/NLR ICQ shape model Q=64 (NEAR-A-MSI-5-EROSSHAPE-V1.0), NAIF generic DSK "
                     "near-a-msi-5-erosshape-v1_0_64q.bds (frame IAU_EROS)",
        shape_url=NAIF + "generic_kernels/dsk/asteroids/eros/near-a-msi-5-erosshape-v1_0_64q.bds",
        pole_ra=11.35, pole_dec=17.22, pole_ra_rate=0.0, pole_dec_rate=0.0,
        w0=326.07, w_dot=1639.38864745, w_ddot=0.0,
        rotation_source="Archinal et al. 2018 (IAU 2015, unchanged since Thomas et al. 2002 / Miller et al. 2002), NAIF pck00011.tpc BODY2000433",
        notes="Same IAU_EROS frame for shape and rotation (NEAR team). Q=64 is the 49k-plate level of the NEAR ICQ set "
              "(next level Q=128 = 196k plates is only on PDS SBN). Max-inertia axis 0.02 deg from +Z; P = 5.270 h.",
    ),
    "bennu": dict(
        shape_source="OSIRIS-REx Altimetry WG global OLA-based model v021 (Barnouin/Daly; Daly et al. 2020 Sci. Adv. 6), "
                     "3.25-m GSD, DSK bennu_g_03250mm_alt_obj_0000n00000_v021.bds (frame IAU_BENNU)",
        shape_url=NAIF + "pds/pds4/orex/orex_spice/spice_kernels/dsk/bennu_g_03250mm_alt_obj_0000n00000_v021.bds",
        pole_ra=85.45864, pole_dec=-60.36468, pole_ra_rate=0.0, pole_dec_rate=0.0,
        w0=150.48977, w_dot=2011.143058731885, w_ddot=2.0e-06,
        rotation_source="OSIRIS-REx project PCK bennu_v17.tpc (FDS/nav solution, 2021; Nolan, Leonard, Geeraert); YORP after "
                        "Nolan et al. 2019 / Hergenrother et al. 2019",
        notes="w_ddot = 2.0e-6 deg/day^2 is the PCK W2 term = half the YORP spin-up d(omega)/dt = 4.0e-6 deg/day^2 "
              "(PCK uncertainty 0.2e-6; Hergenrother+2019 measured 3.63e-6 +/- 0.52e-6). P = 4.2960 h at J2000. Pole is the right-hand-rule (IAU "
              "positive) pole; Bennu is retrograde, so it points south of the ecliptic. Shape and rotation are both OSIRIS-REx "
              "products in IAU_BENNU (prime meridian through the boulder/crater feature of Barnouin+2019). Phase residuals "
              "~0.02 deg. Max-inertia axis 0.7 deg from +Z.",
    ),
    "apophis": dict(
        shape_source="Brozovic et al. 2018 (Icarus 300:115) Goldstone/Arecibo radar model v233s7 (2000 vertices / 3996 facets), "
                     "OSIRIS-APEX DSK apophis_g_25000mm_rad_obj_0000n00000_v001.bds (frame APOPHIS_CK)",
        shape_url=NAIF + "ORX/kernels/dsk/apophis_g_25000mm_rad_obj_0000n00000_v001.bds",
        pole_ra=118.786, pole_dec=-79.408, pole_ra_rate=0.0, pole_dec_rate=0.0,
        w0=186.74, w_dot=284.627, w_ddot=0.0,
        rotation_source="Best uniform-rotation fit (this work) to the OSIRIS-APEX NPA attitude CK "
                        "apophis_npa_220101_330101_cuni_A_v1.bc, which propagates Pravec et al. 2014 (SAM, P_phi 27.38 h, "
                        "P_psi 263 h, L at ecl. lambda 250, beta -75) until the 2029-04-13 Earth flyby, then Durech/Vokrouhlicky "
                        "post-flyby case A",
        notes="Apophis tumbles (short-axis mode). Manifest values: pole = angular-momentum vector L (J2000 RA 118.79, "
              "Dec -79.41), W = fitted mean rotation of the long (+X) axis about L, rate = phi_dot + psi_dot = 284.627 deg/day "
              "(P1 = 30.36 h); fit 2022-01-01 .. 2029-04-13. The body +Z (short axis) actually nutates 11-54 deg around L, "
              "so this simple model is off by a median 41 deg (max 54 deg) in attitude; only the mean spin is right. "
              "For true tumbling use source/shapes_dl/apophis/attitude_2022_2033_pravec_then_cuniA_1h.csv (hourly "
              "quaternions J2000->APOPHIS_CK, 2022-2033, sampled from the CK). After the 2029-04-13 21:45 UTC flyby the CK "
              "switches to a predicted spin (L RA 67.51, Dec -66.32; mean W rate ~302.2 deg/day): that part is a "
              "prediction, not an observation. A newer pre-flyby solution exists (DAMIT tumbler 6, Broz et al. 2026 / "
              "Durech et al. 2026: L at lambda 246.8, beta -87.2, P_phi 27.3743 h, P_psi 262.168 h, convex shape D=0.417 km) "
              "but it is not in SPICE form. Only 3,996 triangles: the radar model is the only published non-convex shape.",
    ),
    "67p": dict(
        shape_source="OSIRIS SPC SHAP5 199k-plate model (Jorda et al. 2016 Icarus 277:257; Gaskell, Jorda, Capanna, Hviid, "
                     "Gutierrez), RO-C-MULTI-5-67P-SHAPE-V2.0:CG_SPC_SHAP5_199K_CART, as ESA SPICE DSK "
                     "ROS_CG_K199_OSPCLPS_N_V1.BDS (frame 67P/C-G_CK = Cheops frame)",
        shape_url=ESA + "ROSETTA/kernels/dsk/ROS_CG_K199_OSPCLPS_N_V1.BDS",
        pole_ra=69.54, pole_dec=64.11, pole_ra_rate=0.0, pole_dec_rate=0.0,
        w0=114.69, w_dot=696.543884683, w_ddot=0.0,
        rotation_source="Archinal et al. 2018 (IAU 2015) = Scholten et al. 2015 'Cheops' frame definition (Rosetta PCK "
                        "ROS_CG_ROT_1408_1409_V10.TPC), valid Aug-Sep 2014",
        notes="Cheops frame in both shape and rotation (prime meridian through boulder Cheops). P = 12.4043 h is the "
              "Aug-Sep 2014 value; outgassing torques shortened it to ~12.06 h after the Aug 2015 perihelion and it changes "
              "again each perihelion, so W drifts off for other epochs (use as an illustrative spin). The IAU/Rosetta "
              "model also has a small nutation (RA 0.32, Dec 0.14, W -0.288 deg; angle 372.52 - 1228878.5 T). Two zero-volume "
              "duplicate-facet fins in SHAP5 were removed (4 facets). Max-inertia axis 3.4 deg from +Z. Later SHAP7/SHAP8 "
              "models exist only on PDS SBN / PSA (not reachable here).",
    ),
    "vesta": dict(
        shape_source="Dawn gravity team SPC model (Park et al. 2025 Nat. Astron.; DSK dawn_vesta_grv_icq0128_v1.bds, ICQ Q=128, "
                     "frame IAU_VESTA in the Claudia Double-Prime system)",
        shape_url=NAIF + "DAWN/kernels/dsk/dawn_vesta_grv_icq0128_v1.bds",
        pole_ra=309.06109533038847, pole_dec=42.23238610238792, pole_ra_rate=-0.2252128522309539,
        pole_dec_rate=-0.0521838177833105, w0=284.643097580454, w_dot=1617.333129223909, w_ddot=5.2334553e-12,
        rotation_source="Dawn gravity team PCK dawn_vesta_grv221108_v1.tpc (Park et al. 2025), stated to be the rotation used "
                        "to build this DSK; Claudia Double-Prime meridian as adopted by the IAU",
        notes="Same team for shape and rotation. Omitted: T^2 pole terms (3.0e-4, 1.1e-4 deg/cy^2) and periodic terms "
              "< 0.0007 deg. IAU 2015 (pck00011) values: pole 309.031, 42.235, W = 285.39 + 1617.3329428 d - same "
              "Claudia Double-Prime system: attitude agrees to 0.05 deg at the 2011 Dawn epoch, 1.06 deg apart by 2026-11 (0.07 deg/yr). NOT the Dawn "
              "operations 'Dawn-Claudia' system (W0 = 75.39, 210 deg off). Max-inertia axis 0.5 deg from +Z.",
    ),
    "pallas": dict(
        shape_source="Marsset et al. 2020 (Nat. Astron. 4:569) ADAM model from VLT/SPHERE AO images + light curves, "
                     "DAMIT model 4395 shape.txt (3200 facets)",
        shape_url="https://damit.cuni.cz/projects/damit/stored_files/open/51211/shape.txt",
        pole_ra=44.1136, pole_dec=1.1250, pole_ra_rate=0.0, pole_dec_rate=0.0,
        w0=41.608, w_dot=1105.818241, w_ddot=0.0,
        rotation_source="Marsset et al. 2020 spin (DAMIT model 4395: ecliptic lambda 42, beta -15, P 7.81322 h, t0 JD "
                        "2433827.77154, phi0 0) converted to IAU form here; W rate from the authors' IAUspin file "
                        "(1105.818241 deg/day, 'RA 44 Dec 1 W0 41.7')",
        notes="Frame is the DAMIT model frame (z = spin axis, x = phi0 meridian); the conversion was checked against "
              "the other two DAMIT Pallas models, whose IAUspin files it reproduces to 0.05 deg. W0 41.608 vs the "
              "authors' 41.7 differs only through the rounded pole. The IAU 2015 Pallas model "
              "(RA 33, Dec -3, W = 38 + 1105.8036 d; Carry et al. 2010) uses a different, unrelated prime meridian - do not "
              "mix it with this shape. Only 3,200 facets (the published DAMIT resolution). Max-inertia axis 6 deg from "
              "+Z (light-curve/AO model, not a mission shape). Pallas's obliquity is ~84 deg.",
    ),
    "ceres": dict(
        shape_source="Dawn gravity team SPC model (Park et al. 2019 Icarus 319:812 'High-resolution shape model of Ceres "
                     "from stereophotoclinometry using Dawn Imaging Data'), DSK dawn_ceres_grv_icq0128_v2.bds (ICQ Q=128, frame IAU_CERES)",
        shape_url=NAIF + "DAWN/kernels/dsk/dawn_ceres_grv_icq0128_v2.bds",
        pole_ra=291.4276255014905, pole_dec=66.7603339758718, pole_ra_rate=0.0, pole_dec_rate=0.0,
        w0=170.3090838323758, w_dot=952.1532635208473, w_ddot=0.0,
        rotation_source="Dawn gravity team PCK dawn_ceres_grv171219_v1.tpc (Park et al.; Konopliv et al. 2018 Icarus 299:411), "
                        "stated to be the rotation used to build this DSK",
        notes="Same team for shape and rotation. IAU 2015 (pck00011): 291.418, 66.764, W = 170.65 + 952.1532 d (same "
              "Kait-crater meridian, differs by ~0.3 deg). Max-inertia axis 0.8 deg from +Z.",
    ),
    "halley": dict(
        shape_source=None, shape_url=None,
        pole_ra=None, pole_dec=None, pole_ra_rate=None, pole_dec_rate=None, w0=None, w_dot=None, w_ddot=None,
        rotation_source="none: no IAU/WGCCRE model",
        notes="Shape: the only published global model (Stooke, from Vega 1/2 + Giotto images; PDS "
              "EAR-A-5-DDR-STOOKE-SHAPE-MODELS-V2.0, file 1682q1halley.tab, ICQ) is only on sbnarchive.psi.edu, "
              "which answers this machine with a Cloudflare challenge (HTTP 403); pdssbn/pds-smallbodies.astro.umd.edu "
              "also 403, web.archive.org unreachable. No other mirror found (not in NAIF, ESA SPICE GIOTTO, NASA 3D "
              "Resources). Nucleus ~16 x 8 x 8 km. Rotation: non-principal-axis; Belton et al. 1991 long-axis precession "
              "3.69 d about L with roll ~7.1 d (7.4-d repeat), competing 2.2-d solutions (Smith et al. 1987); no pole/W "
              "usable for a simple model.",
    ),
    "encke": dict(
        shape_source=None, shape_url=None,
        pole_ra=None, pole_dec=None, pole_ra_rate=None, pole_dec_rate=None, w0=None, w_dot=None, w_ddot=None,
        rotation_source="none",
        notes="No spacecraft visit, no shape model. Light-curve/radar studies give a nucleus radius ~2.4 km and a "
              "rotation period of ~11 h (possibly non-principal-axis); no agreed pole.",
    ),
    "halebopp": dict(
        shape_source=None, shape_url=None,
        pole_ra=None, pole_dec=None, pole_ra_rate=None, pole_dec_rate=None, w0=None, w_dot=None, w_ddot=None,
        rotation_source="none",
        notes="No shape model. Rotation period ~11.3-11.4 h from coma-jet/shell morphology (1997); several published "
              "pole solutions disagree. Nothing adoptable for a physically checked model.",
    ),
    "ponsbrooks": dict(
        shape_source=None, shape_url=None,
        pole_ra=None, pole_dec=None, pole_ra_rate=None, pole_dec_rate=None, w0=None, w_dot=None, w_ddot=None,
        rotation_source="none",
        notes="12P/Pons-Brooks: no shape and no accepted rotation state (2023-24 outburst coma hides the nucleus).",
    ),
    "neowise": dict(
        shape_source=None, shape_url=None,
        pole_ra=None, pole_dec=None, pole_ra_rate=None, pole_dec_rate=None, w0=None, w_dot=None, w_ddot=None,
        rotation_source="none",
        notes="C/2020 F3 (NEOWISE): no shape; only coma-morphology rotation-period estimates (several hours), no pole.",
    ),
}

KEYS = ["obj", "triangles", "mean_radius_km", "shape_source", "shape_url", "pole_ra", "pole_dec", "pole_ra_rate",
        "pole_dec_rate", "w0", "w_dot", "w_ddot", "rotation_source", "notes"]


def main():
    out = {}
    checks = {}
    for bid, b in BODIES.items():
        p = os.path.join(SDL, bid, "shape.obj")
        e = {"obj": None, "triangles": None, "mean_radius_km": None}
        if b.get("shape_url") and os.path.exists(p):
            v, f = mt.read_obj(p)
            r = mt.report(v, f)
            nE = len(np.unique(np.sort(np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]), axis=1), axis=0))
            r["euler_characteristic"] = int(len(v) - nE + len(f))
            vol, cen, _ = mt.mass_props(v, f)
            r["signed_volume_positive"] = bool(vol > 0)
            lit = LIT.get(bid)
            if lit:
                r["lit_radius_km"] = lit[0]
                r["radius_diff_pct"] = 100 * (r["r_vol_eq_km"] - lit[0]) / lit[0]
                r["lit_note"] = lit[1]
            checks[bid] = r
            e = {"obj": "source/shapes_dl/%s/shape.obj" % bid, "triangles": int(len(f)),
                 "mean_radius_km": round(r["r_vol_eq_km"], 6)}
        for k in KEYS[3:]:
            e[k] = b.get(k)
        out[bid] = {k: e[k] for k in KEYS}
    with open(os.path.join(ROOT, "tests", "shapes_manifest.json"), "w", newline="\n") as fh:
        json.dump({"bodies": out}, fh, indent=1)
    with open(os.path.join(SDL, "_checks.json"), "w", newline="\n") as fh:
        json.dump(checks, fh, indent=1)
    for bid, r in checks.items():
        print("%-8s tri %7d  R %.4f km (lit %.4f, %+5.2f%%)  centroid |%.4f| km  bbox [%s]..[%s]  V>0 %s  open %d nonman %d bad %d  chi %d  out %.3f  Imax-Z %.2f deg" % (
            bid, r["n_triangles"], r["r_vol_eq_km"], r.get("lit_radius_km", float("nan")), r.get("radius_diff_pct", float("nan")),
            float(np.linalg.norm(r["centroid_km"])), ",".join("%.3f" % x for x in r["bbox_min_km"]),
            ",".join("%.3f" % x for x in r["bbox_max_km"]), r["signed_volume_positive"], r["boundary_edges"],
            r["nonmanifold_edges"], r["inconsistent_edges"], r["euler_characteristic"], r["outward_area_fraction"],
            r["max_moment_axis_angle_to_Z_deg"]))


if __name__ == "__main__":
    main()
