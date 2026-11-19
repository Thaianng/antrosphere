"""Derive IAU W0 at J2000 from a DAMIT spin (lambda, beta, P, t0, phi0); compare with IAUspin."""
import math
import sys

import numpy as np

sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
import apophis_ck as a  # noqa: E402


def Rz(x):
    c, s = math.cos(x), math.sin(x)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def Ry(x):
    c, s = math.cos(x), math.sin(x)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def iau_from_damit(lam, bet, P, t0, phi0, jd=2451545.0):
    ph = math.radians(phi0) + 2 * math.pi / (P / 24) * (jd - t0)
    Bd = a.M_J2E.T @ Rz(math.radians(lam)) @ Ry(math.radians(90 - bet)) @ Rz(ph)
    z, x = Bd[:, 2], Bd[:, 0]
    node = np.cross([0, 0, 1], z)
    node /= np.linalg.norm(node)
    W = math.degrees(math.atan2(np.dot(np.cross(node, x), z), np.dot(node, x))) % 360
    return math.degrees(math.atan2(z[1], z[0])) % 360, math.degrees(math.asin(z[2])), W, 360 / (P / 24)


for lab, sp in (("101 Torppa/Durech", (35, -12, 7.81323, 2433827.77154, 0)), ("102 Hanus/Carry", (32, -11, 7.81322, 2433827.77154, 0)),
                ("4395 Marsset", (42, -15, 7.81322, 2433827.77154, 0))):
    print(lab, ["%.4f" % x for x in iau_from_damit(*sp)])
