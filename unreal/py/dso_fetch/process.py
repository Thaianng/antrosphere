"""Process one DSO from linear survey cutouts into a calibrated, star-cleaned, linear-sRGB 16-bit PNG.

python -I process.py <id> [--force]
Configuration comes from configs.py (built from the catalogues). Results: source/dso_dl/<id>/T_dso_<id>.png and
source/dso_dl/<id>/result.json (merged into tests/dso_catalog.json by build_catalog.py).

Pipeline (continuum objects: galaxies, globular clusters, reflection nebulae; line objects: planetary nebulae, with
the emission-line colour model)
 1. Cutout from the Legacy Surveys viewer (layers ls-dr10 / ps1 / sdss: survey coadds in nanomaggies per native
    pixel, verified against Gaia DR3 synthetic photometry), TAN, north up, east left.
 2. Units: x (pixscale / native)^2 -> nanomaggies per output pixel (AB, m = 22.5 - 2.5 log f).
 3. Background: plane (or quadratic for fields > 1 deg) fitted with 3-sigma clipping to the star-filtered border
    (outer 12 %), excluding the object's protected ellipse; subtracted per band.
 4. Foreground stars: Gaia DR3 sources. Outside the protected ellipse every Gaia source is a star; inside, only
    sources with significant parallax or proper motion (S/N > 5), or G < 12 (galaxies); for globular clusters, sources
    whose proper motion differs from the cluster's (non-members) and G < 9.5 stars (drawn by the HYG catalogue).
    Plus compact residuals > 5 sigma above a 9-pixel median outside the ellipse. Masked pixels are filled with the
    local smooth value (normalised convolution at increasing scales).
 5. Noise: adaptive smoothing of the faint outskirts, pixels below 1 sigma of the smoothed noise set to 0, 4 % edge
    taper (so the quad fades to nothing at its border).
 6. Colour: per-pixel linear map from band fluxes to linear sRGB, V (Johnson, AB->Vega offset fitted to Gaia
    synthetic photometry) and photopic illuminance (colour.py), then gamut mapping at constant luminance.
 7. Flux check (V in an aperture of 1.5 x D25 before and after star removal vs the catalogue), growth-curve estimate
    of the light outside the field, 16-bit PNG (first row = north), y_sum.
"""
import json, math, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D
import colour as C

NATIVE = {"ls-dr10": 0.262, "ls-dr9": 0.262, "ps1": 0.25, "sdss": 0.396}
SYSTEM = {"ls-dr10": "decam", "ls-dr9": "decam", "ps1": "ps1", "sdss": "sdss"}
V_AB_TO_VEGA = None  # filled from _meta/v_offset.json (calibrate_v.py)


def v_offset():
    p = os.path.join(D.DL, "_meta", "v_offset.json")
    if os.path.exists(p):
        return json.load(open(p))
    return {}


def ellipse_mask(shape, w, ra0, dec0, a_arcmin, b_arcmin, pa_deg, scale=1.0):
    """Boolean mask of an ellipse (semi-axes a/2,b/2 of the D25-style full axes) on the image."""
    ny, nx = shape
    yy, xx = np.mgrid[0:ny, 0:nx]
    ra, dec = w.pix2world(xx.ravel(), yy.ravel())
    xi, eta = D.tan_project(ra, dec, ra0, dec0)
    xi, eta = xi.reshape(shape) * 60, eta.reshape(shape) * 60   # arcmin, xi east
    p = math.radians(pa_deg)
    u = xi * math.sin(p) + eta * math.cos(p)          # along major axis
    v = xi * math.cos(p) - eta * math.sin(p)
    return (u / (a_arcmin / 2 * scale)) ** 2 + (v / (b_arcmin / 2 * scale)) ** 2 <= 1.0, (u, v)


