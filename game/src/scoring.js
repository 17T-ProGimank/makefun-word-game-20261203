// BLENDSMITH scoring: points for a brewed blend, the hint price, and the
// win bonus for attempts still banked when the eighth blend lands.

export const BLENDSMITH_HINT_COST = 5;
export const BLENDSMITH_WIN_BONUS_PER_ATTEMPT = 5;
export const BLENDSMITH_MAX_STREAK_BONUS = 5;

// pointsForBlendFusion — a blend's listed points plus a streak bonus:
// +1 for each consecutive successful fuse, capped at +5.
export function pointsForBlendFusion(blend, consecutiveFuses) {
  const streakBonus = Math.max(
    0,
    Math.min(consecutiveFuses, BLENDSMITH_MAX_STREAK_BONUS),
  );
  return blend.points + streakBonus;
}

// winBonusForAttemptsLeft — banked attempts are worth 5 points each at a win.
export function winBonusForAttemptsLeft(attemptsLeft) {
  return Math.max(0, attemptsLeft) * BLENDSMITH_WIN_BONUS_PER_ATTEMPT;
}

// hintCostPoints — flat price of one hint; the score never drops below 0.
export function hintCostPoints() {
  return BLENDSMITH_HINT_COST;
}

// applyHintCost — subtract the hint price from a score, floored at zero.
export function applyHintCost(score) {
  return Math.max(0, score - BLENDSMITH_HINT_COST);
}
