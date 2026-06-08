/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — Gamification Module
 *  Challenge state, XP calculation, level progression.
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Toggle a challenge completion state.
 * @param {string} challengeId - e.g. "C01"
 * @returns {{state: object, challenge: object|null, added: boolean}}
 */
function toggleChallenge(challengeId) {
  const state = Storage.getChallengeState();
  const challenge = Constants.CHALLENGES.find(c => c.id === challengeId);
  if (!challenge) return { state, challenge: null, added: false };

  const idx = state.completed.indexOf(challengeId);
  let added = false;

  if (idx === -1) {
    // Mark as completed
    state.completed.push(challengeId);
    added = true;
  } else {
    // Unmark — allow toggling off
    state.completed.splice(idx, 1);
  }

  Storage.saveChallengeState(state);
  return { state, challenge, added };
}

/**
 * Calculate the total XP earned today.
 * @param {string[]} completedIds - Array of challenge IDs completed
 * @returns {number} Total XP
 */
function calcTotalXP(completedIds) {
  return completedIds.reduce((sum, id) => {
    const ch = Constants.CHALLENGES.find(c => c.id === id);
    return sum + (ch ? ch.xp : 0);
  }, 0);
}

/**
 * Calculate total CO₂ saved today from completed challenges.
 * @param {string[]} completedIds
 * @returns {number} kg CO₂ saved
 */
function calcTotalCO2Saved(completedIds) {
  return Calculator.roundTo(
    completedIds.reduce((sum, id) => {
      const ch = Constants.CHALLENGES.find(c => c.id === id);
      return sum + (ch ? ch.co2 : 0);
    }, 0)
  );
}

/**
 * Determine the user's current level based on total XP.
 * @param {number} xp - Total XP earned
 * @returns {{name:string, minXP:number, nextLevel:object|null, progress:number}}
 */
function getLevel(xp) {
  let currentLevel = Constants.LEVELS[0];
  let nextLevel = Constants.LEVELS[1] || null;

  for (let i = Constants.LEVELS.length - 1; i >= 0; i--) {
    if (xp >= Constants.LEVELS[i].minXP) {
      currentLevel = Constants.LEVELS[i];
      nextLevel = Constants.LEVELS[i + 1] || null;
      break;
    }
  }

  // Progress toward next level (0-100%)
  let progress = 100;
  if (nextLevel) {
    const range = nextLevel.minXP - currentLevel.minXP;
    const earned = xp - currentLevel.minXP;
    progress = Math.min(100, Calculator.roundTo((earned / range) * 100, 1));
  }

  return { name: currentLevel.name, minXP: currentLevel.minXP, nextLevel, progress };
}

/**
 * Get emoji for level name.
 * @param {string} levelName
 * @returns {string}
 */
function getLevelEmoji(levelName) {
  const map = {
    'Seedling': '🌱',
    'Sapling': '🌿',
    'Tree': '🌳',
    'Forest': '🌲',
    'EcoGuardian': '🛡️',
  };
  return map[levelName] || '🌱';
}

/**
 * Get a full gamification summary for the UI.
 * @returns {{xp:number, co2Saved:number, level:object, streak:number, completed:string[], challengeCount:number}}
 */
function getGamificationSummary() {
  const state = Storage.getChallengeState();
  const xp = calcTotalXP(state.completed);
  const co2Saved = calcTotalCO2Saved(state.completed);
  const level = getLevel(xp);

  return {
    xp,
    co2Saved,
    level,
    streak: state.streak,
    completed: state.completed,
    challengeCount: state.completed.length,
  };
}

/* ── Expose as frozen module ─────────────────────────────────── */
const ChallengesModule = Object.freeze({
  toggleChallenge, calcTotalXP, calcTotalCO2Saved,
  getLevel, getLevelEmoji, getGamificationSummary,
});
