/**
 * ═══════════════════════════════════════════════════════════════
 *  CARBON FOOTPRINT AWARENESS PLATFORM — UI Module
 *  DOM binding, Chart.js rendering, hash-based router.
 * ═══════════════════════════════════════════════════════════════
 */

/* ── Utility: Debounce ────────────────────────────────────────── */
function debounce(fn, ms = 250) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

/* ── Utility: Animated counter ────────────────────────────────── */
function animateNumber(el, target, duration = 600) {
  const start = parseFloat(el.textContent) || 0;
  const diff = target - start;
  if (Math.abs(diff) < 0.001) { el.textContent = target.toFixed(2); return; }
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min((now - t0) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = (start + diff * ease).toFixed(2);
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ── Chart instances (destroyed before recreating) ────────────── */
let doughnutChart = null;
let barChart = null;

/* ── Category colors & labels ─────────────────────────────────── */
const CAT_COLORS = ['#3CB371','#8B6914','#2E86C1','#E74C3C','#9B59B6'];
const CAT_LABELS = ['Transport','Energy','Diet','Waste','Shower'];
const CAT_KEYS = ['transport','energy','diet','waste','shower'];

/* ══════════════════════════════════════════════════════════════
   SECTION: Router
   ══════════════════════════════════════════════════════════════ */
const SECTIONS = ['calculator','dashboard','challenges','education','ai-coach'];

function navigate(sectionId) {
  SECTIONS.forEach(id => {
    const el = document.getElementById('section-' + id);
    if (el) el.classList.toggle('hidden', id !== sectionId);
  });
  document.querySelectorAll('[data-nav]').forEach(a => {
    a.classList.toggle('border-b-2', a.dataset.nav === sectionId);
    a.classList.toggle('border-leaf', a.dataset.nav === sectionId);
    a.setAttribute('aria-current', a.dataset.nav === sectionId ? 'page' : 'false');
  });
  window.location.hash = sectionId;
  if (sectionId === 'dashboard') renderDashboard();
  if (sectionId === 'challenges') renderChallenges();
  if (sectionId === 'ai-coach') renderAICoach();
}

/* ══════════════════════════════════════════════════════════════
   FEATURE A: Calculator
   ══════════════════════════════════════════════════════════════ */
function initCalculator() {
  const form = document.getElementById('calc-form');
  if (!form) return;

  // Restore last inputs
  const saved = Storage.getLastInputs();
  if (saved) {
    const setVal = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; } };
    setVal('transport-mode', saved.transportMode || 'petrol_car');
    setVal('transport-km', saved.transportKm || 0);
    setVal('energy-kwh', saved.energyKwh || 0);
    setVal('waste-bags', saved.wasteBags || 0);
    setVal('shower-minutes', saved.showerMinutes || 0);
    if (saved.dietType) {
      const r = document.querySelector(`input[name="diet"][value="${saved.dietType}"]`);
      if (r) r.checked = true;
    }
  }

  // Update slider displays
  const sliders = ['transport-km','energy-kwh','shower-minutes'];
  sliders.forEach(id => {
    const slider = document.getElementById(id);
    const display = document.getElementById(id + '-val');
    if (slider && display) {
      display.textContent = slider.value;
      slider.addEventListener('input', debounce(() => { display.textContent = slider.value; }, 50));
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearErrors();

    const inputs = readInputs();
    if (!inputs) return;

    Storage.saveLastInputs(inputs);
    const result = Calculator.calcTotal(inputs);
    Storage.saveToday(result);
    showResult(result);
  });
}

function readInputs() {
  const mode = document.getElementById('transport-mode').value;
  const km = Calculator.clamp(document.getElementById('transport-km').value, 0, 200);
  const kwh = Calculator.clamp(document.getElementById('energy-kwh').value, 0, 2000);
  const bags = Calculator.clamp(document.getElementById('waste-bags').value, 0, 50);
  const shower = Calculator.clamp(document.getElementById('shower-minutes').value, 0, 60);
  const dietEl = document.querySelector('input[name="diet"]:checked');

  if (!dietEl) {
    showError('diet-error', 'Please select a diet type');
    return null;
  }
  if (!Constants.TRANSPORT.hasOwnProperty(mode)) {
    showError('transport-error', 'Please select a valid transport mode');
    return null;
  }

  return {
    transportMode: mode, transportKm: km,
    energyKwh: kwh, dietType: dietEl.value,
    wasteBags: bags, showerMinutes: shower,
  };
}

function showError(id, msg) {
  const el = document.getElementById(id);
  if (el) el.textContent = msg;
}
function clearErrors() {
  document.querySelectorAll('.error-msg').forEach(e => e.textContent = '');
}

function showResult(result) {
  const container = document.getElementById('calc-result');
  if (!container) return;
  container.classList.remove('hidden');

  const pct = Calculator.calcPercentages(result);
  const biggest = Calculator.biggestCategory(result);

  // Total
  animateNumber(document.getElementById('result-total'), result.total);

  // Category bars
  CAT_KEYS.forEach((key, i) => {
    const bar = document.getElementById('bar-' + key);
    const val = document.getElementById('val-' + key);
    if (bar) requestAnimationFrame(() => { bar.style.width = pct[key] + '%'; bar.style.background = CAT_COLORS[i]; });
    if (val) val.textContent = result[key].toFixed(3) + ' kg (' + pct[key] + '%)';
  });

  // Comparison
  const maxScale = Math.max(result.total, Constants.WORLD_AVG_DAILY, Constants.INDIA_AVG_DAILY) * 1.2;
  const youPct = (result.total / maxScale) * 100;
  const worldPct = (Constants.WORLD_AVG_DAILY / maxScale) * 100;
  const indiaPct = (Constants.INDIA_AVG_DAILY / maxScale) * 100;

  const youMarker = document.getElementById('marker-you');
  const worldMarker = document.getElementById('marker-world');
  const indiaMarker = document.getElementById('marker-india');
  if (youMarker) { youMarker.style.left = youPct + '%'; youMarker.dataset.label = 'You: ' + result.total.toFixed(1); }
  if (worldMarker) { worldMarker.style.left = worldPct + '%'; worldMarker.dataset.label = 'World: 4.7'; }
  if (indiaMarker) { indiaMarker.style.left = indiaPct + '%'; indiaMarker.dataset.label = 'India: 1.9'; }

  // Status text
  const statusEl = document.getElementById('comparison-status');
  if (statusEl) {
    if (result.total <= Constants.INDIA_AVG_DAILY) statusEl.textContent = '🌟 Below India average — excellent!';
    else if (result.total <= Constants.WORLD_AVG_DAILY) statusEl.textContent = '✅ Below world average — good job!';
    else statusEl.textContent = '⚠️ Above world average — room for improvement';
  }
}

/* ══════════════════════════════════════════════════════════════
   FEATURE B: Dashboard
   ══════════════════════════════════════════════════════════════ */
function renderDashboard() {
  const today = Storage.getToday();
  const last7 = Storage.getLastNDays(7);
  const emptyState = document.getElementById('dashboard-empty');
  const chartsArea = document.getElementById('dashboard-charts');

  if (!today && last7.length === 0) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (chartsArea) chartsArea.classList.add('hidden');
    return;
  }
  if (emptyState) emptyState.classList.add('hidden');
  if (chartsArea) chartsArea.classList.remove('hidden');

  // Doughnut
  if (today) {
    const ctx = document.getElementById('chart-doughnut');
    if (ctx) {
      if (doughnutChart) doughnutChart.destroy();
      doughnutChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
          labels: CAT_LABELS,
          datasets: [{ data: CAT_KEYS.map(k => today[k]), backgroundColor: CAT_COLORS, borderWidth: 2, borderColor: '#fff' }]
        },
        options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom' } } }
      });
      // SR table
      const srTable = document.getElementById('sr-doughnut-table');
      if (srTable) {
        srTable.textContent = '';
        const tbl = document.createElement('table');
        const hdr = tbl.insertRow();
        ['Category','kg CO₂e'].forEach(t => { const th = document.createElement('th'); th.textContent = t; hdr.appendChild(th); });
        CAT_KEYS.forEach((k,i) => { const r = tbl.insertRow(); r.insertCell().textContent = CAT_LABELS[i]; r.insertCell().textContent = today[k].toFixed(3); });
        srTable.appendChild(tbl);
      }
    }
  }

  // Bar chart
  if (last7.length > 0) {
    const ctx = document.getElementById('chart-bar');
    if (ctx) {
      if (barChart) barChart.destroy();
      barChart = new Chart(ctx, {
        type: 'bar',
        data: {
          labels: last7.map(d => d.date.slice(5)),
          datasets: [{ label: 'Daily CO₂e (kg)', data: last7.map(d => d.total), backgroundColor: '#3CB371cc', borderRadius: 6 }]
        },
        options: {
          responsive: true, maintainAspectRatio: true,
          scales: { y: { beginAtZero: true } },
          plugins: {
            annotation: undefined,
            legend: { display: false }
          }
        },
        plugins: [{
          id: 'targetLine',
          afterDraw(chart) {
            const yScale = chart.scales.y;
            const y = yScale.getPixelForValue(4.7);
            const ctx2 = chart.ctx;
            ctx2.save();
            ctx2.strokeStyle = '#C0392B';
            ctx2.lineWidth = 2;
            ctx2.setLineDash([6, 4]);
            ctx2.beginPath();
            ctx2.moveTo(chart.chartArea.left, y);
            ctx2.lineTo(chart.chartArea.right, y);
            ctx2.stroke();
            ctx2.fillStyle = '#C0392B';
            ctx2.font = '11px DM Sans';
            ctx2.fillText('World Avg: 4.7', chart.chartArea.right - 80, y - 6);
            ctx2.restore();
          }
        }]
      });
      // SR table
      const srBar = document.getElementById('sr-bar-table');
      if (srBar) {
        srBar.textContent = '';
        const tbl = document.createElement('table');
        const hdr = tbl.insertRow();
        ['Date','kg CO₂e'].forEach(t => { const th = document.createElement('th'); th.textContent = t; hdr.appendChild(th); });
        last7.forEach(d => { const r = tbl.insertRow(); r.insertCell().textContent = d.date; r.insertCell().textContent = d.total.toFixed(3); });
        srBar.appendChild(tbl);
      }
    }
  }

  // Trend
  const trendEl = document.getElementById('trend-indicator');
  if (trendEl && last7.length >= 2) {
    const totals = last7.map(d => d.total);
    const trend = Calculator.calcTrend(totals);
    const color = trend.direction === '↓' ? 'text-green-600' : trend.direction === '↑' ? 'text-red-500' : 'text-gray-500';
    trendEl.innerHTML = '';
    const span = document.createElement('span');
    span.className = `text-2xl font-bold ${color}`;
    span.textContent = `${trend.direction} ${trend.percent}%`;
    trendEl.appendChild(span);
    const sub = document.createElement('span');
    sub.className = 'text-sm text-gray-500 ml-2';
    sub.textContent = 'vs 7-day average';
    trendEl.appendChild(sub);
  }
}

