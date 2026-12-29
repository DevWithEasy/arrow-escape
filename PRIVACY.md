# Privacy Policy

Arrow Escape is a single-player puzzle. It is designed so that the game works
completely without an account, a server, a network connection, or any data
leaving the device.

This document describes what the app actually does, in the same terms the code
uses. Every claim here is enforced by a module under `src/game/` and checked by
`scripts/verify-privacy.mjs` and `scripts/verify-cloud.mjs`.

---

## 1. The guest-first model

| | Without an account | With an account |
|---|---|---|
| Play the campaign | Yes | Yes |
| Daily Challenge | Yes | Yes |
| Achievements | Yes | Yes |
| Save progress | Yes, on this device | Yes, backed up |
| Send analytics | **No** | Only if granted |
| Send crash reports | **No** | Only if granted |
| Work offline | Yes | Yes |

A fresh install grants **nothing**. There is no default-on telemetry, no
"anonymous by default" carve-out, and no separate cookie banner that has to be
dismissed before the game becomes playable.

## 2. What is never collected

Under no circumstances, for any purpose, with or without consent:

- name
- email address
- phone number
- postal address
- precise location
- approximate location
- advertising identifier
- device serial number
- ip address
- contacts
- photos
- microphone
- camera
- The contents of the save file (stars, scores, power-ups, language, daily
  history) in any telemetry payload
- Any free-form text a player could type

The machine-checkable version of this list lives in
`src/game/consent.js` → `DATA_INVENTORY.never`, and the test suite asserts it.

## 3. What may be collected, and when

### 3.1 Gameplay analytics — purpose `analytics`

Off by default. When granted, the app queues coarse events and sends them only
if a transport is configured.

| Event | Props |
|---|---|
| `session_start` / `session_end` | locale, duration bucket |
| `tutorial_start` / `tutorial_step` / `tutorial_complete` | step, duration bucket |
| `level_start` | level index, mode |
| `level_clear` | level index, mode, stars, move bucket, hearts, power-ups used, duration bucket |
| `level_fail` | level index, mode, hearts, duration bucket |
| `powerup_use` | power-up id, level index |
| `daily_start` / `daily_clear` | stars, move bucket, duration bucket |
| `achievement_unlocked` | achievement id |
| `language_changed` | locale |

Rules enforced in code:

- **Allowlisted schema.** An event name or prop that is not in
  `EVENT_SCHEMA` is dropped at the boundary. A future caller cannot
  accidentally ship a player name.
- **No free text.** Every prop is a non-negative integer, a small enum
  (`levels` / `endless` / `daily`, `hint` / `eraser` / `wand` / `guide`,
  `en` / `bn`) or a bucket string.
- **Buckets, not measurements.** Move counts become `0-19` … `100+`;
  durations become `<30s` … `10m+`. Enough to see a difficulty cliff, not
  enough to fingerprint a session.
- **Bounded queue.** At most 200 events are held, in memory and in
  `localStorage` under `arrow-escape-analytics-v1`. A queue that is never
  flushed is discarded.
- **No network in the module.** `analytics.js` contains no `fetch`, no
  `XMLHttpRequest` and no hard-coded endpoint. The transport is injected by
  the host and is `null` in the shipped build.

### 3.2 Crash reports — purpose `crash`

Off by default. When granted and the React error boundary trips, one report is
queued per error.

A report contains:

- a scrubbed error message (max 200 characters)
- the error name
- up to 8 **function names** from the stack
- an allowlisted context: component name, screen, mode, level index

A report never contains:

- anything from the save file
- file paths, line numbers or source URLs from the stack
- URLs, email addresses, digit runs of 7+ characters, API-key-shaped tokens or
  hex blobs of 16+ characters — all replaced with `[url]`, `[email]`,
  `[number]`, `[token]`, `[hex]` before the text is kept
- any context key outside `CONTEXT_KEYS`

The queue holds at most 25 reports and is stored under
`arrow-escape-crash-v1`. Reporting is wrapped so that a failure inside the
reporter can never mask the original error.

### 3.3 Cloud backup — purpose `cloud`

Off by default. When granted and a backend is configured, the save is uploaded
and reconciled.

- **The payload is the save object only.** No account data beyond an identifier
  chosen by the provider.
