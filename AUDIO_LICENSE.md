# Audio provenance and licence

## Summary

Arrow Escape ships **no audio files**. Every sound and every note of music is
generated at runtime in the browser by `src/game/audio.js` using the Web Audio
API. There are no `.mp3`, `.ogg`, `.wav`, `.m4a` or any other media assets in
the repository, the build output, or the service-worker precache.

## What that means for licensing

| Question | Answer |
|---|---|
| Third-party samples or recordings used? | No |
| Third-party music tracks used? | No |
| Attribution required? | No |
| Royalty or sync licence required? | No |
| Copyleft obligations triggered? | No |
| Files to precache for offline play? | None — synthesis needs no assets |

Because no external recording is ever copied, there is no sample clearance,
no Creative Commons attribution chain, and no per-territory music licensing
exposure. This was a deliberate Phase 4 decision: a procedural engine removes an
entire class of launch-blocking legal risk for a small team.

## Sound effects

The SFX set is a small, fixed vocabulary synthesised from oscillators and
filtered noise:

| Name | Character | Used for |
|---|---|---|
| `click` | short sine blip | UI buttons, toggles |
| `pop` | triangle + noise | free gift claim |
| `whoosh` | band-passed noise sweep, pitch rises with combo | successful arrow exit |
| `erase` | descending noise + triangle | Eraser removal |
| `wand` | four-note ascending triangle arpeggio | Magic Wand |
| `hint` | two-note sine | Hint reveal |
| `error` | square + sawtooth, falling | blocked arrow |
| `heart` | rising sine | revive |
| `cage` | noise sweep + three-note triangle | rescue cage opened |
| `combo` | pitched sine | combo milestone |
| `win` | seven-note ascending triangle | level complete |
| `lose` | four-note falling triangle | out of hearts |

All SFX route through the `sfxGain` bus, so the Sound Effects volume slider
controls them independently of music.

## Music

Six generative profiles live in `MUSIC_PROFILES`, one per campaign chapter
(`tutorial`, `meadow`, `river`, `canyon`, `summit`, `legend`). Each defines a
root frequency, a calm tempo (54–70 BPM), a pad waveform, a chord progression,
an arpeggio scale and per-voice volumes.

The scheduler runs on a 90 ms lookahead loop and schedules 16th notes up to
350 ms ahead, which keeps timing accurate even when the main thread is busy
rendering a large board. Music runs only during uninterrupted play: it stops
when a modal opens, when generation is in progress, when the sound toggle is
off, or when the tab is hidden.

Music routes through the `musicGain` bus and is controlled by the Music volume
slider.

## Mixing and safety limits

- `masterGain` implements the global sound toggle; muting zeroes it and also
  stops the music scheduler so no voices are allocated while muted.
- Volume values are clamped to 0–1 in the engine **and** in the save
  normaliser, so a corrupted save cannot push gain above unity.
- The context is created lazily and only from a real user gesture
  (`audio.unlock()` is wired to the first `pointerdown`/`keydown`), which is
  required for iOS Safari.
- If `AudioContext` is unavailable, every public method degrades to a no-op and
  the game continues silently. This is covered by `scripts/verify-audio.mjs`.

## Adding audio later

If a real recorded asset is ever introduced:

1. record its source, author, licence and acquisition date in this file;
2. add it to the precache list in `vite.config.js` so offline play keeps working;
3. add a graceful fallback for a failed fetch;
4. re-run `npm run test:pwa`.

Until then, this file should stay accurate: **no external audio assets**.