/* ══════════════════════════════════════════════════════════════
   FEATURE C: Challenges
   ══════════════════════════════════════════════════════════════ */
function renderChallenges() {
  const list = document.getElementById('challenge-list');
  if (!list) return;
  list.textContent = '';

  const state = Storage.getChallengeState();
  // Save auto-reset state
  Storage.saveChallengeState(state);

  Constants.CHALLENGES.forEach(ch => {
    const isChecked = state.completed.includes(ch.id);
    const div = document.createElement('div');
    div.className = 'flex items-center gap-4 p-4 bg-white rounded-xl shadow-sm card-hover';

    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.id = 'ch-' + ch.id;
    cb.checked = isChecked;
    cb.className = 'challenge-check';
    cb.setAttribute('aria-label', ch.title);

    const label = document.createElement('label');
    label.htmlFor = 'ch-' + ch.id;
    label.className = 'flex-1 cursor-pointer';

    const title = document.createElement('span');
    title.className = 'font-semibold block';
    title.textContent = ch.title;
    const meta = document.createElement('span');
    meta.className = 'text-sm text-gray-500';
    meta.textContent = `+${ch.xp} XP · Saves ${ch.co2} kg CO₂e`;

    label.appendChild(title);
    label.appendChild(meta);
    div.appendChild(cb);
    div.appendChild(label);
    list.appendChild(div);

    cb.addEventListener('change', () => {
      ChallengesModule.toggleChallenge(ch.id);
      updateChallengeStats();
    });
  });

  updateChallengeStats();
}

