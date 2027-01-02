'use strict';

const el = id => document.getElementById(id);
const STATE_KEY = 'ph-ot-nightdiff.state.v1';

const DEFAULT_CONFIG = Object.freeze({
  basis: 'daily',
  rateCents: 80_000,
  monthlyFactor: 261,
  dayType: 'ordinary',
  inputMode: 'hours',
  shiftStart: '14:00',
  shiftEnd: '00:00',
  breakMins: 60,
  regHours: 8,
  otHours: 2,
  nsdRegHours: 2,
  nsdOtHours: 0,
  doubleHoliday: false,
  paidUnworkedHoliday: false
});

const SAMPLE_CONFIG = Object.freeze({
  basis: 'daily',
  rateCents: 64_500,
  monthlyFactor: 261,
  dayType: 'regular_holiday',
  inputMode: 'hours',
  shiftStart: '14:00',
  shiftEnd: '00:00',
  breakMins: 60,
  regHours: 8,
  otHours: 2,
  nsdRegHours: 2,
  nsdOtHours: 1,
  doubleHoliday: false,
  paidUnworkedHoliday: false
});

const PRESETS_BY_BASIS = Object.freeze({
  daily: [64_500, 80_000, 100_000, 150_000],
  hourly: [8_063, 10_000, 12_500, 20_000],
  monthly: [1_500_000, 2_000_000, 3_000_000, 4_500_000]
});

let state = loadState();
let lastValidConfig = { ...state.config };
let inputDrafts = {};
let activeMobileTab = 'calc';
let lastUndoSnapshot = null;
let undoAction = null;
let toastTimer = 0;

function clearDrafts(fields) {
  if (!fields) {
    inputDrafts = {};
    return;
  }
  for (const f of fields) delete inputDrafts[f];
}

function getActiveDrafts() {
  if (state.config.inputMode === 'clock') {
    return Object.hasOwn(inputDrafts, 'ratePhp') ? { ratePhp: inputDrafts.ratePhp } : {};
  }
  return { ...inputDrafts };
}

function formatValidationMessage(res) {
  const errField = res.errorField;
  const activeDrafts = getActiveDrafts();
  const rateVal = Object.hasOwn(activeDrafts, 'ratePhp') ? activeDrafts.ratePhp : (state.config.rateCents / 100).toFixed(2);
  const regVal = Object.hasOwn(activeDrafts, 'regHours') ? activeDrafts.regHours : String(state.config.regHours);
  const otVal = Object.hasOwn(activeDrafts, 'otHours') ? activeDrafts.otHours : String(state.config.otHours);
  const nsdRegVal = Object.hasOwn(activeDrafts, 'nsdRegHours') ? activeDrafts.nsdRegHours : String(state.config.nsdRegHours);
  const nsdOtVal = Object.hasOwn(activeDrafts, 'nsdOtHours') ? activeDrafts.nsdOtHours : String(state.config.nsdOtHours);

  if (errField === 'ratePhp') {
    return '⚠ Enter a valid wage rate between ₱0.00 and ₱1,000,000.00 (max 2 decimals).';
  }
  if (errField === 'nsdOtHours') {
    if (res.reason === 'above-hard-max') {
      return `⚠ NSD OT hours (${nsdOtVal}) cannot exceed OT hours (${otVal}). Adjust inputs to resume calculation.`;
    }
    return `⚠ Enter valid NSD OT hours (0 to min(16, OT hours ${otVal}), max 2 decimals).`;
  }
  if (errField === 'nsdRegHours') {
    if (res.reason === 'above-hard-max') {
      return `⚠ NSD Regular hours (${nsdRegVal}) cannot exceed Regular hours (${regVal}). Adjust inputs to resume calculation.`;
    }
    return `⚠ Enter valid NSD Regular hours (0 to min(8, Regular hours ${regVal}), max 2 decimals).`;
  }
  if (errField === 'otHours') {
    return '⚠ Enter valid Overtime hours (0 to 16, max 2 decimals).';
  }
  if (errField === 'regHours') {
    return '⚠ Enter valid Regular hours (0 to 8, max 2 decimals).';
  }
  return `⚠ Check inputs (${errField || 'rate/hours'}: ${rateVal}) to resume calculation.`;
}