- **Conflicts are resolved by monotonic merge.** Every progress field resolves
  to the value representing the most progress: `unlocked`, `lastPlayed`,
  `endlessBest`, `lastGiftAt` and the power-up counts take the maximum;
  `stars`, `bestScores`, the daily history and the achievement counters merge
  per key; `tutorial.completed` is true if either side is true. A clock skew, a
  restored old phone or a hand-edited save can therefore never delete a level
  the player already cleared.
- **Preferences are device-local.** Sound, volumes, monochrome, high contrast,
  relaxed mode and language follow the device in front of the player, because a
  phone and a desktop legitimately want different settings.
- **Consent is the intersection.** A purpose is granted only when both the
  local and the remote save grant it, so a revoke on any device propagates and
  a freshly installed device never silently re-enables tracking the player
  switched off.
- **Remote payloads are validated** before use: object shape, integer version
  not newer than the client, a 256 KiB size ceiling, and rejection of anything
  unserialisable. An invalid remote is refused, never adopted.
- **No backend, no sync.** With no backend configured every function is a
  no-op and the local save is untouched.

## 4. Consent

Three independent purposes, each a switch in **Settings → Privacy**:

| Purpose | Default | Effect |
|---|---|---|
| Gameplay analytics | Off | Queues coarse gameplay events |
| Crash reports | Off | Queues anonymised error reports |
| Cloud backup | Off | Enables save backup/restore |

- Consent is stored on the save itself (`save.consent`), so it is local,
  portable and included in an export.
- Only a literal `true` counts as permission. A malformed, unknown or missing
  value is treated as withheld.
- Revoking is immediate: the matching queue is dropped in the same tick, so a
  purpose the player just switched off cannot be flushed afterwards.
- Granting a purpose flushes whatever was already queued.
- There is no dark pattern: the switches are plain toggles with a one-line
  description of what each one sends.

## 5. Retention

| Data | Where | Retention |
|---|---|---|
| Save | `localStorage` (`arrow-escape-save-v1`) | Until the player resets progress or clears site data |
| Analytics queue | `localStorage` (`arrow-escape-analytics-v1`) | Until flushed, or cleared on revoke; capped at 200 events |
| Crash queue | `localStorage` (`arrow-escape-crash-v1`) | Until flushed, or cleared on revoke; capped at 25 reports |

Server-side retention is a property of the host that injects the transports,
not of this repository. The recommended maximum for both queues is **90 days**,
after which they should be deleted; the payloads are thin enough that a longer
period buys nothing.

## 6. Technology used

| Technology | Purpose | Privacy property |
|---|---|---|
| `localStorage` | Save, consent, telemetry queues | Never leaves the device |
| Web Audio API | Procedural sound and music | No media files, no network |
| Web Share API / Clipboard API | Sharing a result | User-initiated, local hand-off, no server |
| Web Worker | Off-main-thread level generation | Local computation only |
| Service Worker (Workbox) | Offline caching of app assets | Precaches the build; no user data |
| Optional injected transport | Analytics, crash reports, cloud save | **Not present in the shipped build** |

There are no advertising SDKs, no third-party analytics scripts, no social
login buttons, no fingerprinting, and no cookies.

## 7. Player rights

- **Access** — the whole save is readable and exportable from
  **Settings → Export save**, which produces a JSON file the player owns.
- **Portability** — the export can be imported into another install.
- **Deletion** — **Settings → Delete cloud backup** removes the server record.
  It deliberately does not touch local progress; resetting progress is a
  separate, explicit action.
- **Withdrawal of consent** — each purpose is revocable at any time, with
  immediate effect on new collection.

## 8. Children

The game contains no chat, no user-generated content, no purchases and no
personal-data collection by default. It is suitable for a general audience
without an account.

## 9. Changes

If a change adds a new event, a new prop or a new purpose, the schema in
`src/game/analytics.js`, the inventory in `src/game/consent.js` and this
document must change in the same commit — `scripts/verify-privacy.mjs` fails
the build if the code and the policy drift apart.

---

*Questions about this policy should be directed to the app's publisher. This
document describes the behaviour of the code in this repository; a deployment
that injects a transport is responsible for the server-side retention and
access controls described in section 5.*