function updateChallengeStats() {
  const summary = ChallengesModule.getGamificationSummary();
  const xpEl = document.getElementById('xp-total');
  const co2El = document.getElementById('co2-saved');
  const levelEl = document.getElementById('level-label');
  const xpBar = document.getElementById('xp-bar-fill');
  const streakEl = document.getElementById('streak-count');

  if (xpEl) animateNumber(xpEl, summary.xp);
  if (co2El) animateNumber(co2El, summary.co2Saved);
  if (levelEl) levelEl.textContent = ChallengesModule.getLevelEmoji(summary.level.name) + ' ' + summary.level.name;
  if (xpBar) requestAnimationFrame(() => { xpBar.style.width = summary.level.progress + '%'; });
  if (streakEl) streakEl.textContent = summary.streak + ' day' + (summary.streak !== 1 ? 's' : '');
}

/* ══════════════════════════════════════════════════════════════
   FEATURE D: Educational Hub
   ══════════════════════════════════════════════════════════════ */
function initEducation() {
  document.querySelectorAll('[data-edu-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.eduToggle);
      if (!target) return;
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', !expanded);
      target.classList.toggle('expanded', !expanded);
    });
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); btn.click(); }
    });
  });
}

/* ══════════════════════════════════════════════════════════════
   FEATURE E: AI Coach
   ══════════════════════════════════════════════════════════════ */
