"""Read the OSIRIS-APEX Apophis NPA CK (type 3), express attitude in J2000, fit the best
uniform (IAU-style) rotation, and export an hourly attitude table.

usage: python -I apophis_ck.py <ck.bc> <out_csv> <shape.obj>
"""
import math
import sys

import numpy as np

sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from daf_read import DAF  # noqa: E402
import meshtools as mt  # noqa: E402

EPS = math.radians(84381.448 / 3600.0)  # SPICE ECLIPJ2000 obliquity
# v_ecl = M @ v_j2000
M_J2E = np.array([[1, 0, 0], [0, math.cos(EPS), math.sin(EPS)], [0, -math.sin(EPS), math.cos(EPS)]])


def q2m(q):
    q0, q1, q2, q3 = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
    m = np.empty(q.shape[:-1] + (3, 3))
    m[..., 0, 0] = 1 - 2 * (q2 * q2 + q3 * q3)
    m[..., 0, 1] = 2 * (q1 * q2 - q0 * q3)
    m[..., 0, 2] = 2 * (q1 * q3 + q0 * q2)
    m[..., 1, 0] = 2 * (q1 * q2 + q0 * q3)
    m[..., 1, 1] = 1 - 2 * (q1 * q1 + q3 * q3)
    m[..., 1, 2] = 2 * (q2 * q3 - q0 * q1)
    m[..., 2, 0] = 2 * (q1 * q3 - q0 * q2)
    m[..., 2, 1] = 2 * (q2 * q3 + q0 * q1)
    m[..., 2, 2] = 1 - 2 * (q1 * q1 + q2 * q2)
    return m


def m2q(m):
    # SPICE-convention quaternion (w, x, y, z) for rotation matrix m (q2m inverse)
    tr = np.trace(m)
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2
        w = 0.25 * s
        x = (m[2, 1] - m[1, 2]) / s
        y = (m[0, 2] - m[2, 0]) / s
        z = (m[1, 0] - m[0, 1]) / s
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        w = (m[2, 1] - m[1, 2]) / s
        x = 0.25 * s
        y = (m[0, 1] + m[1, 0]) / s
        z = (m[0, 2] + m[2, 0]) / s
    elif m[1, 1] > m[2, 2]:
        s = math.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        w = (m[0, 2] - m[2, 0]) / s
        x = (m[0, 1] + m[1, 0]) / s
        y = 0.25 * s
        z = (m[1, 2] + m[2, 1]) / s
    else:
        s = math.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        w = (m[1, 0] - m[0, 1]) / s
        x = (m[0, 2] + m[2, 0]) / s
        y = (m[1, 2] + m[2, 1]) / s
        z = 0.25 * s
    q = np.array([w, x, y, z])
    return q if w >= 0 else -q


def read_ck3(path):
    f = DAF(path)
    ts, qs, avs = [], [], []
    for dc, ic in f.summaries():
        inst, ref, typ, hasav, a0, a1 = [int(x) for x in ic]
        assert typ == 3 and ref == 17, (typ, ref)
        arr = f.array(a0, a1)
        n = int(arr[-1])
        rs = 7 if hasav else 4
        recs = arr[: n * rs].reshape(n, rs)
        t = arr[n * rs: n * rs + n] / 1000.0  # artificial SCLK: ticks = TDB ms past J2000
        ts.append(t)
        qs.append(recs[:, :4])
        if hasav:
            avs.append(recs[:, 4:7])
    t = np.concatenate(ts)
    q = np.concatenate(qs)
    av = np.concatenate(avs) if avs else None
    order = np.argsort(t, kind="stable")
    return t[order], q[order], (av[order] if av is not None else None)


def radec(v):
    v = v / np.linalg.norm(v, axis=-1, keepdims=True)
    return np.degrees(np.arctan2(v[..., 1], v[..., 0])) % 360, np.degrees(np.arcsin(v[..., 2]))


def iau_matrix(ra, dec, w):
    """J2000 -> body matrix of the IAU model (radians)."""
    def rz(a):
        c, s = np.cos(a), np.sin(a)
        return np.array([[c, s, 0], [-s, c, 0], [0, 0, 1]])

    def rx(a):
        c, s = np.cos(a), np.sin(a)
        return np.array([[1, 0, 0], [0, c, s], [0, -s, c]])
    return rz(w) @ rx(math.pi / 2 - dec) @ rz(math.pi / 2 + ra)


