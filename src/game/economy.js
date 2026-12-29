import { formatDuration, t } from './i18n.js';

export const GIFT_COOLDOWN_MS = 6 * 60 * 60 * 1000;
export const GIFT_REWARD = Object.freeze({ hint: 2, eraser: 1, wand: 1 });

export function getGiftStatus(save, now = Date.now()) {
  const lastGiftAt = Number(save?.lastGiftAt) || 0;
  const timestamp = Number.isFinite(Number(now)) ? Number(now) : Date.now();
  const remaining = lastGiftAt
    ? Math.max(0, GIFT_COOLDOWN_MS - Math.max(0, timestamp - lastGiftAt))
    : 0;
  return { available: remaining <= 0, remaining };
}

export function claimGift(save, now = Date.now()) {
  const status = getGiftStatus(save, now);
  if (!status.available) return { claimed: false, save, status };
  const powerups = { ...save.powerups };
  for (const [key, amount] of Object.entries(GIFT_REWARD)) {
    powerups[key] = (powerups[key] || 0) + amount;
  }
  return {
    claimed: true,
    save: { ...save, powerups, lastGiftAt: now },
    status: { available: false, remaining: GIFT_COOLDOWN_MS },
  };
}

export function getComboMultiplier(combo) {
  const streak = Math.max(0, Math.floor(Number(combo) || 0));
  return Math.min(5, 1 + Math.floor(streak / 3));
}

export function getLevelClearReward(levelIndex, mode = 'levels') {
  const index = Math.floor(Number(levelIndex));
  if (mode !== 'levels' || !Number.isFinite(index) || index < 0 || (index + 1) % 5 !== 0) return {};
  return { hint: 1 };
}

/** Time to the next gift, rounded up so it never reads "0m" while still locked. */
export function formatGiftCooldown(milliseconds, locale = 'en') {
  const totalMinutes = Math.max(0, Math.ceil(milliseconds / 60000));
  if (!totalMinutes) return t(locale, 'common.now');
  return formatDuration(locale, totalMinutes * 60000);
}
