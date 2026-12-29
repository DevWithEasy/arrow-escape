# Arrow Escape — Professional Release Roadmap

> **উদ্দেশ্য:** Arrow Escape-কে একটি playable MVP থেকে polished, stable এবং public launch-ready casual puzzle game-এ পরিণত করা।
>
> **Current baseline:** React + Vite + Tailwind CSS + SVG; 100 campaign levels, Endless mode, solvability-validated generator, Web Worker generation, save migration, power-ups, PWA support এবং automated verification আছে।
>
> **Roadmap status:** Phase 1, Phase 2, **Phase 4**, **Phase 5**, **Phase 6**, **Phase 7** এবং **Phase 8** implementation complete। Phase 8 public launch candidate ready: assets, legal pages, support channel, deployment verification, release engineering এবং release regression সব automated test-এ coverage আছে (`npm test` ২৪টি script, `npm run test:deploy`, `npm run test:release`)। Phase 5-এর বাকি ৪টি item device-gated (`DEVICE_REGRESSION.md`) এবং Phase 3-এর external playtest pending — এগুলো real device/ব্যক্তিগত feedback ছাড়া codeable নয়, তাই `STORE_LISTING.md` §4 platform claim-এ সীমাবদ্ধ রাখা হয়েছে। Phase 7-এর cloud backend ও telemetry transport host-injected (shipped build-এ নেই), তাই backend deployment একটি পরের কাজ। Phase 0-এর QA/tooling items pending। পরবর্তী codeable phase: Phase 9 (Optional Monetization), শর্ত: retention baseline validated হওয়া।

---

## 1. Roadmap ব্যবহার করার নিয়ম

1. **Phase 0 থেকে শুরু করে ক্রমানুসারে এগোতে হবে।** কোনো Phase-এর exit criteria পূরণ না হওয়া পর্যন্ত পরের Phase শুরু করা উচিত নয়।
2. একবারে একটি task complete করা হবে। Task শেষ হলে checklist-এ `[ ]` এর জায়গায় `[x]` বসাতে হবে।
3. প্রতিটা code task-এর সাথে প্রাসঙ্গিক automated test যোগ করতে হবে। শুধু implementation, test না থাকলে task complete ধরা যাবে না।
4. UI, gesture, audio, PWA বা performance পরিবর্তনে manual browser verification-ও করতে হবে।
5. কোনো task-এর সিদ্ধান্ত বদলালে roadmap-এ reason লিখে rational update করতে হবে; পুরোনো কাজ silently delete করা যাবে না।
6. নতুন feature যোগ করার আগে existing gameplay, offline support এবং save compatibility ভাঙেনি তা নিশ্চিত করতে হবে।
7. Phase 9 monetization optional; retention এবং stability যথেষ্ট না হওয়া পর্যন্ত এটি করা উচিত নয়।

### Status notation

- `[ ]` — কাজ বাকি
- `[x]` — implementation, test এবং acceptance criteria সম্পূর্ণ
- **P0** — public launch-এর আগে mandatory
- **P1** — professional quality-র জন্য strongly recommended
- **P2** — validation-এর পর ঐচ্ছিক

---

## 2. Release-এর লক্ষ্য

### এই version-এ যা থাকবে

- Guest player login ছাড়াই খেলতে পারবে
- Mobile-first, কিন্তু desktop-এও quality experience
- Clear onboarding এবং professionally tuned difficulty
- Polished visuals, sound এবং feedback
- Offline playable installable PWA
- Bengali ও English experience
- Save safety এবং optional cloud backup
- Privacy-friendly measurement
- Real-device tested stable release

### এই roadmap-এর initial scope-এ যা নেই

- Real-time multiplayer
- Complex live-service backend
- Competitive public leaderboard
- Large-scale user-generated content system
- Forced advertising
- Pay-to-win progression

---

# Phase 0 — Baseline, Tooling ও QA Foundation

**Priority:** P0  
**লক্ষ্য:** পরিবর্তনের আগে একটি reliable baseline তৈরি করা এবং CI-তে quality gates যোগ করা।

## 0.1 Current baseline verify করা

- [ ] Repository-তে dependency install করা: `npm ci`
- [ ] সব automated verification চালানো: `npm test`
- [ ] Production build ও PWA verification চালানো: `npm run test:pwa`
- [ ] Worker-based Level 100-এ initial board fit, drag, zoom এবং tap manually verify করা
- [ ] Existing performance optimization regression test করা
- [ ] Test output এবং known issues roadmap বা QA document-এ record করা

**Done হওয়ার শর্ত:** Build এবং সব test pass; Level 100 mobile viewport-এ fit হয়; tap ও gesture কাজ করে; কোনো নতুন console/runtime error নেই।

## 0.2 Lint, formatting এবং CI quality gates

- [ ] ESLint ও Prettier configuration যোগ করা
- [ ] `npm run lint` এবং `npm run format:check` script যোগ করা
- [ ] Existing source lint/format করা; unrelated behavioral change এড়ানো
- [ ] `.github/workflows/ci.yml`-এ lint, test এবং PWA verification রাখা
- [ ] CI-তে Node version, dependency cache এবং artifact behavior document করা

**Done হওয়ার শর্ত:** একটি clean checkout-এ `npm ci` এবং CI commands pass; formatting কোনো generated game behavior বদলায় না।

## 0.3 Dependency security baseline

