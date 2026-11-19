"""Merge per-object results into unreal/tests/dso_catalog.json.

Every number carries a trust label in a sibling "<key>_trust" string:
  [src]        read in the named catalogue / service output
  [calc]       computed here (from [src] inputs unless stated)
  [summary]    from a search-engine summary only
  [unverified] from memory
"""
import json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dsolib as D, configs, objects

ROOT = os.path.dirname(os.path.dirname(D.DL))
OUT = os.path.join(ROOT, "tests", "dso_catalog.json")
META = os.path.join(D.DL, "_meta")

LIC = {
    "sdss": "SDSS DR9 imaging (via Legacy Surveys viewer): free to use with acknowledgement, https://www.sdss.org/collaboration/#image-use",
    "ls-dr10": "DESI Legacy Imaging Surveys DR10: public, acknowledgement required, https://www.legacysurvey.org/acknowledgment/",
    "ps1": "Pan-STARRS1 DR1 stacks (via Legacy Surveys viewer): public, acknowledgement to the PS1 Science Consortium / MAST",
    "SHASSA-CC": "SHASSA (Gaustad et al. 2001), via NASA SkyView: free with acknowledgement (Las Cumbres Observatory)",
    "H-Alpha Comp": "Finkbeiner (2003) full-sky H-alpha composite (VTSS, SHASSA, WHAM), via NASA SkyView: public domain",
    "gaia": "Gaia DR3 (ESA/Gaia/DPAC), CC BY-SA 3.0 IGO",
}
SURVEY_REF = {
    "sdss": "SDSS DR9 (Ahn et al. 2012) frames in nanomaggies, coadded by the Legacy Surveys viewer (fits-cutout, layer=sdss)",
    "ls-dr10": "DESI Legacy Imaging Surveys DR10 (Dey et al. 2019), nanomaggies, fits-cutout layer=ls-dr10",
    "ps1": "Pan-STARRS1 DR1 stacks (Chambers et al. 2016), fits-cutout layer=ps1",
}
SCOTOPIC = ("At night-sky light levels the eye works with rods (scotopic vision) and sees no colour: to the naked eye or in "
            "a small telescope these objects look grey. rgb is the photopic colour a long linear exposure records "
            "(a 'true colour' image), for exposures at which the renderer shows the object in colour.")

# distances not in a reachable catalogue: literature values from memory -> [unverified]
NEB_DIST = {"m42": (414, "Menten et al. 2007 (VLBA parallax)"), "m8": (1250, "Arias et al. 2006 (NGC 6530)"),
            "m20": (1200, "Kuhn et al. 2019 Gaia (approx.)"), "m16": (1740, "Hillenbrand et al. 1993"),
            "m17": (1980, "Xu et al. 2011 (maser parallax)"), "ngc2237": (1500, "Kuhn et al. 2019 Gaia (approx.)"),
            "ngc7000": (795, "Kuhn et al. 2020 (Gaia)"), "ngc1499": (450, "Lada et al. 2009"),
            "ic1805": (2100, "Gaia-based, approx."), "ic1848": (2100, "Gaia-based, approx."),
            "ic1396": (925, "Sicilia-Aguilar et al. 2019 (Gaia), approx."), "veil": (725, "Fesen et al. 2021"),
            "horsehead": (400, "Orion B, approx."), "ngc3372": (2350, "Smith 2006"),
            "ngc2070": (49590, "Pietrzynski et al. 2019 (LMC)"), "m1": (2000, "Trimble 1973")}


# processed but not delivered (see tests/dso_research.md, "Not delivered")
EXCLUDE = {
    "m31": "SDSS M31 scans: per-frame sky subtraction leaves bright and dark strips across the disc; PS1 and DR10 remove the disc; no clean linear mosaic reachable -> keep M31 in the background map",
    "m32": "sits on M31's disc; its SDSS field carries M31's strip residuals; M31 itself not delivered",
    "m110": "as M32 (inside M31, strip residuals)",
    "sculptor_dsph": "DR10 sky subtraction removes most of the 40' smooth light (image V 9.3 vs V_T ~8.6, half the light outside the growth-curve field)",
    "fornax_dsph": "DR10 sky subtraction removes most of the smooth light (image V 9.0 vs V_T 7.4) and a bright-star bleed crosses the centre",
    "ngc869": "HYG (V < 9) already holds most of the light: image V 6.6 vs total 4.3",
    "ngc884": "HYG (V < 9) already holds most of the light: image V 6.8 vs total 4.4",
    "horsehead": "PS1 detail has a saturation trail across IC 434; SHASSA alone (48\") does not show the Horsehead",
    "veil": "only the 6' Finkbeiner composite covers it: the thin filaments become a blob",
    "ngc7293": "DR10 per-CCD sky steps around the 16' Helix; image V 9.0 vs catalogue ~7.3",
    "m71": "rich Milky Way field: the image holds 3x the cluster's catalogued light (field stars fainter than the Gaia limit and not separable by proper motion)",
    "m28": "bulge field: image 0.9 mag brighter than Harris V_t (unremoved field stars)",
    "ngc5128": "DR10 covers only two thirds of the field (no PS1/SDSS at dec -43)",
}


