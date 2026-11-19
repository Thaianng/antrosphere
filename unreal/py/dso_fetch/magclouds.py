"""LMC and SMC: resolved-star light from Gaia DR3 (members by proper motion, aggregated server side) + H-alpha emission
from SHASSA, normalised to the RC3 total V.

Why: every broadband survey available here (Legacy DR10/DECam, SkyMapper) subtracts the sky per CCD and removes the
Clouds' smooth light; SHASSA's continuum mosaic has per-field sky steps across the LMC. Gaia measures every star to
G ~ 20 (M_G ~ +1.5 at the LMC) with calibrated G, BP and RP fluxes, so the summed member flux traces the stellar light
and its colour; the fainter, unresolved part is assumed to follow it (the total is set by the catalogue magnitude).

python -I magclouds.py lmc|smc
"""
import json, math, os, sys, time, urllib.parse, urllib.request
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D, colour as C, process as P, votab, nebula as N

CLOUDS = {
    "lmc": dict(name="Large Magellanic Cloud", rc3="LMC", center=[80.89458, -69.75611], fov=14.0, pm=[1.85, 0.30],
                pm_r=1.5, ratios={"NII6583": 0.06, "SII": 0.12, "OIII5007": 3.0, "OI6300": 0.02}, ha_hb=3.3),
    "smc": dict(name="Small Magellanic Cloud", rc3="SMC", center=[13.15875, -72.80028], fov=8.0, pm=[0.73, -1.23],
                pm_r=1.2, ratios={"NII6583": 0.03, "SII": 0.1, "OIII5007": 3.5, "OI6300": 0.02}, ha_hb=3.2),
}
# Gaia DR3 photometric zero points, AB (Riello et al. 2021, A&A 649, A3, Table 3) [unverified, from memory]
ZP_AB = {"G": 25.8010, "BP": 25.3540, "RP": 25.1040}


def tap_async(query, out, poll=10, maxwait=3600):
    if os.path.exists(out):
        return open(out, encoding="utf-8").read()
    base = "https://gea.esac.esa.int/tap-server/tap/async"
    data = urllib.parse.urlencode({"REQUEST": "doQuery", "LANG": "ADQL", "QUERY": query, "PHASE": "RUN", "MAXREC": 3000000}).encode()
    req = urllib.request.Request(base, data=data, headers={"User-Agent": "dso-prep/1.0"})

    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, *a, **k):
            return None
    opener = urllib.request.build_opener(NoRedirect)
    try:
        r = opener.open(req, timeout=120)
        loc = r.headers["Location"]
    except urllib.error.HTTPError as e:
        loc = e.headers["Location"]
    t0 = time.time()
    while True:
        ph = urllib.request.urlopen(loc + "/phase", timeout=60).read().decode().strip()
        if ph in ("COMPLETED", "ERROR", "ABORTED"):
            break
        if time.time() - t0 > maxwait:
            raise RuntimeError("timeout")
        time.sleep(poll)
    if ph != "COMPLETED":
        raise RuntimeError(urllib.request.urlopen(loc + "/error", timeout=60).read().decode()[:500])
    t = urllib.request.urlopen(loc + "/results/result", timeout=600).read()
    try:
        import gzip
        t = gzip.decompress(t)
    except OSError:
        pass
    t = t.decode("utf-8", "replace")
    open(out, "w", encoding="utf-8").write(t)
    return t


