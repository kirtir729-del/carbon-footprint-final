/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — localStorage Helpers
 *  All reads/writes are try/catch wrapped for resilience.
 * ═══════════════════════════════════════════════════════════════
 */

/* ── Key namespace ────────────────────────────────────────────── */
const STORAGE_KEYS = Object.freeze({
  HISTORY:      'gcf_history',       // { "YYYY-MM-DD": { total, transport, energy, diet, waste, shower } }
  LAST_INPUTS:  'gcf_last_inputs',   // last calculator form values
  CHALLENGES:   'gcf_challenges',    // { date: "YYYY-MM-DD", completed: ["C01", ...], streak: N }
  GEMINI_KEY:   'gcf_gemini_key',    // user's Gemini API key
  CHAT_HISTORY: 'gcf_chat_history',  // array of { role, text, ts }
});

/**
 * Get today's date in ISO format (YYYY-MM-DD).
 * @returns {string}
 */
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Safely read and parse a JSON value from localStorage.
 * On any error (corrupt data, quota issues), clears the key and returns the fallback.
 * @param {string} key - localStorage key
 * @param {*} fallback - default value if key is missing or corrupt
 * @returns {*} Parsed value or fallback
 */
function safeGet(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (e) {
    // Corrupt data — nuke this key to prevent cascading failures
    console.warn(`[Storage] Corrupt data for "${key}" — resetting`, e);
    try { localStorage.removeItem(key); } catch (_) { /* quota error — nothing we can do */ }
    return fallback;
  }
}

/**
 * Safely stringify and write a value to localStorage.
 * @param {string} key - localStorage key
 * @param {*} value - JSON-serializable value
 * @returns {boolean} true on success, false on failure
 */
function safeSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error(`[Storage] Failed to write "${key}"`, e);
    return false;
  }
}

/* ── History operations ───────────────────────────────────────── */

/**
 * Save today's calculation result to history.
 * Maintains a rolling 30-day window to keep storage lean.
 * @param {{total:number, transport:number, energy:number, diet:number, waste:number, shower:number}} result
 */
function saveToday(result) {
  const history = safeGet(STORAGE_KEYS.HISTORY, {});
  history[todayISO()] = result;

  // Prune entries older than 30 days to respect localStorage quotas
  const keys = Object.keys(history).sort();
  while (keys.length > 30) {
    delete history[keys.shift()];
  }

  safeSet(STORAGE_KEYS.HISTORY, history);
}

/**
 * Get today's stored result (if any).
 * @returns {object|null}
 */
function getToday() {
  const history = safeGet(STORAGE_KEYS.HISTORY, {});
  return history[todayISO()] || null;
}

/**
 * Get the last N days of history as an array sorted oldest → newest.
 * Each entry includes { date, ...result }.
 * @param {number} n - Number of days to retrieve
 * @returns {Array<{date:string, total:number, transport:number, energy:number, diet:number, waste:number, shower:number}>}
 */
function getLastNDays(n) {
  const history = safeGet(STORAGE_KEYS.HISTORY, {});
  const sorted = Object.entries(history)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-n)
    .map(([date, data]) => ({ date, ...data }));
  return sorted;
}

/**
 * Get the full history object.
 * @returns {Record<string, object>}
 */
function getAllHistory() {
  return safeGet(STORAGE_KEYS.HISTORY, {});
}

/* ── Form state persistence ───────────────────────────────────── */

/**
 * Save the last-used calculator inputs for auto-restore on next visit.
 * @param {object} inputs
 */
function saveLastInputs(inputs) {
  safeSet(STORAGE_KEYS.LAST_INPUTS, inputs);
}

/**
 * Retrieve the last-used calculator inputs.
 * @returns {object|null}
 */
function getLastInputs() {
  return safeGet(STORAGE_KEYS.LAST_INPUTS, null);
}

/* ── Challenge state ──────────────────────────────────────────── */

/**
 * Get the current challenge state.
 * Auto-resets if the stored date differs from today (midnight boundary).
 * @returns {{date:string, completed:string[], streak:number}}
 */
function getChallengeState() {
  const state = safeGet(STORAGE_KEYS.CHALLENGES, { date: todayISO(), completed: [], streak: 0 });

  // Auto-reset at midnight — check if stored date is not today
  if (state.date !== todayISO()) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayISO = yesterday.toISOString().slice(0, 10);

    // Streak logic: if yesterday had ≥3 challenges, increment; otherwise reset
    const wasStreaking = state.date === yesterdayISO && state.completed.length >= 3;
    return {
      date: todayISO(),
      completed: [],
      streak: wasStreaking ? state.streak + 1 : 0,
    };
  }

  return state;
}

/**
 * Save the current challenge state.
 * @param {{date:string, completed:string[], streak:number}} state
 */
function saveChallengeState(state) {
  safeSet(STORAGE_KEYS.CHALLENGES, state);
}

/* ── Gemini API key ───────────────────────────────────────────── */

/**
 * Get the stored Gemini API key.
 * @returns {string|null}
 */
function getGeminiKey() {
  return safeGet(STORAGE_KEYS.GEMINI_KEY, null);
}

/**
 * Save the Gemini API key after format validation.
 * @param {string} key
 * @returns {boolean} true if valid and saved
 */
function saveGeminiKey(key) {
  const trimmed = (key || '').trim();
  // Validate key format — Gemini keys start with AIza followed by 35 chars
  if (!/^AIza[0-9A-Za-z\-_]{35}$/.test(trimmed)) {
    return false;
  }
  return safeSet(STORAGE_KEYS.GEMINI_KEY, trimmed);
}

/**
 * Remove the stored Gemini API key.
 */
function removeGeminiKey() {
  try { localStorage.removeItem(STORAGE_KEYS.GEMINI_KEY); } catch (_) {}
}

/* ── Chat history ─────────────────────────────────────────────── */

/**
 * Get chat history for the AI coach.
 * @returns {Array<{role:string, text:string, ts:number}>}
 */
function getChatHistory() {
  return safeGet(STORAGE_KEYS.CHAT_HISTORY, []);
}

/**
 * Append a message to chat history (capped at 50 messages).
 * @param {string} role - 'user' or 'assistant'
 * @param {string} text - Message text
 */
function addChatMessage(role, text) {
  const history = getChatHistory();
  history.push({ role, text, ts: Date.now() });
  // Keep only last 50 messages to avoid quota issues
  while (history.length > 50) history.shift();
  safeSet(STORAGE_KEYS.CHAT_HISTORY, history);
}

/* ── Bulk operations ──────────────────────────────────────────── */

/**
 * Clear ALL app data from localStorage.
 * Used by the "Clear Data" button in the footer.
 */
function clearAllData() {
  Object.values(STORAGE_KEYS).forEach(key => {
    try { localStorage.removeItem(key); } catch (_) {}
  });
}

/* ── Expose as frozen module ─────────────────────────────────── */
const Storage = Object.freeze({
  STORAGE_KEYS, todayISO, safeGet, safeSet,
  saveToday, getToday, getLastNDays, getAllHistory,
  saveLastInputs, getLastInputs,
  getChallengeState, saveChallengeState,
  getGeminiKey, saveGeminiKey, removeGeminiKey,
  getChatHistory, addChatMessage,
  clearAllData,
});
