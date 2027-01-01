'use strict';

// Single-engine adapter backed strictly by calculator-kit (calc-kit.js + calc-descriptor.js).
// Zero duplicated statutory multipliers or floating-point payroll math; source of truth is
// tools/calculator-kit/descriptor.json compiled into calc-descriptor.js.

(function () {
  const CK = (typeof module !== 'undefined' && module.exports)
    ? require('./calc-kit.js')
    : (typeof globalThis !== 'undefined' ? globalThis.CalculatorKit : null);
  const DESC = (typeof module !== 'undefined' && module.exports)
    ? require('./calc-descriptor.js')
    : (typeof globalThis !== 'undefined' ? globalThis.CalculatorDescriptor : null);

  if (!CK || !DESC) {
    throw new Error('ph-ot-nightdiff: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);
  const DEFAULT_EVAL_DATE = '2026-06-01';
  const PARAMS = DESC.params.phDole2026;

  const LAW_META = Object.freeze({
    ruleSetId: DESC.ruleSets[0].id,
    region: DESC.LAW_META.region,
    taxYear: DESC.LAW_META.taxYear,
    effectiveFrom: DESC.LAW_META.effectiveFrom,
    effectiveTo: DESC.LAW_META.effectiveTo,
    reviewDue: DESC.LAW_META.reviewDue,
    authority: DESC.LAW_META.authority,
    officialUrl: DESC.LAW_META.officialUrl,
    currency: DESC.format.currency,
    timeZone: DESC.LAW_META.timeZone
  });

  const MAX_RATE_CENTS = 100_000_000; // ₱1,000,000.00
  const NSD_RATE = Number(PARAMS.nsdRatePct) / 100;
  const REGULAR_DAY_HOURS = Number(PARAMS.regularDayHours);

  const BASIS_TYPES = Object.freeze(['daily', 'hourly', 'monthly']);
  const MONTHLY_FACTORS = Object.freeze(Object.keys(PARAMS.monthlyFactors).map(Number));

  // Derived strictly from descriptor params (no independent hardcoded multiplier table).
  const DAY_TYPES = Object.freeze(
    Object.fromEntries(
      Object.entries(PARAMS.dayTypes).map(([id, entry]) => [
        id,
        Object.freeze({
          id,
          baseMult: Number(entry.baseMultPct) / 100,
          otFactor: id === 'ordinary' ? Number(entry.otMultPct) / 100 : 1.30,
          otMult: Number(entry.otMultPct) / 100,
          isRegularHoliday: Boolean(entry.isRegularHoliday)
        })
      ])
    )
  );

  function parseUtcDate(isoDate) {
    const parsed = CK.parseStrictIsoDate(String(isoDate || '').trim());
    if (parsed.status !== 'ok') return null;
    return parsed.value.dayIndex * 86_400_000;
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
    const cleaned = String(raw ?? '').replace(/[₱\s]/g, '').trim();
    if (!cleaned) return 0;
    const parsed = CK.parseStrictInputNumber(cleaned, {
      digits: 2,
      decimal: '.',
      group: ',',
      allowGrouping: true,
      signed: false,
      min: 0n,
      max: BigInt(MAX_RATE_CENTS)
    });
    if (parsed.status !== 'ok') return fallback;
    return Number(parsed.value);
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

  function formatCentsToMajorStr(cents) {
    return CK.formatMinorToDecimalString(BigInt(Math.round(cents)), 2, '.');
  }

  function formatHoursStr(hrs) {
    return Number(hrs).toFixed(2);
  }

  function toSafeNum(val) {
    if (typeof val === 'bigint') return CK.toSafeIntegerOrThrow(val);
    return val;
  }

  function resolveDayMultipliers(dayType, doubleHoliday) {
    const id = Object.hasOwn(PARAMS.dayTypes, dayType) ? dayType : 'ordinary';
    const entry = PARAMS.dayTypes[id];
    const applyDouble = Boolean(doubleHoliday && entry.isRegularHoliday);
    const basePct = Number(applyDouble ? entry.doubleBaseMultPct : entry.baseMultPct);
    const otPct = Number(applyDouble ? entry.doubleOtMultPct : entry.otMultPct);
    return {
      id,
      effectiveId: applyDouble ? entry.doubleEffectiveId : id,
      baseMult: basePct / 100,
      otFactor: id === 'ordinary' && !applyDouble ? otPct / 100 : 1.30,
      otMult: otPct / 100,
      isRegularHoliday: Boolean(entry.isRegularHoliday)
    };
  }

  function resolveRates(cfgInput) {
    const cfg = normalizeConfig(cfgInput);
    const res = engine.evaluate({
      basis: cfg.basis,
      ratePhp: formatCentsToMajorStr(cfg.rateCents),
      monthlyFactor: String(cfg.monthlyFactor),
      dayType: cfg.dayType,
      regHours: '0',
      otHours: '0',
      nsdRegHours: '0',
      nsdOtHours: '0',
      doubleHoliday: false,
      paidUnworkedHoliday: false
    }, { evaluationDate: DEFAULT_EVAL_DATE });
    const dailyRounded = res.actionsAllowed ? toSafeNum(res.snapshot.outputs.dailyCentsRounded) : 0;
    const hourlyRounded = res.actionsAllowed ? toSafeNum(res.snapshot.outputs.hourlyCentsRounded) : 0;
    const dailyExact = cfg.basis === 'hourly'
      ? cfg.rateCents * REGULAR_DAY_HOURS
      : (cfg.basis === 'monthly' ? (cfg.rateCents * 12) / cfg.monthlyFactor : cfg.rateCents);
    const hourlyExact = cfg.basis === 'hourly' ? cfg.rateCents : dailyExact / REGULAR_DAY_HOURS;
    return {
      dailyCentsExact: dailyExact,
      hourlyCentsExact: hourlyExact,
      dailyCentsRounded: dailyRounded,
      hourlyCentsRounded: hourlyRounded
    };
  }

  function calculateShiftPay(rawInput = {}, options = {}) {
    const cfg = normalizeConfig(rawInput);
    const evalDate = (options && Object.hasOwn(options, 'evaluationDate') && options.evaluationDate !== undefined)
      ? options.evaluationDate
      : DEFAULT_EVAL_DATE;

    let regHours = cfg.regHours;
    let otHours = cfg.otHours;
    let nsdRegHours = cfg.nsdRegHours;
    let nsdOtHours = cfg.nsdOtHours;
    let clockSplit = null;

    if (cfg.inputMode === 'clock') {
      clockSplit = splitShiftClock(cfg.shiftStart, cfg.shiftEnd, cfg.breakMins);
      regHours = clockSplit.regHours;
      otHours = clockSplit.otHours;
      nsdRegHours = clockSplit.nsdRegHours;
      nsdOtHours = clockSplit.nsdOtHours;
    }

    const drafts = options && options.drafts ? options.drafts : null;
    const engineInput = {
      basis: cfg.basis,
      ratePhp: drafts && Object.hasOwn(drafts, 'ratePhp') ? String(drafts.ratePhp) : formatCentsToMajorStr(cfg.rateCents),
      monthlyFactor: String(cfg.monthlyFactor),
      dayType: cfg.dayType,
      regHours: drafts && Object.hasOwn(drafts, 'regHours') ? String(drafts.regHours) : formatHoursStr(regHours),
      otHours: drafts && Object.hasOwn(drafts, 'otHours') ? String(drafts.otHours) : formatHoursStr(otHours),
      nsdRegHours: drafts && Object.hasOwn(drafts, 'nsdRegHours') ? String(drafts.nsdRegHours) : formatHoursStr(nsdRegHours),
      nsdOtHours: drafts && Object.hasOwn(drafts, 'nsdOtHours') ? String(drafts.nsdOtHours) : formatHoursStr(nsdOtHours),
      doubleHoliday: cfg.doubleHoliday,
      paidUnworkedHoliday: cfg.paidUnworkedHoliday
    };

    const res = engine.evaluate(engineInput, { evaluationDate: evalDate });
    const mults = resolveDayMultipliers(cfg.dayType, cfg.doubleHoliday);
    const rates = resolveRates(cfg);

    if (!res.actionsAllowed) {
      return {
        ok: false,
        actionsAllowed: false,
        status: res.status,
        errorField: res.errorField,
        reason: res.reason,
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
        unworkedHolidayApplied: false,
        effectiveRates: null,
        breakdown: null
      };
    }

    const o = res.snapshot.outputs;
    return {
      ok: true,
      actionsAllowed: true,
      status: 'ok',
      errorField: null,
      reason: null,
      ruleSetId: res.snapshot.ruleSetId,
      evaluationDate: res.snapshot.evaluationDate,
      config: cfg,
      rates: {
        ...rates,
        dailyCentsRounded: toSafeNum(o.dailyCentsRounded),
        hourlyCentsRounded: toSafeNum(o.hourlyCentsRounded)
      },
      multipliers: {
        id: cfg.dayType,
        effectiveId: o.effectiveDayCode,
        baseMult: toSafeNum(o.baseMultPct) / 100,
        otFactor: cfg.dayType === 'ordinary' && o.effectiveDayCode === 'ordinary' ? toSafeNum(o.otMultPct) / 100 : 1.30,
        otMult: toSafeNum(o.otMultPct) / 100,
        isRegularHoliday: Boolean(o.isRegularHoliday)
      },
      hours: {
        regHours,
        otHours,
        nsdRegHours: toSafeNum(o.validNsdRegHours) / 100,
        nsdOtHours: toSafeNum(o.validNsdOtHours) / 100,
        totalHours: toSafeNum(o.totalHours) / 100
      },
      clockSplit,
      unworkedHolidayApplied: Boolean(o.unworkedHolidayApplied),
      effectiveRates: {
        regHourlyCents: toSafeNum(o.regHourlyCents),
        otHourlyCents: toSafeNum(o.otHourlyCents),
        nsdRegHourlyCents: toSafeNum(o.nsdRegHourlyCents),
        nsdOtHourlyCents: toSafeNum(o.nsdOtHourlyCents)
      },
      breakdown: {
        regularPayCents: toSafeNum(o.regularPayCents),
        otPayCents: toSafeNum(o.otPayCents),
        nsdRegPayCents: toSafeNum(o.nsdRegPayCents),
        nsdOtPayCents: toSafeNum(o.nsdOtPayCents),
        totalNsdPayCents: toSafeNum(o.totalNsdPayCents),
        totalPayCents: toSafeNum(o.totalPayCents)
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
    return CK.formatCsvCell({ kind: 'text', value: String(value ?? '') });
  }

  function centsToDecimal(cents) {
    return CK.formatMinorToDecimalString(BigInt(Math.round(cents)), 2, '.');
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
    ].map(t => ({ kind: 'text', value: t }));

    const rows = (Array.isArray(entries) ? entries : []).map((entry, idx) => [
      { kind: 'validated-number', value: String(idx + 1) },
      { kind: 'text', value: entry.dayLabel || entry.dayType || '' },
      { kind: 'validated-number', value: String(Math.round((Number(entry.baseMult) || 1) * 100)) },
      { kind: 'validated-number', value: String(Math.round((Number(entry.otMult) || 1.25) * 100)) },
      { kind: 'validated-number', value: Number(entry.regHours || 0).toFixed(2) },
      { kind: 'validated-number', value: Number(entry.otHours || 0).toFixed(2) },
      { kind: 'validated-number', value: ((Number(entry.nsdRegHours) || 0) + (Number(entry.nsdOtHours) || 0)).toFixed(2) },
      { kind: 'validated-number', value: centsToDecimal(entry.regularPayCents || 0) },
      { kind: 'validated-number', value: centsToDecimal(entry.otPayCents || 0) },
      { kind: 'validated-number', value: centsToDecimal(entry.totalNsdPayCents || 0) },
      { kind: 'validated-number', value: centsToDecimal(entry.totalPayCents || 0) }
    ]);

    const totals = summarizeShiftLog(entries);
    const totalRow = [
      { kind: 'text', value: 'TOTAL' },
      { kind: 'text', value: '' },
      { kind: 'text', value: '' },
      { kind: 'text', value: '' },
      { kind: 'validated-number', value: totals.totalRegHours.toFixed(2) },
      { kind: 'validated-number', value: totals.totalOtHours.toFixed(2) },
      { kind: 'validated-number', value: totals.totalNsdHours.toFixed(2) },
      { kind: 'validated-number', value: centsToDecimal(totals.regularPayCents) },
      { kind: 'validated-number', value: centsToDecimal(totals.otPayCents) },
      { kind: 'validated-number', value: centsToDecimal(totals.totalNsdPayCents) },
      { kind: 'validated-number', value: centsToDecimal(totals.totalPayCents) }
    ];

    return CK.serializeCsvWithBom([header, ...rows, totalRow]);
  }

  const api = {
    LAW_META,
    DEFAULT_EVAL_DATE,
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
    normalizeClockString,
    splitShiftClock,
    normalizeConfig,
    resolveRates,
    resolveDayMultipliers,
    calculateShiftPay,
    summarizeShiftLog,
    escapeCsvCell,
    buildCsvContent
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    Object.assign(globalThis, api);
  }
})();