def fit_background(img, use, order=1, iters=5):
    ny, nx = img.shape
    yy, xx = np.mgrid[0:ny, 0:nx]
    X = (xx / nx - 0.5).ravel(); Y = (yy / ny - 0.5).ravel()
    terms = [np.ones_like(X), X, Y] + ([X * X, X * Y, Y * Y] if order >= 2 else [])
    A = np.array(terms).T
    z = img.ravel(); m = use.ravel().copy()
    coef = np.zeros(A.shape[1])
    for _ in range(iters):
        if m.sum() < 20:
            break
        coef, *_ = np.linalg.lstsq(A[m], z[m], rcond=None)
        r = z - A @ coef
        s = D.mad_sigma(r[m])
        m = m & (np.abs(r) < 3 * s)
    return (A @ coef).reshape(img.shape)


def fill_masked(img, mask, sigmas=(1.5, 3, 6, 12, 24, 48, 96)):
    out = img.copy()
    todo = mask.copy()
    w = (~mask).astype(np.float64)
    for s in sigmas:
        if not todo.any():
            break
        f, den = D.norm_blur(img, w, s)
        ok = todo & (den > 0.15)
        out[ok] = f[ok]
        todo &= ~ok
    if todo.any():
        out[todo] = np.median(img[~mask]) if (~mask).any() else 0
    return out


def gaia_star_mask(cfg, w, shape, ps, stars, protect, center_px):
    """Return (mask, list of masked star dicts, info)."""
    ny, nx = shape
    mask = np.zeros(shape, bool)
    yy, xx = np.mgrid[0:ny, 0:nx]
    kind = cfg["kind"]
    n_star = n_keep = 0
    pm0 = cfg.get("cluster_pm")
    masked = []
    for s in stars:
        x, y = w.world2pix(np.array([s["ra"]]), np.array([s["dec"]]))
        x, y = float(x[0]), float(y[0])
        if not (-50 < x < nx + 50 and -50 < y < ny + 50):
            continue
        G = s["g"] if s["g"] is not None else 20
        xi_in = 0 <= int(round(y)) < ny and 0 <= int(round(x)) < nx and protect[int(round(y)), int(round(x))]
        plx = s.get("plx_snr") or 0
        pms = 0.0
        if s.get("pmra") is not None and s.get("pmra_error"):
            pms = math.hypot(s["pmra"] / s["pmra_error"], s["pmdec"] / s["pmdec_error"])
        dcen = math.hypot(x - center_px[0], y - center_px[1]) * ps
        is_star = True
        if kind == "globular" or cfg.get("members_by_pm"):
            if G < 9.5:
                is_star = True
            elif pm0 is not None and s.get("pmra") is not None:
                d = math.hypot(s["pmra"] - pm0[0], s["pmdec"] - pm0[1])
                err = math.hypot(s["pmra_error"] or 0, s["pmdec_error"] or 0)
                is_star = d > 1.5 + 3 * err
                if xi_in:
                    # inside the cluster, crowding corrupts Gaia proper motions: only clear foreground stars
                    # (also a significant parallax) are removed
                    is_star = is_star and plx > 5
            else:
                is_star = not xi_in
        elif kind == "planetary" and xi_in:
            # PN: every star is removed except the central star and knots near the centre (Gaia lists bright knots)
            is_star = not (dcen < cfg.get("nucleus_keep_arcsec", 6.0))
        elif kind == "nebula":
            is_star = True        # emission nebula: every Gaia source is removed (embedded cluster stars too)
        elif xi_in:
            is_star = (plx > 5 or pms > 5 or G < 12)
            if dcen < cfg.get("nucleus_keep_arcsec", 6.0) and (plx < 8 or kind == "planetary"):
                is_star = False   # galaxy nucleus / central star and knots of a PN
        if not is_star:
            n_keep += 1
            continue
        n_star += 1
        r = 1630.0 * 1.396 ** (-G) * cfg.get("star_r_mult", 1.0)   # arcsec (Legacy Surveys DR9 bright-star mask law)
        if dcen < cfg.get("star_r_cap_within_arcmin", 1e9) * 60:
            r = min(r, cfg.get("star_r_max_arcsec", 1e9))     # bright nebula core: the nebula outshines the halo
        r = max(r, 2.0 * cfg.get("fwhm", 1.4), 1.8 * ps)
        if xi_in and kind in ("galaxy", "globular"):
            r = max(min(r, 0.6 * r), 1.6 * ps)
        rp = r / ps
        x0, x1 = int(max(0, x - rp - 1)), int(min(nx, x + rp + 2))
        y0, y1 = int(max(0, y - rp - 1)), int(min(ny, y + rp + 2))
        if x1 <= x0 or y1 <= y0:
            continue
        sub = (xx[y0:y1, x0:x1] - x) ** 2 + (yy[y0:y1, x0:x1] - y) ** 2 <= rp * rp
        mask[y0:y1, x0:x1] |= sub
        masked.append(s)
    return mask, masked, {"gaia_masked": n_star, "gaia_kept_in_object": n_keep}


