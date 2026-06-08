/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — Pure Calculation Module
 *  Zero DOM dependencies — only math + constants.
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Clamp a numeric value to a [min, max] range.
 * Returns `min` if the value is NaN — fail-safe by design.
 * @param {number} val - Raw input value
 * @param {number} min - Lower bound (inclusive)
 * @param {number} max - Upper bound (inclusive)
 * @returns {number} Clamped value, never NaN
 */
function clamp(val, min, max) {
  const n = parseFloat(val);
  return isNaN(n) ? min : Math.min(Math.max(n, min), max);
}

/**
 * Round a number to a fixed number of decimal places.
 * Uses epsilon correction to avoid floating-point rounding errors.
 * @param {number} value - Number to round
 * @param {number} decimals - Decimal places (default 3)
 * @returns {number} Rounded number
 */
function roundTo(value, decimals = 3) {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Calculate daily transport CO₂e.
 * @param {string} mode - Key from TRANSPORT constants
 * @param {number} km - Daily kilometers (0–200)
 * @returns {number} kg CO₂e per day, rounded to 3 decimal places
 */
function calcTransport(mode, km) {
  // Clamp to 200km — beyond this, flight becomes more likely than driving
  // and our model doesn't cover aviation
  const clampedKm = clamp(km, 0, 200);
  const factor = Constants.TRANSPORT[mode];

  // Unknown mode falls back to 0 — log a warning but never throw
  if (factor === undefined) {
    console.warn(`[Calculator] Unknown transport mode "${mode}" — defaulting to 0 kg CO₂e`);
    return 0;
  }

  return roundTo(factor * clampedKm);
}

/**
 * Calculate daily energy CO₂e from monthly kWh consumption.
 * Converts monthly to daily by dividing by 30.
 * @param {number} kWhPerMonth - Monthly electricity in kWh (0–2000)
 * @returns {number} kg CO₂e per day, rounded to 3 decimal places
 */
function calcEnergy(kWhPerMonth) {
  // Cap at 2000 kWh/month — typical upper bound for residential use
  const clamped = clamp(kWhPerMonth, 0, 2000);
  const dailyKwh = clamped / 30;
  return roundTo(Constants.GRID_KWH * dailyKwh);
}

/**
 * Get daily diet CO₂e.
 * @param {string} dietType - Key from DIET constants
 * @returns {number} kg CO₂e per day
 */
function calcDiet(dietType) {
  const val = Constants.DIET[dietType];
  if (val === undefined) {
    console.warn(`[Calculator] Unknown diet type "${dietType}" — defaulting to omnivore`);
    return Constants.DIET.omnivore;
  }
  return val;
}

/**
 * Calculate daily waste CO₂e from weekly bag count.
 * @param {number} bagsPerWeek - Waste bags per week (0–50)
 * @returns {number} kg CO₂e per day, rounded to 3 decimal places
 */
function calcWaste(bagsPerWeek) {
  const clamped = clamp(bagsPerWeek, 0, 50);
  // Convert weekly → daily for consistent daily totals
  return roundTo(Constants.WASTE_BAG_KG * (clamped / 7));
}

/**
 * Calculate daily shower CO₂e.
 * Formula: SHOWER_LITER × minutes × liters-per-minute
 * @param {number} minutesPerDay - Shower time in minutes (0–60)
 * @returns {number} kg CO₂e per day, rounded to 3 decimal places
 */
function calcShower(minutesPerDay) {
  const clamped = clamp(minutesPerDay, 0, 60);
  return roundTo(Constants.SHOWER_LITER * clamped * Constants.SHOWER_LPM);
}

/**
 * Calculate the complete daily carbon footprint.
 * @param {object} inputs - All user inputs
 * @param {string} inputs.transportMode - Key from TRANSPORT
 * @param {number} inputs.transportKm - km/day
 * @param {number} inputs.energyKwh - kWh/month
 * @param {string} inputs.dietType - Key from DIET
 * @param {number} inputs.wasteBags - bags/week
 * @param {number} inputs.showerMinutes - minutes/day
 * @returns {{total:number, transport:number, energy:number, diet:number, waste:number, shower:number}}
 */
function calcTotal(inputs) {
  const transport = calcTransport(inputs.transportMode, inputs.transportKm);
  const energy    = calcEnergy(inputs.energyKwh);
  const diet      = calcDiet(inputs.dietType);
  const waste     = calcWaste(inputs.wasteBags);
  const shower    = calcShower(inputs.showerMinutes);
  const total     = roundTo(transport + energy + diet + waste + shower);

  return Object.freeze({ total, transport, energy, diet, waste, shower });
}

/**
 * Get the percentage each category contributes to the total.
 * @param {{total:number, transport:number, energy:number, diet:number, waste:number, shower:number}} result
 * @returns {{transport:number, energy:number, diet:number, waste:number, shower:number}}
 */
function calcPercentages(result) {
  if (result.total === 0) {
    return { transport: 0, energy: 0, diet: 0, waste: 0, shower: 0 };
  }
  const pct = (v) => roundTo((v / result.total) * 100, 1);
  return Object.freeze({
    transport: pct(result.transport),
    energy:    pct(result.energy),
    diet:      pct(result.diet),
    waste:     pct(result.waste),
    shower:    pct(result.shower),
  });
}

/**
 * Determine the biggest emission category.
 * @param {{transport:number, energy:number, diet:number, waste:number, shower:number}} result
 * @returns {string} Category name
 */
function biggestCategory(result) {
  const cats = { transport: result.transport, energy: result.energy, diet: result.diet, waste: result.waste, shower: result.shower };
  let maxKey = 'diet';
  let maxVal = -1;
  for (const [key, val] of Object.entries(cats)) {
    if (val > maxVal) { maxVal = val; maxKey = key; }
  }
  return maxKey;
}

/**
 * Calculate 7-day trend as percentage change.
 * @param {Array<number>} history - Array of daily totals (most recent last)
 * @returns {{direction: string, percent: number}}
 */
function calcTrend(history) {
  if (history.length < 2) return { direction: '→', percent: 0 };
  const recent = history[history.length - 1];
  const avg = history.slice(0, -1).reduce((a, b) => a + b, 0) / (history.length - 1);
  if (avg === 0) return { direction: '→', percent: 0 };
  const change = roundTo(((recent - avg) / avg) * 100, 1);
  return {
    direction: change > 0 ? '↑' : change < 0 ? '↓' : '→',
    percent: Math.abs(change),
  };
}

/* ── Expose as frozen module ─────────────────────────────────── */
const Calculator = Object.freeze({
  clamp, roundTo, calcTransport, calcEnergy, calcDiet,
  calcWaste, calcShower, calcTotal, calcPercentages,
  biggestCategory, calcTrend,
});