def messier(oid):
    if not oid.startswith("m") or not oid[1:].isdigit():
        return None
    return configs.MS.get("M " + oid[1:])


def leda():
    p = os.path.join(META, "hyperleda_raw.txt")
    lines = open(p, encoding="latin1").read().splitlines()
    sep = [l for l in lines if l.startswith("#---")][0]
    hdr = [l for l in lines if l.startswith("#objname")][0]
    spans, i = [], 0
    for seg in sep[1:].split(" "):
        spans.append((i + 1, i + 1 + len(seg))); i += len(seg) + 1
    names = [hdr[a:b].strip() for a, b in spans]
    names[0] = "objname"
    out = {}
    for l in lines:
        if l.startswith("#") or not l.strip():
            continue
        row = {n: l[a:b].strip() for n, (a, b) in zip(names, spans)}
        out[row["objname"]] = row
    return out


def comb(vs):
    return -2.5 * math.log10(sum(10 ** (-0.4 * v) for v in vs))


def load_result(oid):
    p = os.path.join(D.DL, oid, "result.json")
    if not os.path.exists(p) or not os.path.exists(os.path.join(D.DL, oid, f"T_dso_{oid}.png")):
        return None
    return json.load(open(p))


def common_image(e, oid, r):
    e["image"] = f"source/dso_dl/{oid}/T_dso_{oid}.png"
    e["image_center_ra_deg"] = round(r["image_center_ra_deg"], 6)
    e["image_center_dec_deg"] = round(r["image_center_dec_deg"], 6)
    e["image_fov_deg"] = [round(x, 6) for x in r["image_fov_deg"]]
    e["image_trust"] = "[calc] TAN projection centred on image_center, north up, east left; first PNG row = north"
    e["image_px"] = r.get("npx")
    e["y_sum"] = round(r["y_sum"], 1)
    e["y_sum_trust"] = "[calc] sum of 0.2126R+0.7152G+0.0722B over all pixels, raw 16-bit units"
    e["png_format"] = "16-bit RGB, linear light (no sRGB curve), linear sRGB/Rec.709 primaries, D65"