def residual_mask(lum, protect, sigma_k=5.0):
    med = D.small_median(lum, 4)
    res = lum - med
    s = D.mad_sigma(res[~protect]) if (~protect).any() else D.mad_sigma(res)
    m = (res > sigma_k * s) & ~protect
    return D.dilate(m, 2)


def rc3_field(cache, ra, dec, rad):
    if os.path.exists(cache):
        return json.load(open(cache))
    import votab
    q = ("SELECT name, alt_name_1, pgc_name, ra, dec, bt_mag, bv_color_tot, log_d25, log_r25, position_angle FROM rc3 "
         f"WHERE CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', {ra:.5f}, {dec:.5f}, {rad:.4f})) = 1")
    rows = [{k: (None if (isinstance(v, float) and v != v) else v) for k, v in r.items()}
            for r in votab.query(votab.HEASARC, q)]
    json.dump(rows, open(cache, "w"), indent=1)
    return rows


def neighbours(cfg, w, shape, odir, rad):
    """RC3 galaxies in the field: other DSO entries are masked (they have their own image); other galaxies with
    B_T <= 13.5 stay in the image, are protected from star removal and their catalogue light is added to the total."""
    import objects
    own = {g[2]: g[0] for g in objects.GALAXIES}
    rows = rc3_field(os.path.join(odir, "rc3_field.json"), cfg["center"][0], cfg["center"][1], rad)
    mask = np.zeros(shape, bool); prot = np.zeros(shape, bool)
    masked, included = [], []
    for r in rows:
        n = r["name"] or r["alt_name_1"] or r["pgc_name"]
        if n == cfg.get("cat") or n in cfg.get("same_object", []):
            continue
        if r.get("log_d25") is None:
            continue
        a = 0.1 * 10 ** r["log_d25"]; b = a / 10 ** (r.get("log_r25") or 0.0)
        pa = r.get("position_angle")
        pa = 0.0 if pa in (None, -32768) else pa
        x, y = w.world2pix(np.array([r["ra"]]), np.array([r["dec"]]))
        if not (0 <= x[0] < shape[1] and 0 <= y[0] < shape[0]):
            continue
        e, _ = ellipse_mask(shape, w, r["ra"], r["dec"], a, b, pa, 1.2)
        if n in own and own[n] != cfg["id"]:
            mask |= e; masked.append({"name": n, "dso_id": own[n]})
        elif r.get("bt_mag") is not None and r["bt_mag"] <= 13.5:
            prot |= e
            bv = r.get("bv_color_tot")
            included.append({"name": n, "B_T": r["bt_mag"], "BV_T": bv,
                             "V_T": r["bt_mag"] - (bv if bv is not None else 0.8),
                             "BV_assumed": bv is None})
    return mask, prot, masked, included