let aiCoachInitialized = false;

function renderAICoach() {
  const keySection = document.getElementById('ai-key-setup');
  const chatSection = document.getElementById('ai-chat-area');
  const key = Storage.getGeminiKey();

  if (key) {
    if (keySection) keySection.classList.add('hidden');
    if (chatSection) chatSection.classList.remove('hidden');
    if (!aiCoachInitialized) {
      initChat();
      aiCoachInitialized = true;
    }
    restoreChatHistory();
  } else {
    if (keySection) keySection.classList.remove('hidden');
    if (chatSection) chatSection.classList.add('hidden');
  }
}

function initChat() {
  const form = document.getElementById('chat-form');
  const input = document.getElementById('chat-input');

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = (input.value || '').trim();
      if (!msg) return;
      input.value = '';
      await sendChatMessage(msg);
    });
  }

  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        form.dispatchEvent(new Event('submit'));
      }
    });
  }

  // Starter chips
  document.querySelectorAll('[data-starter]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const msg = btn.textContent.trim();
      await sendChatMessage(msg);
    });
  });
}

async function sendChatMessage(msg) {
  appendMessage('user', msg);
  Storage.addChatMessage('user', msg);
  showTyping();

  const res = await AICoach.sendMessage(msg);
  hideTyping();

  if (res.ok) {
    appendMessage('assistant', res.text);
    Storage.addChatMessage('assistant', res.text);
  } else {
    appendMessage('error', res.text);
    if (res.errorType === 'rate_limit') startCountdown();
  }
}