def galaxy_entry(gid, name, rc3n, hl, L):
    res = load_result(gid)
    if res is None:
        return None
    cfg, r = res["cfg"], res["result"]
    rc = configs.RC3[rc3n]
    e = {"name": name, "type": "galaxy"}
    e["ra_deg"], e["dec_deg"] = round(rc["ra"], 5), round(rc["dec"], 5)
    e["radec_trust"] = "[src] RC3 (de Vaucouleurs et al. 1991) via HEASARC TAP"
    # distance
    lrow = L.get(hl, {})
    ungc = configs._j("meta_ungc.json").get(gid, {})
    if lrow.get("mod0"):
        mu = float(lrow["mod0"])
        e["distance_pc"] = round(10 ** (mu / 5 + 1))
        e["distance_trust"] = f"[src] HyperLEDA mod0 = {mu} (+/- {lrow.get('e_mod0')}), mean of redshift-independent distances [calc] -> pc"
    elif ungc.get("distance"):
        e["distance_pc"] = round(ungc["distance"] * 1e6)
        e["distance_trust"] = f"[src] Updated Nearby Galaxy Catalog (Karachentsev et al. 2013), {ungc.get('distance_method')}"
    # magnitude
    bt, bv = rc.get("bt_mag"), rc.get("bv_color_tot")
    if bt is not None and bv is not None:
        v = bt - bv
        vt_txt = f"[src] RC3 B_T {bt} and (B-V)_T {bv}; V_T = B_T - (B-V)_T [calc]"
    elif gid == "fornax_dsph":
        v = float(lrow.get("vt") or 7.4); vt_txt = "[src] HyperLEDA vt (RC3 has no (B-V)_T)"
    elif gid == "sculptor_dsph":
        v = 8.6; vt_txt = "[unverified] Mateo 1998 V_T ~ 8.6 (RC3 B_T 10.5 has no colour and is inconsistent)"
    else:
        return None
    inc = r.get("galaxies_included", [])
    if inc:
        v_all = comb([v] + [g["V_T"] for g in inc])
        vt_txt += "; plus galaxies inside the image: " + ", ".join(
            f"{g['name']} V {g['V_T']:.2f}{' (B-V assumed 0.8)' if g['BV_assumed'] else ''}" for g in inc) + \
            f"; combined [calc]"
        e["vmag_main_galaxy"] = round(v, 2)
        v = v_all
    e["vmag_total"] = round(v, 2)
    e["vmag_total_trust"] = vt_txt
    if r.get("neighbours_masked"):
        e["masked_in_image"] = [m["dso_id"] for m in r["neighbours_masked"]]
        e["masked_in_image_note"] = "these catalogue objects have their own entry: blanked here (filled with the local smooth light)"
    a, b = cfg["size_arcmin"]
    e["size_arcmin"] = [round(a, 2), round(b, 2)]
    e["size_trust"] = f"[src] RC3 log D25 {rc.get('log_d25')}, log R25 {rc.get('log_r25')} (B 25 mag/arcsec^2 isophote) [calc] -> arcmin"
    e["pa_deg"] = cfg["pa_deg"]
    e["pa_trust"] = "[src] RC3 position angle, east of north" if rc.get("position_angle") not in (None, -32768) else "[calc] RC3 gives no PA (face-on); 0"
    common_image(e, gid, r)
    e["flux_fraction_in_image"] = round(r["flux_fraction_in_image"], 4)
    e["flux_fraction_trust"] = "[calc] elliptical growth curve of the cleaned image with an exponential tail beyond the field"
    e["colour"] = colour_block(r, cfg)
    e["flux_check"] = flux_check(r, v)
    e["star_removal"] = star_block(r)
    e["survey"] = cfg["layer"]
    e["survey_reason"] = cfg.get("layer_reason")
    e["sources"] = ["RC3 via HEASARC", "HyperLEDA (Makarov et al. 2014)", SURVEY_REF.get(cfg["layer"], cfg["layer"]),
                    "Gaia DR3 (foreground stars)"] + (["chromaticity: " + SURVEY_REF[cfg["chroma_from"]]] if cfg.get("chroma_from") else [])
    e["licence"] = LIC.get(cfg["layer"], "") + ("; " + LIC[cfg["chroma_from"]] if cfg.get("chroma_from") else "")
    return e


def colour_block(r, cfg):
    c = {"rgb_mean": [round(x, 4) for x in r["rgb_mean"]],
         "rgb_mean_trust": "[calc] flux-weighted mean of the image, linear sRGB normalised to luminance 1",
         "per_pixel": True, "scotopic_note": SCOTOPIC}
    if cfg.get("colour_model") == "continuum":
        c["method"] = ("per-pixel linear map from the survey's calibrated band fluxes (%s) to CIE 1931 XYZ -> linear sRGB, "
                       "least-squares over smooth continua (blackbodies 3000-25000 K reddened E(B-V) 0-0.5 by CCM89, "
                       "and the solar spectrum) through the survey filter curves (SVO); median colour residual %.1f%%, "
                       "Sun reproduced to ~1%%; gamut-mapped toward white at constant luminance"
                       % (r.get("bands"), 100 * r.get("colour", {}).get("fit", {}).get("median_rel_resid", 0)))
        if r.get("colour_anchor"):
            ca = r["colour_anchor"]
            c["method"] += ("; only two bands: the mean colour is then set by per-channel gains %s to a blackbody of the "
                            "catalogue B-V %s (%s, T = %.0f K) [calc]" % ([round(x, 3) for x in ca["gains"]], ca["bv_catalogue"],
                                                                       ca["bv_source"], ca["blackbody_T"]))
        if r.get("chroma_from"):
            c["method"] += f"; chromaticity taken from {r['chroma_from']['layer']} ({r['chroma_from']['bands']}), luminance from {cfg['layer']}"
    else:
        c["method"] = ("emission-line model: per pixel, three components (flat f_nu continuum, H-alpha family, "
                       "H-beta/[O III] family) solved from the g, r, i fluxes; intra-family line ratios from the "
                       "literature; spectrum integrated with CIE 1931 2-degree functions -> linear sRGB, gamut-mapped "
                       "toward white at constant luminance")
        c["line_ratios"] = cfg.get("line_ratios") or cfg.get("ratios")
        c["line_ratios_trust"] = "[unverified] typical observed values from the spectroscopic literature, from memory; they set only the colour within each line family"
    return c