function clearFieldInvalidStates() {
  for (const id of ['rateInput', 'regHoursInput', 'otHoursInput', 'nsdRegHoursInput', 'nsdOtHoursInput']) {
    const node = el(id);
    if (!node) continue;
    node.removeAttribute('aria-invalid');
    node.removeAttribute('aria-errormessage');
  }
  const rErr = el('rateGuardError');
  if (rErr) { rErr.hidden = true; rErr.textContent = ''; }
  const hErr = el('hoursGuardError');
  if (hErr) { hErr.hidden = true; hErr.textContent = ''; }
}

function loadState() {
  const fallback = {
    schemaVersion: 1,
    config: normalizeConfig(DEFAULT_CONFIG),
    log: []
  };
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const config = normalizeConfig(parsed.config || parsed);
    const log = Array.isArray(parsed.log)
      ? parsed.log.filter(item => item && typeof item === 'object' && Number.isFinite(item.totalPayCents)).slice(0, 60)
      : [];
    return { schemaVersion: 1, config, log };
  } catch {
    return fallback;
  }
}

function saveState() {
  try {
    const check = calculateShiftPay(state.config);
    const configToPersist = check.actionsAllowed ? state.config : lastValidConfig;
    if (check.actionsAllowed) lastValidConfig = { ...state.config };
    localStorage.setItem(STATE_KEY, JSON.stringify({
      schemaVersion: 1,
      config: configToPersist,
      log: state.log
    }));
  } catch {
    // Ignore private-mode or quota errors cleanly.
  }
}

