"""Emission nebulae: calibrated H-alpha survey (large scales, absolute) + Pan-STARRS detail (small scales) + an
emission-line colour model.

python -I nebula.py <id> [...]

1. H-alpha base: SHASSA continuum-corrected H-alpha (Gaustad et al. 2001; decirayleigh, 0.8' pixels, dec < +15) or the
   Finkbeiner (2003) full-sky composite (rayleigh, 6' FWHM; VTSS + SHASSA, WHAM zero point), from NASA SkyView on the
   output TAN grid. A plane fitted to the field border (the diffuse Galactic H-alpha around the object) is subtracted.
   Survey-saturated pixels (SHASSA, bright cores) are flagged.
2. Detail (optional): Pan-STARRS1 g, r, i (Legacy Surveys viewer, nanomaggies) on the same grid, Gaia stars masked and
   filled. Per pixel the three-component model of colour.emission_matrix (flat-f_nu continuum, H-alpha line family,
   H-beta/[O III] family; intra-family ratios from the literature) gives the H-alpha-family flux (-> rayleigh), and
   the blue-family and continuum fluxes. The PS1 H-alpha map's high-pass part (minus a Gaussian of the survey's
   beam) is added to the survey map ("feathering": large scales from the calibrated survey, which PS1's sky
   subtraction destroys; small scales from PS1).
3. Colour: the blue-family / red-family and continuum / red-family ratios are measured from PS1 smoothed over
   sigma = 4 px where PS1 has signal, else the object's global ratio (PS1 flux-weighted, or the literature value when
   there is no PS1). The line + continuum spectrum of each pixel is integrated with the CIE 1931 functions -> linear
   sRGB, gamut-mapped toward white at constant luminance.
4. Absolute light: H-alpha (R) x pixel solid angle -> W m^-2; with the spectrum model -> V (Bessell, Vega) and
   photopic illuminance (lux). vmag_total is this synthetic V.
"""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D
import colour as C
import process as P

R_HA_W = 2.41e-10 * 1.0      # 1 rayleigh at H-alpha = 1e6/(4 pi) photons cm^-2 s^-1 sr^-1 = 2.41e-10 W m^-2 sr^-1