function appendMessage(role, text) {
  const area = document.getElementById('chat-messages');
  if (!area) return;
  const div = document.createElement('div');
  div.className = 'chat-bubble mb-3 p-3 rounded-xl ' +
    (role === 'user' ? 'bg-forest text-white ml-auto' :
     role === 'error' ? 'bg-red-50 text-red-700 border border-red-200' :
     'bg-white border border-gray-200');
  div.textContent = text;
  area.appendChild(div);
  area.scrollTop = area.scrollHeight;
}

function showTyping() {
  const area = document.getElementById('chat-messages');
  if (!area) return;
  const div = document.createElement('div');
  div.id = 'typing-indicator';
  div.className = 'flex gap-1 p-3';
  div.setAttribute('aria-label', 'AI is typing');
  for (let i = 0; i < 3; i++) { const d = document.createElement('span'); d.className = 'typing-dot'; div.appendChild(d); }
  area.appendChild(div);
  area.scrollTop = area.scrollHeight;
}

function hideTyping() {
  const el = document.getElementById('typing-indicator');
  if (el) el.remove();
}

function startCountdown() {
  let sec = 60;
  const el = document.createElement('div');
  el.className = 'text-center text-sm text-amber-600 py-2';
  el.id = 'rate-countdown';
  el.textContent = `Retry in ${sec}s`;
  const area = document.getElementById('chat-messages');
  if (area) area.appendChild(el);
  const iv = setInterval(() => {
    sec--;
    if (sec <= 0) { clearInterval(iv); el.remove(); return; }
    el.textContent = `Retry in ${sec}s`;
  }, 1000);
}

function restoreChatHistory() {
  const history = Storage.getChatHistory();
  const area = document.getElementById('chat-messages');
  if (!area || history.length === 0) return;
  area.textContent = '';
  history.forEach(m => appendMessage(m.role, m.text));
}

function saveApiKey() {
  const input = document.getElementById('gemini-key-input');
  const error = document.getElementById('key-error');
  if (!input) return;
  const key = input.value.trim();
  if (Storage.saveGeminiKey(key)) {
    renderAICoach();
  } else {
    if (error) error.textContent = 'Invalid key format. Must start with AIza and be 39 chars.';
  }
}

/* ══════════════════════════════════════════════════════════════
   INIT: IntersectionObserver + Router + Bindings
   ══════════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Section entrance animations
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); } });
  }, { threshold: 0.15 });
  document.querySelectorAll('.section-animate').forEach(el => observer.observe(el));

  // Nav
  document.querySelectorAll('[data-nav]').forEach(a => {
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.dataset.nav); closeMobileNav(); });
  });

  // Hamburger
  const burger = document.getElementById('hamburger-btn');
  const mobileNav = document.getElementById('mobile-nav');
  if (burger && mobileNav) {
    burger.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      burger.classList.toggle('hamburger-open', open);
      burger.setAttribute('aria-expanded', open);
    });
  }

  // Calculator
  initCalculator();

  // Education
  initEducation();

  // API Key save button
  const keyBtn = document.getElementById('save-key-btn');
  if (keyBtn) keyBtn.addEventListener('click', saveApiKey);

  // Remove key
  const removeKeyBtn = document.getElementById('remove-key-btn');
  if (removeKeyBtn) removeKeyBtn.addEventListener('click', () => { Storage.removeGeminiKey(); aiCoachInitialized = false; renderAICoach(); });

  // Clear all data
  const clearBtn = document.getElementById('clear-data-btn');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    if (confirm('Clear all saved data? This cannot be undone.')) {
      Storage.clearAllData();
      window.location.reload();
    }
  });

  // Test runner
  const testBtn = document.getElementById('run-tests-btn');
  if (testBtn) testBtn.addEventListener('click', runTests);

  // Route from hash
  const hash = window.location.hash.slice(1);
  navigate(SECTIONS.includes(hash) ? hash : 'calculator');
});

function closeMobileNav() {
  const m = document.getElementById('mobile-nav');
  const b = document.getElementById('hamburger-btn');
  if (m) m.classList.remove('open');
  if (b) { b.classList.remove('hamburger-open'); b.setAttribute('aria-expanded', 'false'); }
}