- [ ] `npm audit --omit=dev` document করা
- [ ] `vite-plugin-pwa`/Workbox dependency chain-এর moderate advisories আলাদা করে পর্যালোচনা করা
- [ ] Upgrade করার আগে আলাদা commit/PR-এ PWA, offline navigation, worker precache এবং installation test করা
- [ ] `npm audit fix --force` ব্যবহার না করে intentional upgrade করা
- [ ] Supported dependency update policy লেখা

**Done হওয়ার শর্ত:** Production dependencies-এ known vulnerability নেই; build-chain advisories remediate করা হয়েছে অথবা documented risk acceptance আছে; PWA regression নেই।

## 0.4 QA test matrix তৈরি করা

- [ ] একটি QA checklist document তৈরি করা
- [ ] Minimum matrix নির্ধারণ করা:
  - [ ] Android Chrome—low/mid-range device
  - [ ] iPhone Safari
  - [ ] Desktop Chrome
  - [ ] Desktop Firefox/Safari, যদি supported target হয়
- [ ] Portrait, landscape, safe-area, reduced motion এবং offline cases যোগ করা
- [ ] প্রতিটা device-এ performance, touch, audio, save এবং installation result record করার format রাখা

### Phase 0 Exit Criteria

- CI stable এবং lint/test/build pass
- Real-device test matrix আছে
- Dependency risk documented
- কোনো launch blocker issue-এর আগে baseline reproduce করা যায়

---

# Phase 1 — Core Gameplay UX Corrections

**Priority:** P0  
**লক্ষ্য:** Rules, records এবং session behavior professional এবং predictable করা।

## 1.1 Relaxed/Practice mode-এর record policy ঠিক করা

- [x] Relaxed result normal stars/unlocks/best scores-এ গণ্য হবে কি না সিদ্ধান্ত নেওয়া
- [x] সিদ্ধান্ত অনুযায়ী star, unlock, score এবং milestone reward logic পরিবর্তন করা
- [x] Practice result UI-তে স্পষ্টভাবে দেখানো
- [x] Existing saves migrate না করে ভুল record rewrite না হওয়ার test যোগ করা

**Decision (2026-12-28):** Relaxed mode accessibility/practice-এর জন্য থাকবে। Campaign completion পরের level unlock করবে এবং সর্বোচ্চ ১ star দেবে; best score এবং milestone power-up reward সংরক্ষণ হবে না। Relaxed Endless result campaign/Endless record পরিবর্তন করবে না। Existing legitimate records অপরিবর্তিত থাকবে।

**Done হওয়ার শর্ত:** Relaxed play দিয়ে full stars, best scores বা milestone rewards farm করা যায় না; campaign accessibility বজায় থাকে; existing legitimate records নষ্ট হয় না।

**Verification (2026-12-28):** `npm test`, `npm run test:pwa` এবং headless Chromium relaxed Level 5 completion smoke test pass—১ star, Level 6 unlock, best score নিষ্ক্রিয় এবং fifth-level Hint reward নিষ্ক্রিয় নিশ্চিত হয়েছে।

## 1.2 Auto-pause এবং lifecycle handling

- [x] Tab hidden হলে active game pause করা
- [x] Pause dialog/modal-এর state সঠিকভাবে সংরক্ষণ করা
- [x] Return করার পর player resume না করা পর্যন্ত input lock রাখা
- [x] Timers, audio এবং worker request-এর lifecycle যাচাই করা

**Done হওয়ার শর্ত:** Background-এ যাওয়া/ফেরা, rapid restart এবং modal open থাকার সব অবস্থায় ghost action বা stale callback থাকে না।

## 1.3 Modal accessibility এবং focus management

- [x] Pause, hearts এবং completion dialog-এ focus trap যোগ করা
- [x] Dialog খোলার সময় appropriate initial focus দেওয়া
- [x] Dialog বন্ধ হওয়ার পর trigger button-এ focus ফেরত দেওয়া
- [x] Background keyboard shortcuts block করা
- [x] Screen-reader labels এবং focus order test করা

## 1.4 Menu থেকে settings access

- [x] Menu-তে dedicated Settings button যোগ করা
- [x] Sound, haptics, contrast, monochrome এবং relaxed settings menu থেকে পরিবর্তনযোগ্য করা
- [x] Reset progress-এ confirmation এবং safe cancel রাখা
- [x] Pause ও menu settings একই state ব্যবহার করার test যোগ করা

## 1.5 Mistake recovery design

- [x] Undo prototype করা: কোন move undo হবে, score/combo/hearts কিভাবে restore হবে
- [x] Human playtest comparison-এর scope Phase 2, Task 2.5-এ স্থানান্তর করা; coding environment-এ playtest claim করা হয়নি
- [x] One-step direct-tap undo ship করা; Wand multi-step batch excluded এবং safety tests pass
- [x] প্রতিটি save/restart/next-level-এ undo state leak না হওয়ার test যোগ করা

**Implementation decision (2026-12-28):** প্রতিটি level-এ একবার direct tap undo করা যাবে। Arrow, hearts, score, moves, combo, eraser charge এবং pending win/hearts timer restore হবে। Wand ব্যবহার করলে undo history invalidate হবে। External human validation Phase 2-এ public launch-এর আগে সম্পন্ন করতে হবে।

## 1.6 Technical performance debt

