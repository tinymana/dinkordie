// Placeholder sound: short synthesized tones through the Web Audio API.
// No samples, no library. Real effects, music and commentary arrive in Phase 2.
export class Sound {
  private ctx: AudioContext | null = null;
  private muted = false;

  unlock(): void {
    try { this.ctx ??= new AudioContext(); void this.ctx.resume(); } catch { this.ctx = null; }
  }
  toggle(): void { this.muted = !this.muted; }

  private tone(f0: number, f1: number, dur: number, type: OscillatorType, gain: number, delay = 0): void {
    const c = this.ctx;
    if (!c || this.muted) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  hit(power: number): void { this.tone(900 * power, 380, 0.07, 'square', 0.16); this.tone(220, 110, 0.05, 'triangle', 0.2); }
  bounce(): void { this.tone(420, 240, 0.06, 'triangle', 0.14); }
  net(): void { this.tone(160, 70, 0.18, 'sawtooth', 0.12); }
  sideOut(): void { this.tone(330, 220, 0.18, 'square', 0.1); }
  point(mine: boolean): void {
    const notes = mine ? [523, 659, 784] : [392, 330, 262];
    notes.forEach((n, i) => this.tone(n, n, 0.12, 'square', 0.1, i * 0.1));
  }
}
