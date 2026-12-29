# Releasing

How a version of Arrow Escape gets from `main` to players.

## 1. Version numbering

[Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.

| Bump | When | Example |
|---|---|---|
| **MAJOR** | A save-schema change that cannot migrate, or a gameplay change that invalidates existing progress | `1.x.x` → `2.0.0` |
| **MINOR** | New content or a user-facing feature: levels, modes, achievements, languages, settings | `1.0.x` → `1.1.0` |
| **PATCH** | Bug fixes, performance work, copy and asset changes with no behaviour change | `1.0.0` → `1.0.1` |

Rules that are specific to this project:

- **A save-schema bump is a MINOR at least.** `SAVE_VERSION` in
  `src/game/constants.js` must be accompanied by a `normalizeSave` branch and a
  migration test in `scripts/verify-save.mjs`.
- **A new analytics event or prop is a MINOR.** It changes what the product
  collects, so `PRIVACY.md` and `EVENT_SCHEMA` must change in the same commit.
- **A new consent purpose is a MAJOR.** It changes the privacy contract.
- The version in `package.json` is the single source of truth. `CHANGELOG.md`
  must have a matching heading before the tag is cut — `verify-release.mjs`
  enforces this.

## 2. Changelog policy

- `CHANGELOG.md` follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
- Sections, in order: **Added**, **Changed**, **Deprecated**, **Removed**,
  **Fixed**, **Security**.
- Every user-visible change gets a line. Internal refactors with no behaviour
  change do not.
- Write for the player, not the commit log: "Blocked taps no longer consume an
  Eraser charge", not "fix(economy): guard eraser decrement".
- An `[Unreleased]` section is optional; entries may be added straight to the
  version heading at release time.
- Known issues that ship with a release are listed under **Known issues**, so
  they are documented rather than discovered.

## 3. Pre-release checklist

Run all of this on the exact commit that will be tagged.

```bash
npm ci
npm run build:legal      # regenerate privacy.html / terms.html
npm test                 # 22 verification scripts
npm run test:pwa         # production build + manifest/service-worker checks
npm run test:deploy      # GitHub Pages subpath build and reference check
npm run test:e2e         # needs: npx playwright install chromium
npm run test:release     # release-candidate regression
git diff --check         # no whitespace errors
git status --porcelain   # must be clean
```

`npm test` covers, in order:

| Script | What it gates |
|---|---|
| `verify-levels.mjs` | 100 campaign + 4 Endless samples, solvability, geometry, timing |
| `verify-tutorial.mjs` | 10 tutorial lessons, eraser-aware rescue, save migration |
| `verify-worker.mjs`, `verify-worker-client.mjs` | Worker determinism, lazy reuse, cancellation, fallback |
| `verify-economy.mjs` | Gift cooldown/rewards, combo multipliers, milestone hints |
| `verify-progression.mjs` | Normal/relaxed campaign and Endless records, save immutability |
| `verify-save.mjs` | Defaults, validation, every migration path, persistence |
| `verify-daily.mjs` | Determinism, local-date rule, streak and first-attempt rules |
| `verify-achievements.mjs` | Catalogue, counter honesty, retroactive seeding |
| `verify-share.mjs` | Spoiler-free summary/text/SVG, no network, share fallbacks |
| `verify-i18n.mjs` | Key parity, no hard-coded copy, formatting, language/state isolation |
| `verify-privacy.mjs` | Consent defaults, event schema, redaction, policy/code agreement |
| `verify-cloud.mjs` | Monotonic merge, conflict resolution, export/import, sync gating |
| `verify-legal-pages.mjs` | Generated pages are fresh, complete and offline-safe |
| `verify-lint.mjs` | Syntax, no debug residue, no hard-coded endpoint, file hygiene |
| `verify-a11y.mjs` | ARIA, live regions, colour independence, touch targets, keyboard path |
| `verify-performance.mjs` | Generation time, node count, heap, viewport fit, tap stress |
| `verify-design.mjs` | Design tokens, token-only components, chapter coverage |
| `verify-contrast.mjs` | WCAG AA in both themes and every chapter accent |
| `verify-audio.mjs` | Audio graph, volume clamping, mute, gesture unlock, scheduler |
| `verify-ssr.mjs` | Server-render smoke checks for every screen |
| `verify-interactions.mjs` | jsdom walk of the real player journeys |

Then, before tagging:

- [ ] `CHANGELOG.md` has a heading for the version.
- [ ] `DEVICE_REGRESSION.md` rows for this release are filled in, **or** the
      release notes state plainly which platforms are unverified.
- [ ] Every P0 task in `PROFESSIONAL_RELEASE_PLAN.md` is ticked.
- [ ] `npm run test:e2e` has produced screenshots in `test-results/screenshots/`
      for the store listing.

## 4. Cutting a release

```bash
# 1. Bump the version.
npm version <major|minor|patch> --no-git-tag-version

# 2. Regenerate the legal pages (they embed no version, but the build must be
#    reproducible from a clean checkout).
npm run build:legal

# 3. Add the CHANGELOG heading for the new version.

# 4. Commit, push to main, wait for CI to go green.
git commit -am "Release v$(node -p 'require("./package.json").version')"
git push origin main

# 5. Tag and push the tag.
git tag -a "v$(node -p 'require("./package.json").version')" -m "Release v$(node -p 'require("./package.json").version')"
git push origin "v$(node -p 'require("./package.json").version')"
```

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds with
`VITE_BASE=/arrow-escape/`, uploads the artefact and deploys to GitHub Pages.
The site is live at <https://devwitheasy.github.io/arrow-escape/> once the
Pages deployment finishes.

## 5. Service worker updates

The service worker uses `registerType: 'autoUpdate'` with
`cleanupOutdatedCaches: true`. Concretely:

- A new build emits new hashed asset filenames, so the precache manifest
  changes and Workbox installs a new worker.
- `cleanupOutdatedCaches` deletes caches from older precache manifests, so a
  returning player does not accumulate stale builds.
- `autoUpdate` means the new worker takes control on the next navigation
  without asking the player to click "Update".
- The precache is scope-relative and excludes `social/**`, so the offline
  payload stays small.

**Verified automatically** by `verify-deployment.mjs`: the emitted `sw.js`
contains `cleanupOutdatedCaches`, the precache lists the app shell, the legal
pages and the worker chunk, and every precached URL exists in `dist/`.

**Verified manually** (the automated check cannot prove a real update cycle):

1. Open the deployed site and install it.
2. Deploy a new build.
3. Close the installed app completely and reopen it.
4. Confirm the new version is active and the board is not stale.
5. Repeat offline: load once online, go offline, reopen — the app must still
   boot from the precache.

## 6. Rollback

A bad release is rolled back by redeploying the previous tag, not by patching
forward under pressure.

```bash
# 1. Identify the last good tag.
git tag --sort=-creatordate | head -5

# 2. Re-point main at it (fast-forward only if main has not moved; otherwise
#    revert the bad commits so history stays honest).
git revert --no-edit <bad-commit>..HEAD
git push origin main

# 3. Or, for an immediate fix-forward that must ship before a revert is
#    reviewed, build and deploy the good tag from a local checkout:
git checkout <good-tag>
npm ci && npm run build
# then upload dist/ as a Pages artefact, or push a revert and let CI deploy.
```

After a rollback:

- The service worker updates automatically on the next navigation, because the
  rolled-back build has a different precache manifest.
- Players who already have the bad build cached will pick up the rollback on
  their next visit. `cleanupOutdatedCaches` removes the bad precache.
- **If the bad release wrote an incompatible save**, ship a migration in the
  rollback rather than asking players to reset. A save that cannot be read is a
  P0 bug, not a support question.

## 7. Hotfixes

A hotfix is a PATCH release cut from `main` with the smallest possible diff:

1. Fix the bug on a branch.
2. Add a regression test that fails without the fix.
3. Run the full pre-release checklist.
4. Tag and deploy as in §4.

Do not hotfix by editing files on the deployed artefact — the next deploy will
overwrite it and the repository will disagree with production.

## 8. Post-release

- Watch the error boundary output (if crash reporting is configured) for the
  first 24 hours.
- Check that the Pages deployment reports success and the site loads.
- Update `DEVICE_REGRESSION.md` as real-device reports come in.