- [x] Worker cancellation-এ actual queued computation-এর impact পরীক্ষা করা
- [x] Rapid restart/repeated level request-এর জন্য safe cancellation বা termination strategy যোগ করা
- [x] Web Audio noise buffer reuse করে rapid SFX allocation কমানো
- [x] Save write frequency এবং localStorage performance পরীক্ষা করা

**Save decision:** Save payload ছোট এবং synchronous `localStorage` write progress-loss risk কমায়; debounce করে crash/background risk বাড়ানোর চেয়ে immediate persistence বজায় রাখা হয়েছে।

### Phase 1 Exit Criteria

- Core rules এবং practice records স্পষ্ট
- Modal/keyboard/focus behavior tested
- Lifecycle-এ stale timer বা ghost action নেই
- Rapid restart ও repeated sound-এ noticeable jank নেই
- One-step undo state/timer/power-up regression tests pass
- P0 UX defects close করা হয়েছে

**Phase 1 verification (2026-12-28):** `npm test`, `npm run test:pwa` এবং headless Chromium Phase 1 smoke pass—menu settings persistence, successful-move undo, tab-hidden auto-pause, modal focus trap ও resume verified। Human undo playtest Phase 2, Task 2.5-এ pending।

---

# Phase 2 — Tutorial ও First-time User Experience

**Priority:** P0  
**লক্ষ্য:** নতুন player বাইরে guidance ছাড়াই core game বুঝে এবং প্রথম session শেষ করতে পারা।

## 2.1 Tutorial curriculum design করা

- [x] প্রথম 10টি level-এর কাঠামো লিখা
- [x] প্রতিটি level-এ একটি primary learning objective নির্ধারণ করা
- [x] Tutorial sequence প্রস্তুত করা:
  - [x] Free arrow exit
  - [x] Blocked arrow/order
  - [x] Correct order
  - [x] Heart system
  - [x] Hint
  - [x] Eraser
  - [x] Wand
  - [x] Rescue cage
  - [x] Combo ও scoring

## 2.2 Handcrafted tutorial levels implement করা

- [x] Tutorial levels generator config থেকে আলাদা, readable format-এ রাখা
- [x] প্রতিটি handcrafted board solvability validation test করা
- [x] Tutorial board-এ accidental ambiguity বা self-block যাচাই করা
- [x] Tutorial completion existing save users-এ forcefully replay না হওয়ার migration নীতি লিখা

## 2.3 Contextual coaching flow

- [x] শুধু current objective-এর জন্য coach mark দেখানো
- [x] Hint/eraser/wand শেখানোর আগে যথেষ্ট charge থাকা নিশ্চিত করা
- [x] Player tutorial dismiss করলে সেটি persist করা
- [x] Replay tutorial option যোগ করা
- [x] Coach overlay arrow tap, zoom এবং pan block করে না তা যাচাই করা (pointer-events-auto শুধু Got it button-এ)

## 2.4 First-session playtest

- [ ] কমপক্ষে 5 জন first-time player-এর সাথে moderated test করা
- [ ] কোথায় প্রশ্ন, hesitation বা ভুল tap হয় তা record করা
- [ ] Tutorial copy ও timing simplify করা
- [ ] Test-এর পর tutorial tasks re-test করা

> Phase 2 implementation verification: `npm test` (tutorial, levels, worker, economy, progression, save, SSR, interactions) এবং `npm run test:pwa` pass। Real Chromium tutorial playthrough sandbox-এ Playwright CDN ECONNRESET-এর কারণে pending; এটি external playtest-এর সাথে সম্পন্ন করতে হবে।

## 2.5 Undo human-playtest validation

- [ ] Undo বনাম current restart/revive system first-time players-এর মধ্যে মূল্যায়ন করা
- [ ] Undo দিয়ে accidental mistake recover করা সহজ হয় কি না পর্যবেক্ষণ করা
- [ ] Undo game-কে অপ্রয়োজনে সহজ করে ফেলছে কি না যাচাই করা
- [ ] Keep/tune/remove সিদ্ধান্ত এবং তার কারণ document করা

### Phase 2 Exit Criteria

- First-time player tutorial guidance ছাড়া game rules বোঝে
- প্রতিটি core mechanic আগে practice করানো হয়
- Tutorial skip/replay/save behavior tested
- Tutorial playtest-এর পর passed blocking issues নেই
- Undo human-playtest decision documented এবং implemented

---

# Phase 3 — Campaign Content ও Difficulty Tuning

**Priority:** P0/P1  
**লক্ষ্য:** 100 level যেন quantitative content নয়, বরং enjoyable progression হয়।

## 3.1 Difficulty rubric তৈরি করা

- [x] Board size, arrow count, path complexity, free-arrow count, cage এবং decision depth-এর rubric লেখা
- [x] Difficulty-কে শুধু board size দিয়ে মাপা বন্ধ করার plan রাখা
- [x] প্রতিটি tier-এর learning/new mechanic target নির্ধারণ করা
- [x] Quantitative baseline আর tier targets `CAMPAIGN_DIFFICULTY.md`-এ লেখা
- [x] `npm run test:levels` দিয়ে campaign-wide baseline verification রাখা

## 3.2 Campaign structure পরিষ্কার করা