function formatPhp(cents) {
  const val = Math.round(Number(cents) || 0) / 100;
  return '₱' + val.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatPresetChip(cents) {
  const val = Math.round(cents) / 100;
  if (Number.isInteger(val)) return '₱' + val.toLocaleString('en-PH');
  return '₱' + val.toFixed(2);
}

function dayTypeLabel(effectiveId, t) {
  const map = {
    ordinary: t.dayOrdinary,
    rest: t.dayRest,
    special: t.daySpecial,
    special_rest: t.daySpecialRest,
    regular_holiday: t.dayRegularHoliday,
    regular_holiday_rest: t.dayRegularHolidayRest,
    double_holiday: t.dayDoubleHoliday,
    double_holiday_rest: t.dayDoubleHolidayRest
  };
  return map[effectiveId] || t.dayOrdinary;
}

function showToast(message, options = {}) {
  const toast = el('toast');
  const toastText = el('toastText');
  const undoBtn = el('undoBtn');
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    undoAction = null;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function setMobileTab(tab) {
  activeMobileTab = tab === 'breakdown' ? 'breakdown' : 'calc';
  const isCalc = activeMobileTab === 'calc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabBreakdown').setAttribute('aria-selected', String(!isCalc));
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelBreakdown').classList.toggle('is-active', !isCalc);
}

function applyTranslations() {
  const t = messages.en;
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('version').textContent = RELEASE;
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }

  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ph-ot-nightdiff', v: ver, lang: 'en' });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  // Show cross-year alert banner if current date passed LAW_META.reviewDue (remains open).
  const banner = el('lawExpiryBanner');
  if (banner) banner.hidden = !isLawReviewDue(new Date());
}

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderPrintSheet(res, logSummary, t) {
  const printMeta = el('printMeta');
  const printBody = el('printBody');
  if (!printMeta || !printBody) return;
  if (!res.actionsAllowed) {
    printMeta.textContent = 'Pending valid inputs — calculation retracted.';
    printBody.innerHTML = `<p class="print-disclaimer">${escapeHtml(formatValidationMessage(res))}</p>`;
    return;
  }
  const label = dayTypeLabel(res.multipliers.effectiveId, t);
  const basePct = Math.round(res.multipliers.baseMult * 100);
  const otPct = Math.round(res.multipliers.otMult * 100);
  printMeta.textContent = `Rate: ${formatPhp(res.rates.dailyCentsRounded)}/day (${formatPhp(res.rates.hourlyCentsRounded)}/hr) · ${label} (${basePct}% / OT ${otPct}%)`;

  let html = `
    <table class="print-table">
      <thead>
        <tr>
          <th>Pay Component</th>
          <th>Hours &amp; Multiplier</th>
          <th class="num-col">Amount (PHP)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Regular Hours Pay</td>
          <td>${res.unworkedHolidayApplied ? 'Unworked Regular Holiday (100%)' : `${res.hours.regHours.toFixed(2)}h × ${basePct}%`}</td>
          <td class="num-col">${formatPhp(res.breakdown.regularPayCents)}</td>
        </tr>
        <tr>
          <td>Overtime Pay</td>
          <td>${res.hours.otHours.toFixed(2)}h × ${otPct}%</td>
          <td class="num-col">${formatPhp(res.breakdown.otPayCents)}</td>
        </tr>
        <tr>
          <td>Night Shift Differential (Regular +10%)</td>
          <td>${res.hours.nsdRegHours.toFixed(2)}h × ${basePct}% × 10%</td>
          <td class="num-col">${formatPhp(res.breakdown.nsdRegPayCents)}</td>
        </tr>
        <tr>
          <td>Night Shift Differential (Overtime +10%)</td>
          <td>${res.hours.nsdOtHours.toFixed(2)}h × ${otPct}% × 10%</td>
          <td class="num-col">${formatPhp(res.breakdown.nsdOtPayCents)}</td>
        </tr>
        <tr>
          <th>Total Gross Shift Pay</th>
          <th>${res.hours.totalHours.toFixed(2)}h worked</th>
          <th class="num-col">${formatPhp(res.breakdown.totalPayCents)}</th>
        </tr>
      </tbody>
    </table>
  `;

  if (state.log.length > 0) {
    const rows = state.log.map((item, i) => `
      <tr>
        <td>#${i + 1}</td>
        <td>${escapeHtml(item.dayLabel)}</td>
        <td class="num-col">${Number(item.regHours).toFixed(2)}h</td>
        <td class="num-col">${Number(item.otHours).toFixed(2)}h</td>
        <td class="num-col">${(Number(item.nsdRegHours) + Number(item.nsdOtHours)).toFixed(2)}h</td>
        <td class="num-col">${formatPhp(item.totalPayCents)}</td>
      </tr>
    `).join('');
    html += `
      <h2 style="font-size:11pt;margin:10px 0 6px;">Cut-off Shift Log (${logSummary.count} shifts)</h2>
      <table class="print-table">
        <thead>
          <tr>
            <th>#</th>
            <th>Classification</th>
            <th class="num-col">Reg</th>
            <th class="num-col">OT</th>
            <th class="num-col">NSD</th>
            <th class="num-col">Total</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr>
            <th colspan="2">Cut-off Total</th>
            <th class="num-col">${logSummary.totalRegHours.toFixed(2)}h</th>
            <th class="num-col">${logSummary.totalOtHours.toFixed(2)}h</th>
            <th class="num-col">${logSummary.totalNsdHours.toFixed(2)}h</th>
            <th class="num-col">${formatPhp(logSummary.totalPayCents)}</th>
          </tr>
        </tfoot>
      </table>
    `;
  }

  printBody.innerHTML = html;
}