def run(oid):
    cfg = CLOUDS[oid]
    odir = os.path.join(D.DL, oid); os.makedirs(odir, exist_ok=True)
    ra0, dec0 = cfg["center"]; fov = cfg["fov"]
    nx = ny = 2048
    ps = fov * 3600 / nx
    binsz = 0.02                                   # deg in dec; RA bins scaled by 1/cos(dec0)
    rbin = binsz / math.cos(math.radians(dec0))
    q = (f"SELECT FLOOR(ra/{rbin:.6f}) AS ira, FLOOR((dec+90)/{binsz}) AS idec, COUNT(*) AS n, "
         "SUM(phot_g_mean_flux) AS fg, SUM(phot_bp_mean_flux) AS fbp, SUM(phot_rp_mean_flux) AS frp "
         "FROM gaiadr3.gaia_source "
         f"WHERE CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', {ra0}, {dec0}, {fov * 0.72:.3f})) = 1 "
         "AND phot_g_mean_mag BETWEEN 9.0 AND 21.0 AND phot_bp_mean_flux > 0 AND phot_rp_mean_flux > 0 "
         "AND (parallax_over_error < 5 OR parallax_over_error IS NULL) "
         f"AND (pmra IS NULL OR POWER(pmra - {cfg['pm'][0]}, 2) + POWER(pmdec - {cfg['pm'][1]}, 2) < {cfg['pm_r'] ** 2}) "
         "GROUP BY ira, idec")
    t = tap_async(q, os.path.join(odir, "gaia_binned.vot"))
    names, rows = votab.parse_any(t)
    a = np.array(rows, dtype=float)
    col = {n: i for i, n in enumerate(names)}
    ra = (a[:, col["ira"]] + 0.5) * rbin
    dec = (a[:, col["idec"]] + 0.5) * binsz - 90
    fg, fbp, frp = a[:, col["fg"]], a[:, col["fbp"]], a[:, col["frp"]]
    nstar = a[:, col["n"]].sum()
    # TAN grid
    hdr = {"CRVAL1": ra0, "CRVAL2": dec0, "CRPIX1": nx / 2 + 0.5, "CRPIX2": ny / 2 + 0.5, "CD1_1": -ps / 3600,
           "CD2_2": ps / 3600, "NAXIS1": nx, "NAXIS2": ny}
    w = D.Tan(hdr)
    x, y = w.world2pix(ra, dec)
    ix, iy = np.round(x).astype(int), np.round(y).astype(int)
    ok = (ix >= 0) & (ix < nx) & (iy >= 0) & (iy < ny)
    # AB nanomaggies per band
    nm = {}
    for k, f in (("BP", fbp), ("G", fg), ("RP", frp)):
        img = np.zeros((ny, nx))
        np.add.at(img, (iy[ok], ix[ok]), f[ok])
        nm[k] = img * 10 ** (-0.4 * (ZP_AB[k] - 22.5))
    # bins are ~ 3 px: smooth to remove the bin pattern (flux conserving)
    bpx = binsz * 3600 / ps
    for k in nm:
        nm[k] = D.blur(nm[k], 0.6 * bpx)
    cube = np.stack([nm["BP"], nm["G"], nm["RP"]])
    # matrix: Gaia BP, G, RP -> rgb, V, lux (continuum templates)
    # colour from BP and RP only: in the crowded Clouds the BP/RP windows (3.5 x 2.1") collect neighbours' light and
    # the summed BP+RP exceeds G by far more than for isolated stars, so a BP/G/RP fit leaves the template space
    # (it came out blue for a population with BP-RP = 1.0). BP-RP alone sets the colour; the level is scaled to V_T.
    M, diag = gaia_matrix(["BP", "RP"])
    cube_g = cube[1].copy()
    cube = cube[[0, 2]]
    yy, xx = np.mgrid[0:ny, 0:nx]
    r3 = configs_rc3(cfg["rc3"])
    a25 = 0.1 * 10 ** r3["log_d25"]; b25 = a25 / 10 ** r3["log_r25"]; pa = r3["position_angle"]
    prot, _ = P.ellipse_mask((ny, nx), w, ra0, dec0, a25, b25, pa, 1.1)
    border = (np.minimum(np.minimum(xx, nx - 1 - xx), np.minimum(yy, ny - 1 - yy)) < 0.1 * nx) & ~prot
    for k in range(len(cube)):
        cube[k] -= P.fit_background(cube[k], border, 2)
    voff = P.v_offset().get("sdss", {}).get("V_vega_minus_V_ab", 0.0)
    Vst = float(np.tensordot(M[3], cube, axes=1)[prot].sum())
    V_stars = 22.5 - 2.5 * math.log10(Vst) + voff
    # H-alpha (SHASSA, continuum corrected)
    sp = os.path.join(odir, "raw_SHASSA-CC.fits")
    D.skyview(sp, "SHASSA-CC", ra0, dec0, fov, fov, nx, ny)
    hs, ha = D.load_cube(sp)
    if ha.shape[1:] != (ny, nx):
        os.remove(sp); D.skyview(sp, "SHASSA-CC", ra0, dec0, fov, fov, nx, ny); hs, ha = D.load_cube(sp)
    # dR -> R; SkyView's Clip sampler conserves flux per pixel -> x (native 47.64" / output pixel)^2
    ha = ha[0] * 0.1 * (47.64 / ps) ** 2
    ws = D.Tan(hs)
    stars = D.gaia_field(os.path.join(odir, "gaia_bright.json"), ra0, dec0, fov * 0.72, 9.0)
    smask = np.zeros((ny, nx), bool)
    for s in stars:
        sx, sy = ws.world2pix(np.array([s["ra"]]), np.array([s["dec"]]))
        rr = max(1630.0 * 1.396 ** (-s["g"]) * 0.5, 100.0) / ps
        smask |= (xx - sx[0]) ** 2 + (yy - sy[0]) ** 2 <= rr * rr
    ha = P.fill_masked(ha - P.fit_background(D.small_median(ha, 2), border & ~smask, 2), smask)
    sm = D.blur(ha, 2.0); ns = D.mad_sigma(sm[border])
    ha = np.maximum(ha, 0) * np.clip((sm / ns - 2) / 2, 0, 1)
    Mem, comps, A, outc = C.emission_matrix("ps1", list("gri"), cfg["ratios"])
    pix_sr = (ps / 206264.806) ** 2
    red_W = ha * N.R_HA_W * pix_sr
    blue_W = red_W / cfg["ha_hb"]
    amps = np.stack([np.zeros_like(red_W), red_W, blue_W])
    rgb_em = np.tensordot(outc[:3], amps, axes=1).transpose(1, 2, 0)
    V_em_nmgy = float(np.tensordot(outc[3], amps, axes=1).sum())
    lux_em = float(np.tensordot(outc[4], amps, axes=1).sum())
    # catalogue total -> scale the stellar part so stars + emission = V_T
    V_T = r3["bt_mag"] - r3["bv_color_tot"]
    tot_nmgy = 10 ** (-0.4 * (V_T - voff - 22.5))
    k_st = max(tot_nmgy - V_em_nmgy, 0.5 * tot_nmgy) / Vst
    rgb_st = np.stack([np.tensordot(M[i], cube, axes=1) for i in range(3)], -1) * k_st
    # the resolved members (35-40 % of the light, crowded BP/RP) set the colour pattern; the integrated colour is set
    # to the catalogue (B-V)_T: per-channel gains so the flux-weighted mean equals a blackbody of that B-V
    bv_t = r3["bv_color_tot"]
    mean_before = C.norm_y(rgb_st.reshape(-1, 3).sum(0))
    T_bv, target = bv_target(bv_t)
    gains = np.asarray(target) / np.asarray(mean_before)
    rgb_st = rgb_st * gains
    # stellar noise floor
    Ys = rgb_st @ C.LUMA
    sms = D.blur(Ys, 2.0); nss = D.mad_sigma(sms[border])
    rgb_st *= np.clip((sms / nss - 2) / 2, 0, 1)[..., None]
    # convert emission rgb to the same units: rgb per nanomaggy of V is consistent through the matrices
    # (both are linear sRGB from the CIE functions of f_lambda in W m^-2 nm^-1); the stellar matrix rows give rgb per
    # nmgy of band flux in the same physical units because the templates are physical spectra.
    rgb = C.gamut_map(rgb_st + rgb_em); rgb[rgb < 0] = 0
    dist = np.minimum(np.minimum(xx, nx - 1 - xx), np.minimum(yy, ny - 1 - yy)) / (0.03 * nx)
    rgb *= (np.clip(dist, 0, 1) ** 2 * (3 - 2 * np.clip(dist, 0, 1)))[..., None]
    scale = 65535.0 / max(D.blur(rgb.max(axis=2), 0.7).max(), 1e-30)
    q = D.write_png16(os.path.join(odir, f"T_dso_{oid}.png"), np.clip(rgb * scale / 65535, 0, 1)[::-1])
    info = {"method": "Gaia DR3 member-star light (PM-selected, G 9-21, server-side binned 0.02 deg) + SHASSA H-alpha",
            "n_member_sources": int(nstar), "V_resolved_members_in_D25x1.1": V_stars, "V_T_catalogue": V_T,
            "resolved_fraction_of_V": float(Vst / tot_nmgy),
            "V_halpha_emission": 22.5 - 2.5 * math.log10(V_em_nmgy) + voff if V_em_nmgy > 0 else None,
            "Ha_flux_erg_cm2_s": float(red_W.sum() * 1e3), "lux_emission": lux_em,
            "y_sum": float((q @ C.LUMA).sum()), "image_center_ra_deg": ra0, "image_center_dec_deg": dec0,
            "image_fov_deg": [fov, fov], "pixscale_arcsec": ps, "npx": [nx, ny],
            "rgb_mean": [float(v) for v in C.norm_y(rgb.reshape(-1, 3).sum(0))],
            "gaia_matrix_fit": diag, "flux_fraction_in_image": 1.0,
            "rgb_members_bp_rp_before_gain": [float(v) for v in mean_before], "bv_target": bv_t,
            "bv_blackbody_T": T_bv, "colour_gains": [float(v) for v in gains]}
    P.save_preview(os.path.join(odir, f"preview_{oid}.jpg"), rgb[::-1])
    D.save_json(os.path.join(odir, "result.json"), {"cfg": cfg, "result": info})
    return info


