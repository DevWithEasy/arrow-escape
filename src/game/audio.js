// Web Audio API sound engine — zero external audio files.
//
// Everything is synthesised at runtime, so the game ships no audio assets:
// there is no licensing risk, no network fetch, and nothing to precache.
// See AUDIO_LICENSE.md for the provenance statement.
//
// Signal graph:
//   sfx voices  -> sfxGain  -\
//                             >-- masterGain -> destination
//   music voices -> musicGain -/
//
// `masterGain` implements the global sound toggle; the two bus gains implement
// the independent SFX / Music volume sliders.
class AudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseBuffers = new Map();
    this.unlocked = false;
    this.musicVolume = 0.35;
    this.sfxVolume = 0.7;
    this.musicProfile = 'tutorial';
    this.musicTimer = null;
    this.musicStep = 0;
    this.nextNoteTime = 0;
    this.musicRunning = false;
  }

  // ---------------------------------------------------------------- lifecycle

  async suspend() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    try { await this.ctx.suspend(); } catch { /* suspension is optional */ }
  }

  async resume() {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'suspended') return;
    try { await this.ctx.resume(); } catch { /* a later gesture can resume */ }
  }

  /**
   * Create the AudioContext inside a real user gesture. iOS Safari only allows
   * audio to start from a gesture handler, so the UI calls this from the first
   * pointerdown/keydown rather than on mount.
   */
  unlock() {
    if (this.unlocked) return true;
    const ctx = this.ensure();
    if (!ctx) return false;
    this.unlocked = true;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }

  /** True when the environment can play audio at all (used by tests + UI). */
  get supported() {
    return typeof window !== 'undefined' && Boolean(window.AudioContext || window.webkitAudioContext);
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
      this.buildGraph();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  buildGraph() {
    const ctx = this.ctx;
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 1 : 0;
    this.sfxGain = ctx.createGain();
    this.sfxGain.gain.value = this.sfxVolume;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this.musicVolume;
    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);
  }

  // ------------------------------------------------------------------ volumes

  setEnabled(value) {
    this.enabled = Boolean(value);
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? 1 : 0, this.ctx.currentTime, 0.02);
    }
    if (!this.enabled) this.stopMusic();
  }

  setVolumes({ music, sfx } = {}) {
    if (Number.isFinite(music)) {
      this.musicVolume = clamp01(music);
      if (this.musicGain) this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.05);
    }
    if (Number.isFinite(sfx)) {
      this.sfxVolume = clamp01(sfx);
      if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  // ------------------------------------------------------------------- voices

  noiseBuffer(ctx, dur) {
    const cacheKey = `${ctx.sampleRate}:${dur}`;
    if (this.noiseBuffers.has(cacheKey)) return this.noiseBuffers.get(cacheKey);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    this.noiseBuffers.set(cacheKey, buffer);
    return buffer;
  }

  tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.12, vol = 0.18, delay = 0, bus = 'sfx' }) {
    if (!this.enabled) return;
    const ctx = this.ensure(); if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(bus === 'music' ? this.musicGain : this.sfxGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  noise({ dur = 0.25, vol = 0.12, freq = 1200, q = 0.8, delay = 0, sweepTo = null }) {
    if (!this.enabled) return;
    const ctx = this.ensure(); if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const buffer = this.noiseBuffer(ctx, dur);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const gain = ctx.createGain(); gain.gain.setValueAtTime(vol, t0); gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(this.sfxGain);
    src.start(t0);
  }

  // ---------------------------------------------------------------- sfx names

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
  combo(level = 2) {
    const base = 660 + Math.min(6, level) * 70;
    this.tone({ freq: base, freqEnd: base * 1.5, type: 'sine', dur: 0.16, vol: 0.13 });
  }
  cage() {
    this.noise({ dur: 0.3, vol: 0.1, freq: 900, sweepTo: 2600, q: 1.4 });
    [392, 523, 659].forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.11, delay: i * 0.08 }));
  }

  // ------------------------------------------------------------------- music

  /**
   * Switch the generative music profile. Chapter ids come from
   * src/game/chapters.js; unknown ids fall back to the tutorial profile.
   */
  setMusicProfile(id) {
    this.musicProfile = MUSIC_PROFILES[id] ? id : 'tutorial';
  }

  startMusic() {
    if (!this.enabled || this.musicRunning) return;
    const ctx = this.ensure(); if (!ctx) return;
    this.musicRunning = true;
    this.musicStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.08;
    this.musicTimer = setInterval(() => this.scheduleMusic(), 90);
    this.scheduleMusic();
  }

  stopMusic() {
    this.musicRunning = false;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }

  scheduleMusic() {
    if (!this.musicRunning || !this.ctx) return;
    const profile = MUSIC_PROFILES[this.musicProfile] || MUSIC_PROFILES.tutorial;
    const secondsPerStep = 60 / profile.bpm / 4; // 16th notes
    const horizon = this.ctx.currentTime + 0.35;
    let guard = 0;
    while (this.nextNoteTime < horizon && guard++ < 64) {
      this.playMusicStep(profile, this.musicStep, this.nextNoteTime);
      this.nextNoteTime += secondsPerStep;
      this.musicStep = (this.musicStep + 1) % 64;
    }
  }

  playMusicStep(profile, step, when) {
    const delay = Math.max(0, when - this.ctx.currentTime);
    const bar = Math.floor(step / 16);
    const chord = profile.chords[bar % profile.chords.length];

    // Pad chord at the top of each bar — slow attack, long release.
    if (step % 16 === 0) {
      chord.forEach((semi, i) => {
        this.musicTone({
          freq: profile.root * Math.pow(2, semi / 12),
          type: profile.wave, dur: 3.4, vol: profile.pad * (1 - i * 0.12), delay, attack: 0.9,
        });
      });
    }

    // Gentle arpeggio on off-beats, skipping some steps for air.
    if (step % 2 === 0 && (step / 2) % profile.arpEvery === 0) {
      const idx = (step / 2) % profile.scale.length;
      this.musicTone({
        freq: profile.root * 2 * Math.pow(2, profile.scale[idx] / 12),
        type: 'sine', dur: 0.9, vol: profile.arp, delay, attack: 0.05,
      });
    }

    // Soft low pulse every two bars to give the loop a heartbeat.
    if (step % 32 === 0) {
      this.musicTone({ freq: profile.root / 2, type: 'sine', dur: 1.6, vol: profile.pad * 0.9, delay, attack: 0.2 });
    }
  }

  musicTone({ freq, type = 'sine', dur = 1, vol = 0.05, delay = 0, attack = 0.05 }) {
    if (!this.enabled || !this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator(); const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(this.musicGain);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
}

function clamp01(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.min(1, Math.max(0, n));
}

// Generative music profiles, one per campaign chapter. Values are chosen to be
// calm enough for long play sessions: slow tempos, consonant intervals, low
// pad volume relative to the arpeggio.
export const MUSIC_PROFILES = Object.freeze({
  tutorial: { root: 220.00, bpm: 62, wave: 'sine',     pad: 0.055, arp: 0.030, arpEvery: 4, scale: [0, 2, 4, 7, 9],        chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]] },
  meadow:   { root: 261.63, bpm: 66, wave: 'triangle', pad: 0.050, arp: 0.032, arpEvery: 4, scale: [0, 2, 4, 7, 9],        chords: [[0, 4, 7], [7, 11, 14], [5, 9, 12], [0, 4, 7]] },
  river:    { root: 174.61, bpm: 70, wave: 'sine',     pad: 0.060, arp: 0.028, arpEvery: 6, scale: [0, 2, 4, 6, 7, 11],    chords: [[0, 4, 7, 11], [2, 5, 9], [0, 4, 7], [5, 9, 12]] },
  canyon:   { root: 196.00, bpm: 64, wave: 'triangle', pad: 0.058, arp: 0.034, arpEvery: 4, scale: [0, 2, 4, 5, 7, 9, 10], chords: [[0, 4, 7], [0, 5, 9], [3, 7, 10], [0, 4, 7]] },
  summit:   { root: 293.66, bpm: 58, wave: 'sine',     pad: 0.048, arp: 0.026, arpEvery: 8, scale: [0, 2, 4, 7, 9, 11],    chords: [[0, 4, 7, 11], [5, 9, 12], [7, 11, 14], [0, 4, 7]] },
  legend:   { root: 164.81, bpm: 54, wave: 'sine',     pad: 0.070, arp: 0.030, arpEvery: 6, scale: [0, 2, 3, 5, 7, 8, 10], chords: [[0, 3, 7], [5, 8, 12], [3, 7, 10], [0, 3, 7]] },
});

export const audio = new AudioEngine();