function renderLog(t) {
  const summary = summarizeShiftLog(state.log);
  const badge = el('logCountBadge');
  const empty = el('logEmpty');
  const list = el('logList');
  const exportBtn = el('exportCsvBtn');
  const clearBtn = el('clearLogBtn');

  badge.textContent = `${summary.count} ${summary.count === 1 ? 'shift' : 'shifts'} · ${formatPhp(summary.totalPayCents)}`;
  const hasItems = summary.count > 0;
  empty.hidden = hasItems;
  list.hidden = !hasItems;
  exportBtn.disabled = !hasItems;
  clearBtn.disabled = !hasItems;

  if (!hasItems) {
    list.innerHTML = '';
    return summary;
  }

  list.innerHTML = state.log.map((item, idx) => {
    const nsdTot = Number(item.nsdRegHours || 0) + Number(item.nsdOtHours || 0);
    return `
      <li class="log-item">
        <div class="log-item-info">
          <strong>#${idx + 1} · ${escapeHtml(item.dayLabel)}</strong>
          <small class="num" dir="ltr">Reg ${Number(item.regHours).toFixed(2)}h · OT ${Number(item.otHours).toFixed(2)}h · NSD ${nsdTot.toFixed(2)}h</small>
        </div>
        <div class="log-item-right">
          <span class="log-item-total num" dir="ltr">${formatPhp(item.totalPayCents)}</span>
          <button type="button" class="log-del-btn" data-remove-idx="${idx}" aria-label="Remove shift ${idx + 1}">×</button>
        </div>
      </li>
    `;
  }).join('');

  for (const btn of list.querySelectorAll('[data-remove-idx]')) {
    btn.onclick = () => {
      const idx = Number(btn.dataset.removeIdx);
      if (!Number.isInteger(idx) || idx < 0 || idx >= state.log.length) return;
      lastUndoSnapshot = { config: { ...state.config }, log: [...state.log] };
      undoAction = 'log';
      state.log.splice(idx, 1);
      saveState();
      render();
      showToast(messages.en.logRemoved, { durationMs: 3600, canUndo: true });
    };
  }
  return summary;
}

