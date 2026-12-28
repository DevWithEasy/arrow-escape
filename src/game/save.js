import { LEVELS } from './levelConfigs.js';
import { DEFAULT_POWERUPS, SAVE_KEY, SAVE_VERSION } from './constants.js';

export function createDefaultSave(sound = true) {
  return {
    version: SAVE_VERSION, unlocked: 0, stars: {}, powerups: { ...DEFAULT_POWERUPS },
    sound, haptics: true, monochrome: true, highContrast: false, relaxed: false, coachSeen: false,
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
    monochrome: typeof source.monochrome === 'boolean' ? source.monochrome : true,
    highContrast: typeof source.highContrast === 'boolean' ? source.highContrast : false,
    relaxed: typeof source.relaxed === 'boolean' ? source.relaxed : false,
    coachSeen: typeof source.coachSeen === 'boolean' ? source.coachSeen : false,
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