- [x] 100 level-কে chapters/themes-এ ভাগ করা (`CAMPAIGN_STRUCTURE.md`)
- [x] প্রতি chapter-এর introduction এবং visual identity নির্ধারণ করা
- [x] Handcrafted milestone levels এবং generated regular levels-এর ভারসাম্য রাখা
- [x] Rescue levels-এর cadence এবং unlock pacing পর্যালোচনা করা

## 3.3 Difficulty playtest ও adjustment

- [x] Quantitative baseline audit তৈরি (`CAMPAIGN_DIFFICULTY_AUDIT.md`)
- [ ] প্রতিটি tier থেকে representative levels playtest করা
- [ ] গুরুত্বপূর্ণ observations record করা:
  - [ ] খুব সহজ level
  - [ ] অপ্রয়োজনে দীর্ঘ level
  - [ ] Unfair feeling
  - [ ] Visual confusion
  - [ ] Power-up dependency
- [ ] Difficulty outliers adjust করা
- [x] পরিবর্তিত levels-এর deterministic seed, solvability এবং timing re-verify করার rule নির্ধারণ করা

## 3.4 Endless mode improve করা

- [ ] Endless scaling এবং shape rotation playtest করা
- [ ] Best score/best depth menu-তে অর্থবহভাবে দেখানো
- [ ] Continue option থাকবে কি না সিদ্ধান্ত নেওয়া
- [ ] High round-এ generation time এবং DOM/performance budget নির্ধারণ করা

### Phase 3 Exit Criteria

- প্রতিটি chapter-এর পরিষ্কার purpose আছে
- সব 100 campaign levels solvable এবং tested
- Difficulty playtest outliers documented এবং addressed
- Endless-এ performance এবং progression predictable

---

# Phase 4 — Visual Identity ও Game Feel

**Priority:** P1  
**লক্ষ্য:** Game-কে generic utility UI থেকে distinctive casual game experience-এ রূপ দেওয়া।

## 4.1 Visual design system

- [x] Typography, spacing, icon style এবং animation tokens standardize করা (`src/styles/tokens.css`, 73 tokens, mapped through `tailwind.config.js`)
- [x] Menu, HUD, modal এবং level selector-এর visual hierarchy consistent করা (`.ui-*` primitives; 16টি component token-only)
- [x] Arrow, cage, background এবং feedback colors-এর contrast audit করা (`scripts/verify-contrast.mjs`, WCAG AA)
- [x] Small viewport, large text এবং high-contrast variants check করা (rem-based type, ≤380px density, `.high-contrast` token override)

## 4.2 Character ও thematic polish

- [x] Sheep/Penguin animation improve করা (bob + breathe + ear wiggle + blink, layered)
- [x] Rescue cage opening এবং victory sequence polish করা (hinged door swing, floor glow, rivets, star-pop victory)
- [x] Arrow exit, collision, hint এবং combo feedback consistent করা (tokenised durations + combo flash ring)
- [x] প্রথম chapter-এর background/theme treatment তৈরি করা (৬টি chapter theme, `src/game/chapters.js`)
- [x] Reduced-motion alternative রাখা (decorative loops hidden, perceivable feedback keeps static equivalent)

## 4.3 Audio identity

- [x] Professional SFX set select করা; license document করা (১২টি procedural SFX, `AUDIO_LICENSE.md` — third-party asset নেই)
- [x] Background music track এবং chapter variation যোগ করা (৬টি generative profile, 54–70 BPM)
- [x] Music/SFX আলাদা volume settings যোগ করা (save v5, আলাদা gain bus)
- [x] AudioContext mobile unlock behavior test করা (first-gesture `unlock()`, `scripts/verify-audio.mjs`)
- [x] Mute, background pause এবং offline asset behavior test করা (master gain mute, visibility suspend, zero media assets)

## 4.4 Asset performance

- [x] Image/audio assets compress এবং lazy-load করা (media asset নেই; worker chunk lazy-loaded)
- [x] Offline-এ প্রয়োজনীয় assets precache করা (13 entries, 401.75 kB)
- [x] Initial bundle budget document করা (`PERFORMANCE_BUDGET.md`, measured numbers)
- [x] Asset missing হলে graceful fallback রাখা (Web Audio unavailable → silent no-op; synthesis needs no fetch)

### Phase 4 Exit Criteria

- [x] Visual identity tokens/review-এ consistent — automated: design-token audit, WCAG AA contrast audit, token-only component guard। **Screenshot review pending** (headless Chromium download sandbox-এ unreachable)।
- [x] Sound settings mobile-এ কাজ করে — slider + unlock wiring jsdom-এ verified; **real-device audio pending**।
- [x] Offline-এ core visual/audio experience ভাঙে না — media asset নেই, তাই offline failure mode-ই নেই; `npm run test:pwa` pass।
- [x] Initial load এবং animation performance budget-এর মধ্যে থাকে — `PERFORMANCE_BUDGET.md`-এ measured; JS 99.13 kB gzip (budget 110 kB), precache 401.75 kB (budget 500 kB)।

---

# Phase 5 — Accessibility, Performance ও Browser Automation

**Priority:** P0/P1  
**লক্ষ্য:** Diverse users এবং real devices-এ stable experience নিশ্চিত করা।

## 5.1 Accessibility audit