function render() {
  const t = messages.en;
  const activeDrafts = getActiveDrafts();
  const res = calculateShiftPay(state.config, { drafts: activeDrafts });
  state.config = res.config;

  // Basis & factor pills
  for (const btn of document.querySelectorAll('[data-basis]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.basis === state.config.basis));
  }
  const isMonthly = state.config.basis === 'monthly';
  el('monthlyFactorGroup').hidden = !isMonthly;
  for (const btn of document.querySelectorAll('[data-factor]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.factor) === state.config.monthlyFactor));
  }

  // Rate input & presets
  const rateInput = el('rateInput');
  const displayVal = (state.config.rateCents / 100).toFixed(state.config.rateCents % 100 === 0 ? 0 : 2);
  if (Object.hasOwn(inputDrafts, 'ratePhp')) {
    if (document.activeElement !== rateInput) rateInput.value = inputDrafts.ratePhp;
  } else if (document.activeElement !== rateInput) {
    rateInput.value = displayVal;
  }

  const presets = PRESETS_BY_BASIS[state.config.basis] || PRESETS_BY_BASIS.daily;
  for (const btn of document.querySelectorAll('[data-preset-idx]')) {
    const idx = Number(btn.dataset.presetIdx);
    const presetCents = presets[idx] ?? 0;
    btn.dataset.presetCents = String(presetCents);
    btn.textContent = formatPresetChip(presetCents);
  }
  el('rateRefEquiv').textContent = res.errorField === 'ratePhp'
    ? '—'
    : `${formatPhp(res.rates.hourlyCentsRounded)}/hr · ${formatPhp(res.rates.dailyCentsRounded)}/day`;

  // Day type cards
  for (const btn of document.querySelectorAll('[data-day]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.day === state.config.dayType));
  }

  // Input mode (Hours vs Shift Clock)
  const isClock = state.config.inputMode === 'clock';
  for (const btn of document.querySelectorAll('[data-input-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.inputMode === state.config.inputMode));
  }
  el('hoursModePanel').hidden = isClock;
  el('clockModePanel').hidden = !isClock;

  if (!isClock) {
    const syncHourInput = (id, draftKey, value) => {
      const node = el(id);
      if (document.activeElement === node) return;
      node.value = Object.hasOwn(inputDrafts, draftKey) ? inputDrafts[draftKey] : String(value);
    };
    syncHourInput('regHoursInput', 'regHours', state.config.regHours);
    syncHourInput('otHoursInput', 'otHours', state.config.otHours);
    syncHourInput('nsdRegHoursInput', 'nsdRegHours', state.config.nsdRegHours);
    syncHourInput('nsdOtHoursInput', 'nsdOtHours', state.config.nsdOtHours);
  } else {
    if (document.activeElement !== el('shiftStartInput')) el('shiftStartInput').value = state.config.shiftStart;
    if (document.activeElement !== el('shiftEndInput')) el('shiftEndInput').value = state.config.shiftEnd;
    el('breakMinsSelect').value = String(state.config.breakMins);
    const totalNsd = (res.hours.nsdRegHours + res.hours.nsdOtHours).toFixed(2);
    el('clockSplitChips').textContent = `Reg ${res.hours.regHours.toFixed(2)}h · OT ${res.hours.otHours.toFixed(2)}h · NSD ${totalNsd}h`;
  }

  // Exceptions (only applicable to Regular Holiday day types)
  const isRegHol = res.multipliers.isRegularHoliday;
  const dblCheck = el('doubleHolidayCheck');
  const unworkedCheck = el('paidUnworkedCheck');
  dblCheck.checked = state.config.doubleHoliday;
  unworkedCheck.checked = state.config.paidUnworkedHoliday;
  dblCheck.disabled = !isRegHol;
  unworkedCheck.disabled = !isRegHol;
  dblCheck.closest('.check-line')?.classList.toggle('is-disabled', !isRegHol);
  unworkedCheck.closest('.check-line')?.classList.toggle('is-disabled', !isRegHol);
  const excHint = el('exceptionsHint');
  if (excHint) excHint.textContent = isRegHol ? t.exceptionsHintActive : t.exceptionsHintInactive;

  // Validation alerts & clean retraction (PH-OT-NIGHTDIFF-P2-001)
  clearFieldInvalidStates();
  const isValid = res.actionsAllowed === true;
  const resultCard = document.querySelector('.result-card');
  const mobileBar = document.querySelector('.mobile-live-bar');
  if (resultCard) resultCard.classList.toggle('is-retracted', !isValid);
  if (mobileBar) mobileBar.classList.toggle('is-retracted', !isValid);

  el('addToLogBtn').disabled = !isValid;
  el('copySummaryBtn').disabled = !isValid;
  el('printSlipBtn').disabled = !isValid;

  const label = dayTypeLabel(res.multipliers.effectiveId, t);
  const basePct = Math.round(res.multipliers.baseMult * 100);
  const otPct = Math.round(res.multipliers.otMult * 100);
  el('dayPill').textContent = `${label} · ${basePct}% / ${otPct}% OT`;

  if (!isValid) {
    const errMsg = formatValidationMessage(res);
    const fieldIdMap = {
      ratePhp: 'rateInput',
      regHours: 'regHoursInput',
      otHours: 'otHoursInput',
      nsdRegHours: 'nsdRegHoursInput',
      nsdOtHours: 'nsdOtHoursInput'
    };
    const isRateErr = res.errorField === 'ratePhp';
    const bannerEl = el(isRateErr ? 'rateGuardError' : 'hoursGuardError');
    if (bannerEl) {
      bannerEl.textContent = errMsg;
      bannerEl.hidden = false;
    }
    const targetInput = el(fieldIdMap[res.errorField]);
    if (targetInput && bannerEl) {
      targetInput.setAttribute('aria-invalid', 'true');
      targetInput.setAttribute('aria-errormessage', bannerEl.id);
    }

    el('heroOutput').textContent = '—';
    el('heroSub').textContent = errMsg;
    el('mobileTotalVal').textContent = '—';
    el('mobileLiveSub').textContent = 'Check input limits to resume';
    el('formulaReg').textContent = '—';
    el('valReg').textContent = '—';
    el('formulaOt').textContent = '—';
    el('valOt').textContent = '—';
    el('formulaNsdReg').textContent = '—';
    el('valNsdReg').textContent = '—';
    el('formulaNsdOt').textContent = '—';
    el('valNsdOt').textContent = '—';
    el('rowNsdOtTr').hidden = false;
    el('valTotal').textContent = '—';
    el('effRegRate').textContent = '—';
    el('effOtRate').textContent = '—';
    el('effNsdRate').textContent = '—';

    const logSummary = renderLog(t);
    renderPrintSheet(res, logSummary, t);
    return;
  }

  // Results & Breakdown
  el('heroOutput').textContent = formatPhp(res.breakdown.totalPayCents);
  el('heroSub').textContent = `Base ${formatPhp(res.breakdown.regularPayCents)} + OT ${formatPhp(res.breakdown.otPayCents)} + NSD ${formatPhp(res.breakdown.totalNsdPayCents)}`;

  el('mobileTotalVal').textContent = formatPhp(res.breakdown.totalPayCents);
  el('mobileLiveSub').textContent = `${label} · ${basePct}% / ${otPct}% OT`;

  el('formulaReg').textContent = res.unworkedHolidayApplied
    ? 'Unworked Regular Holiday (100% daily wage)'
    : `${res.hours.regHours.toFixed(2)}h × ${formatPhp(res.rates.hourlyCentsRounded)} × ${basePct}%`;
  el('valReg').textContent = formatPhp(res.breakdown.regularPayCents);

  el('formulaOt').textContent = `${res.hours.otHours.toFixed(2)}h × ${formatPhp(res.rates.hourlyCentsRounded)} × ${otPct}%`;
  el('valOt').textContent = formatPhp(res.breakdown.otPayCents);

  el('formulaNsdReg').textContent = `${res.hours.nsdRegHours.toFixed(2)}h × ${formatPhp(res.effectiveRates.nsdRegHourlyCents)}/hr`;
  el('valNsdReg').textContent = formatPhp(res.breakdown.nsdRegPayCents);

  el('formulaNsdOt').textContent = `${res.hours.nsdOtHours.toFixed(2)}h × ${formatPhp(res.effectiveRates.nsdOtHourlyCents)}/hr`;
  el('valNsdOt').textContent = formatPhp(res.breakdown.nsdOtPayCents);
  el('rowNsdOtTr').hidden = res.hours.nsdOtHours === 0 && res.breakdown.nsdOtPayCents === 0;

  el('valTotal').textContent = formatPhp(res.breakdown.totalPayCents);

  el('effRegRate').textContent = formatPhp(res.effectiveRates.regHourlyCents);
  el('effOtRate').textContent = formatPhp(res.effectiveRates.otHourlyCents);
  el('effNsdRate').textContent = '+' + formatPhp(res.effectiveRates.nsdRegHourlyCents);

  const logSummary = renderLog(t);
  renderPrintSheet(res, logSummary, t);
}

function updateConfig(patch) {
  state.config = normalizeConfig({ ...state.config, ...patch });
  saveState();
  render();
}

// Navigation & Dialog
el('tabCalc').onclick = () => setMobileTab('calc');
el('tabBreakdown').onclick = () => setMobileTab('breakdown');
el('jumpBreakdownBtn').onclick = () => setMobileTab('breakdown');
el('help').onclick = () => el('guide').closest('dialog').showModal();

// Wage basis & rate
for (const btn of document.querySelectorAll('[data-basis]')) {
  btn.onclick = () => {
    const nextBasis = btn.dataset.basis;
    if (nextBasis === state.config.basis) return;
    const res = calculateShiftPay(state.config);
    let nextCents = res.rates.dailyCentsRounded;
    if (nextBasis === 'hourly') nextCents = res.rates.hourlyCentsRounded;
    else if (nextBasis === 'monthly') nextCents = Math.round((res.rates.dailyCentsExact * state.config.monthlyFactor) / 12);
    clearDrafts(['ratePhp']);
    updateConfig({ basis: nextBasis, rateCents: nextCents });
  };
}

for (const btn of document.querySelectorAll('[data-factor]')) {
  btn.onclick = () => updateConfig({ monthlyFactor: Number(btn.dataset.factor) });
}

el('rateDown').onclick = () => {
  const step = state.config.basis === 'monthly' ? 50_000 : state.config.basis === 'hourly' ? 1_000 : 5_000;
  clearDrafts(['ratePhp']);
  updateConfig({ rateCents: Math.max(0, state.config.rateCents - step) });
};

el('rateUp').onclick = () => {
  const step = state.config.basis === 'monthly' ? 50_000 : state.config.basis === 'hourly' ? 1_000 : 5_000;
  clearDrafts(['ratePhp']);
  updateConfig({ rateCents: state.config.rateCents + step });
};

el('rateInput').oninput = () => {
  const raw = el('rateInput').value.trim();
  const probe = calculateShiftPay(state.config, { drafts: { ratePhp: raw } });
  if (!probe.actionsAllowed && probe.errorField === 'ratePhp') {
    inputDrafts.ratePhp = el('rateInput').value;
    render();
    return;
  }
  clearDrafts(['ratePhp']);
    const cents = parsePhpToCents(raw, state.config.rateCents);
    updateConfig({ rateCents: cents });
};
el('rateInput').onblur = () => render();

for (const btn of document.querySelectorAll('[data-preset-idx]')) {
  btn.onclick = () => {
    clearDrafts(['ratePhp']);
    updateConfig({ rateCents: Number(btn.dataset.presetCents) || 0 });
  };
}

// Day classification
for (const btn of document.querySelectorAll('[data-day]')) {
  btn.onclick = () => updateConfig({ dayType: btn.dataset.day });
}

// Input mode & Hours
for (const btn of document.querySelectorAll('[data-input-mode]')) {
  btn.onclick = () => updateConfig({ inputMode: btn.dataset.inputMode });
}

function bindHourInput(inputId, fieldKey, maxLimit) {
  const node = el(inputId);
  node.oninput = () => {
    const raw = node.value.trim();
    const num = Number(raw);
    const syntaxValid = raw !== '' && /^\d+(?:\.\d{1,2})?$/.test(raw) && Number.isFinite(num) && num >= 0 && num <= maxLimit;
    if (!syntaxValid) {
      inputDrafts[fieldKey] = node.value;
      render();
      return;
    }
    // Check cross-field constraints via single engine; keep user's entered value in config/drafts without silent clamping.
    clearDrafts([fieldKey]);
    const nextCfg = normalizeConfig({ ...state.config, [fieldKey]: num });
    const nextDrafts = { ...inputDrafts };
    const probe = calculateShiftPay(nextCfg, { drafts: nextDrafts });
    if (!probe.actionsAllowed && (probe.errorField === 'nsdOtHours' || probe.errorField === 'nsdRegHours')) {
      state.config = nextCfg;
      render();
      return;
    }
    updateConfig({ [fieldKey]: num });
  };
  node.onblur = () => render();
}

bindHourInput('regHoursInput', 'regHours', 8);
bindHourInput('otHoursInput', 'otHours', 16);
bindHourInput('nsdRegHoursInput', 'nsdRegHours', 8);
bindHourInput('nsdOtHoursInput', 'nsdOtHours', 16);

// Clock inputs
el('shiftStartInput').oninput = () => updateConfig({ shiftStart: el('shiftStartInput').value });
el('shiftEndInput').oninput = () => updateConfig({ shiftEnd: el('shiftEndInput').value });
el('breakMinsSelect').onchange = () => updateConfig({ breakMins: Number(el('breakMinsSelect').value) });

// Exceptions
el('doubleHolidayCheck').onchange = () => updateConfig({ doubleHoliday: el('doubleHolidayCheck').checked });
el('paidUnworkedCheck').onchange = () => updateConfig({ paidUnworkedHoliday: el('paidUnworkedCheck').checked });

// Sample & Reset
el('sampleBtn').onclick = () => {
  lastUndoSnapshot = { config: { ...state.config }, log: [...state.log] };
  undoAction = 'config';
  clearDrafts();
  state.config = normalizeConfig(SAMPLE_CONFIG);
  saveState();
  render();
  showToast(messages.en.sampleLoaded, { durationMs: 3600, canUndo: true });
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { config: { ...state.config }, log: [...state.log] };
  undoAction = 'config';
  clearDrafts();
  state.config = normalizeConfig(DEFAULT_CONFIG);
  saveState();
  render();
  showToast(messages.en.resetDone, { durationMs: 4200, canUndo: true });
};

// Cut-off Log actions
el('addToLogBtn').onclick = () => {
  const res = calculateShiftPay(state.config, { drafts: getActiveDrafts() });
  if (!res.actionsAllowed) return;
  const label = dayTypeLabel(res.multipliers.effectiveId, messages.en);
  state.log.push({
    dayType: res.multipliers.effectiveId,
    dayLabel: label,
    baseMult: res.multipliers.baseMult,
    otMult: res.multipliers.otMult,
    regHours: res.hours.regHours,
    otHours: res.hours.otHours,
    nsdRegHours: res.hours.nsdRegHours,
    nsdOtHours: res.hours.nsdOtHours,
    regularPayCents: res.breakdown.regularPayCents,
    otPayCents: res.breakdown.otPayCents,
    totalNsdPayCents: res.breakdown.totalNsdPayCents,
    totalPayCents: res.breakdown.totalPayCents
  });
  saveState();
  render();
  showToast(messages.en.logAdded);
};

el('clearLogBtn').onclick = () => {
  if (state.log.length === 0) return;
  lastUndoSnapshot = { config: { ...state.config }, log: [...state.log] };
  undoAction = 'log';
  state.log = [];
  saveState();
  render();
  showToast(messages.en.logCleared, { durationMs: 4200, canUndo: true });
};

el('exportCsvBtn').onclick = () => {
  if (state.log.length === 0) return;
  const csv = buildCsvContent(state.log);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', 'ph-ot-cutoff-log.csv');
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(messages.en.csvExported);
};

el('copySummaryBtn').onclick = async () => {
  const res = calculateShiftPay(state.config, { drafts: getActiveDrafts() });
  if (!res.actionsAllowed) return;
  const label = dayTypeLabel(res.multipliers.effectiveId, messages.en);
  const lines = [
    `PH Overtime & Holiday Pay (${label})`,
    `Daily Rate: ${formatPhp(res.rates.dailyCentsRounded)} (${formatPhp(res.rates.hourlyCentsRounded)}/hr)`,
    `Regular (${res.hours.regHours.toFixed(2)}h): ${formatPhp(res.breakdown.regularPayCents)}`,
    `Overtime (${res.hours.otHours.toFixed(2)}h): ${formatPhp(res.breakdown.otPayCents)}`,
    `Night Diff +10% (${(res.hours.nsdRegHours + res.hours.nsdOtHours).toFixed(2)}h): ${formatPhp(res.breakdown.totalNsdPayCents)}`,
    `Total Gross Shift Pay: ${formatPhp(res.breakdown.totalPayCents)}`
  ];
  const text = lines.join('\n');
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(messages.en.copied);
      return;
    }
  } catch {}
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? messages.en.copied : messages.en.copyFailed);
  } catch {
    showToast(messages.en.copyFailed);
  }
};

el('printSlipBtn').onclick = () => {
  const res = calculateShiftPay(state.config, { drafts: getActiveDrafts() });
  if (!res.actionsAllowed) return;
  if (typeof window.print === 'function') window.print();
};

el('undoBtn').onclick = () => {
  if (!lastUndoSnapshot) return;
  clearDrafts();
  if (undoAction === 'log') state.log = lastUndoSnapshot.log;
  else state.config = normalizeConfig(lastUndoSnapshot.config);
  lastUndoSnapshot = null;
  undoAction = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  el('toast').classList.remove('show', 'has-action');
  el('undoBtn').hidden = true;
  if (typeof el('toast').hidePopover === 'function') {
    try { if (el('toast').matches(':popover-open')) el('toast').hidePopover(); } catch {}
  }
};

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(messages.en.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? messages.en.shareCopied : messages.en.shareFailed);
    } catch {
      showToast(messages.en.shareFailed);
    }
  };
}

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const dlg = document.querySelector('dialog');
    if (dlg && !dlg.open) {
      event.preventDefault();
      dlg.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

applyTranslations();
render();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
