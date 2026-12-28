// Web Audio API sound synth — zero external audio files
class AudioEngine {
  constructor() { this.ctx = null; this.enabled = true; }
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.12, vol = 0.18, delay = 0 }) {
    if (!this.enabled) return;
    const ctx = this.ensure(); if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  noise({ dur = 0.25, vol = 0.12, freq = 1200, q = 0.8, delay = 0, sweepTo = null }) {
    if (!this.enabled) return;
    const ctx = this.ensure(); if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const gain = ctx.createGain(); gain.gain.setValueAtTime(vol, t0); gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
    src.start(t0);
  }
  click() { this.tone({ freq: 620, freqEnd: 880, type: 'sine', dur: 0.07, vol: 0.12 }); }
  pop() { this.tone({ freq: 380, freqEnd: 760, type: 'triangle', dur: 0.1, vol: 0.2 }); this.noise({ dur: 0.08, vol: 0.06, freq: 1800 }); }
  whoosh(streak = 1) {
    const value = Math.max(1, Number(streak) || 1);
    const pitch = 1 + Math.min(0.5, (value - 1) * 0.04);
    this.noise({ dur: 0.32, vol: 0.16, freq: 500 * pitch, sweepTo: 2600 * pitch, q: 1.2 });
    this.tone({ freq: 320 * pitch, freqEnd: 920 * pitch, type: 'sine', dur: 0.28, vol: 0.1 });
  }
  error() {
    this.tone({ freq: 180, freqEnd: 90, type: 'square', dur: 0.22, vol: 0.14 });
    this.tone({ freq: 140, freqEnd: 70, type: 'sawtooth', dur: 0.2, vol: 0.07, delay: 0.02 });
  }
  erase(streak = 1) {
    const value = Math.max(1, Number(streak) || 1);
    const pitch = 1 + Math.min(0.35, (value - 1) * 0.03);
    this.noise({ dur: 0.22, vol: 0.14, freq: 2400 * pitch, sweepTo: 400 * pitch });
    this.tone({ freq: 900 * pitch, freqEnd: 200 * pitch, type: 'triangle', dur: 0.2, vol: 0.1 });
  }
  wand() { [523, 659, 784, 1047].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.14, delay: i * 0.07 })); }
  hint() { this.tone({ freq: 880, type: 'sine', dur: 0.12, vol: 0.12 }); this.tone({ freq: 1175, type: 'sine', dur: 0.16, vol: 0.12, delay: 0.09 }); }
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.16, delay: i * 0.11 })); }
  lose() { [392, 330, 262, 196].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.25, vol: 0.14, delay: i * 0.14 })); }
  heart() { this.tone({ freq: 740, freqEnd: 990, type: 'sine', dur: 0.14, vol: 0.14 }); }
}
export const audio = new AudioEngine();