def flux_check(r, vcat):
    out = {}
    for k in ("V_ap_before_stars", "V_ap_after_stars", "V_field_before_stars", "V_field_after_stars", "V_final_field"):
        if r.get(k) is not None:
            out[k] = round(r[k], 3)
    if vcat is not None and r.get("V_field_after_stars"):
        out["delta_field_after_minus_catalogue"] = round(r["V_field_after_stars"] - vcat, 3)
    out["trust"] = ("[calc] synthetic Johnson V from the calibrated survey fluxes (V_AB from the band fluxes, "
                    "V(Vega)-V_AB fitted to Gaia DR3 synthetic photometry, colour-dependent); aperture = 1.5 x D25 ellipse")
    return out


def star_block(r):
    return {"light_removed_fraction_aperture": None if r.get("star_light_removed_frac_aperture") is None else round(r["star_light_removed_frac_aperture"], 4),
            "light_removed_fraction_field": None if r.get("star_light_removed_frac_field") is None else round(r["star_light_removed_frac_field"], 4),
            "gaia_sources_masked": r.get("gaia_masked"), "pixel_fraction_filled": round(r.get("star_pixels_frac", 0), 4),
            "trust": "[calc] V-band light in the aperture before/after removal of Gaia DR3 foreground stars and compact residuals"}


def globular_entry(gid, name, hn):
    res = load_result(gid)
    if res is None:
        return None
    cfg, r = res["cfg"], res["result"]
    h = configs.GC[hn]
    ms = None
    for k, m in configs.MS.items():
        if m.get("alt_name", "").replace(" ", "") == hn.replace(" ", ""):
            ms = m
    e = {"name": name, "type": "globular"}
    e["ra_deg"], e["dec_deg"] = round(h["ra"], 5), round(h["dec"], 5)
    e["radec_trust"] = "[src] Harris (1996, 2010 edition) via HEASARC"
    e["distance_pc"] = round(h["helio_distance"] * 1000)
    e["distance_trust"] = "[src] Harris 2010 heliocentric distance"
    e["vmag_total"] = h["vmag"]
    e["vmag_total_trust"] = "[src] Harris 2010 integrated V_t"
    rh = h.get("half_light_radius")
    dim = float(ms["dimension"]) if ms and str(ms.get("dimension", "")).replace(".", "").isdigit() else 2 * rh * 4
    ell = h.get("ellipticity") or 0.0
    e["size_arcmin"] = [round(dim, 2), round(dim * (1 - ell), 2)]
    e["size_trust"] = ("[src] apparent diameter from the HEASARC Messier table; minor axis from Harris ellipticity [calc]"
                       if ms else "[calc] 8 half-light radii (Harris r_h)")
    e["half_light_radius_arcmin"] = rh
    e["pa_deg"] = 0.0
    e["pa_trust"] = "[calc] not catalogued; round to within the ellipticity"
    common_image(e, gid, r)
    e["flux_fraction_in_image"] = round(r["flux_fraction_in_image"], 4)
    e["flux_fraction_trust"] = "[calc] growth curve"
    e["colour"] = colour_block(r, cfg)
    e["flux_check"] = flux_check(r, h["vmag"])
    e["star_removal"] = star_block(r)
    e["star_removal"]["members"] = ("kept: the cluster's own resolved stars (Gaia proper motion within 1.5 mas/yr + 3 sigma "
                                    "of the cluster mean %s mas/yr); removed: non-members, stars with G < 9.5 (drawn by HYG)"
                                    % (r.get("cluster_pm_masyr"),))
    e["survey"] = cfg["layer"]
    e["sources"] = ["Harris 2010 via HEASARC", SURVEY_REF.get(cfg["layer"]), "Gaia DR3"]
    e["licence"] = LIC.get(cfg["layer"], "")
    return e


