import assert from 'node:assert/strict';
import { audio, MUSIC_PROFILES } from '../src/game/audio.js';
import { CHAPTERS } from '../src/game/chapters.js';

/**
 * Audio engine verification against a fake Web Audio graph.
 *
 * Covers the Phase 4 audio contract: bus routing (SFX vs Music), volume
 * clamping, the global mute, gesture-based unlocking, graceful degradation when
 * Web Audio is unavailable, and chapter music profiles.
 */
class FakeParam {
  constructor(value) { this.value = value; }
  setValueAtTime(v) { this.value = v; return this; }
  linearRampToValueAtTime(v) { this.value = v; return this; }
  exponentialRampToValueAtTime(v) { this.value = v; return this; }
  setTargetAtTime(v) { this.value = v; return this; }
}
class FakeNode {
  constructor() { this.connections = []; this.gain = new FakeParam(1); }
  connect(target) { this.connections.push(target); return target; }
}
class FakeOscillator extends FakeNode {
  constructor() { super(); this.frequency = new FakeParam(440); this.type = 'sine'; this.started = false; this.stopped = false; }
  start() { this.started = true; }
  stop() { this.stopped = true; }
}
class FakeBufferSource extends FakeNode {
  constructor() { super(); this.started = false; }
  start() { this.started = true; }
}
class FakeBiquad extends FakeNode {
  constructor() { super(); this.frequency = new FakeParam(1000); this.Q = new FakeParam(1); }
}
class FakeAudioContext {
  constructor() {
    this.state = 'running'; this.sampleRate = 48000; this.currentTime = 0;
    this.destination = new FakeNode();
    this.created = [];
  }
  track(node) { this.created.push(node); return node; }
  createGain() { return this.track(new FakeNode()); }
  createOscillator() { return this.track(new FakeOscillator()); }
  createBufferSource() { return this.track(new FakeBufferSource()); }
  createBiquadFilter() { return this.track(new FakeBiquad()); }
  createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  resume() { this.state = 'running'; return Promise.resolve(); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
}

function installWindow(withAudio) {
  globalThis.window = withAudio ? { AudioContext: FakeAudioContext } : {};
  audio.ctx = null;
  audio.unlocked = false;
  audio.stopMusic();
  audio.enabled = true;
  audio.musicVolume = 0.35;
  audio.sfxVolume = 0.7;
  audio.musicProfile = 'tutorial';
}

// ---- 1. Graceful degradation when Web Audio is unavailable -----------------
installWindow(false);
assert.equal(audio.supported, false, 'supported should be false without AudioContext');
assert.equal(audio.unlock(), false, 'unlock should report failure when audio is unavailable');
assert.equal(audio.ensure(), null, 'ensure should return null when audio is unavailable');
// Every public sound must be a safe no-op rather than throwing.
for (const name of ['click', 'pop', 'whoosh', 'error', 'erase', 'wand', 'hint', 'win', 'lose', 'heart', 'combo', 'cage']) {
  assert.doesNotThrow(() => audio[name](), `${name}() should degrade safely`);
}
audio.startMusic();
assert.equal(audio.musicRunning, false, 'music should not start without an audio context');

// ---- 2. Graph construction and bus routing ---------------------------------
installWindow(true);
assert.equal(audio.supported, true);
const ctx = audio.ensure();
assert.ok(ctx instanceof FakeAudioContext, 'ensure should create the context');
assert.ok(audio.masterGain && audio.sfxGain && audio.musicGain, 'all three bus gains should exist');
// Buses must feed the master, and the master must feed the destination.
assert.ok(audio.sfxGain.connections.includes(audio.masterGain), 'sfxGain should feed masterGain');
assert.ok(audio.musicGain.connections.includes(audio.masterGain), 'musicGain should feed masterGain');
assert.ok(audio.masterGain.connections.includes(ctx.destination), 'masterGain should feed the destination');

// SFX voices route through sfxGain.
const sfxBefore = ctx.created.length;
audio.pop();
const sfxGainNodes = ctx.created.slice(sfxBefore).filter(n => n.connections.includes(audio.sfxGain));
assert.ok(sfxGainNodes.length >= 1, 'SFX should route through sfxGain');
assert.ok(!ctx.created.slice(sfxBefore).some(n => n.connections.includes(audio.musicGain)), 'SFX must not leak into the music bus');

// Music voices route through musicGain.
const musicBefore = ctx.created.length;
audio.playMusicStep(MUSIC_PROFILES.tutorial, 0, ctx.currentTime);
const musicGainNodes = ctx.created.slice(musicBefore).filter(n => n.connections.includes(audio.musicGain));
assert.ok(musicGainNodes.length >= 3, 'a bar should schedule a pad chord on the music bus');
assert.ok(!ctx.created.slice(musicBefore).some(n => n.connections.includes(audio.sfxGain)), 'music must not leak into the SFX bus');

// ---- 3. Volumes and mute ---------------------------------------------------
audio.setVolumes({ music: 0.5, sfx: 0.25 });
assert.equal(audio.musicVolume, 0.5);
assert.equal(audio.sfxVolume, 0.25);
assert.equal(audio.musicGain.gain.value, 0.5);
assert.equal(audio.sfxGain.gain.value, 0.25);

audio.setVolumes({ music: 4, sfx: -2 });
assert.equal(audio.musicVolume, 1, 'music volume should clamp to 1');
assert.equal(audio.sfxVolume, 0, 'SFX volume should clamp to 0');
audio.setVolumes({ music: NaN, sfx: undefined });
assert.equal(audio.musicVolume, 1, 'NaN should not corrupt the music volume');
assert.equal(audio.sfxVolume, 0, 'undefined should not corrupt the SFX volume');

audio.setEnabled(false);
assert.equal(audio.enabled, false);
assert.equal(audio.masterGain.gain.value, 0, 'mute should zero the master gain');
const mutedBefore = ctx.created.length;
audio.pop();
assert.equal(ctx.created.length, mutedBefore, 'muted audio should not allocate voices');
audio.setEnabled(true);
assert.equal(audio.masterGain.gain.value, 1, 'unmuting should restore the master gain');

// ---- 4. Gesture unlock -----------------------------------------------------
installWindow(true);
assert.equal(audio.unlocked, false, 'audio should start locked');
assert.equal(audio.unlock(), true, 'unlock should succeed when audio is available');
assert.equal(audio.unlocked, true);
assert.equal(audio.unlock(), true, 'unlock should be idempotent');

// ---- 5. Music scheduler lifecycle -----------------------------------------
installWindow(true);
audio.setMusicProfile('canyon');
assert.equal(audio.musicProfile, 'canyon');
audio.setMusicProfile('not-a-chapter');
assert.equal(audio.musicProfile, 'tutorial', 'unknown profiles should fall back to tutorial');

audio.startMusic();
assert.equal(audio.musicRunning, true, 'startMusic should mark the loop running');
assert.ok(audio.musicTimer, 'startMusic should schedule a timer');
const startedTimer = audio.musicTimer;
audio.startMusic();
assert.equal(audio.musicTimer, startedTimer, 'startMusic should be idempotent');
audio.stopMusic();
assert.equal(audio.musicRunning, false);
assert.equal(audio.musicTimer, null, 'stopMusic should clear the timer');

// Muting must stop the loop so no voices are scheduled while muted.
audio.startMusic();
audio.setEnabled(false);
assert.equal(audio.musicRunning, false, 'muting should stop the music loop');

// ---- 6. Every chapter has a music profile ----------------------------------
for (const ch of CHAPTERS) {
  const profile = MUSIC_PROFILES[ch.id];
  assert.ok(profile, `chapter "${ch.id}" should have a music profile`);
  assert.ok(profile.root > 50 && profile.root < 1000, `${ch.id} root should be audible`);
  assert.ok(profile.bpm >= 40 && profile.bpm <= 100, `${ch.id} tempo should stay calm`);
  assert.ok(profile.chords.length >= 2, `${ch.id} should have a chord progression`);
  for (const chord of profile.chords) {
    assert.ok(chord.length >= 2 && chord.length <= 4, `${ch.id} chords should be 2-4 notes`);
    for (const semi of chord) assert.ok(Number.isInteger(semi) && semi >= 0, `${ch.id} chord intervals should be positive integers`);
  }
  assert.ok(profile.scale.length >= 3, `${ch.id} should have a scale for the arpeggio`);
}
// Profiles must actually differ, otherwise "chapter variation" is a lie.
const signatures = new Set(Object.values(MUSIC_PROFILES).map(p => `${p.root}:${p.bpm}:${p.chords.length}`));
assert.ok(signatures.size >= 5, `chapter music should vary, got ${signatures.size} distinct signatures`);

console.log(`Verified audio graph routing, volume clamping, mute, gesture unlock, music scheduling and ${Object.keys(MUSIC_PROFILES).length} chapter music profiles.`);