# ra, dec (deg), field (deg, w x h), size_arcmin [a, b], pa, survey, detail layer, ratios, references
NEB = {
    "m42": dict(name="Orion Nebula (M42, with M43)", type="emission", center=[83.82, -5.39], fov=[1.3, 1.5],
                size=[85, 60], pa=0, survey="SHASSA-CC", detail="ps1", sh2="S 281",
                ratios={"NII6583": 0.22, "SII": 0.06, "OIII5007": 3.3, "OI6300": 0.01, "HeI5876": 0.04},
                lit={"ebv": 0.1, "Ha_Hb_obs": 4.0, "cont_frac_V": 0.15}),
    "m8": dict(name="Lagoon Nebula (M8)", type="emission", center=[270.92, -24.38], fov=[1.9, 1.3], size=[90, 40],
               pa=90, survey="SHASSA-CC", detail="ps1", sh2="S 25",
               ratios={"NII6583": 0.35, "SII": 0.15, "OIII5007": 1.0, "OI6300": 0.02},
               lit={"ebv": 0.35, "Ha_Hb_obs": 4.6, "cont_frac_V": 0.1}),
    "m20": dict(name="Trifid Nebula (M20)", type="emission", center=[270.60, -23.02], fov=[0.75, 0.75], size=[28, 28],
                pa=0, survey="SHASSA-CC", detail="ps1", sh2="S 30",
                ratios={"NII6583": 0.3, "SII": 0.15, "OIII5007": 0.5, "OI6300": 0.02},
                lit={"ebv": 0.3, "Ha_Hb_obs": 4.2, "cont_frac_V": 0.3}),
    "m16": dict(name="Eagle Nebula (M16)", type="emission", center=[274.70, -13.80], fov=[1.2, 1.2], size=[35, 28],
                pa=0, survey="SHASSA-CC", detail="ps1", sh2="S 49",
                ratios={"NII6583": 0.35, "SII": 0.2, "OIII5007": 1.0, "OI6300": 0.02},
                lit={"ebv": 0.75, "Ha_Hb_obs": 6.5, "cont_frac_V": 0.1}),
    "m17": dict(name="Omega Nebula (M17)", type="emission", center=[275.20, -16.17], fov=[0.9, 0.9], size=[40, 30],
                pa=0, survey="SHASSA-CC", detail="ps1", sh2="S 45",
                ratios={"NII6583": 0.15, "SII": 0.05, "OIII5007": 2.5, "OI6300": 0.01},
                lit={"ebv": 1.2, "Ha_Hb_obs": 10.0, "cont_frac_V": 0.05}),
    "ngc2237": dict(name="Rosette Nebula (NGC 2237-9, 2246)", type="emission", center=[97.98, 4.95], fov=[2.0, 2.0],
                    size=[80, 80], pa=0, survey="SHASSA-CC", detail="ps1", sh2="S 275",
                    ratios={"NII6583": 0.3, "SII": 0.2, "OIII5007": 1.5, "OI6300": 0.02},
                    lit={"ebv": 0.47, "Ha_Hb_obs": 5.0, "cont_frac_V": 0.05}),
    "ngc7000": dict(name="North America and Pelican Nebulae (NGC 7000, IC 5070)", type="emission",
                    center=[313.2, 44.2], fov=[3.4, 3.4], size=[120, 100], pa=0, survey="H-Alpha Comp",
                    detail="ps1", sh2="S 117",
                    ratios={"NII6583": 0.35, "SII": 0.25, "OIII5007": 0.7, "OI6300": 0.03},
                    lit={"ebv": 1.0, "Ha_Hb_obs": 8.0, "cont_frac_V": 0.05}),
    "ngc1499": dict(name="California Nebula (NGC 1499)", type="emission", center=[60.2, 36.4], fov=[3.2, 2.0],
                    size=[145, 40], pa=120, survey="H-Alpha Comp", detail="ps1", sh2="S 220",
                    ratios={"NII6583": 0.4, "SII": 0.3, "OIII5007": 0.3, "OI6300": 0.03},
                    lit={"ebv": 0.4, "Ha_Hb_obs": 4.5, "cont_frac_V": 0.03}),
    "ic1805": dict(name="Heart Nebula (IC 1805)", type="emission", center=[38.2, 61.45], fov=[2.0, 2.0],
                   size=[60, 60], pa=0, survey="H-Alpha Comp", detail="ps1", sh2="S 190",
                   ratios={"NII6583": 0.3, "SII": 0.25, "OIII5007": 1.5, "OI6300": 0.03},
                   lit={"ebv": 0.8, "Ha_Hb_obs": 6.0, "cont_frac_V": 0.03}),
    "ic1848": dict(name="Soul Nebula (IC 1848)", type="emission", center=[43.0, 60.43], fov=[2.0, 1.6],
                   size=[60, 40], pa=90, survey="H-Alpha Comp", detail="ps1", sh2="S 199",
                   ratios={"NII6583": 0.3, "SII": 0.25, "OIII5007": 1.5, "OI6300": 0.03},
                   lit={"ebv": 0.8, "Ha_Hb_obs": 6.0, "cont_frac_V": 0.03}),
    "ic1396": dict(name="IC 1396 (Elephant's Trunk)", type="emission", center=[324.7, 57.5], fov=[3.4, 3.4],
                   size=[170, 140], pa=0, survey="H-Alpha Comp", detail="ps1", sh2="S 131",
                   ratios={"NII6583": 0.3, "SII": 0.2, "OIII5007": 1.0, "OI6300": 0.03},
                   lit={"ebv": 0.5, "Ha_Hb_obs": 4.8, "cont_frac_V": 0.03}),
    "veil": dict(name="Veil Nebula / Cygnus Loop (NGC 6960, 6992, 6995)", type="snr", center=[312.75, 30.67],
                 fov=[3.6, 3.8], size=[180, 160], pa=0, survey="H-Alpha Comp", detail="ps1", sh2="S 103",
                 ratios={"NII6583": 0.9, "SII": 0.9, "OIII5007": 6.0, "OI6300": 0.2, "HeII4686": 0.1},
                 lit={"ebv": 0.08, "Ha_Hb_obs": 3.3, "cont_frac_V": 0.0}),
    "horsehead": dict(name="Horsehead, IC 434, Flame (NGC 2024), NGC 2023", type="emission",
                      center=[85.30, -2.15], fov=[1.4, 1.4], size=[60, 30], pa=0, survey="SHASSA-CC", detail="ps1",
                      sh2="S 277", ratios={"NII6583": 0.3, "SII": 0.15, "OIII5007": 0.4, "OI6300": 0.02},
                      lit={"ebv": 0.3, "Ha_Hb_obs": 4.5, "cont_frac_V": 0.15}),
    "ngc3372": dict(name="Carina Nebula (NGC 3372)", type="emission", center=[161.1, -59.75], fov=[2.6, 2.6],
                    size=[120, 120], pa=0, survey="SHASSA-CC", detail=None,
                    ratios={"NII6583": 0.2, "SII": 0.1, "OIII5007": 3.5, "OI6300": 0.01},
                    lit={"ebv": 0.5, "Ha_Hb_obs": 5.0, "cont_frac_V": 0.1}),
    "ngc2070": dict(name="Tarantula Nebula (30 Doradus, NGC 2070), in the LMC", type="emission",
                    center=[84.676, -69.101], fov=[1.2, 1.2], size=[40, 25], pa=0, survey="SHASSA-CC", detail=None,
                    ratios={"NII6583": 0.05, "SII": 0.08, "OIII5007": 4.5, "OI6300": 0.01, "HeII4686": 0.01},
                    lit={"ebv": 0.3, "Ha_Hb_obs": 3.6, "cont_frac_V": 0.15}),
}

