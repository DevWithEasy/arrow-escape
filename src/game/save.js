import { LEVELS } from './levelConfigs.js';
import { isValidDateString } from './daily.js';
import { DEFAULT_POWERUPS, DEFAULT_VOLUMES, SAVE_KEY, SAVE_VERSION } from './constants.js';
import { DEFAULT_LOCALE, normaliseLocale } from './i18n.js';
import { DEFAULT_CONSENT, normaliseConsent } from './consent.js';

export function createDefaultSave(sound = true) {
  return {
    version: SAVE_VERSION, unlocked: 0, stars: {}, powerups: { ...DEFAULT_POWERUPS },
    sound, haptics: true, monochrome: false, highContrast: false, relaxed: false, coachSeen: false,
    tutorial: { completed: false, dismissedStep: null },
    ...DEFAULT_VOLUMES,
    locale: DEFAULT_LOCALE,
    // Opt-in only: a fresh save grants no telemetry and no cloud backup.
    consent: { ...DEFAULT_CONSENT },
    daily: { lastDate: null, streak: 0, bestScore: 0, history: {} },
    achievements: { unlocked: [], counters: {} },
    endlessBest: 0, bestScores: {}, lastPlayed: 0, lastGiftAt: 0,
  };
}

function objectOrEmpty(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

export function nonNegativeInt(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : fallback;
}

// Daily history is capped so a long-lived save cannot grow without bound.
const MAX_DAILY_HISTORY = 30;

function normaliseDaily(value) {
  const source = objectOrEmpty(value);
  const history = {};
  for (const [date, entry] of Object.entries(objectOrEmpty(source.history)).slice(-MAX_DAILY_HISTORY)) {
    const record = objectOrEmpty(entry);
    history[date] = {
      score: nonNegativeInt(record.score),
      stars: Math.min(3, nonNegativeInt(record.stars)),
      moves: nonNegativeInt(record.moves),
      cleared: record.cleared === true,
    };
  }
  return {
    // Reject impossible dates such as 2026-13-45 as well as malformed strings.
    lastDate: isValidDateString(source.lastDate) ? source.lastDate : null,
    streak: nonNegativeInt(source.streak),
    bestScore: nonNegativeInt(source.bestScore),
    history,
  };
}

function normaliseAchievements(value) {
  const source = objectOrEmpty(value);
  // Ids are looked up against the catalogue, so a malformed id is dropped
  // rather than persisted and shown as a raw key later.
  const unlocked = Array.isArray(source.unlocked)
    ? [...new Set(source.unlocked.filter(id => typeof id === 'string' && /^[a-zA-Z0-9_]+$/.test(id)))].slice(0, 200)
    : [];
  const counters = {};
  for (const [key, count] of Object.entries(objectOrEmpty(source.counters))) {
    if (!/^[a-zA-Z0-9_]+$/.test(key)) continue;
    counters[key] = nonNegativeInt(count);
  }
  return { unlocked, counters };
}

// Volume sliders are 0..1. Anything else (NaN, out of range, missing) falls
// back to the shipped default so a corrupted save cannot mute the game.
export function unitVolume(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(1, Math.max(0, number));
}

// Stamp legacy saves with the current schema while retaining unknown fields
// from saves written by a newer version. Normalization below validates every
// known field, so a malformed save can never erase the rest of the progress.
export function migrateSave(parsed) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return createDefaultSave();
  const parsedVersion = Number(parsed.version);
  const version = Number.isFinite(parsedVersion) ? Math.max(1, Math.floor(parsedVersion)) : 1;
  return { ...parsed, version: Math.max(SAVE_VERSION, version) };
}

export function normalizeSave(parsed, levelCount = LEVELS.length) {
  const fresh = createDefaultSave();
  const source = migrateSave(parsed);
  const originalVersion = Number(parsed?.version) || 1;
  const tutorialSource = objectOrEmpty(source.tutorial);
  const tutorial = {
    ...tutorialSource,
    completed: tutorialSource.completed === true || (originalVersion < SAVE_VERSION && source.coachSeen === true),
    dismissedStep: Number.isInteger(tutorialSource.dismissedStep)
      && tutorialSource.dismissedStep >= 0 && tutorialSource.dismissedStep < 10
      ? tutorialSource.dismissedStep : null,
  };
  const savedPowerups = objectOrEmpty(source.powerups);
  const stars = Object.fromEntries(
    Object.entries(objectOrEmpty(source.stars))
      .map(([key, value]) => [key, Math.min(3, nonNegativeInt(value))])
      .filter(([, value]) => value > 0),
  );
  const bestScores = Object.fromEntries(
    Object.entries(objectOrEmpty(source.bestScores))
      .map(([key, value]) => [key, nonNegativeInt(value)])
      .filter(([, value]) => value > 0),
  );
  const lastLevel = Math.max(0, levelCount - 1);
  return {
    ...fresh,
    ...source,
    version: source.version,
    unlocked: Math.min(lastLevel, nonNegativeInt(source.unlocked)),
    stars,
    powerups: {
      hint: nonNegativeInt(savedPowerups.hint, DEFAULT_POWERUPS.hint),
      eraser: nonNegativeInt(savedPowerups.eraser, DEFAULT_POWERUPS.eraser),
      wand: nonNegativeInt(savedPowerups.wand, DEFAULT_POWERUPS.wand),
    },
    sound: typeof source.sound === 'boolean' ? source.sound : true,
    haptics: typeof source.haptics === 'boolean' ? source.haptics : true,
    monochrome: typeof source.monochrome === 'boolean' ? source.monochrome : false,
    highContrast: typeof source.highContrast === 'boolean' ? source.highContrast : false,
    relaxed: typeof source.relaxed === 'boolean' ? source.relaxed : false,
    coachSeen: typeof source.coachSeen === 'boolean' ? source.coachSeen : false,
    tutorial,
    musicVolume: unitVolume(source.musicVolume, DEFAULT_VOLUMES.musicVolume),
    sfxVolume: unitVolume(source.sfxVolume, DEFAULT_VOLUMES.sfxVolume),
    locale: normaliseLocale(source.locale),
    consent: normaliseConsent(source.consent),
    daily: normaliseDaily(source.daily),
    achievements: normaliseAchievements(source.achievements),
    endlessBest: nonNegativeInt(source.endlessBest),
    bestScores,
    lastPlayed: Math.min(lastLevel, nonNegativeInt(source.lastPlayed ?? source.unlocked)),
    lastGiftAt: nonNegativeInt(source.lastGiftAt),
  };
}

function defaultStorage(storage) {
  if (storage !== undefined) return storage;
  return typeof localStorage === 'undefined' ? null : localStorage;
}

export function loadSave(storage) {
  try {
    const target = defaultStorage(storage);
    if (!target) return createDefaultSave();
    const raw = target.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    return normalizeSave(JSON.parse(raw));
  } catch { /* ignore malformed or unavailable storage */ }
  return createDefaultSave();
}

export function persistSave(save, storage) {
  try {
    const target = defaultStorage(storage);
    if (!target) return false;
    target.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch { /* storage can be unavailable in private browsing or SSR */ }
  return false;
}
