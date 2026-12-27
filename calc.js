'use strict';

// Philippines DOLE Labor Code (Arts. 83, 86, 87, 93, 94) Overtime, Night Shift Differential & Holiday Pay engine.
// All monetary values are computed in integer centavos (1 PHP = 100 centavos) for zero rounding drift.

const LAW_META = Object.freeze({
  region: 'PH',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'Department of Labor and Employment (DOLE), Republic of the Philippines',
  officialUrl: 'https://blr.dole.gov.ph/'
});

const MAX_RATE_CENTS = 100_000_000; // ₱1,000,000.00
const NSD_RATE = 0.10;
const REGULAR_DAY_HOURS = 8;

const BASIS_TYPES = Object.freeze(['daily', 'hourly', 'monthly']);
const MONTHLY_FACTORS = Object.freeze([261, 313]);

const DAY_TYPES = Object.freeze({
  ordinary: Object.freeze({
    id: 'ordinary',
    baseMult: 1.00,
    otFactor: 1.25,
    otMult: 1.25,
    isRegularHoliday: false
  }),
  rest: Object.freeze({
    id: 'rest',
    baseMult: 1.30,
    otFactor: 1.30,
    otMult: 1.69,
    isRegularHoliday: false
  }),
  special: Object.freeze({
    id: 'special',
    baseMult: 1.30,
    otFactor: 1.30,
    otMult: 1.69,
    isRegularHoliday: false
  }),
  special_rest: Object.freeze({
    id: 'special_rest',
    baseMult: 1.50,
    otFactor: 1.30,
    otMult: 1.95,
    isRegularHoliday: false
  }),
  regular_holiday: Object.freeze({
    id: 'regular_holiday',
    baseMult: 2.00,
    otFactor: 1.30,
    otMult: 2.60,
    isRegularHoliday: true
  }),
  regular_holiday_rest: Object.freeze({
    id: 'regular_holiday_rest',
    baseMult: 2.60,
    otFactor: 1.30,
    otMult: 3.38,
    isRegularHoliday: true
  })
});

function parseUtcDate(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null;
  }
  return ms;
}

function isLawReviewDue(referenceDate = new Date()) {
  const dueMs = parseUtcDate(LAW_META.reviewDue);
  if (dueMs === null) return false;
  const d = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (!Number.isFinite(d.getTime())) return false;
  const todayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtcMs > dueMs;
}

function clampCents(centsInput, fallback = 80_000) {
  const n = Number(centsInput);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_RATE_CENTS, Math.max(0, Math.round(n)));
}

function clampHours(hoursInput, maxHours = 24, fallback = 0) {
  const n = Number(hoursInput);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.min(maxHours, Math.max(0, n));
  return Math.round(clamped * 100) / 100;
}

function parsePhpToCents(raw, fallback = 0) {
  if (typeof raw === 'number') return clampCents(Math.round(raw * 100), fallback);
  const cleaned = String(raw ?? '').replace(/[₱,\s]/g, '').trim();
  if (!cleaned) return 0;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return clampCents(Math.round(n * 100), fallback);
}

function parseClockMinutes(hhmm, fallbackMinutes = 0) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return fallbackMinutes;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallbackMinutes;
  return hh * 60 + mm;
}

