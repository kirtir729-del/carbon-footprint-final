/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — AI Climate Coach
 *  Gemini 1.5 Flash API integration with context injection.
 * ═══════════════════════════════════════════════════════════════
 */

const GEMINI_ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

/**
 * Build the dynamic user stats string injected into the system prompt.
 * Pulls live data from localStorage to give the AI full context.
 * @returns {string} User stats summary
 */
function buildUserStats() {
  const today = Storage.getToday();
  const last7 = Storage.getLastNDays(7);
  const gamification = ChallengesModule.getGamificationSummary();

  let stats = '';

  if (today) {
    const biggest = Calculator.biggestCategory(today);
    stats += `User's daily footprint: ${today.total} kg CO₂e. Biggest category: ${biggest}. `;
  } else {
    stats += "User hasn't calculated today's footprint yet. ";
  }

  stats += `Challenges completed today: ${gamification.challengeCount}/10. `;

  if (last7.length >= 2) {
    const totals = last7.map(d => d.total);
    const trend = Calculator.calcTrend(totals);
    stats += `7-day trend: ${trend.direction} ${trend.percent}%.`;
  } else {
    stats += '7-day trend: insufficient data.';
  }

  return stats;
}

/**
 * Build the complete system prompt with injected user stats.
 * @returns {string}
 */
function buildSystemPrompt() {
  const userStats = buildUserStats();
  return `You are an AI Climate Coach embedded in a Carbon Footprint Awareness Platform. You have access to the user's current carbon data: ${userStats}

Rules:
• Respond in ≤120 words — concise, warm, actionable
• Always suggest ONE specific next action
• Cite a real statistic when possible
• Never be preachy or guilt-inducing
• If asked off-topic, gently redirect to climate`;
}

/**
 * Send a message to the Gemini 1.5 Flash API.
 * @param {string} userMessage - The user's message
 * @returns {Promise<{ok:boolean, text:string, errorType:string|null}>}
 */
async function sendMessage(userMessage) {
  const apiKey = Storage.getGeminiKey();
  if (!apiKey) {
    return { ok: false, text: 'Please set up your Gemini API key first.', errorType: 'no_key' };
  }

  const systemPrompt = buildSystemPrompt();
  const fullPrompt = `${systemPrompt}\n\nUser: ${userMessage}`;

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }],
      }),
    });

    if (!response.ok) {
      const status = response.status;

      if (status === 400 || status === 403) {
        return { ok: false, text: 'Invalid API key — please check and re-enter.', errorType: 'auth' };
      }
      if (status === 429) {
        return { ok: false, text: 'Rate limit reached — try again in 60 seconds.', errorType: 'rate_limit' };
      }

      return { ok: false, text: `API error (${status}) — please try again later.`, errorType: 'api_error' };
    }

    const data = await response.json();

    // Extract only the text property — never trust other fields
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return { ok: false, text: 'Received an empty response from Gemini.', errorType: 'empty' };
    }

    return { ok: true, text: text.trim(), errorType: null };

  } catch (err) {
    // Network error — could be offline, CORS, or DNS failure
    console.error('[AI Coach] Network error:', err);
    return { ok: false, text: "Couldn't reach Gemini — check your connection.", errorType: 'network' };
  }
}

/**
 * Get the starter prompt chips for quick actions.
 * @returns {string[]}
 */
function getStarterPrompts() {
  return [
    'How do I reduce my transport footprint?',
    "What's my biggest win this week?",
    'Give me a personalized challenge for today',
  ];
}

/* ── Expose as frozen module ─────────────────────────────────── */
const AICoach = Object.freeze({
  buildUserStats, buildSystemPrompt, sendMessage, getStarterPrompts,
});