def gaia_matrix(bands=("BP", "G", "RP")):
    import colour as Cc
    Cc.FILES["gaia"] = {"BP": "GAIA_GAIA3.Gbp", "G": "GAIA_GAIA3.G", "RP": "GAIA_GAIA3.Grp"}
    return Cc.continuum_matrix("gaia", list(bands))


def bv_target(bv):
    """linear sRGB (Y = 1) of the blackbody whose Johnson B-V equals bv. B-V(Vega) = B-V(AB through the Bessell curves)
    + offset fixed by the Sun's B-V = 0.65 [unverified, standard value]."""
    RB = np.interp(C.WL, *np.loadtxt(os.path.join(C.FILT, "Generic_Bessell.B.dat"))[:, :2].T * [[0.1], [1]], left=0, right=0)
    RV = C.response("bessell", "V")
    bv_ab = lambda sp: -2.5 * math.log10(C.fnu_ab(sp, RB) / C.fnu_ab(sp, RV))
    off = 0.65 - bv_ab(C.sun())
    Ts = np.geomspace(3000, 30000, 400)
    bvs = np.array([bv_ab(C.blackbody(T)) + off for T in Ts])
    T = float(np.interp(-bv, -bvs, Ts))
    return T, [float(v) for v in C.norm_y(C.rgb(C.blackbody(T)))]


def configs_rc3(name):
    return json.load(open(os.path.join(D.DL, "_meta", "meta_rc3.json")))[name]


if __name__ == "__main__":
    for oid in sys.argv[1:]:
        r = run(oid)
        print(oid, json.dumps({k: v for k, v in r.items() if k != "gaia_matrix_fit"}, indent=1))