def pn_entry(gid, name, pnn):
    res = load_result(gid)
    if res is None:
        return None
    cfg, r = res["cfg"], res["result"]
    p = configs.PN.get(pnn, {})
    e = {"name": name, "type": "planetary"}
    e["ra_deg"], e["dec_deg"] = round(p["ra"], 5), round(p["dec"], 5)
    e["radec_trust"] = "[src] Strasbourg-ESO Catalogue of Galactic PNe (Acker et al. 1992) via HEASARC"
    if p.get("distance_1"):
        e["distance_pc"] = round(p["distance_1"] * 1000)
        e["distance_trust"] = "[src] Acker et al. 1992 compilation (first listed); modern Gaia parallaxes can differ by tens of per cent"
    v = r.get("V_final_field")
    e["vmag_total"] = round(v, 2) if v and v < 50 else None
    e["vmag_total_trust"] = "[calc] synthetic Johnson V of the image (survey-calibrated line + continuum fluxes, stars removed)"
    e["log_Hbeta_flux_cgs"] = p.get("log_hbeta_flux")
    e["log_Hbeta_trust"] = "[src] Acker et al. 1992"
    d = (p.get("opt_diameter") or 60) / 60
    e["size_arcmin"] = [round(d, 3), round(d, 3)]
    e["size_trust"] = "[src] Acker et al. 1992 optical diameter (bright shell; faint haloes extend further)"
    e["pa_deg"] = 0.0
    e["pa_trust"] = "[calc] not catalogued"
    common_image(e, gid, r)
    e["flux_fraction_in_image"] = round(r["flux_fraction_in_image"], 4)
    e["flux_fraction_trust"] = "[calc] growth curve"
    e["colour"] = colour_block(r, cfg)
    e["flux_check"] = flux_check(r, None)
    e["star_removal"] = star_block(r)
    e["survey"] = cfg["layer"]
    e["sources"] = ["Acker et al. 1992 via HEASARC", SURVEY_REF.get(cfg["layer"]), "Gaia DR3"]
    e["licence"] = LIC.get(cfg["layer"], "")
    return e


def neb_entry(oid):
    res = load_result(oid)
    if res is None:
        return None
    cfg, r = res["cfg"], res["result"]
    e = {"name": cfg["name"], "type": cfg["type"]}
    e["ra_deg"], e["dec_deg"] = cfg["center"]
    e["radec_trust"] = "[unverified] approximate centre of the bright nebulosity"
    ms = messier(oid)
    if ms:
        e["ra_deg"], e["dec_deg"] = round(ms["ra"], 5), round(ms["dec"], 5)
        e["radec_trust"] = "[src] HEASARC Messier catalogue"
        e["vmag_catalogue_visual"] = round(ms["vmag"], 2)
        e["vmag_catalogue_trust"] = "[src] HEASARC Messier catalogue (visual estimate, not photometry; for comparison only)"
    if oid in NEB_DIST:
        e["distance_pc"] = NEB_DIST[oid][0]
        e["distance_trust"] = f"[unverified] {NEB_DIST[oid][1]}"
    e["vmag_total"] = round(r["V_synthetic"], 2) if r.get("V_synthetic") else None
    e["vmag_total_trust"] = ("[calc] synthetic Johnson V of the calibrated H-alpha map (rayleigh x solid angle) and the "
                             "line + continuum model; inside the image field")
    e["vmag_photopic_equiv"] = round(r["V_photopic_equiv"], 2) if r.get("V_photopic_equiv") else None
    e["vmag_photopic_equiv_trust"] = "[calc] -2.5 log10(E / 2.54e-6 lux), E = photopic illuminance of the model spectrum: use this for line emitters if the renderer converts V to lux with the stellar factor"
    e["halpha_flux_erg_cm2_s"] = r.get("Ha_flux_erg_cm2_s")
    e["halpha_flux_trust"] = "[calc] from the survey map (+ PS1 detail), observed (not dereddened)"
    e["size_arcmin"] = cfg["size"]
    e["size_trust"] = "[unverified] extent of the bright nebulosity" + (f" (Sharpless {cfg['sh2']})" if cfg.get("sh2") else "")
    e["pa_deg"] = cfg["pa"]
    e["pa_trust"] = "[calc] footprint orientation, irregular object"
    common_image(e, oid, r)
    e["flux_fraction_in_image"] = 1.0
    e["flux_fraction_trust"] = "[calc] vmag_total is measured inside the image field by construction"
    e["colour"] = {"rgb_mean": [round(x, 4) for x in r["rgb_mean"]],
                   "rgb_mean_trust": "[calc] flux-weighted mean, linear sRGB, luminance 1",
                   "line_mix_rgb_raw": [round(x, 4) for x in r["rgb_line_mix_raw"]],
                   "line_mix_rgb_gamut_mapped": [round(x, 4) for x in r["rgb_line_mix_gamut"]],
                   "method": ("emission lines: H-alpha family (H-alpha, [N II] 6548/6583, [S II] 6716/6731, He I, [O I], "
                              "[Ar III], [O II] 7325) and H-beta family (H-beta, H-gamma, H-delta, [O III] 4959/5007, He II, "
                              "He I, [Ne III], [O II] 3727) with literature ratios; the blue/red family balance and the "
                              "continuum are measured per pixel from Pan-STARRS g, r, i where available ("
                              + str(r.get("detail_used")) + "), else from the literature H-alpha/H-beta; CIE 1931 -> "
                              "linear sRGB, gamut-mapped toward white at constant luminance"),
                   "line_ratios": cfg["ratios"], "literature": cfg["lit"],
                   "line_ratios_trust": "[unverified] typical observed values from the spectroscopic literature, from memory",
                   "blue_over_red_family": r.get("blue_over_red_global"), "per_pixel": bool(r.get("detail_used")),
                   "scotopic_note": SCOTOPIC}
    e["survey"] = cfg["survey"] + (" + PS1 detail" if r.get("detail_used") else "")
    e["survey_saturated_px"] = r.get("survey_saturated_px")
    e["sources"] = [{"SHASSA-CC": "SHASSA (Gaustad et al. 2001)", "H-Alpha Comp": "Finkbeiner 2003 composite"}[cfg["survey"]]] + \
        (["Pan-STARRS1 DR1 g r i (detail and colour)"] if r.get("detail_used") else []) + ["Gaia DR3 (star masks)"]
    e["licence"] = LIC[cfg["survey"]] + ("; " + LIC["ps1"] if r.get("detail_used") else "")
    return e