def apply_chroma(cfg, rgb, odir, smask, border, protect, w, info):
    """Hybrid: keep this layer's luminance, take the chromaticity from a second survey on the same pixel grid
    (used where the luminance survey has strip-dependent colour offsets, e.g. SDSS over M33). The second layer's
    rgb is star-cleaned with the same mask and smoothed (sigma 3 px); where its S/N is low the chromaticity of the
    same elliptical annulus is used."""
    L2 = cfg["chroma_from"]
    ps = cfg["pixscale"]; nx, ny = cfg["npx"]
    raw = os.path.join(odir, f"raw_{L2}.fits")
    D.legacy_cutout(raw, L2, cfg["center"][0], cfg["center"][1], ps, nx, ny)
    h2, c2 = D.load_cube(raw)
    b2 = h2.get("BANDS", "").strip()
    keep = [i for i, b in enumerate(b2) if np.mean(c2[i] != 0) > 0.9]
    bands2 = "".join(b2[i] for i in keep)
    c2 = c2[keep] * (ps / NATIVE[L2]) ** 2
    M2, _ = C.continuum_matrix(SYSTEM[L2], list(bands2))
    valid2 = np.all(c2 != 0, axis=0)
    m = smask | ~valid2
    for k in range(len(bands2)):
        sm = D.small_median(c2[k], 2)
        c2[k] = fill_masked(c2[k] - fit_background(sm, border & valid2, 1), m)
    rgb2 = np.stack([np.tensordot(M2[i], c2, axes=1) for i in range(3)], -1)
    rgb2s = np.stack([D.blur(rgb2[..., i], 3.0) for i in range(3)], -1)
    Y2 = rgb2s @ C.LUMA
    nsig = D.mad_sigma(Y2[border & ~m]) if (border & ~m).sum() > 100 else D.mad_sigma(Y2)
    a, b = cfg["size_arcmin"]; pa = cfg["pa_deg"]
    _, (u, v) = ellipse_mask(Y2.shape, w, cfg["center"][0], cfg["center"][1], a, b, pa)
    srad = np.sqrt(u ** 2 + (v * a / b) ** 2)
    bins = np.linspace(0, srad.max(), 60)
    idx = np.clip(np.digitize(srad, bins) - 1, 0, 58)
    chroma = np.zeros_like(rgb2s)
    good = Y2 > 5 * nsig
    ann = np.zeros((59, 3)); last = None
    for i in range(59):
        sel = (idx == i) & good
        if sel.sum() > 20:
            last = rgb2s[sel].sum(0) / Y2[sel].sum()
        ann[i] = last if last is not None else [1, 1, 1]
    chroma = np.where(good[..., None], rgb2s / np.maximum(Y2, 1e-30)[..., None], ann[idx])
    Y1 = rgb @ C.LUMA
    info["chroma_from"] = {"layer": L2, "bands": bands2, "good_frac_in_D25": float(good[srad < a / 2].mean())}
    return Y1[..., None] * chroma


def growth_fraction(Vimg, w, ra0, dec0, a, b, pa):
    """Fraction of the light inside the field from the elliptical growth curve with an exponential tail."""
    shape = Vimg.shape
    _, (u, v) = ellipse_mask(shape, w, ra0, dec0, a, b, pa)
    q = b / a
    s = np.sqrt(u ** 2 + (v / q) ** 2)                        # elliptical radius (arcmin, along major)
    ny, nx = shape
    edge = min(s[0, :].min(), s[-1, :].min(), s[:, 0].min(), s[:, -1].min())
    bins = np.linspace(0, edge, 41)
    I, rr = [], []
    for i in range(40):
        m = (s >= bins[i]) & (s < bins[i + 1])
        if m.sum() > 5:
            I.append(Vimg[m].mean()); rr.append(0.5 * (bins[i] + bins[i + 1]))
    I, rr = np.array(I), np.array(rr)
    F_in = Vimg[s < edge].sum()
    F_all = Vimg.sum()
    sel = (rr > 0.5 * edge) & (rr < 0.95 * edge) & (I > 0)
    if sel.sum() < 5 or F_all <= 0:
        return 1.0, {"note": "profile too faint at the edge; fraction set to 1"}
    k, c = np.polyfit(rr[sel], np.log(I[sel]), 1)
    if k >= 0:
        return 1.0, {"note": "outer profile not declining; fraction set to 1"}
    h = -1.0 / k
    I0 = math.exp(c)
    pix_arcmin2 = (w.scale_deg * 60) ** 2
    tail = 2 * math.pi * q * I0 * h * math.exp(-edge / h) * (edge + h) / pix_arcmin2
    frac = F_all / (F_all + tail)
    return float(min(1.0, max(0.5, frac))), {"edge_semi_major_arcmin": float(edge), "outer_scale_arcmin": float(h)}