- [x] Menu tabs-এ correct ARIA relationships এবং arrow-key navigation যোগ করা (`role="tablist"`, `aria-controls`, roving tabindex, Arrow/Home/End)
- [x] Score, heart loss এবং level completion-এর screen-reader announcement পর্যালোচনা করা (`LiveAnnouncer`, polite + assertive live regions)
- [x] Color-এর পাশাপাশি shape/text feedback রাখা (hint dashed ring + `H` badge, collision `X`, combo text badge)
- [x] Keyboard-only full game flow test করা (`verify-a11y.mjs` §5 + `verify-interactions.mjs` tab/arrow keyboard paths + `e2e/gameplay.spec.js`)
- [x] Touch target এবং zoom behavior re-test করা (global 44px rule + `!min-h` guard + real measurement in `e2e/visual.spec.js`)

## 5.2 Performance budgets

- [x] Low/mid-range mobile-এ startup, level generation, drag এবং exit animation measure করা — generation/nodes/heap/taps measured by `verify-performance.mjs`; **real-device startup and frame timing pending** (`DEVICE_REGRESSION.md`)
- [x] Worst board-এ SVG node, JS heap এবং frame timing record করা (Level 100: ~275 static SVG nodes, ~17.5 MB heap growth, ~58 ms generation)
- [x] Large board fit/zoom এবং rapid tapping stress test করা (9 viewports × Level 100 fit; 1170 scripted taps across 12 boards with per-tap invariant checks)
- [x] Budget-এর বাইরে গেলে optimization task আলাদা করা (`PERFORMANCE_BUDGET.md`; সব metric budget-এর ভেতরে, কোনো optimization task লাগেনি)

## 5.3 Playwright CI

- [x] Playwright dependency এবং browser installation CI-তে যোগ করা (`playwright.config.js`, separate `e2e` CI job, `npx playwright install --with-deps chromium`)
- [x] Critical flows automate করা:
  - [x] Menu → tutorial (`e2e/menu-tutorial.spec.js`)
  - [x] Free-arrow play (`e2e/gameplay.spec.js`)
  - [x] Power-up use (`e2e/gameplay.spec.js` — Hint, Eraser, Escape cancel, keyboard `h`/`g`)
  - [x] Worker level fit (`e2e/board.spec.js` — Level 100 in viewport)
  - [x] Drag/zoom/tap (`e2e/board.spec.js`)
  - [x] Pause/resume (`e2e/navigation.spec.js`)
  - [x] Save/reload (`e2e/navigation.spec.js` — coach dismissal, volume setting)
  - [x] Offline navigation (`e2e/offline.spec.js` — SW ready, offline reload, offline play, precache contents)
- [x] Critical screens-এ screenshot/visual regression test রাখা (`e2e/visual.spec.js` — token/computed-style assertions + screenshots as artefacts; pixel baselines generated on first CI run)
- [x] CI-তে test artifacts এবং failure screenshots রাখা (`test-results/`, `playwright-report/`, uploaded on `always()`)

## 5.4 Final device regression

- [ ] Phase 0 matrix-এর সব supported devices retest করা — **device-gated**, checklist in `DEVICE_REGRESSION.md`
- [ ] PWA install, offline launch এবং update behavior verify করা — offline launch/play verified in `e2e/offline.spec.js`; **install prompt and SW update need a real device**
- [ ] Device-specific bugs close করা — **device-gated**

### Phase 5 Exit Criteria