function normalizeClockString(hhmm, fallback = '08:00') {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
  if (!m) return fallback;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return fallback;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

function splitShiftClock(startHHMM = '14:00', endHHMM = '00:00', breakMinsInput = 60) {
  const startMin = parseClockMinutes(startHHMM, 14 * 60);
  let endMin = parseClockMinutes(endHHMM, 0);
  if (endMin <= startMin) endMin += 1440;

  const totalSpanMins = endMin - startMin;
  const breakMins = Math.min(totalSpanMins, Math.max(0, Math.round(Number(breakMinsInput) || 0)));

  // Standard PH shift practice: unpaid meal break occurs mid-shift.
  const breakStart = startMin + Math.floor((totalSpanMins - breakMins) / 2);
  const breakEnd = breakStart + breakMins;

  let regMins = 0;
  let otMins = 0;
  let nsdRegMins = 0;
  let nsdOtMins = 0;
  let workedCount = 0;

  for (let m = startMin; m < endMin; m++) {
    if (m >= breakStart && m < breakEnd) continue;
    const mod = m % 1440;
    const isNsd = mod >= 22 * 60 || mod < 6 * 60;
    if (workedCount < REGULAR_DAY_HOURS * 60) {
      regMins++;
      if (isNsd) nsdRegMins++;
    } else {
      otMins++;
      if (isNsd) nsdOtMins++;
    }
    workedCount++;
  }

  const toHrs = mins => Math.round((mins / 60) * 100) / 100;
  return {
    totalWorkedHours: toHrs(workedCount),
    regHours: toHrs(regMins),
    otHours: toHrs(otMins),
    nsdRegHours: toHrs(nsdRegMins),
    nsdOtHours: toHrs(nsdOtMins),
    breakMins
  };
}

function normalizeConfig(input = {}) {
  const basis = BASIS_TYPES.includes(input.basis) ? input.basis : 'daily';
  const rateCents = clampCents(input.rateCents, 80_000);
  const monthlyFactor = MONTHLY_FACTORS.includes(Number(input.monthlyFactor)) ? Number(input.monthlyFactor) : 261;
  const dayType = Object.hasOwn(DAY_TYPES, input.dayType) ? input.dayType : 'ordinary';
  const inputMode = input.inputMode === 'clock' ? 'clock' : 'hours';

  const shiftStart = normalizeClockString(input.shiftStart, '14:00');
  const shiftEnd = normalizeClockString(input.shiftEnd, '00:00');
  const breakMins = [0, 30, 45, 60, 90].includes(Number(input.breakMins)) ? Number(input.breakMins) : 60;

  const regHours = clampHours(input.regHours, REGULAR_DAY_HOURS, 8);
  const otHours = clampHours(input.otHours, 16, 2);
  const nsdRegHours = clampHours(input.nsdRegHours, REGULAR_DAY_HOURS, 2);
  const nsdOtHours = clampHours(input.nsdOtHours, 16, 0);

  const doubleHoliday = Boolean(input.doubleHoliday);
  const paidUnworkedHoliday = Boolean(input.paidUnworkedHoliday);

  return {
    basis,
    rateCents,
    monthlyFactor,
    dayType,
    inputMode,
    shiftStart,
    shiftEnd,
    breakMins,
    regHours,
    otHours,
    nsdRegHours,
    nsdOtHours,
    doubleHoliday,
    paidUnworkedHoliday
  };
}

function resolveRates(cfg) {
  let dailyCentsExact = 0;
  let hourlyCentsExact = 0;
  if (cfg.basis === 'hourly') {
    hourlyCentsExact = cfg.rateCents;
    dailyCentsExact = cfg.rateCents * REGULAR_DAY_HOURS;
  } else if (cfg.basis === 'monthly') {
    dailyCentsExact = (cfg.rateCents * 12) / cfg.monthlyFactor;
    hourlyCentsExact = dailyCentsExact / REGULAR_DAY_HOURS;
  } else {
    dailyCentsExact = cfg.rateCents;
    hourlyCentsExact = dailyCentsExact / REGULAR_DAY_HOURS;
  }
  return {
    dailyCentsExact,
    hourlyCentsExact,
    dailyCentsRounded: Math.round(dailyCentsExact),
    hourlyCentsRounded: Math.round(hourlyCentsExact)
  };
}

function resolveDayMultipliers(dayType, doubleHoliday) {
  const base = DAY_TYPES[dayType] || DAY_TYPES.ordinary;
  if (doubleHoliday && base.isRegularHoliday) {
    if (base.id === 'regular_holiday_rest') {
      return {
        ...base,
        effectiveId: 'double_holiday_rest',
        baseMult: 3.90,
        otFactor: 1.30,
        otMult: 5.07
      };
    }
    return {
      ...base,
      effectiveId: 'double_holiday',
      baseMult: 3.00,
      otFactor: 1.30,
      otMult: 3.90
    };
  }
  return {
    ...base,
    effectiveId: base.id
  };
}

function calculateShiftPay(rawInput = {}) {
  const cfg = normalizeConfig(rawInput);
  const rates = resolveRates(cfg);
  const mults = resolveDayMultipliers(cfg.dayType, cfg.doubleHoliday);

  let regHours = cfg.regHours;
  let otHours = cfg.otHours;
  let nsdRegHours = Math.min(regHours, cfg.nsdRegHours);
  let nsdOtHours = Math.min(otHours, cfg.nsdOtHours);
  let clockSplit = null;

  if (cfg.inputMode === 'clock') {
    clockSplit = splitShiftClock(cfg.shiftStart, cfg.shiftEnd, cfg.breakMins);
    regHours = clockSplit.regHours;
    otHours = clockSplit.otHours;
    nsdRegHours = clockSplit.nsdRegHours;
    nsdOtHours = clockSplit.nsdOtHours;
  }

  const unworkedHolidayApplied = Boolean(
    cfg.paidUnworkedHoliday &&
    mults.isRegularHoliday &&
    regHours === 0 &&
    otHours === 0
  );

  let regularPayCents = 0;
  let otPayCents = 0;
  let nsdRegPayCents = 0;
  let nsdOtPayCents = 0;

  if (unworkedHolidayApplied) {
    // DOLE Art. 94: Eligible daily-paid workers receive 100% daily wage when unworked on a Regular Holiday.
    regularPayCents = Math.round(rates.dailyCentsExact);
  } else {
    regularPayCents = Math.round(rates.hourlyCentsExact * mults.baseMult * regHours);
    otPayCents = Math.round(rates.hourlyCentsExact * mults.otMult * otHours);
    nsdRegPayCents = Math.round(rates.hourlyCentsExact * mults.baseMult * NSD_RATE * nsdRegHours);
    nsdOtPayCents = Math.round(rates.hourlyCentsExact * mults.otMult * NSD_RATE * nsdOtHours);
  }

  const totalNsdPayCents = nsdRegPayCents + nsdOtPayCents;
  const totalPayCents = regularPayCents + otPayCents + totalNsdPayCents;

  return {
    config: cfg,
    rates,
    multipliers: mults,
    hours: {
      regHours,
      otHours,
      nsdRegHours,
      nsdOtHours,
      totalHours: Math.round((regHours + otHours) * 100) / 100
    },
    clockSplit,
    unworkedHolidayApplied,
    effectiveRates: {
      regHourlyCents: Math.round(rates.hourlyCentsExact * mults.baseMult),
      otHourlyCents: Math.round(rates.hourlyCentsExact * mults.otMult),
      nsdRegHourlyCents: Math.round(rates.hourlyCentsExact * mults.baseMult * NSD_RATE),
      nsdOtHourlyCents: Math.round(rates.hourlyCentsExact * mults.otMult * NSD_RATE)
    },
    breakdown: {
      regularPayCents,
      otPayCents,
      nsdRegPayCents,
      nsdOtPayCents,
      totalNsdPayCents,
      totalPayCents
    }
  };
}

function summarizeShiftLog(entries = []) {
  let count = 0;
  let totalRegHours = 0;
  let totalOtHours = 0;
  let totalNsdHours = 0;
  let regularPayCents = 0;
  let otPayCents = 0;
  let totalNsdPayCents = 0;
  let totalPayCents = 0;

  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry !== 'object') continue;
    count++;
    totalRegHours += Number(entry.regHours) || 0;
    totalOtHours += Number(entry.otHours) || 0;
    totalNsdHours += (Number(entry.nsdRegHours) || 0) + (Number(entry.nsdOtHours) || 0);
    regularPayCents += Math.round(Number(entry.regularPayCents) || 0);
    otPayCents += Math.round(Number(entry.otPayCents) || 0);
    totalNsdPayCents += Math.round(Number(entry.totalNsdPayCents) || 0);
    totalPayCents += Math.round(Number(entry.totalPayCents) || 0);
  }

  return {
    count,
    totalRegHours: Math.round(totalRegHours * 100) / 100,
    totalOtHours: Math.round(totalOtHours * 100) / 100,
    totalNsdHours: Math.round(totalNsdHours * 100) / 100,
    regularPayCents,
    otPayCents,
    totalNsdPayCents,
    totalPayCents
  };
}

function escapeCsvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
  if (/[",\r\n]/.test(str)) return '"' + str.replaceAll('"', '""') + '"';
  return str;
}

function centsToDecimal(cents) {
  return (Math.round(cents) / 100).toFixed(2);
}

function buildCsvContent(entries = []) {
  const header = [
    'Shift #',
    'Day Type',
    'Base Mult (%)',
    'OT Mult (%)',
    'Regular Hrs',
    'OT Hrs',
    'NSD Hrs (10PM-6AM)',
    'Regular Pay (PHP)',
    'OT Pay (PHP)',
    'NSD Pay (PHP)',
    'Total Pay (PHP)'
  ].map(escapeCsvCell).join(',');

  const rows = (Array.isArray(entries) ? entries : []).map((entry, idx) => [
    idx + 1,
    entry.dayLabel || entry.dayType || '',
    Math.round((Number(entry.baseMult) || 1) * 100),
    Math.round((Number(entry.otMult) || 1.25) * 100),
    Number(entry.regHours || 0).toFixed(2),
    Number(entry.otHours || 0).toFixed(2),
    ((Number(entry.nsdRegHours) || 0) + (Number(entry.nsdOtHours) || 0)).toFixed(2),
    centsToDecimal(entry.regularPayCents || 0),
    centsToDecimal(entry.otPayCents || 0),
    centsToDecimal(entry.totalNsdPayCents || 0),
    centsToDecimal(entry.totalPayCents || 0)
  ].map(escapeCsvCell).join(','));

  const totals = summarizeShiftLog(entries);
  const totalRow = [
    'TOTAL',
    '',
    '',
    '',
    totals.totalRegHours.toFixed(2),
    totals.totalOtHours.toFixed(2),
    totals.totalNsdHours.toFixed(2),
    centsToDecimal(totals.regularPayCents),
    centsToDecimal(totals.otPayCents),
    centsToDecimal(totals.totalNsdPayCents),
    centsToDecimal(totals.totalPayCents)
  ].map(escapeCsvCell).join(',');

  return '\uFEFF' + [header, ...rows, totalRow].join('\r\n') + '\r\n';
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    MAX_RATE_CENTS,
    NSD_RATE,
    REGULAR_DAY_HOURS,
    BASIS_TYPES,
    MONTHLY_FACTORS,
    DAY_TYPES,
    parseUtcDate,
    isLawReviewDue,
    clampCents,
    clampHours,
    parsePhpToCents,
    parseClockMinutes,
    splitShiftClock,
    normalizeConfig,
    resolveRates,
    resolveDayMultipliers,
    calculateShiftPay,
    summarizeShiftLog,
    escapeCsvCell,
    buildCsvContent
  };
}