def main():
    L = leda()
    cat = {"_doc": open(os.path.join(HERE, "catalog_doc.txt"), encoding="utf-8").read(), "objects": {}}
    for gid, name, rc3n, hl in objects.GALAXIES:
        if gid in ("lmc", "smc"):
            e = cloud_entry(gid)
        else:
            e = galaxy_entry(gid, name, rc3n, hl, L)
        if e:
            cat["objects"][gid] = e
    for gid, name, hn in objects.GLOBULARS:
        e = globular_entry(gid, name, hn)
        if e:
            cat["objects"][gid] = e
    for gid, name, pnn in objects.PLANETARIES:
        e = pn_entry(gid, name, pnn)
        if e:
            cat["objects"][gid] = e
    import nebula
    for oid in nebula.NEB:
        if oid in configs.EXTRA:
            continue            # re-done with process.py (M42 from SDSS)
        e = neb_entry(oid)
        if e:
            cat["objects"][oid] = e
    for oid in configs.EXTRA:
        e = extra_entry(oid)
        if e:
            cat["objects"][oid] = e
    for oid in list(cat["objects"]):
        if oid in EXCLUDE:
            del cat["objects"][oid]
    extra = os.path.join(META, "extra_entries.json")
    if os.path.exists(extra):
        for k, v in json.load(open(extra)).items():
            if load_result(k):
                cat["objects"][k] = v
    sk = os.path.join(META, "skymap_check.json")
    if os.path.exists(sk):
        s = json.load(open(sk))
        for k, e in cat["objects"].items():
            if k in s:
                x = s[k]
                e["background_map"] = {"map_excess_lux": x["map_excess_lux"], "fraction_of_object_light_in_map": x["fraction_in_map"],
                                       "trust": "[calc] skymap_check.py: excess of T_Sky_Diffuse.png inside the footprint over the surrounding annulus"}
                if (x["fraction_in_map"] or 0) > 0.15 or max(e["size_arcmin"]) > 60:
                    e["mask_ellipse"] = {"ra_deg": e["ra_deg"], "dec_deg": e["dec_deg"],
                                         "axes_arcmin": [round(1.2 * e["size_arcmin"][0], 1), round(1.2 * e["size_arcmin"][1], 1)],
                                         "pa_deg": e["pa_deg"],
                                         "note": "blank the background map inside this ellipse (feather the edge) when the quad is drawn"}
    cat["not_delivered"] = EXCLUDE
    contained = {"m32": "m31", "m110": "m31", "ngc2070": "lmc"}
    for k, parent in contained.items():
        if k in cat["objects"] and parent in cat["objects"]:
            o = cat["objects"][k]
            o["inside"] = parent
            o["inside_note"] = (f"lies inside {parent}'s image. {parent}'s image has this object blanked "
                                if k != "ngc2070" else "lies inside the LMC image, which keeps 30 Doradus (its light is part of the LMC's V_T). ")
            o["inside_note"] += "Blank this ellipse in the parent quad when this quad is drawn, or draw only one of them."
            o["parent_mask_ellipse"] = {"ra_deg": o["ra_deg"], "dec_deg": o["dec_deg"],
                                        "axes_arcmin": [round(1.2 * o["size_arcmin"][0], 2), round(1.2 * o["size_arcmin"][1], 2)],
                                        "pa_deg": o["pa_deg"]}
    D.save_json(OUT, cat)
    print("objects:", len(cat["objects"]))