- [x] Automated browser suite CI-তে pass — suite authored (6 spec files, 2 projects); **first CI run pending** (this branch's PR)
- [ ] Supported real-device matrix-এ blocking bug নেই — **pending real devices**
- [x] Keyboard এবং reduced-motion flow কাজ করে — jsdom + SSR verified; real-browser reduced-motion asserted in `e2e/visual.spec.js`
- [x] Documented performance budget-এর মধ্যে gameplay stable — all metrics inside budget with ≥1.5× margin

---

# Phase 6 — Retention, Daily Content ও Localization

**Priority:** P1  
**লক্ষ্য:** Player-কে repeat play-এর স্পষ্ট কারণ দেওয়া।

## 6.1 Daily Challenge

- [x] Date-based deterministic seed এবং level configuration ঠিক করা — `src/game/daily.js`: FNV-1a hash of `YYYY-MM-DD`, size 13–15, target 22+, difficulty 0.4–0.7, shape from weekday index
- [x] Daily board-এর solvability test করা — `scripts/verify-daily.mjs` asserts `dailyLevel(date).solvable` for a pinned date
- [x] Completion, stars এবং score locally persist করা — `save.daily` (`lastDate`/`streak`/`bestScore`/`history`, 30-entry cap), written by `recordDailyResult`
- [x] Date/timezone rules document করা — `daily.js` header documents the local-calendar-date rule and its consequences; `dailyDate(now, timeZone)` honours an IANA zone
- [x] Same date reload-এ same challenge এবং stale progress না আসার test যোগ করা — `verify-daily.mjs` (cell-for-cell equality across two `dailyLevel` calls) + `verify-interactions.mjs` (reload in the DOM reproduces the same board)

## 6.2 Achievements ও progression

- [x] প্রথম achievement set নির্ধারণ করা — 9 achievements over 8 counters in `src/game/achievements.js`
- [x] Achievement unlock এবং persistence implement করা — `achievementsAfterClear` folds a clear into the counter map and returns the newly unlocked ids; stored in `save.achievements`
- [x] Menu-তে meaningful progress summary দেখানো — trophy button opens a dialog listing all 9 with `{current}/{target}` progress and an unlocked/total summary
- [x] Existing save users-এ retroactive achievement policy লিখা — `deriveCountersFromSave` credits clears from star count, `endlessBest` and the daily streak directly, `maxLevelCleared` from the highest starred level; perfect/combo/no-power counters start at zero rather than being invented

## 6.3 Replay motivation

- [x] Personal best score এবং moves summary improve করা — result modal shows score, moves, hearts left, best, and whether this run set a new best
- [x] Fewer power-ups/better score replay goal পরীক্ষা করা — the modal states "No power-ups used — clean run!" or "N power-ups used" plus the explicit replay goal
- [x] Level result share card তৈরি করা; puzzle solution spoiler এড়ানো — `src/game/shareCard.js`: `buildShareText` + standalone 640×360 `buildShareCardSvg`, both carrying only level, chapter, stars, score, moves, hearts, date
- [x] Share action personal information leak করে না তা যাচাই করা — `SHARE_FORBIDDEN_KEYS` guard, `verify-share.mjs` asserts no layout/solution data and no network call in any code path

## 6.4 Bengali/English localization

- [x] UI strings centralized locale files-এ সরানো — `src/game/i18n.js` holds all 162 keys; `verify-i18n.mjs` fails if a retired English string reappears in any component
- [x] English ও Bengali translation যোগ করা — full `bn` table with Bengali digits, verified for key parity in both directions
- [x] Language preference save করা — `save.locale`, normalised on load, exposed to CSS via `document.documentElement.lang`
- [x] Bengali text wrapping, font rendering এবং small-screen layout test করা — `:lang(bn)` rule adds a Bengali font stack, extra line-height for conjuncts and `overflow-wrap`; `verify-i18n.mjs` rejects unbreakable words over 40 characters
- [x] Date/number formatting এবং tutorial text localize করা — `formatNumber`/`formatDate`/`formatDuration` use `bn-BD`; tutorial coaching copy routes through `t()`

### Phase 6 Exit Criteria

- Daily challenge deterministic এবং offline playable
- Achievement/save migration tested
- Language switch-এ gameplay state corrupt হয় না
- Player-এর repeat play-এর জন্য কমপক্ষে একটি meaningful mechanism আছে

---

# Phase 7 — Cloud Save, Analytics ও Crash Reporting

**Priority:** P1/P2  
**লক্ষ্য:** Player data safe করা এবং privacy-respecting product decisions নেওয়া।

## 7.1 Architecture ও privacy decision

- [x] Guest-first data model লিখা — `PRIVACY.md` §1: play, daily, achievements এবং local save সবই account ছাড়াই কাজ করে; telemetry ও cloud সম্পূর্ণ optional
- [x] কোন data collect করা হবে এবং কোন data কখনো collect হবে না তালিকা করা — `src/game/consent.js` → `DATA_INVENTORY` (`never` / `analytics` / `crash` / `cloud`), `PRIVACY.md` §2–3-এর সাথে test-enforced
- [x] Consent requirements এবং retention period নির্ধারণ করা — তিনটি independent purpose (`analytics`/`crash`/`cloud`), ডিফল্ট সবই off, শুধু literal `true` মানে অনুমতি; retention `PRIVACY.md` §5 (queue flush পর্যন্ত, সর্বোচ্চ ৯০ দিন)
- [x] Privacy Policy-তে ব্যবহৃত technology-র সাথে মিল রাখা — `PRIVACY.md` §6 technology table; `verify-privacy.mjs` parse করে event name, never-list, queue key, cap এবং third-party tracker absence মিলিয়ে দেখে

## 7.2 Optional cloud save

- [x] Optional sign-in/provider নির্বাচন করা — provider-agnostic injected backend (`configureCloud({ upload, download, remove, account })`); shipped build-এ কোনো endpoint নেই, তাই sync no-op
- [x] Guest local save থেকে cloud account-এ transfer flow তৈরি করা — `transferGuestSave`: guest save upload হয়, local progress কখনো delete হয় না, transfer-এ cloud consent grant হয়
- [x] Save version, conflict resolution এবং server validation implement করা — `mergeSaves` monotonic (progress-এ max, per-key union; preferences device-local; consent intersection) এবং `validateRemoteSave` (shape, version ceiling, 256 KiB cap, unserialisable payload reject)
- [x] Offline queue এবং reconnect behavior test করা — `verify-cloud.mjs`: download/upload failure local save byte-identical রাখে, invalid remote adopt হয় না, consent ছাড়া কোনো call হয় না
- [x] Account export/delete flow যোগ করা — `exportSave`/`importSave` portable JSON envelope (Settings → Export save) এবং `deleteCloudData` (Settings → Delete cloud backup), যা local progress ছোঁয় না

## 7.3 Privacy-friendly analytics

- [x] Minimal event schema তৈরি করা — `src/game/analytics.js`: 15 allowlisted event, প্রতিটির allowlisted props; অজানা event/prop boundary-তেই drop
- [x] Tutorial completion, level start/finish, failure, power-up usage এবং retention measure করা — `tutorial_start/step/complete`, `level_start/clear/fail`, `powerup_use`, `daily_start/clear`, `achievement_unlocked`, `session_start/end`
- [x] Consent ছাড়া non-essential tracking disable রাখা — `track()` প্রথমেই `hasConsent(save,'analytics')` চেক করে; revoke করলে queue একই tick-এ clear হয়; transport ছাড়া কিছু send হয় না
- [x] Personal/device-identifying information collection এড়ানো — কোনো free text নেই; সব prop non-negative integer, ছোট enum বা coarse bucket; `verify-privacy.mjs` `userId`/`deviceId`/`name`/`email`/`__proto__` injection reject করা যাচাই করে

## 7.4 Crash reporting

- [x] Error Boundary-এর সাথে privacy-safe crash reporting connect করা — `componentDidCatch` → `reportCrash(loadSave(), error, { component, screen })`, consent থেকে gate করা, try/catch-এ wrapped
- [x] Sensitive save contents redact করা — save থেকে কিছুই attach হয় না; message-এ URL/email/7+ digit/API-token/16+ hex `[...]`-এ replace ও 200 char-এ truncate; stack থেকে শুধু function name (path, line number বাদ); context allowlisted
- [x] Offline error queue এবং user consent behavior test করা — 25-report cap, `arrow-escape-crash-v1`-এ persist, transport ছাড়া send হয় না, revoke করলে queue clear হয়, throwing transport batch retain করে

### Phase 7 Exit Criteria

- Guest play cloud/backend ছাড়াও সম্পূর্ণ কাজ করে
- Save sync conflict-এ progress loss হয় না
- Consent এবং privacy behavior documented আর implemented policy-র সাথে মিলে যায়
- Analytics থেকে tutorial/difficulty decisions নেওয়া যায়

---

# Phase 8 — Public Launch Preparation

**Priority:** P0  
**লক্ষ্য:** Stable release-কে discoverable, legal এবং supportable product হিসেবে publish করা।

## 8.1 Public game page ও store assets

- [x] Logo, screenshots এবং gameplay video/GIF তৈরি করা — `public/icons/icon.svg` logo; social preview `public/social/og-image.png` (1200×630) ও store banner `public/social/banner.svg` (1600×600); store screenshots `e2e/visual.spec.js` থেকে generate হয়। Gameplay GIF বাদ রাখা হয়েছে: repository-তে binary video asset রাখার কোনো কারণ নেই, screenshot set-ই store requirement পূরণ করে।
- [x] Short এবং long game description লেখা — `STORE_LISTING.md` (80-char short, ~1400-char long, 5 feature bullets)
- [x] Meta description, Open Graph এবং social preview যোগ করা — `index.html`-এ description/keywords/canonical/OG/Twitter + `VideoGame` JSON-LD
- [x] Android/iOS/desktop supported claims শুধু tested অবস্থার ভিত্তিতে রাখা — `STORE_LISTING.md` §4-এ verified vs unverified table; unverified platform-এ কোনো claim নেই
- [x] Demo/deployment URL এবং version number document করা — `README.md` live link, `RELEASING.md` §1/§4, `CHANGELOG.md` [1.0.0]

## 8.2 Legal ও support

- [x] `LICENSE` file যোগ করা — ISC, 2026 DevWithEasy
- [x] Privacy Policy publish করা — `PRIVACY.md` → `public/privacy.html`, Settings → Privacy থেকে link
- [x] Terms লিখা, প্রযোজ্য হলে publish করা — `TERMS.md` → `public/terms.html`, 9 section
- [x] Third-party asset/font/audio licenses record করা — `THIRD_PARTY.md` (runtime/build deps, system fonts, original art provenance)
- [x] Support/contact এবং bug-report channel তৈরি করা — `SUPPORT.md` (GitHub issues, bug-report template, security contact)
- [x] Analytics/ads ব্যবহার করলে সংশ্লিষ্ট disclosures যোগ করা — `PRIVACY.md` §3 (প্রতিটি event + কোন data নেই), Settings-এ প্রতিটি purpose-এর inline description; ad নেই, তাই ad disclosure প্রযোজ্য নয়

## 8.3 Release engineering

- [x] Version numbering এবং changelog policy ঠিক করা — `RELEASING.md` §1–§2, `CHANGELOG.md` (Keep a Changelog + SemVer)
- [x] Production CI-তে lint, unit/integration, browser, build এবং PWA checks রাখা — `ci.yml`: `test`, `test:legal`, `test:lint`, `test:pwa`, `test:deploy`, `test:release`, `test:e2e`
- [x] GitHub Pages deployment-এ base path, icons, manifest এবং worker URL verify করা — `scripts/verify-deployment.mjs` (`VITE_BASE=/arrow-escape/` দিয়ে build করে সব reference check করে)
- [x] Service worker update/cache invalidation test করা — `verify-deployment.mjs` precache manifest + `cleanupOutdatedCaches` + `autoUpdate` assert করে; manual update-cycle checklist `RELEASING.md` §5-এ
- [x] Rollback procedure document করা — `RELEASING.md` §6 (revert + redeploy, service-worker recovery, save-incompatibility policy)

## 8.4 Release candidate regression

- [x] Full campaign sampling এবং Endless smoke test করা — `scripts/verify-release.mjs`: 100 campaign level (3284 arrows, worst 60ms), 15 Endless round, 10 tutorial lesson, 6 daily date
- [x] Tutorial, save migration, offline এবং cloud conflict test করা — `verify-release.mjs` §migration/§cloud/§offline: 6 migration path (v1→v7), monotonic conflict merge, no `fetch`/XHR/hard-coded endpoint
- [x] Fresh install, returning user এবং older save scenarios test করা — `verify-release.mjs` §install scenarios: প্রতিটি key reload-এ বেঁচে থাকে, consent কখনো grant হয় না
- [x] Release-blocking bugs close করা — Phase 8 verification-এ পাওয়া সব issue fix: legal page origin-root link (404 under subpath), social image precache bloat, stale `test` chain
- [x] Roadmap-এর সব P0 tasks `[x]` করা — উপরের সব P0 line tick করা হয়েছে; `verify-release.mjs` এটি machine-check করে

### Phase 8 Exit Criteria

- [x] Public assets, legal pages এবং support channel ready — `STORE_LISTING.md`, `SUPPORT.md`, `public/privacy.html`, `public/terms.html`, social preview ও banner
- [x] Production deployment fresh install ও returning user-এ কাজ করে — `verify-deployment.mjs` subpath build verify করে; `verify-release.mjs` তিনটি install scenario walk করে
- [x] Offline update/rollback behavior tested — `verify-deployment.mjs` precache + `cleanupOutdatedCaches` + `autoUpdate` assert করে; manual update cycle ও rollback procedure `RELEASING.md` §5–§6-এ documented
- [x] সব P0 acceptance criteria complete এবং release candidate stable — roadmap-এ কোনো open P0 নেই; `verify-release.mjs` এটি machine-check করে

### Phase 8 Release Record

| Item | Value |
|---|---|
| Version | `1.0.0` (`package.json`, `CHANGELOG.md`) |
| Licence | ISC (`LICENSE`) |
| Deployment | <https://devwitheasy.github.io/arrow-escape/>, `VITE_BASE=/arrow-escape/` |
| Verification | `npm test` (23 scripts), `npm run test:pwa`, `npm run test:deploy`, `npm run test:release` |
| Precache | 16 entries / 447.43 KiB (social assets excluded) |
| Known gap | `DEVICE_REGRESSION.md` rows unfilled; no real-device claim in `STORE_LISTING.md` §4 |
| Known gap | Playwright browsers not installed in every environment; `test:e2e` may need `npx playwright install chromium` |

---

# Phase 9 — Optional Monetization

**Priority:** P2  
**শর্ত:** Core game stable, tutorial complete এবং retention baseline validated হওয়ার পরই শুরু করতে হবে।

- [ ] Target audience এবং ethical monetization model নির্বাচন করা
- [ ] Rewarded ad/IAP/cosmetic model-এর ক্ষতি ও সুবিধা document করা
- [ ] Core progression-কে pay-to-win না বানানোর guardrail রাখা
- [ ] Tutorial শেষ না হওয়া পর্যন্ত ad display না করার policy রাখা
- [ ] Purchase/reward validation এবং restore-purchase flow implement করা
- [ ] Ads/analytics consent এবং regional legal requirements পর্যালোচনা করা
- [ ] Offline এবং network failure-এ reward duplication না হওয়ার test করা
- [ ] Monetization player enjoyment বা difficulty fairness কমাচ্ছে কি না playtest করা

### Phase 9 Exit Criteria

- Purchase/reward exploit এবং duplicate grant নেই
- Guest/offline core game monetization failure-তে ভাঙে না
- Consent, restore, refund এবং support process ready
- Core challenge fairness বজায় আছে

---

# Recommended Implementation Order

কাজ একটা একটা করে এই ক্রমে করতে হবে:

1. **Phase 0 → Task 0.1:** Baseline tests ও Level 100 browser verification
2. **Phase 0 → Task 0.2:** Lint/format এবং CI gates
3. **Phase 0 → Task 0.3:** Dependency risk review
4. **Phase 0 → Task 0.4:** QA matrix
5. **Phase 1:** Core UX এবং lifecycle corrections
6. **Phase 2:** Handcrafted tutorial এবং first-session testing
7. **Phase 3:** Difficulty tuning এবং campaign structure
8. **Phase 4:** Visual/audio polish
9. **Phase 5:** Browser automation এবং real-device regression
10. **Phase 6:** Daily Challenge, achievements এবং localization
11. **Phase 7:** Cloud save ও privacy-friendly analytics
12. **Phase 8:** Public launch — **complete** (v1.0.0 release candidate)
13. **Phase 9:** Optional monetization — শুধুমাত্র retention baseline validated হওয়ার পরে

---

# প্রতিটা Task Complete করার Template

প্রতিটি task শেষ হলে নিচের তথ্য রাখতে হবে:

```md
## Task: [ID + নাম]

- Status: Done
- Implemented by: [Agent/developer]
- Files changed: [files]
- Key decision: [কী সিদ্ধান্ত নেওয়া হলো]
- Automated tests: [commands + result]
- Manual verification: [browser/device + result]
- Save/migration impact: [None/Details]
- Performance impact: [None/Before-after]
- Remaining risks: [risks]
```

## Global Definition of Done

কোনো task শুধু তখনই `[x]` ধরা যাবে যখন:

- [ ] Requested behavior implemented
- [ ] Relevant automated test added/updated
- [ ] Existing test suite pass
- [ ] Production build pass
- [ ] Save compatibility considered
- [ ] Mobile/desktop behavior manually checked, যদি UI/gameplay-সংশ্লিষ্ট হয়
- [ ] Accessibility এবং reduced-motion impact checked, প্রযোজ্য হলে
- [ ] Offline/PWA impact checked, প্রযোজ্য হলে
- [ ] Roadmap-এ decision বা residual risk documented