SURVEY = {"SHASSA-CC": dict(unit_to_R=0.1, fwhm_arcmin=1.5, native_arcsec=47.64, ref="Gaustad et al. 2001, PASP 113, 1326",
                            licence="SHASSA: public, acknowledgement requested (Las Cumbres Observatory)", sat_dR=90000),
          "H-Alpha Comp": dict(unit_to_R=1.0, fwhm_arcmin=6.0, native_arcsec=150.0, ref="Finkbeiner 2003, ApJS 146, 407",
                               licence="public domain (SkyView)", sat_dR=None)}


def run(oid, long_px=1024):
    cfg = dict(NEB[oid]); cfg["id"] = oid
    odir = os.path.join(D.DL, oid); os.makedirs(odir, exist_ok=True)
    fw, fh = cfg["fov"]
    npx = [long_px, int(round(long_px * fh / fw))] if fw >= fh else [int(round(long_px * fw / fh)), long_px]
    if oid in ("ngc3372",):
        npx = [2048, 2048]
    nx, ny = npx
    ps = fw * 3600 / nx
    ra0, dec0 = cfg["center"]
    sv = SURVEY[cfg["survey"]]
    info = {"survey": cfg["survey"], "pixscale_arcsec": ps, "npx": npx}
    # ---- H-alpha survey on the output grid
    sp = os.path.join(odir, f"raw_{cfg['survey'].replace(' ', '_')}.fits")
    D.skyview(sp, cfg["survey"], ra0, dec0, fw, fh, nx, ny)
    hs, ha = D.load_cube(sp)
    # SkyView's Clip sampler conserves flux per pixel: surface brightness = value x (native / output pixel area)
    ha_native = ha[0].copy()
    ha = ha[0] * sv["unit_to_R"] * (sv["native_arcsec"] / ps) ** 2
    w = D.Tan(hs)
    if abs(w.scale_deg * 3600 - ps) > 0.01 * ps:
        raise RuntimeError("grid mismatch")
    sat = np.zeros_like(ha, bool)
    if sv["sat_dR"]:
        sat = ha * 10 > sv["sat_dR"]      # dR
    info["survey_saturated_px"] = int(sat.sum())
    yy, xx = np.mgrid[0:ny, 0:nx]
    a, b = cfg["size"]
    prot, _ = P.ellipse_mask((ny, nx), w, ra0, dec0, a, b, cfg["pa"], 1.15)
    border = (np.minimum(np.minimum(xx, nx - 1 - xx), np.minimum(yy, ny - 1 - yy)) < 0.1 * min(nx, ny)) & ~prot
    # stars in the continuum-corrected map leave residuals: mask Gaia stars G < 11 and fill
    stars = D.gaia_field(os.path.join(odir, "gaia_bright.json"), ra0, dec0, 0.5 * math.hypot(fw, fh) * 1.02, 11.0)
    smask = np.zeros((ny, nx), bool)
    for s in stars:
        x, y = w.world2pix(np.array([s["ra"]]), np.array([s["dec"]]))
        r = max(1630.0 * 1.396 ** (-s["g"]) * 0.5, sv["fwhm_arcmin"] * 60 * 0.8) / ps
        sub = (xx - x[0]) ** 2 + (yy - y[0]) ** 2 <= r * r
        smask |= sub
    smask &= ~sat
    ha_bg = P.fit_background(D.small_median(ha, 2), border & ~smask, 2 if fw > 2 else 1)
    ha_s = P.fill_masked(ha - ha_bg, smask)
    info["survey_star_px_frac"] = float(smask.mean())
    # ---- PS1 detail
    ratios = cfg["ratios"]
    lit = cfg["lit"]
    Mem, comps, A, outc = C.emission_matrix("ps1", list("gri"), ratios, "flatnu", lit.get("ebv", 0.0))
    floor_br = 0.5 / lit["Ha_Hb_obs"]      # physical floor for the H-beta-family / H-alpha-family amplitude
    Ainv = np.linalg.pinv(A)
    # component spectra (per unit amplitude): cont, red (H-alpha = 1 W m^-2), blue (H-beta = 1 W m^-2)
    red_ha_frac = 1.0     # red family normalised to H-alpha = 1
    detail_used = False
    blue_over_red = cont_over_red = None
    if cfg.get("detail"):
        L = cfg["detail"]
        dp = os.path.join(odir, f"raw_{L}.fits")
        try:
            D.legacy_cutout(dp, L, ra0, dec0, ps, nx, ny)
            hd, cube = D.load_cube(dp)
            bands = hd.get("BANDS", "").strip()
            idx = [bands.index(c) for c in "gri"]
            cube = cube[idx] * (ps / P.NATIVE[L]) ** 2
            valid = np.all(cube != 0, axis=0)
            info["detail_coverage"] = float(valid.mean())
            if valid.mean() > 0.9:
                detail_used = True
        except Exception as e:  # noqa: BLE001
            info["detail_error"] = repr(e)[:200]
    if detail_used:
        gst = D.gaia_field(os.path.join(odir, "gaia.json"), ra0, dec0, 0.5 * math.hypot(fw, fh) * 1.02,
                           15.0 if fw < 1.6 else 13.5)
        dm = np.zeros((ny, nx), bool)
        for s in gst:
            G = s["g"] if s["g"] is not None else 18
            x, y = w.world2pix(np.array([s["ra"]]), np.array([s["dec"]]))
            r = max(1630.0 * 1.396 ** (-G), 2.0, 1.6 * ps) / ps
            x0, x1 = int(max(0, x[0] - r - 1)), int(min(nx, x[0] + r + 2)); y0, y1 = int(max(0, y[0] - r - 1)), int(min(ny, y[0] + r + 2))
            if x1 > x0 and y1 > y0:
                dm[y0:y1, x0:x1] |= (xx[y0:y1, x0:x1] - x[0]) ** 2 + (yy[y0:y1, x0:x1] - y[0]) ** 2 <= r * r
        lum = cube.sum(0)
        dm |= P.residual_mask(lum, np.zeros_like(dm), 6.0)
        dm |= ~valid
        clean = np.empty_like(cube)
        for k in range(3):
            clean[k] = P.fill_masked(cube[k] - P.fit_background(D.small_median(cube[k], 2), border & ~dm, 1), dm)
        info["detail_star_px_frac"] = float(dm.mean())
        amp = np.tensordot(Ainv, clean, axes=1)            # 3 x ny x nx: cont, red (W m^-2 Ha), blue (W m^-2 Hb)
        pix_sr = (ps / 206264.806) ** 2
        red_R = amp[1] / pix_sr / R_HA_W                  # H-alpha surface brightness, rayleigh
        sig = 3.0 * sv["fwhm_arcmin"] * 60 / ps / 2.3548 / 3.0
        sig = sv["fwhm_arcmin"] * 60 / ps / 2.3548
        hp = red_R - D.blur(red_R, sig)
        hp[dm] = 0
        hp[D.dilate(sat, 3)] = 0
        # PS1-derived ratios (sigma 4 px) where the red line is well detected
        rs = D.blur(amp[1], 4.0); bs = D.blur(amp[2], 4.0); cs = D.blur(amp[0], 4.0)
        nred = D.mad_sigma(rs[border & ~dm])
        good = (rs > 8 * nred) & ~D.dilate(sat | dm, 2)
        if good.sum() > 200:
            blue_over_red = float(np.clip(bs[good].sum() / rs[good].sum(), floor_br, 5))
            cont_over_red = float(np.clip(cs[good].sum() / rs[good].sum(), 0, 1e6))
        info["ps1_good_px"] = int(good.sum())
    if blue_over_red is None:
        # literature: H-beta / H-alpha (observed) gives the blue-family amplitude per red-family amplitude
        blue_over_red = 1.0 / lit["Ha_Hb_obs"]
        cont_over_red = None
    info["blue_over_red_global"] = blue_over_red
    # ---- combine
    ha_final = ha_s.copy()
    if detail_used:
        ha_final = ha_s + hp
        info["feather_sigma_px"] = float(sig)
    ha_final = np.maximum(ha_final, 0)
    # noise floor (soft) from the survey map border
    smm = D.blur(ha_final, 2.0)
    ns = D.mad_sigma(smm[border & ~smask])
    wkeep = np.clip((smm / max(ns, 1e-9) - 2.0) / 2.0, 0, 1)
    ha_final *= wkeep
    dist = np.minimum(np.minimum(xx, nx - 1 - xx), np.minimum(yy, ny - 1 - yy)) / (0.04 * min(nx, ny))
    ha_final *= np.clip(dist, 0, 1) ** 2 * (3 - 2 * np.clip(dist, 0, 1))
    # per-pixel ratios
    if detail_used and good.sum() > 200:
        rb = np.where(good, bs / np.maximum(rs, 1e-30), blue_over_red)
        rb = D.blur(np.clip(rb, floor_br, 5 * blue_over_red + 0.05), 1.5)
        rc = np.where(good, cs / np.maximum(rs, 1e-30), cont_over_red)
        rc = D.blur(np.clip(rc, 0, 5 * cont_over_red + 1e-30), 1.5)
    else:
        rb = np.full_like(ha_final, blue_over_red)
        rc = None
    pix_sr = (ps / 206264.806) ** 2
    red_W = ha_final * R_HA_W * pix_sr                   # W m^-2 per pixel in the red family (H-alpha = 1)
    comp_out = outc                                     # 5 x 3 per unit amplitude: rgb, V_AB flux (nmgy), lux
    if rc is None:
        # continuum from the literature: fraction of V from continuum
        fV = lit.get("cont_frac_V", 0.0)
        vline = red_W * comp_out[3, 1] + red_W * rb * comp_out[3, 2]
        cont_amp = vline * fV / max(1 - fV, 1e-6) / comp_out[3, 0]
        info["continuum"] = f"literature fraction of V {fV} [unverified]"
    else:
        cont_amp = red_W * rc
        info["continuum"] = "PS1 three-component fit (flat f_nu continuum)"
    amps = np.stack([cont_amp, red_W, red_W * rb])        # 3 x ny x nx
    rgb = np.tensordot(comp_out[:3], amps, axes=1).transpose(1, 2, 0)
    rgb = C.gamut_map(rgb); rgb[rgb < 0] = 0
    Vnmgy = float(np.tensordot(comp_out[3], amps, axes=1).sum())
    lux = float(np.tensordot(comp_out[4], amps, axes=1).sum())
    voff = P.v_offset().get("ps1", {}).get("V_vega_minus_V_ab", 0.0)
    info["V_synthetic"] = 22.5 - 2.5 * math.log10(Vnmgy) + voff if Vnmgy > 0 else None
    info["lux_total"] = lux
    info["V_photopic_equiv"] = -2.5 * math.log10(lux / 2.54e-6) if lux > 0 else None
    info["Ha_flux_W_m2"] = float(red_W.sum())
    info["Ha_flux_erg_cm2_s"] = float(red_W.sum() * 1e3)
    info["Ha_flux_survey_only_erg_cm2_s"] = float((np.maximum(ha_s, 0) * R_HA_W * pix_sr).sum() * 1e3)
    info["rgb_mean"] = [float(x) for x in C.norm_y(rgb.reshape(-1, 3).sum(0))]
    # colour of the global line mix (diagnostic)
    mix = comp_out[:3, 1] + blue_over_red * comp_out[:3, 2]
    info["rgb_line_mix_raw"] = [float(x) for x in C.norm_y(mix)]
    info["rgb_line_mix_gamut"] = [float(x) for x in C.norm_y(C.gamut_map(mix))]
    # output
    scale = 65535.0 / max(D.blur(rgb.max(axis=2), 0.7).max(), 1e-30)
    q = D.write_png16(os.path.join(odir, f"T_dso_{oid}.png"), np.clip(rgb * scale / 65535.0, 0, 1)[::-1])
    info["y_sum"] = float((q @ C.LUMA).sum())
    info["clipped_frac"] = float(1 - info["y_sum"] / ((rgb * scale) @ C.LUMA).sum())
    info["image_center_ra_deg"], info["image_center_dec_deg"] = float(hs["CRVAL1"]), float(hs["CRVAL2"])
    info["image_fov_deg"] = [nx * ps / 3600, ny * ps / 3600]
    info["detail_used"] = detail_used
    P.save_preview(os.path.join(odir, f"preview_{oid}.jpg"), rgb[::-1])
    cfg_out = {k: v for k, v in cfg.items()}
    D.save_json(os.path.join(odir, "result.json"), {"cfg": cfg_out, "result": info})
    return info


if __name__ == "__main__":
    for oid in sys.argv[1:]:
        try:
            r = run(oid)
            print(oid, json.dumps({k: (round(v, 4) if isinstance(v, float) else v) for k, v in r.items()
                                   if k in ("V_synthetic", "V_photopic_equiv", "Ha_flux_erg_cm2_s",
                                            "Ha_flux_survey_only_erg_cm2_s", "blue_over_red_global", "detail_used",
                                            "survey_saturated_px", "rgb_mean", "clipped_frac")}))
        except Exception as e:  # noqa: BLE001
            import traceback; traceback.print_exc()
            print(oid, "FAIL", e)
