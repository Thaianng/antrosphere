// Sound made in the browser: engine rumble that thins out with the air, clunks, countdown beeps, explosions.
export class Sound {
  ctx: AudioContext | null = null; on = true; private master!: GainNode; private eng!: GainNode; private lp!: BiquadFilterNode; private sub!: GainNode; private noise!: AudioBuffer
  start() {
    if (this.ctx) { void this.ctx.resume(); return } const c = this.ctx = new AudioContext(); this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0; const cp = c.createDynamicsCompressor(); this.master.connect(cp).connect(c.destination)
    const n = c.sampleRate * 4, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = (l + 0.03 * w) / 1.03; d[i] = l * 2.6 + w * 0.08 }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true; this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900; this.eng = c.createGain(); this.eng.gain.value = 0; s.connect(this.lp).connect(this.eng).connect(this.master); s.start()
    const s2 = c.createBufferSource(); s2.buffer = b; s2.playbackRate.value = 0.33; s2.loop = true; this.sub = c.createGain(); this.sub.gain.value = 0; s2.connect(this.sub).connect(this.master); s2.start()
  }
  mute(m: boolean) { this.on = !m; if (this.ctx) this.master.gain.value = m ? 0 : 0.8 }
  /** thr 0…1, air = pressure ratio at the rocket (sound needs air; a little is kept as vibration through the structure). */
  engine(thr: number, air: number) { if (!this.ctx) return; const t = this.ctx.currentTime, k = Math.max(0.1, Math.sqrt(air)); this.eng.gain.setTargetAtTime(thr * 0.75 * k, t, 0.12); this.sub.gain.setTargetAtTime(thr * 1.5 * k, t, 0.12); this.lp.frequency.setTargetAtTime(260 + 1500 * air, t, 0.2) }
  beep(f = 880, d = 0.12, g = 0.14) { if (!this.ctx) return; const c = this.ctx, o = c.createOscillator(), a = c.createGain(), t = c.currentTime; o.frequency.value = f; o.type = 'sine'; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(a).connect(this.master); o.start(); o.stop(t + d) }
  private burst(dur: number, f0: number, f1: number, g: number, rate = 1) { if (!this.ctx) return; const c = this.ctx, s = c.createBufferSource(), a = c.createGain(), l = c.createBiquadFilter(), t = c.currentTime; s.buffer = this.noise; s.playbackRate.value = rate; l.type = 'lowpass'; l.frequency.setValueAtTime(f0, t); l.frequency.exponentialRampToValueAtTime(f1, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(l).connect(a).connect(this.master); s.start(t, Math.random() * 2); s.stop(t + dur) }
  boom() { this.burst(3.5, 2600, 60, 3.2, 0.7); this.burst(0.35, 7000, 400, 1.6, 1.6) }
  clunk() { this.burst(0.28, 1800, 120, 1.6, 0.9); this.beep(130, 0.25, 0.25) }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.beep(f, 0.5, 0.12), i * 130)) }
}
