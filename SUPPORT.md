# Support

Arrow Escape is a small, free, single-player puzzle. Support is best-effort and
community-shaped rather than a staffed help desk, and this document says
plainly what that means.

## Reporting a bug

Open an issue on the project's GitHub repository:

**<https://github.com/DevWithEasy/arrow-escape/issues>**

A useful report answers four questions:

1. **What you did** — the level number, whether it was Campaign, Endless or the
   Daily Challenge, and the tap or gesture sequence.
2. **What you expected** — the arrow should have slid out; the board should not
   have locked; the daily should have been today's board.
3. **What happened instead** — including any toast or message text.
4. **Where** — browser and version, device, and whether the app was installed
   or running in a tab.

If the bug involves your save, **do not paste your save file into the issue**.
It contains your progress and, if you enabled it, your consent settings.
Describe the symptom instead.

## Before you report

- **Reload the page.** Arrow Escape is an offline-first PWA; a stale service
  worker is the most common cause of "the new version is not showing up".
- **Check the version.** The build version is in `CHANGELOG.md` and in the
  production bundle name.
- **Try a fresh install.** In Settings → Reset progress, or open the site in a
  private window. If the bug disappears, it is save-related and worth saying so
  in the report.
- **Read the known-issues list** in `CHANGELOG.md` under "Known issues".

## Feature requests

Open an issue and label it as a request. The project follows a written roadmap
(`PROFESSIONAL_RELEASE_PLAN.md`); requests that fit an existing phase are much
more likely to be picked up than ones that do not.

## Privacy and data requests

See `PRIVACY.md`. In short:

- **Export your data** — Settings → Export save produces a JSON file you own.
- **Delete cloud data** — Settings → Delete cloud backup removes the server
  record. Local progress is deliberately left alone.
- **Withdraw consent** — each purpose in Settings → Privacy can be switched
  off at any time, with immediate effect on new collection.
- **Delete everything** — Settings → Reset progress clears local progress;
  clearing site data in your browser removes the remaining keys.

For anything the app cannot do for you, open an issue or contact the publisher
directly.

## Security issues

Please do **not** open a public issue for a security problem. Contact the
publisher privately so it can be assessed before details are public.

## What support does not cover

- Recovering progress from a device you no longer have, unless you exported a
  save file.
- Restoring a save after clearing browser data.
- Running the game on browsers older than the supported baseline (see
  `DEVICE_REGRESSION.md`).
- Custom builds, forks or self-hosted deployments — those are yours to support.
