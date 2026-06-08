/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — Emission Constants
 *  All values sourced from peer-reviewed publications & agencies.
 * ═══════════════════════════════════════════════════════════════
 */

/** @type {Record<string, number>} kg CO₂e per passenger-km — IPCC AR6 WG3, 2022 */
const TRANSPORT = Object.freeze({
  petrol_car:   0.192,
  diesel_car:   0.171,
  electric_car: 0.053,
  hybrid_car:   0.110,
  bus:          0.089,
  train:        0.041,
  motorbike:    0.114,
  bicycle:      0.000,
  walking:      0.000,
});

/** @type {number} kg CO₂e per kWh — IEA Global Average Electricity 2023 */
const GRID_KWH = 0.436;

/** @type {Record<string, number>} kg CO₂e per person per day — Poore & Nemecek, Science 2018 */
const DIET = Object.freeze({
  vegan:       2.89,
  vegetarian:  3.81,
  pescatarian: 4.27,
  omnivore:    5.63,
  heavy_meat:  7.19,
});

/** @type {number} kg CO₂e per 10L waste bag — US EPA WARM Model v15 */
const WASTE_BAG_KG = 0.78;

/** @type {number} kg CO₂e per liter of water heated — IEA/WRAP estimate */
const SHOWER_LITER = 0.00122;

/** @type {number} avg shower liters per minute */
const SHOWER_LPM = 8;

/* ── Reference benchmarks ────────────────────────────────────── */

/** @type {number} World average daily CO₂e per capita (kg) — Global Carbon Project 2023 */
const WORLD_AVG_DAILY = 4.7;

/** @type {number} India average daily CO₂e per capita (kg) — Global Carbon Project 2023 */
const INDIA_AVG_DAILY = 1.9;

/* ── Challenge definitions ───────────────────────────────────── */

/** @type {Array<{id:string, title:string, xp:number, co2:number}>} */
const CHALLENGES = Object.freeze([
  { id: 'C01', title: 'Go meatless today',                  xp: 50,  co2: 2.74  },
  { id: 'C02', title: 'Commute by bike or walk',            xp: 60,  co2: 0.00  },
  { id: 'C03', title: 'Take public transit instead of car', xp: 45,  co2: 0.00  },
  { id: 'C04', title: 'Reduce shower by 3 minutes',         xp: 30,  co2: 0.029 },
  { id: 'C05', title: 'No single-use plastic today',        xp: 35,  co2: 0.10  },
  { id: 'C06', title: 'Turn off unused lights & standby',   xp: 25,  co2: 0.15  },
  { id: 'C07', title: 'Eat locally sourced food today',     xp: 40,  co2: 0.50  },
  { id: 'C08', title: 'Skip one online purchase',           xp: 30,  co2: 0.30  },
  { id: 'C09', title: 'Air-dry laundry instead of dryer',   xp: 40,  co2: 0.60  },
  { id: 'C10', title: 'Plant-based breakfast & lunch',      xp: 55,  co2: 1.50  },
]);

/** @type {Array<{name:string, minXP:number}>} */
const LEVELS = Object.freeze([
  { name: 'Seedling',     minXP: 0    },
  { name: 'Sapling',      minXP: 100  },
  { name: 'Tree',         minXP: 250  },
  { name: 'Forest',       minXP: 500  },
  { name: 'EcoGuardian',  minXP: 1000 },
]);

/* ── Expose as frozen module ─────────────────────────────────── */
const Constants = Object.freeze({
  TRANSPORT, GRID_KWH, DIET, WASTE_BAG_KG, SHOWER_LITER, SHOWER_LPM,
  WORLD_AVG_DAILY, INDIA_AVG_DAILY, CHALLENGES, LEVELS,
});