EXTRA_SRC = {
    "m42": ["SDSS DR9 g r i (Orion scans) via the Legacy Surveys viewer", "Gaia DR3 (star masks)", "HEASARC Messier catalogue"],
    "m1": ["Pan-STARRS1 DR1 g r i", "Gaia DR3 (star masks)", "HEASARC Messier catalogue"],
    "m78": ["SDSS DR9 g r i via the Legacy Surveys viewer", "Gaia DR3 (star masks)", "HEASARC Messier catalogue"],
    "m11": ["Pan-STARRS1 DR1 g r i", "Gaia DR3 (members by proper motion)", "HEASARC Messier catalogue"],
}
EXTRA_DIST = {"m42": (414, "Menten et al. 2007 (VLBA parallax)"), "m1": (2000, "Trimble 1973"),
              "m78": (400, "Orion B, approx."), "m11": (1877, "Harris-type isochrone distance, approx.")}


def extra_entry(oid):
    """objects of configs.EXTRA run through process.py (M42, M1, M78, M11)."""
    res = load_result(oid)
    if res is None:
        return None
    cfg, r = res["cfg"], res["result"]
    ms = messier(oid)
    e = {"name": cfg["name"], "type": cfg["type"]}
    if ms:
        e["ra_deg"], e["dec_deg"] = round(ms["ra"], 5), round(ms["dec"], 5)
        e["radec_trust"] = "[src] HEASARC Messier catalogue"
    else:
        e["ra_deg"], e["dec_deg"] = cfg["center"]
        e["radec_trust"] = "[unverified]"
    d = EXTRA_DIST.get(oid)
    if d:
        e["distance_pc"] = d[0]
        e["distance_trust"] = f"[unverified] {d[1]}"
    v = r.get("V_final_field")
    e["vmag_total"] = round(v, 2)
    e["vmag_total_trust"] = ("[calc] synthetic Johnson V of the image (calibrated survey fluxes, foreground stars removed)"
                             + ("; cluster members with G < 9.5 are excluded (HYG draws them)" if cfg["kind"] == "globular" else ""))
    if r.get("V_photopic_equiv"):
        e["vmag_photopic_equiv"] = round(r["V_photopic_equiv"], 2)
        e["vmag_photopic_equiv_trust"] = "[calc] -2.5 log10(E / 2.54e-6 lux) from the per-pixel photopic illuminance"
    if r.get("Ha_flux_erg_cm2_s") is not None:
        e["halpha_flux_erg_cm2_s"] = r["Ha_flux_erg_cm2_s"]
        e["halpha_flux_trust"] = "[calc] H-alpha amplitude of the three-component fit, observed (not dereddened)"
        e["continuum_fraction_of_V"] = None if r.get("continuum_frac_of_V") is None else round(r["continuum_frac_of_V"], 3)
        e["continuum_fraction_trust"] = "[calc] flat-f_nu (or power-law) continuum component of the fit, share of V"
    if ms:
        e["vmag_catalogue_visual"] = round(ms["vmag"], 2)
        e["vmag_catalogue_trust"] = "[src] HEASARC Messier catalogue (visual estimate; for comparison)"
        dim = ms.get("dimension", "")
        try:
            parts = [float(x) for x in dim.upper().split("X")]
            e["size_arcmin"] = [parts[0], parts[-1]]
            e["size_trust"] = "[src] HEASARC Messier catalogue dimension"
        except ValueError:
            pass
    if "size_arcmin" not in e:
        e["size_arcmin"] = cfg["size_arcmin"]
        e["size_trust"] = "[unverified]"
    e["pa_deg"] = cfg["pa_deg"]
    e["pa_trust"] = "[unverified] footprint orientation" if cfg["pa_deg"] else "[calc] not catalogued; 0"
    common_image(e, oid, r)
    e["flux_fraction_in_image"] = round(r.get("flux_fraction_in_image", 1.0), 4)
    e["flux_fraction_trust"] = ("[calc] growth curve" if cfg.get("growth", True)
                                else "[calc] vmag_total is measured inside the image field by construction")
    e["colour"] = colour_block(r, cfg)
    if cfg.get("colour_model") == "emission":
        e["colour"]["continuum_shape"] = cfg.get("continuum", "flatnu") + (f", reddened E(B-V) {cfg.get('ebv_cont')} [unverified]" if cfg.get("ebv_cont") else "")
    e["flux_check"] = flux_check(r, ms["vmag"] if ms else None)
    e["star_removal"] = star_block(r)
    e["survey"] = cfg["layer"]
    e["survey_reason"] = cfg.get("layer_reason")
    e["sources"] = EXTRA_SRC.get(oid, [SURVEY_REF.get(cfg["layer"], cfg["layer"])])
    e["licence"] = LIC.get(cfg["layer"], "") + "; " + LIC["gaia"]
    return e


