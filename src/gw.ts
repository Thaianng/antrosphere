// Two black holes spiralling together (GW150914): the leading-order (quadrupole) inspiral, which holds until the holes
// nearly touch, then the new hole's ringdown. Times in real seconds, sizes in km.
const T_SUN = 4.925491e-6 // G M☉ / c³, s
const L_SUN = 1.476625 // G M☉ / c², km
export const C_KMS = 299792.458

export function binary(m1: number, m2: number, mf: number, fStart: number, fRing: number, tauRing: number) {
  const M = m1 + m2, Tc = M * ((m1 * m2) / (M * M)) ** 0.6 * T_SUN // chirp mass, in seconds
  const tau = (f: number) => (5 / 256) * (Math.PI * f) ** (-8 / 3) * Tc ** (-5 / 3) // time left before merger at GW frequency f
  const freq = (t: number) => (1 / Math.PI) * (5 / 256 / t) ** (3 / 8) * Tc ** (-5 / 8)
  const sepAt = (f: number) => M * L_SUN * (Math.PI * f * M * T_SUN) ** (-2 / 3) // Kepler, orbit at half the GW frequency
  const rs1 = 2 * m1 * L_SUN, rs2 = 2 * m2 * L_SUN, rsf = 2 * mf * L_SUN
  // the holes touch (horizons meet) when the separation falls to rs1 + rs2
  const fMerge = ((rs1 + rs2) / (M * L_SUN)) ** (-3 / 2) / (Math.PI * M * T_SUN)
  const t0 = tau(fStart), tMerge = t0 - tau(fMerge) // real seconds from the start
  const phaseAt = (t: number) => -2 * (t / (5 * Tc)) ** (5 / 8) // GW phase with t left to coalescence
  const phiM = phaseAt(t0 - tMerge), aM = (fMerge / fStart) ** (2 / 3)
  /** GW phase (rad), amplitude (1 at merger), frequency (Hz) and separation (km) at real time t from the start. */
  function at(t: number) {
    if (t < tMerge) {
      const left = t0 - t, f = freq(left)
      return { phase: phaseAt(left), amp: (f / fStart) ** (2 / 3) / aM, f, sep: sepAt(f), merged: false }
    }
    const s = t - tMerge
    return { phase: phiM + 2 * Math.PI * fRing * s, amp: Math.exp(-s / tauRing), f: fRing, sep: 0, merged: true }
  }
  return { at, t0, tMerge, rs1, rs2, rsf, m1, m2, M }
}

/** GW150914: 36 + 29 M☉ → 62 M☉ (3 M☉ radiated), seen from 30 Hz; ringdown at ~250 Hz, damped in ~4 ms. */
export const gw150914 = () => binary(36, 29, 62, 30, 251, 0.004)