def main():
    ck, out_csv, shape = sys.argv[1], sys.argv[2], sys.argv[3]
    t, q, av = read_ck3(ck)
    print("CK samples", len(t), "span days", t[0] / 86400, t[-1] / 86400, "step s", np.median(np.diff(t)))
    C = q2m(q) @ M_J2E  # J2000 -> body
    # hourly resample (nearest sample; CK step is 15 min, take every 4th)
    step = int(round(3600 / np.median(np.diff(t))))
    idx = np.arange(0, len(t), step)
    with open(out_csv, "w", newline="\n") as fh:
        fh.write("# Apophis attitude from %s\n" % ck.replace("\\", "/").split("/")[-1])
        fh.write("# d = days past J2000 TDB; quaternion (w,x,y,z) SPICE convention: C = q2m(q) maps J2000(ICRF) vectors into the APOPHIS_CK body frame (frame of shape.obj)\n")
        fh.write("d,qw,qx,qy,qz\n")
        for i in idx:
            qq = m2q(C[i])
            fh.write("%.6f,%.9f,%.9f,%.9f,%.9f\n" % (t[i] / 86400.0, *qq))
    print("wrote", out_csv, len(idx), "rows")

    # angular momentum direction: use inertia of shape (uniform density) in body frame
    v, f = mt.read_obj(shape)
    vol, cen, _ = mt.mass_props(v, f)
    I = mt.inertia(v, f, cen)
    w_eig, vec = np.linalg.eigh(I)
    print("shape principal moments rel", w_eig / w_eig.max())
    print("principal axes (cols, min->max) in body frame\n", np.round(vec, 3))
    if av is not None:
        # CK av is expressed in the reference frame (ECLIPJ2000)
        om_body = np.einsum("nij,nj->ni", q2m(q), av)
        Lb = om_body @ I.T
        L_ref = np.einsum("nji,nj->ni", C, Lb)  # back to J2000
        ra, de = radec(L_ref)
        print("L dir (shape inertia) J2000 RA/Dec median", np.median(ra), np.median(de), "spread", np.ptp(ra), np.ptp(de))
        wmag = np.degrees(np.linalg.norm(av, axis=1)) * 86400
        print("|omega| deg/day min/median/max", wmag.min(), np.median(wmag), wmag.max())

    z_j = C[:, 2, :]
    for lab, sel in (("pre-EGA (<2029-04-13.9)", t < 9.3e8 - 0), ("all", t > -1e20)):
        pass
    tega = (np.datetime64("2029-04-13T21:45:03") - np.datetime64("2000-01-01T12:00:00")).astype("timedelta64[s]").astype(float) + 69.184
    print("EGA epoch TDB s past J2000", tega)
    res = {}
    for lab, sel in (("pre", t < tega), ("post", t > tega)):
        if sel.sum() < 10:
            continue
        tt, CC = t[sel], C[sel]
        # mean body +Z direction (short/max-moment axis) and its spread about L
        ra, de = radec(CC[:, 2, :])
        zmean = CC[:, 2, :].mean(0)
        zmean /= np.linalg.norm(zmean)
        ang = np.degrees(np.arccos(np.clip(CC[:, 2, :] @ zmean, -1, 1)))
        print(lab, "mean body+Z dir RA/Dec", radec(zmean), "angle body+Z to mean: min/mean/max", ang.min(), ang.mean(), ang.max())
        # fit uniform rotation about pole p = zmean: W(t) = angle of body +X projected in plane, unwrap
        p = zmean
        ra0, de0 = [math.radians(x) for x in radec(p)]
        B = iau_matrix(ra0, de0, 0.0)  # J2000 -> (pole frame with W=0)
        X = CC[:, 0, :] @ B.T  # body +X in pole frame
        W = np.unwrap(np.arctan2(X[:, 1], X[:, 0]))
        d = tt / 86400.0
        A = np.vstack([np.ones_like(d), d]).T
        coef, *_ = np.linalg.lstsq(A, W, rcond=None)
        resid = np.degrees(W - A @ coef)
        print(lab, "uniform fit: W0 %.4f deg, Wdot %.6f deg/day (P=%.4f h); W residual rms %.1f max %.1f deg" % (
            math.degrees(coef[0]) % 360, math.degrees(coef[1]), 360 / math.degrees(coef[1]) * 24, resid.std(), np.abs(resid).max()))
        # full attitude error of the uniform model
        errs = []
        for k in range(0, len(tt), 24):
            Rf = iau_matrix(ra0, de0, coef[0] + coef[1] * d[k])
            Rd = Rf @ CC[k].T
            errs.append(math.degrees(math.acos(np.clip((np.trace(Rd) - 1) / 2, -1, 1))))
        errs = np.array(errs)
        print(lab, "attitude error of uniform model: median %.1f, 90%% %.1f, max %.1f deg" % (np.median(errs), np.percentile(errs, 90), errs.max()))
        res[lab] = (radec(p), math.degrees(coef[0]) % 360, math.degrees(coef[1]))
    print("RESULT", res)


if __name__ == "__main__":
    main()