def run(cfg, force=False):
    oid = cfg["id"]
    odir = os.path.join(D.DL, oid)
    os.makedirs(odir, exist_ok=True)
    layer = cfg["layer"]
    ps = cfg["pixscale"]; nx, ny = cfg["npx"]
    ra0, dec0 = cfg["center"]
    raw = os.path.join(odir, f"raw_{layer}.fits")
    D.legacy_cutout(raw, layer, ra0, dec0, ps, nx, ny, force=force)
    h, cube = D.load_cube(raw)
    w = D.Tan(h)
    bands_all = h.get("BANDS", "").strip()
    keep = [i for i, b in enumerate(bands_all) if b in cfg.get("bands", "griz")
            and np.mean(cube[i] != 0) > cfg.get("min_cov", 0.97)]
    bands = "".join(bands_all[i] for i in keep)
    if len(bands) < cfg.get("min_bands", 3):
        raise RuntimeError(f"{oid}: only bands {bands} covered in {layer}")
    if len(bands) > 3 and "i" in bands and "z" in bands:
        keep = [i for i, b in zip(keep, bands) if b != "z"]; bands = bands.replace("z", "")
    cube = cube[keep] * (ps / NATIVE[layer]) ** 2          # nanomaggies per output pixel
    valid = np.all(cube != 0, axis=0)
    info = {"layer": layer, "bands": bands, "pixscale_arcsec": ps, "npx": [nx, ny],
            "coverage": float(valid.mean())}
    a, b, pa = cfg["size_arcmin"][0], cfg["size_arcmin"][1], cfg["pa_deg"]
    protect, _ = ellipse_mask(cube[0].shape, w, ra0, dec0, a, b, pa, cfg.get("protect_scale", 1.25))
    # ---- background
    order = 2 if max(nx, ny) * ps > 3600 else 1
    yy, xx = np.mgrid[0:ny, 0:nx]
    border = (np.minimum(np.minimum(xx, nx - 1 - xx), np.minimum(yy, ny - 1 - yy)) < 0.12 * min(nx, ny)) & ~protect & valid
    if border.sum() < 200:
        border = ~protect & valid
    sub = np.empty_like(cube)
    rows_bg = cfg.get("bg_rows", layer == "sdss")
    for k in range(len(bands)):
        sm = D.small_median(cube[k], 2)
        bgk = fit_background(sm, border, order)
        if rows_bg:
            # SDSS drift-scan strips leave per-strip sky offsets that run along image rows near these fields:
            # per-row offset = median of the row's border pixels (left and right 12 %), smoothed over 5 rows
            r0 = sm - bgk
            off = np.array([np.median(r0[y][border[y]]) if border[y].sum() > 5 else np.nan for y in range(ny)])
            good = np.isfinite(off)
            off = np.interp(np.arange(ny), np.arange(ny)[good], off[good])
            off = D.box_mean(D.box_mean(off[:, None], 2, 0), 0, 1)[:, 0]
            bgk = bgk + off[:, None]
        sub[k] = cube[k] - bgk
    sub[:, ~valid] = 0
    # ---- colour / V matrices
    system = SYSTEM[layer]
    if cfg["colour_model"] == "continuum":
        M, diag = C.continuum_matrix(system, list(bands))
        cinfo = {"method": "continuum", "fit": diag}
    else:
        M, comps, A, outc = C.emission_matrix(system, list(bands), cfg["line_ratios"], cfg.get("continuum", "flatnu"),
                                              cfg.get("ebv_cont", 0.0))
        cinfo = {"method": "emission", "line_ratios": cfg["line_ratios"]}
    vo = v_offset().get(system, {})
    voff = vo.get("V_vega_minus_V_ab", 0.0)
    ig = bands.index("g") if "g" in bands else None
    ir = bands.index("r") if "r" in bands else None

    def vflux(c):
        return np.tensordot(M[3], c, axes=1)

    def vmag(f, c=None):
        # V(Vega) from the synthetic AB V; colour-dependent offset fitted to Gaia GSPC stars (calibrate_v.py)
        if f <= 0:
            return 99.0
        off = voff
        if c is not None and "fit_slope_g_r" in vo and cfg["colour_model"] == "continuum" and ig is not None and ir is not None:
            gs, rs = c[ig], c[ir]
            if gs > 0 and rs > 0:
                gr = float(np.clip(-2.5 * math.log10(gs / rs), 0.0, 1.4))
                off = vo["fit_intercept"] + vo["fit_slope_g_r"] * gr
        return 22.5 - 2.5 * math.log10(f) + off
    ap, _ = ellipse_mask(cube[0].shape, w, ra0, dec0, a, b, pa, 1.5)
    fv_before = vflux(sub)
    info["V_ap_before_stars"] = vmag(fv_before[ap].sum(), sub[:, ap].sum(1))
    info["V_field_before_stars"] = vmag(fv_before.sum(), sub.sum((1, 2)))
    # ---- stars
    rad = 0.5 * math.hypot(nx, ny) * ps / 3600 * 1.02
    gmax = cfg.get("gaia_gmax", 19.0 if rad < 0.6 else (17.5 if rad < 1.2 else 15.0))
    stars = D.gaia_field(os.path.join(odir, "gaia.json"), ra0, dec0, rad, gmax)
    if (cfg["kind"] == "globular" or cfg.get("members_by_pm")) and cfg.get("cluster_pm") is None:
        cen = []
        for s in stars:
            if s.get("pmra") is None or s["g"] is None or s["g"] > 17:
                continue
            x, y = w.world2pix(np.array([s["ra"]]), np.array([s["dec"]]))
            dd = math.hypot(float(x[0]) - (nx - 1) / 2, float(y[0]) - (ny - 1) / 2) * ps / 60
            if dd < cfg.get("r_h_arcmin", 2):
                cen.append((s["pmra"], s["pmdec"]))
        if len(cen) >= 10:
            cen = np.array(cen)
            cfg["cluster_pm"] = [float(np.median(cen[:, 0])), float(np.median(cen[:, 1]))]
        info["cluster_pm_masyr"] = cfg.get("cluster_pm")
    nmask, nprot, nmasked, nincl = (neighbours(cfg, w, (ny, nx), odir, rad) if cfg["kind"] == "galaxy"
                                    else (np.zeros((ny, nx), bool), np.zeros((ny, nx), bool), [], []))
    protect = protect | nprot
    info["neighbours_masked"] = nmasked
    info["galaxies_included"] = nincl
    cpx = w.world2pix(np.array([ra0]), np.array([dec0]))
    smask, masked, sinfo = gaia_star_mask(cfg, w, (ny, nx), ps, stars, protect, (float(cpx[0][0]), float(cpx[1][0])))
    lum = np.tensordot(M[1], sub, axes=1)
    if cfg["kind"] == "planetary":
        # field stars fainter than the Gaia query limit sit on the nebula too: only the central part is protected
        core = (xx - cpx[0][0]) ** 2 + (yy - cpx[1][0]) ** 2 <= (cfg.get("nucleus_keep_arcsec", 6.0) / ps) ** 2
        smask |= residual_mask(lum, core | ~valid)
    elif cfg["kind"] != "globular" and not cfg.get("members_by_pm"):
        smask |= residual_mask(lum, protect | ~valid)
    smask |= nmask
    if info["coverage"] > 0.85:
        smask |= ~valid          # survey holes (masked saturated cores, chip gaps): filled like stars
        valid = np.ones_like(valid)
    smask &= valid
    clean = np.empty_like(sub)
    for k in range(len(bands)):
        clean[k] = fill_masked(sub[k], smask)
    fv_after = vflux(clean)
    info.update(sinfo)
    info["star_pixels_frac"] = float(smask.mean())
    info["V_ap_after_stars"] = vmag(fv_after[ap].sum(), clean[:, ap].sum(1))
    info["V_field_after_stars"] = vmag(fv_after.sum(), clean.sum((1, 2)))
    gi, ri = (clean[ig][ap].sum(), clean[ir][ap].sum()) if (ig is not None and ir is not None) else (0, 0)
    info["g_minus_r_ap_after_stars"] = float(-2.5 * math.log10(gi / ri)) if gi > 0 and ri > 0 else None
    info["star_light_removed_frac_field"] = float(1 - fv_after.sum() / fv_before.sum()) if fv_before.sum() > 0 else None
    info["star_light_removed_frac_aperture"] = float(1 - fv_after[ap].sum() / fv_before[ap].sum()) if fv_before[ap].sum() > 0 else None
    # ---- noise treatment
    Y = np.tensordot(M[1], clean, axes=1)
    noise = D.mad_sigma(Y[border & ~smask]) if (border & ~smask).sum() > 100 else D.mad_sigma(Y)
    sm1 = D.blur(Y, 1.0); sm3 = D.blur(Y, 3.0)
    n3 = noise / (3.0 * 2 * math.sqrt(math.pi))      # noise of a sigma=3 Gaussian-smoothed white-noise map
    wsm = np.clip((sm1 / (8 * noise) - 0.25) / 0.75, 0, 1)    # high S/N keeps full resolution
    out = np.empty_like(clean)
    for k in range(len(bands)):
        out[k] = wsm * clean[k] + (1 - wsm) * D.blur(clean[k], 3.0)
    # soft noise floor: weight 0 below 2 sigma, 1 above 4 sigma of the smoothed map's own fluctuations in the
    # star-free border (this sigma includes the survey's residual sky structure, not only pixel noise)
    sm = D.blur(np.tensordot(M[1], out, axes=1), 3.0)
    selb = border & ~D.dilate(smask, 3)
    ns = D.mad_sigma(sm[selb]) if selb.sum() > 100 else D.mad_sigma(sm)
    inner, _ = ellipse_mask(cube[0].shape, w, ra0, dec0, a, b, pa, cfg.get("keep_scale", 1.0))
    wkeep = np.maximum(np.clip((sm / max(ns, 1e-30) - 2.0) / 2.0, 0, 1), D.blur(inner.astype(float), 3.0))
    floor_loss = float((np.tensordot(M[3], out, axes=1) * (1 - wkeep)).sum())
    out = out * wkeep
    info["floor_sigma_vflux"] = float(ns)
    dist = np.minimum(np.minimum(xx, nx - 1 - xx), np.minimum(yy, ny - 1 - yy)) / (0.04 * min(nx, ny))
    taper = np.clip(dist, 0, 1) ** 2 * (3 - 2 * np.clip(dist, 0, 1))
    out *= taper
    fv_out = vflux(out)
    info["noise_cut_frac"] = float(floor_loss / max(fv_after.sum(), 1e-30))
    info["V_final_field"] = vmag(fv_out.sum(), out.sum((1, 2)))
    if cfg["colour_model"] == "emission":
        # three-component amplitudes: continuum, H-alpha family (W m^-2 in H-alpha), H-beta family (W m^-2 in H-beta)
        amp_tot = np.linalg.pinv(A) @ out.sum((1, 2))
        info["Ha_flux_erg_cm2_s"] = float(amp_tot[1] * 1e3)
        info["Hb_flux_erg_cm2_s"] = float(amp_tot[2] * 1e3)
        lx = float(np.tensordot(M[4], out, axes=1).sum())
        info["lux_final_field"] = lx
        info["V_photopic_equiv"] = -2.5 * math.log10(lx / 2.54e-6) if lx > 0 else None
        vc = float(outc[3, 0] * amp_tot[0]); vt = float(np.tensordot(M[3], out, axes=1).sum())
        info["continuum_frac_of_V"] = vc / vt if vt > 0 else None
    # ---- colour image
    rgb = np.stack([np.tensordot(M[i], out, axes=1) for i in range(3)], -1)
    if cfg.get("chroma_from"):
        rgb = apply_chroma(cfg, rgb, odir, smask, border, protect, w, info)
    rgb = C.gamut_map(rgb)
    rgb[rgb < 0] = 0
    lux_map = np.tensordot(M[4], out, axes=1)
    # flux-weighted mean colour
    mean_rgb = rgb.reshape(-1, 3).sum(0)
    info["rgb_mean"] = [float(x) for x in C.norm_y(mean_rgb)]
    # fraction of light in the field
    frac, finfo = growth_fraction(np.maximum(fv_out, 0), w, ra0, dec0, a, b, pa) if cfg.get("growth", True) else (1.0, {})
    info["flux_fraction_in_image"] = frac
    info["growth"] = finfo
    # ---- PNG (row 0 = north)
    Yimg = rgb @ C.LUMA
    peak = D.blur(Yimg, 0.7).max()
    cmax = rgb.max()
    scale = 65535.0 / max(cmax, 1e-30)
    if cmax > 3 * D.blur(rgb.max(axis=2), 0.7).max():
        scale = 65535.0 / (3 * D.blur(rgb.max(axis=2), 0.7).max())
    suf = cfg.get("out_suffix", "")
    q = D.write_png16(os.path.join(odir, f"T_dso_{oid}{suf}.png"), (rgb * scale / 65535.0)[::-1])
    info["y_sum"] = float((q @ C.LUMA).sum())
    info["clipped_frac"] = float(1 - (q @ C.LUMA).sum() / (Yimg * scale).sum())
    info["image_center_ra_deg"], info["image_center_dec_deg"] = float(h["CRVAL1"]), float(h["CRVAL2"])
    info["image_fov_deg"] = [nx * ps / 3600, ny * ps / 3600]
    info["cdelt_check"] = [float(w.cd[0, 0]), float(w.cd[1, 1])]
    info["lux_image_total_measured"] = float(np.tensordot(M[4], clean, axes=1)[ap].sum())
    info["colour"] = cinfo
    info["v_offset_used"] = voff
    # previews for the contact sheet: asinh sRGB jpg
    save_preview(os.path.join(odir, f"preview_{oid}{suf}.jpg"), rgb[::-1])
    D.save_json(os.path.join(odir, f"result{suf}.json"), {"cfg": cfg, "result": info})
    return info


def save_preview(path, rgb, soft=None):
    from PIL import Image
    Y = rgb @ C.LUMA
    pos = Y[Y > 0]
    if pos.size == 0:
        Image.fromarray(np.zeros(rgb.shape, np.uint8)).save(path); return
    hi = np.percentile(pos, 99.7)
    s = soft if soft else max(np.percentile(pos, 60), hi * 1e-3)
    k = np.arcsinh(Y / s) / np.arcsinh(hi / s)
    with np.errstate(invalid="ignore", divide="ignore"):
        lin = np.where(Y[..., None] > 0, rgb * (k / np.maximum(Y, 1e-30))[..., None], 0)
    lin = np.clip(lin, 0, 1)
    srgb = np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * lin ** (1 / 2.4) - 0.055)
    im = Image.fromarray((srgb * 255 + 0.5).astype(np.uint8))
    im.thumbnail((512, 512))
    im.save(path, quality=90)


if __name__ == "__main__":
    import configs
    oid = sys.argv[1]
    cfg = configs.get(oid)
    r = run(cfg, force="--force" in sys.argv)
    print(json.dumps({k: v for k, v in r.items() if k not in ("colour",)}, indent=1))