def cloud_entry(gid):
    res = load_result(gid)
    if res is None:
        return None
    cfg, r = res["cfg"], res["result"]
    rc = configs.RC3[cfg["rc3"]]
    ungc = configs._j("meta_ungc.json").get(gid, {})
    e = {"name": cfg["name"], "type": "galaxy"}
    e["ra_deg"], e["dec_deg"] = round(rc["ra"], 5), round(rc["dec"], 5)
    e["radec_trust"] = "[src] RC3 via HEASARC"
    e["distance_pc"] = round(ungc.get("distance", 0.05) * 1e6)
    e["distance_trust"] = f"[src] Updated Nearby Galaxy Catalog (Karachentsev et al. 2013), {ungc.get('distance_method')}"
    e["vmag_total"] = round(rc["bt_mag"] - rc["bv_color_tot"], 2)
    e["vmag_total_trust"] = f"[src] RC3 B_T {rc['bt_mag']}, (B-V)_T {rc['bv_color_tot']}; V_T [calc]"
    a = 0.1 * 10 ** rc["log_d25"]; b = a / 10 ** rc["log_r25"]
    e["size_arcmin"] = [round(a, 1), round(b, 1)]
    e["size_trust"] = "[src] RC3 D25, R25 [calc]"
    e["pa_deg"] = rc["position_angle"]
    e["pa_trust"] = "[src] RC3"
    common_image(e, gid, r)
    e["flux_fraction_in_image"] = 1.0
    e["flux_fraction_trust"] = "[calc] field 14 deg (LMC) / 8 deg (SMC) holds the D25 disc; outer stellar halo beyond is not included"
    e["colour"] = {"rgb_mean": [round(x, 4) for x in r["rgb_mean"]], "per_pixel": True,
                   "method": ("stars: summed Gaia BP and RP fluxes of proper-motion members per 0.02 deg bin -> linear sRGB with "
                              "the continuum matrix fitted through the Gaia DR3 passbands (G left out: crowding inflates BP/RP); "
                              "the integrated colour is then set by per-channel gains %s to a blackbody of the RC3 (B-V)_T = %s "
                              "(T = %.0f K, Sun B-V 0.65 [unverified] fixes the Vega offset) [calc]; emission: SHASSA H-alpha "
                              "with the line model (H-alpha/H-beta %.1f, line ratios %s [unverified])"
                              % ([round(g, 3) for g in r.get("colour_gains", [])], r.get("bv_target"), r.get("bv_blackbody_T", 0),
                                 cfg["ha_hb"], cfg["ratios"])),
                   "scotopic_note": SCOTOPIC}
    e["flux_check"] = {"V_resolved_members": round(r["V_resolved_members_in_D25x1.1"], 2),
                       "resolved_fraction_of_V_T": round(r["resolved_fraction_of_V"], 3),
                       "V_halpha_emission": None if r.get("V_halpha_emission") is None else round(r["V_halpha_emission"], 2),
                       "trust": "[calc] Gaia DR3 BP/RP fluxes (AB zero points of Riello et al. 2021 [unverified]) through the colour matrix; crowding inflates BP/RP, so the resolved fraction is an upper bound; the image is scaled to V_T"}
    e["star_removal"] = {"method": "foreground stars excluded by Gaia parallax (S/N > 5) and proper motion (outside the Cloud's mean PM +/- %.1f mas/yr); members with G < 9 left to the HYG catalogue" % cfg["pm_r"]}
    e["survey"] = "Gaia DR3 member-star flux map + SHASSA H-alpha"
    e["sources"] = ["RC3", "UNGC", "Gaia DR3 (ESA TAP, server-side aggregation)", "SHASSA (Gaustad et al. 2001)"]
    e["licence"] = LIC["gaia"] + "; " + LIC["SHASSA-CC"]
    return e


if __name__ == "__main__":
    main()
