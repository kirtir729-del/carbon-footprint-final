/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — Automated Test Suite
 *  Runs in-browser with zero external dependencies.
 *  Tolerance: ±0.005 kg CO₂e for all numeric assertions.
 * ═══════════════════════════════════════════════════════════════
 */

/**
 * Assert two numbers are approximately equal.
 * @param {number} got - Computed value
 * @param {number} expected - Hand-calculated expected value
 * @param {number} tolerance - Allowed deviation (default 0.005)
 * @returns {boolean}
 */
function approxEqual(got, expected, tolerance = 0.005) {
  return Math.abs(got - expected) <= tolerance;
}

/**
 * Run all diagnostic tests and display results in #test-output.
 * Each test validates formulas against hand-computed values from constants.
 */
function runTests() {
  const results = [];

  /* ─── TEST 1: Zero emissions baseline ───────────────────────── */
  (() => {
    const r = Calculator.calcTotal({
      transportMode: 'walking', transportKm: 0,
      energyKwh: 0, dietType: 'vegan',
      wasteBags: 0, showerMinutes: 0,
    });
    // Only diet contributes: vegan = 2.89 kg/day
    results.push({
      id: 1,
      name: 'Zero emissions baseline (walking, 0km, 0kWh, vegan, 0 bags, 0 min)',
      pass: approxEqual(r.total, 2.890),
      expected: 2.890,
      got: r.total,
    });
  })();

  /* ─── TEST 2: Petrol car commuter ───────────────────────────── */
  (() => {
    // (0.192×40) + (0.436×300/30) + 5.63 + (0.78×3/7) + (0.00122×8×8)
    // = 7.680 + 4.360 + 5.630 + 0.334 + 0.078 = 18.082
    const r = Calculator.calcTotal({
      transportMode: 'petrol_car', transportKm: 40,
      energyKwh: 300, dietType: 'omnivore',
      wasteBags: 3, showerMinutes: 8,
    });
    results.push({
      id: 2,
      name: 'Petrol car commuter (40km, 300kWh, omnivore, 3 bags, 8 min)',
      pass: approxEqual(r.total, 18.082),
      expected: 18.082,
      got: r.total,
    });
  })();

  /* ─── TEST 3: Vegan cyclist, green energy ───────────────────── */
  (() => {
    // 0 + (0.436×50/30) + 2.89 + (0.78×1/7) + (0.00122×5×8)
    // = 0 + 0.727 + 2.890 + 0.111 + 0.049 = 3.777
    const r = Calculator.calcTotal({
      transportMode: 'bicycle', transportKm: 15,
      energyKwh: 50, dietType: 'vegan',
      wasteBags: 1, showerMinutes: 5,
    });
    results.push({
      id: 3,
      name: 'Vegan cyclist, low energy (bike 15km, 50kWh, vegan, 1 bag, 5 min)',
      pass: approxEqual(r.total, 3.777),
      expected: 3.777,
      got: r.total,
    });
  })();

  /* ─── TEST 4: Heavy meat, high energy ───────────────────────── */
  (() => {
    // (0.192×60) + (0.436×800/30) + 7.19 + (0.78×7/7) + (0.00122×20×8)
    // = 11.520 + 11.627 + 7.190 + 0.780 + 0.195 = 31.312
    const r = Calculator.calcTotal({
      transportMode: 'petrol_car', transportKm: 60,
      energyKwh: 800, dietType: 'heavy_meat',
      wasteBags: 7, showerMinutes: 20,
    });
    results.push({
      id: 4,
      name: 'Heavy meat, high energy (petrol 60km, 800kWh, heavy_meat, 7 bags, 20 min)',
      pass: approxEqual(r.total, 31.312),
      expected: 31.312,
      got: r.total,
    });
  })();

  /* ─── TEST 5: Electric car, pescatarian ─────────────────────── */
  (() => {
    // (0.053×30) + (0.436×200/30) + 4.27 + (0.78×2/7) + (0.00122×7×8)
    // = 1.590 + 2.907 + 4.270 + 0.223 + 0.068 = 9.058
    const r = Calculator.calcTotal({
      transportMode: 'electric_car', transportKm: 30,
      energyKwh: 200, dietType: 'pescatarian',
      wasteBags: 2, showerMinutes: 7,
    });
    results.push({
      id: 5,
      name: 'Electric car, pescatarian (30km, 200kWh, pescatarian, 2 bags, 7 min)',
      pass: approxEqual(r.total, 9.058),
      expected: 9.058,
      got: r.total,
    });
  })();

  /* ─── TEST 6: Train commuter, vegetarian ────────────────────── */
  (() => {
    // (0.041×50) + (0.436×150/30) + 3.81 + (0.78×2/7) + (0.00122×6×8)
    // = 2.050 + 2.180 + 3.810 + 0.223 + 0.059 = 8.322
    const r = Calculator.calcTotal({
      transportMode: 'train', transportKm: 50,
      energyKwh: 150, dietType: 'vegetarian',
      wasteBags: 2, showerMinutes: 6,
    });
    results.push({
      id: 6,
      name: 'Train commuter, vegetarian (50km, 150kWh, vegetarian, 2 bags, 6 min)',
      pass: approxEqual(r.total, 8.322),
      expected: 8.322,
      got: r.total,
    });
  })();

  /* ─── TEST 7: Input clamping (security + robustness) ────────── */
  (() => {
    const negKm = Calculator.calcTransport('petrol_car', -999);
    const zeroKm = Calculator.calcTransport('petrol_car', 0);
    const bigKwh = Calculator.calcEnergy(99999);
    const capKwh = Calculator.calcEnergy(2000);

    const clampPass = negKm === zeroKm && bigKwh === capKwh &&
                      !isNaN(negKm) && !isNaN(bigKwh) &&
                      isFinite(negKm) && isFinite(bigKwh);

    results.push({
      id: 7,
      name: 'Input clamping — negative km & overflow kWh safely clamped',
      pass: clampPass,
      expected: `transport(-999)=${zeroKm}, energy(99999)=${capKwh}`,
      got: `transport(-999)=${negKm}, energy(99999)=${bigKwh}`,
    });
  })();

  /* ─── TEST 8: Unknown transport mode graceful fallback ──────── */
  (() => {
    let threw = false;
    let result = -1;
    try {
      result = Calculator.calcTransport('hovercraft', 50);
    } catch (e) {
      threw = true;
    }
    results.push({
      id: 8,
      name: 'Unknown transport mode "hovercraft" returns 0 without throwing',
      pass: !threw && result === 0,
      expected: '0 (no throw)',
      got: threw ? 'THREW' : result,
    });
  })();

  /* ─── Format & display ─────────────────────────────────────── */
  const output = results.map(r =>
    `${r.pass ? '✅' : '❌'} TEST ${r.id}: ${r.name}\n` +
    (r.pass ? '' : `   Expected: ${r.expected}\n   Got:      ${r.got}\n`)
  ).join('\n');

  const passCount = results.filter(r => r.pass).length;
  const summary = `\n━━━━━━━━━━━━━━━━━━━━━━━━\n${passCount}/${results.length} TESTS PASSED`;

  const el = document.getElementById('test-output');
  if (el) {
    el.textContent = output + summary;
  } else {
    console.log(output + summary);
  }
}
