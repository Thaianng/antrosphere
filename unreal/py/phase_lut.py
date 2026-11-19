"""Run with system Python: the phase-angle correction of every body's surface law → source/universe/T_PhaseLUT.png
(+ source/universe/phase_rows.json).

The materials normalise their law (Lommel–Seeliger 2μ0/(μ0+μ) for regolith, Lambert μ0 for cloud decks) so the disc at
zero phase has the body's geometric albedo p. Neither law has a real body's phase curve: an LS sphere keeps 38 % of its
full-phase light at quarter phase where the Moon keeps 8 %, so its Bond albedo would be 1.64 p (Enceladus above 1);
a Lambert planet is right at full phase but too bright at large phases. Each body gets a factor
    f(α) = p_obs Φ_obs(α) / (p_model Φ_law(α))
applied per pixel with the local phase angle α (Sun–surface–camera): for a far body α is the same over the disc, so its
disc-integrated light follows the observed curve exactly; close up it gives the opposition surge (the bright halo
around the antisolar point). Φ_obs comes from Data/phase_curves.json (Δmag on an α grid, published curves; see
tests/phase_curves.md); Φ_law is integrated here numerically from the shader's own formulas.

Texture: one row per body, 256 columns at α = 180°·u² (fine near opposition), 16-bit grey = (log2 f + 8) / 16."""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "Antrosphere" / "Data"
OUT = ROOT / "source" / "universe"
W = 256
LOG_RANGE = 8.0


def disc_phase(law, alphas, n=600):
    """Disc-integrated brightness of a sphere whose radiance ∝ law(μ0, μ), normalised to 1 at α = 0."""
    # visible hemisphere (camera on +z) on an equal-area grid of the projected disc: x, y in the unit disc
    g = (np.arange(n) + 0.5) / n * 2 - 1
    x, y = np.meshgrid(g, g)
    inside = x * x + y * y < 1
    x, y = x[inside], y[inside]
    z = np.sqrt(1 - x * x - y * y)          # μ (projected-area weighting is already the grid's)
    out = []
    for a in np.radians(alphas):
        mu0 = x * math.sin(a) + z * math.cos(a)
        lit = mu0 > 0
        out.append(law(mu0[lit], z[lit]).sum())
    out = np.array(out)
    return out / out[0]


LAWS = {"ls": lambda mu0, mu: 2 * mu0 / (mu0 + mu), "lambert": lambda mu0, mu: mu0}


def main():
    phot = json.loads((DATA / "photometry.json").read_text(encoding="utf-8"))
    pc = json.loads((DATA / "phase_curves.json").read_text(encoding="utf-8"))
    grid = np.array(pc["alpha_deg"], dtype=float)
    u = (np.arange(W) + 0.5) / W
    alpha = 180.0 * u * u
    alpha[0] = 0.0
    law_phi = {k: disc_phase(f, alpha) for k, f in LAWS.items()}
    # analytic checks: LS 1 − sin(α/2) tan(α/2) ln cot(α/4); Lambert (sin α + (π − α) cos α) / π
    a90 = np.array([0.0, 90.0])
    ls90 = disc_phase(LAWS["ls"], a90)[1]
    lb90 = disc_phase(LAWS["lambert"], a90)[1]
    print(f"law check at 90°: LS {ls90:.4f} (analytic {1 - math.sin(math.pi/4) * math.tan(math.pi/4) * math.log(1 / math.tan(math.pi/8)):.4f}), "
          f"Lambert {lb90:.4f} (analytic {1 / math.pi:.4f})")
    earth = phot["earth"]
    rows, img = {}, []
    for i, (bid, rec) in enumerate(sorted(pc["bodies"].items())):
        ph = phot["bodies"][bid]
        law = ph["model"]
        p_model = ph["p"] if law == "ls" else min(1.0, 1.5 * ph["p"]) * 2 / 3
        if bid == "earth":
            p_model = earth["bond_albedo"] * 2 / 3    # Earth's map + clouds are calibrated to the Bond albedo, Lambertian
        obs = 10 ** (-0.4 * np.interp(alpha, grid, np.array(rec["dmag"], dtype=float)))
        with np.errstate(divide="ignore", invalid="ignore"):
            f = ph["p"] * obs / (p_model * law_phi[law])
        f = np.where(np.isfinite(f), f, 2 ** -LOG_RANGE)
        lf = np.clip(np.log2(np.maximum(f, 1e-30)), -LOG_RANGE, LOG_RANGE)
        img.append(np.round((lf + LOG_RANGE) / (2 * LOG_RANGE) * 65535).astype(np.uint16))
        rows[bid] = i
        # phase integral of the rendered body (p · q should be its Bond albedo)
        aa = np.linspace(0, 180, 1801)
        q = 2 * np.trapezoid(np.interp(aa, grid, 10 ** (-0.4 * np.array(rec["dmag"], dtype=float))) * np.sin(np.radians(aa)), np.radians(aa))
        def at(d):
            return float(np.interp(d, alpha, f))
        print(f"{bid:11s} {law:7s} f(0)={at(0):.2f} f(30)={at(30):.2f} f(90)={at(90):.2f} f(150)={at(150):.2f}  "
              f"rendered Bond {ph['p'] * q:.3f} (lit. {rec.get('bond_albedo')})")
    H = len(img)
    Image.fromarray(np.array(img), mode="I;16").save(OUT / "T_PhaseLUT.png")
    (OUT / "phase_rows.json").write_text(json.dumps({"rows": rows, "height": H, "log_range": LOG_RANGE}, indent=1))
    print("wrote", OUT / "T_PhaseLUT.png", W, "x", H)


if __name__ == "__main__":
    main()
