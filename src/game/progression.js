// Records completed runs without mutating the existing save.
//
// Relaxed mode is an accessibility/practice option: campaign levels remain
// accessible and the next level unlocks, but a practice clear can award at
// most one star. Best scores, Endless records and milestone rewards are
// reserved for normal play so practice cannot farm full records or power-ups.
export function recordLevelResult(save, {
  mode = 'levels',
  levelIndex = 0,
  endlessN = 1,
  hearts = 1,
  score = 0,
  rewardHint = 0,
  relaxed = false,
  levelCount = 100,
} = {}) {
  const stars = save.stars || {};
  const bestScores = save.bestScores || {};
  const scoreKey = mode === 'levels' ? `level-${levelIndex}` : `endless-${endlessN}`;

  if (mode === 'endless' && relaxed) return save;

  const nextBestScores = relaxed ? bestScores : {
    ...bestScores,
    [scoreKey]: Math.max(bestScores[scoreKey] || 0, score),
  };

  if (mode === 'endless') {
    return {
      ...save,
      endlessBest: Math.max(save.endlessBest || 0, endlessN),
      bestScores: nextBestScores,
    };
  }

  const normalStars = Math.max(1, Math.min(3, hearts));
  const recordedStars = relaxed ? Math.min(1, normalStars) : normalStars;
  const earnedMilestone = !relaxed && rewardHint > 0;

  return {
    ...save,
    stars: {
      ...stars,
      [levelIndex]: Math.max(stars[levelIndex] || 0, recordedStars),
    },
    unlocked: Math.min(levelCount - 1, Math.max(save.unlocked || 0, levelIndex + 1)),
    lastPlayed: Math.min(levelCount - 1, levelIndex + 1),
    bestScores: nextBestScores,
    powerups: earnedMilestone ? {
      ...save.powerups,
      hint: (save.powerups.hint || 0) + rewardHint,
    } : save.powerups,
  };
}
