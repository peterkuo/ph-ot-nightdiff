import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const calc = createRequire(import.meta.url)('../calc.js');
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('manual update instructions require a visible update control', () => {
  const page = read('index.html');
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('(A)-class PH-only single en language (R127 hides #language), complete labels and fallback', () => {
  assert.deepEqual(Object.keys(messages), ['en']);
  const page = read('index.html');
  assert.doesNotMatch(page, /id="language"/);
  assert.match(page, /data-region="PH"/);
  for (const field of Object.keys(messages.en)) assert.ok(messages.en[field]?.trim(), 'en ' + field);
  for (const [, field] of page.matchAll(/data-text="([^"]+)"/g)) assert.ok(messages.en[field], 'missing key ' + field);
  assert.equal(detectLanguage(['en-PH']), 'en');
  assert.equal(detectLanguage(['tl-PH', 'en-US']), 'en');
  assert.equal(detectLanguage(['zh-TW']), 'en');
  assert.equal(detectLanguage([], 'fil'), 'en');
});

test('LAW_META completeness and DST-safe reviewDue evaluation', () => {
  assert.equal(calc.LAW_META.region, 'PH');
  assert.ok(calc.LAW_META.taxYear);
  assert.ok(calc.LAW_META.effectiveFrom);
  assert.ok(calc.LAW_META.reviewDue);
  assert.ok(calc.LAW_META.authority);
  assert.match(calc.LAW_META.officialUrl, /^https:\/\//);

  assert.equal(calc.isLawReviewDue(new Date('2026-12-27T12:00:00Z')), false);
  assert.equal(calc.isLawReviewDue(new Date('2027-01-01T23:59:59Z')), false);
  assert.equal(calc.isLawReviewDue(new Date('2027-01-02T00:00:00Z')), true);
});

test('DOLE calculation engine accuracy, integer centavo conservation, and shift clock split', () => {
  // 1. Ordinary day: P800/day (P100/hr) -> 8h reg (P800) + 2h OT@125% (P250) + 2h NSD reg@10% (P20) = P1070
  const ord = calc.calculateShiftPay({
    basis: 'daily', rateCents: 80_000, dayType: 'ordinary',
    inputMode: 'hours', regHours: 8, otHours: 2, nsdRegHours: 2, nsdOtHours: 0
  });
  assert.equal(ord.breakdown.regularPayCents, 80_000);
  assert.equal(ord.breakdown.otPayCents, 25_000);
  assert.equal(ord.breakdown.nsdRegPayCents, 2_000);
  assert.equal(ord.breakdown.nsdOtPayCents, 0);
  assert.equal(ord.breakdown.totalPayCents, 107_000);

  // 2. Rest Day / Special Non-Working Day: 130% base, 169% OT (130% * 130%)
  const rest = calc.calculateShiftPay({
    basis: 'hourly', rateCents: 10_000, dayType: 'rest',
    inputMode: 'hours', regHours: 8, otHours: 2, nsdRegHours: 2, nsdOtHours: 2
  });
  assert.equal(rest.breakdown.regularPayCents, 104_000); // 8 * 100 * 1.30
  assert.equal(rest.breakdown.otPayCents, 33_800);       // 2 * 100 * 1.69
  assert.equal(rest.breakdown.nsdRegPayCents, 2_600);    // 2 * 100 * 1.30 * 0.10
  assert.equal(rest.breakdown.nsdOtPayCents, 3_380);     // 2 * 100 * 1.69 * 0.10
  assert.equal(
    rest.breakdown.regularPayCents + rest.breakdown.otPayCents + rest.breakdown.totalNsdPayCents,
    rest.breakdown.totalPayCents
  );

  const spec = calc.calculateShiftPay({
    basis: 'hourly', rateCents: 10_000, dayType: 'special',
    inputMode: 'hours', regHours: 8, otHours: 1, nsdRegHours: 0, nsdOtHours: 0
  });
  assert.equal(spec.breakdown.regularPayCents, 104_000);
  assert.equal(spec.breakdown.otPayCents, 16_900);

  // 3. Special + Rest (150% / 195%), Regular Holiday (200% / 260%), Regular Holiday + Rest (260% / 338%)
  const specRest = calc.calculateShiftPay({
    basis: 'hourly', rateCents: 10_000, dayType: 'special_rest',
    inputMode: 'hours', regHours: 8, otHours: 1, nsdRegHours: 0, nsdOtHours: 0
  });
  assert.equal(specRest.breakdown.regularPayCents, 120_000);
  assert.equal(specRest.breakdown.otPayCents, 19_500);

  const regHol = calc.calculateShiftPay({
    basis: 'daily', rateCents: 64_500, dayType: 'regular_holiday',
    inputMode: 'hours', regHours: 8, otHours: 2, nsdRegHours: 0, nsdOtHours: 0
  });
  assert.equal(regHol.breakdown.regularPayCents, 129_000); // 200% of 645
  assert.equal(regHol.breakdown.otPayCents, 41_925);      // 2 * (645/8) * 2.60 = 419.25

  const regHolRest = calc.calculateShiftPay({
    basis: 'hourly', rateCents: 10_000, dayType: 'regular_holiday_rest',
    inputMode: 'hours', regHours: 8, otHours: 1, nsdRegHours: 0, nsdOtHours: 0
  });
  assert.equal(regHolRest.breakdown.regularPayCents, 208_000);
  assert.equal(regHolRest.breakdown.otPayCents, 33_800);

  // 4. Double Regular Holiday & Paid Unworked Regular Holiday
  const dblHol = calc.calculateShiftPay({
    basis: 'daily', rateCents: 80_000, dayType: 'regular_holiday',
    inputMode: 'hours', regHours: 8, otHours: 1, nsdRegHours: 0, nsdOtHours: 0,
    doubleHoliday: true
  });
  assert.equal(dblHol.breakdown.regularPayCents, 240_000);
  assert.equal(dblHol.breakdown.otPayCents, 39_000);

  const unworked = calc.calculateShiftPay({
    basis: 'daily', rateCents: 80_000, dayType: 'regular_holiday',
    inputMode: 'hours', regHours: 0, otHours: 0, nsdRegHours: 0, nsdOtHours: 0,
    paidUnworkedHoliday: true
  });
  assert.equal(unworked.unworkedHolidayApplied, true);
  assert.equal(unworked.breakdown.totalPayCents, 80_000);

  // 5. Shift Clock overnight wraparound & NSD 10PM-6AM overlap
  // 22:00 to 07:00 with 60m break (mid-shift break ~02:00-03:00 inside 22:00-06:00):
  // Total span 9h - 1h break = 8h worked (8h Reg, 0h OT). Worked mins in [22:00,06:00] = 7h!
  const nightShift = calc.splitShiftClock('22:00', '07:00', 60);
  assert.equal(nightShift.regHours, 8);
  assert.equal(nightShift.otHours, 0);
  assert.equal(nightShift.nsdRegHours, 7);
  assert.equal(nightShift.nsdOtHours, 0);

  // 14:00 to 01:00 with 60m break (mid-shift break ~19:00-20:00):
  // 10h worked -> 8h Reg + 2h OT; 22:00-23:00 is 1h NSD on Reg, 23:00-01:00 is 2h NSD on OT
  const swingOt = calc.splitShiftClock('14:00', '01:00', 60);
  assert.equal(swingOt.regHours, 8);
  assert.equal(swingOt.otHours, 2);
  assert.equal(swingOt.nsdRegHours, 1);
  assert.equal(swingOt.nsdOtHours, 2);

  // 6. Monthly factor & zero/negative boundaries
  const monthly = calc.calculateShiftPay({
    basis: 'monthly', rateCents: 2_610_000, monthlyFactor: 261, dayType: 'ordinary',
    inputMode: 'hours', regHours: 8, otHours: 0, nsdRegHours: 0, nsdOtHours: 0
  });
  assert.equal(monthly.rates.dailyCentsRounded, 120_000); // 26100 * 12 / 261 = 1200/day

  assert.equal(calc.clampCents(-500), 0);
  assert.equal(calc.clampCents(NaN, 123), 123);

  // 7. Editing regHours temporarily to 0 keeps stored nsdRegHours AND retracts output instead of silently clamping (PH-OT-NIGHTDIFF-P2-001)
  const clearedReg = calc.calculateShiftPay({
    basis: 'daily', rateCents: 80_000, dayType: 'ordinary',
    inputMode: 'hours', regHours: 0, otHours: 2, nsdRegHours: 2, nsdOtHours: 0
  });
  assert.equal(clearedReg.config.nsdRegHours, 2);
  assert.equal(clearedReg.actionsAllowed, false);
  assert.equal(clearedReg.errorField, 'nsdRegHours');
  assert.equal(clearedReg.breakdown, null);

  // 7b. PH-OT-NIGHTDIFF-P2-001: OT=3, NSD OT=4 retracts instead of clamping to 3; recovers cleanly at 3 or 2
  const overNsdOt = calc.calculateShiftPay({
    basis: 'daily', rateCents: 80_000, dayType: 'ordinary',
    inputMode: 'hours', regHours: 8, otHours: 3, nsdRegHours: 2, nsdOtHours: 4
  });
  assert.equal(overNsdOt.actionsAllowed, false);
  assert.equal(overNsdOt.errorField, 'nsdOtHours');
  assert.equal(overNsdOt.config.nsdOtHours, 4);
  const equalNsdOt = calc.calculateShiftPay({
    basis: 'daily', rateCents: 80_000, dayType: 'ordinary',
    inputMode: 'hours', regHours: 8, otHours: 3, nsdRegHours: 2, nsdOtHours: 3
  });
  assert.equal(equalNsdOt.actionsAllowed, true);
  assert.equal(equalNsdOt.breakdown.totalPayCents, 123_250);

  // 7c. BigInt HALF_UP drift fix (edge-300): PHP 31,300/hr * 1.25 * 0.10 * 2.01h = 786412.5 -> 786413 centavos (not float 786412)
  const edge300 = calc.calculateShiftPay({
    basis: 'hourly', rateCents: 3_130_000, monthlyFactor: 313, dayType: 'ordinary',
    inputMode: 'hours', regHours: 4, otHours: 8, nsdRegHours: 3.96, nsdOtHours: 2.01
  });
  assert.equal(edge300.actionsAllowed, true);
  assert.equal(edge300.breakdown.nsdOtPayCents, 786_413);
  assert.equal(edge300.breakdown.totalPayCents, 45_845_893);

  // 7d. Single-engine adapter check: all descriptor oracles pass through calc.js without duplicated multiplier tables
  assert.doesNotMatch(read('calc.js'), /baseMult:\s*1\.30|otMult:\s*1\.69|otMult:\s*2\.60/);
  assert.match(read('calc.js'), /createCalculatorEngine/);
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  for (const oc of oracleDoc.cases) {
    const res = calc.calculateShiftPay({
      basis: oc.input.basis,
      rateCents: Math.round(Number(oc.input.ratePhp) * 100),
      monthlyFactor: Number(oc.input.monthlyFactor),
      dayType: oc.input.dayType,
      inputMode: 'hours',
      regHours: Number(oc.input.regHours),
      otHours: Number(oc.input.otHours),
      nsdRegHours: Number(oc.input.nsdRegHours),
      nsdOtHours: Number(oc.input.nsdOtHours),
      doubleHoliday: oc.input.doubleHoliday,
      paidUnworkedHoliday: oc.input.paidUnworkedHoliday
    });
    assert.equal(res.actionsAllowed, true, oc.id);
    if (oc.expected.totalPayCents !== undefined) {
      assert.equal(String(res.breakdown.totalPayCents), oc.expected.totalPayCents, oc.id + ' totalPayCents');
    }
  }

  // 8. CSV export UTF-8 BOM + formula injection escape (R190)
  const csv = calc.buildCsvContent([{
    dayLabel: '=HYPERLINK("http://bad")',
    baseMult: 1, otMult: 1.25,
    regHours: 8, otHours: 2, nsdRegHours: 2, nsdOtHours: 0,
    regularPayCents: 80_000, otPayCents: 25_000, totalNsdPayCents: 2_000, totalPayCents: 107_000
  }]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes("\"'=HYPERLINK"));
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html, offlineHTML(), 'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  const release = read('version.js').trim().match(/^const RELEASE = '(v(?:\d{3}|[1-9]\d{3,}))';$/)?.[1];
  assert.ok(release, 'Unrecognized version.js');
  assert.ok(html.includes(read('version.js').trim()));
  const homeUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/?$/;
  const feedbackUrlRe = /^https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?/;
  const staticHtml = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, m => m.slice(0, m.indexOf('>') + 1))
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const badRefs = [];
  for (const m of staticHtml.matchAll(/<([a-zA-Z][\w:-]*)\b([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    for (const am of m[2].matchAll(/\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/gi)) {
      const val = (am[2] ?? am[3] ?? am[4] ?? '').trim();
      if (!val || val.startsWith('#') || val.startsWith('data:') || val.startsWith('blob:')) continue;
      if (tag === 'a' && am[1].toLowerCase() === 'href' && (homeUrlRe.test(val) || feedbackUrlRe.test(val))) continue;
      badRefs.push(`${tag}[${am[1]}=${val}]`);
    }
  }
  assert.deepEqual(badRefs, [], 'Unexpected external/local href or src in offline.html');
  assert.doesNotMatch(staticHtml, /google-site-verification/i);
  assert.doesNotMatch(html, /goatcounter/i);
  assert.match(html, /id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /id="feedback" href="https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?app=[^"&]+&amp;v=v\d{3,}&amp;lang=en"/);
  const indexHtml = read('index.html');
  const fbVerMatch = /https:\/\/peterkuo\.github\.io\/webApps\/feedback\/\?[^"'<>]*?(?:\?|&amp;|&)v=(v\d{3,})/.exec(indexHtml);
  if (fbVerMatch) assert.equal(fbVerMatch[1], release, 'feedback ?v= must match version.js (R142)');
  assert.match(indexHtml, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="moreApps"[\s\S]*?<\/dialog>/);
  assert.doesNotMatch(indexHtml.replace(/<dialog\b[\s\S]*?<\/dialog>/, ''), /id="moreApps"|https:\/\/peterkuo\.github\.io\/webApps\//);
  assert.doesNotMatch(read('style.css'), /@import\b|url\(/i);
  assert.match(indexHtml, /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), { document: {
    addEventListener(type, fn) { if (type === 'keydown') keydown = fn; },
    getElementById(id) { assert.equal(id, 'offline'); return { click() { calls++; } }; }
  } });
  for (const [ctrlKey, metaKey] of [[false, true], [true, false], [false, false]]) {
    keydown({ ctrlKey, metaKey, key: 's', cancelable: true, preventDefault() {} });
  }
  assert.equal(calls, 2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  assert.ok(files.has('./calc-kit.js') && files.has('./calc-descriptor.js'), 'sw.js must precache calculator-kit scripts');
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url), url);
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope, './');
  assert.equal(manifest.start_url, './');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('Help distinguishes browser and installed updates from fixed offline files', () => {
  const page = read('index.html');
  const file = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.match(page, /id="update"[\s\S]*?data-text="browserUpdates"[\s\S]*?id="offline"[\s\S]*?data-text="downloadHelp"/);
  assert.match(file, /data-text="fixedVersion"/);
  assert.doesNotMatch(file, /data-text="updates"|serviceWorker|location\.reload|id="offline"|id="update"|\bfetch\(/);
  for (const t of Object.values(messages)) {
    for (const key of ['checking', 'latest', 'updated', 'updateFailed', 'checkUpdate']) assert.ok(t[key]?.trim());
    assert.ok(t.updates.includes(t.checkUpdate) && t.downloadHelp.includes('HTML'));
    assert.ok(t.updates && t.browserUpdates && t.updates !== t.browserUpdates && t.fixedVersion.includes('HTML'));
  }
  assert.match(page, /<dialog\b(?:(?!<\/dialog>)[\s\S])*id="update"/);
});

test('a download keeps the blank HTML for the displayed release', async () => {
  const file = read('offline.html');
  for (const match of [true, false]) {
    const link = { href: './offline.html' };
    const urls = [];
    runInNewContext(read('version.js') + '\n' + read('download.js'), {
      document: { getElementById: () => link, addEventListener() {} },
      installedMode: true, window: { caches: {} }, navigator: { serviceWorker: { ready: Promise.resolve({ scope: 'https://example.org/app/' }) } },
      caches: { match: async (url, options) => {
        assert.equal(options.cacheName, 'webapp:https://example.org/app/:manual');
        return new Response(match ? file : file.replace(read('version.js').trim(), "const RELEASE = 'other';"));
      } },
      URL: { createObjectURL(blob) { urls.push(blob); return 'blob:snapshot'; } }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(link.href, match ? 'blob:snapshot' : './offline.html');
    if (match) assert.equal(await urls[0].text(), file);
  }
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match: async () => version(installed),
    addAll: async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = { registration: { scope: 'https://example.org/app/' },
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  runInNewContext(read('sw.js'), { self, Request: class {},
    caches: { open: async () => cache, keys: async () => ['webapp:https://example.org/other/:manual'] },
    fetch: async url => { calls.push(url); return version(online); } });
  let ready;
  const event = { waitUntil(p) { ready = p; }, ports: [{ postMessage: n => replies.push(n) }] };
  for (const stage of ['install', 'activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2, 3, 4]) {
    events.message({ ...event, data: 'check-and-update' });
    await ready;
  }
  assert.deepEqual(calls, ['./version.js', './version.js', 'install', './version.js', 'install']);
  assert.deepEqual(replies, [2, 3, null]);
  assert.equal(installed, 3);
});

test('only a click checks for updates and reloads only when dialog is open', async () => {
  for (const dialogOpen of [true, false]) {
    let checks = 0, reloads = 0;
    const hint = { dataset: { text: 'browserUpdates' } };
    const elements = { update: {}, updateStatus: { dataset: {} }, language: { addEventListener() {} } };
    const document = { documentElement: { lang: 'en' }, visibilityState: 'visible',
      getElementById: id => elements[id],
      querySelector: q => q === '[data-text="browserUpdates"]' ? hint : q === 'dialog' ? { open: dialogOpen } : null };
    const active = { postMessage(message, [port]) {
      assert.equal(message, 'check-and-update');
      checks++;
      port.postMessage(10);
    } };
    const navigator = { standalone: true, serviceWorker: { controller: active, register: async () => ({}), ready: Promise.resolve({ active }) } };
    runInNewContext(read('site.js'), { document, navigator, messages, RELEASE: 'v009',
      matchLanguage: () => null, URLSearchParams, MessageChannel, setTimeout, clearTimeout,
      location: { protocol: 'https:', search: '', reload: () => reloads++ } });
    assert.equal(hint.dataset.text, 'updates');
    assert.equal(hint.textContent, messages.en.updates);
    assert.equal(checks, 0);
    await elements.update.onclick();
    assert.equal(checks, 1);
    assert.equal(reloads, dialogOpen ? 1 : 0);
    assert.equal(elements.updateStatus.textContent, messages.en.updated);
  }
});

test('reserve extra space below the top inset', () => {
  assert.match(read('index.html'), /viewport-fit=cover/);
  const css = read('style.css');
  assert.match(css, /calc\(env\(safe-area-inset-top,\s*0px\) \+ var\(--top-gap\)\)/);
  assert.match(css, /--top-gap:\s*[1-9]\d*px/);
});

test('localized public directory names cover all 18 languages', () => {
  const names = JSON.parse(read('tools/directory-names.json'));
  assert.deepEqual(Object.keys(names).sort(),
    'en zh-TW zh-CN ja ko es pt fr de it ru tr ar hi bn id vi th'.split(' ').sort());
  validateDirectoryNames(names, 'ph-ot-nightdiff');
});

test('browser launches advance independently from installed windows, including offline retries', async () => {
  const scope = 'https://example.org/app/';
  const events = {}, state = { manual: 1, browser: 1 };
  let online = 2, checks = 0, broken = false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { if (broken) throw Error('offline'); state[mode(key)] = online; }
    }),
    match: async (file, { cacheName }) => new Response('<head></head><script src="./app.js"></script>' + state[mode(cacheName)])
  };
  const self = { registration: { scope }, addEventListener(k, fn) { events[k] = fn; } };
  runInNewContext(read('sw.js'), { self, caches, Request: class {}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => { checks++; return version(online); } });
  async function open(search) {
    let result;
    events.fetch({ request: { url: scope + search, mode: 'navigate', method: 'GET' }, respondWith(p) { result = p; } });
    return (await result).text();
  }
  assert.match(await open('?lang=en'), /navigator.standalone/);
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 0);
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 1);
  online = 3; broken = true;
  assert.match(await open('?__launch=browser'), /__assets=browser.*2$/);
  assert.equal(checks, 2);
  broken = false;
  assert.match(await open('?__launch=installed'), /__assets=installed.*1$/);
  assert.equal(checks, 2);
  assert.match(await open('?__launch=browser'), /__assets=browser.*3$/);
  assert.deepEqual(state, { manual: 1, browser: 3 });
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/ph-ot-nightdiff/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location: new URL(url), navigator: { onLine: online }, window: { self, top: frame ? {} : self },
      document, fetch: (u, options) => { hits.push([new URL(u), options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length, 0);
    document.visibilityState = 'visible';
    for (let i = 0; i < 2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=en&room=private#private', 'index.html']) {
    const hits = simulate(entry + suffix);
    assert.equal(hits.length, 1);
    const [[u, options]] = hits;
    assert.equal(u.origin + u.pathname, 'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()], ['p', 't', 'rnd']);
    assert.equal(u.searchParams.get('p'), '/ph-ot-nightdiff/');
    assert.equal(u.searchParams.get('t'), 'ph-ot-nightdiff');
    assert.equal(options.credentials, 'omit');
    assert.equal(options.referrerPolicy, 'origin');
  }
  for (const addr of ['file:///ph-ot-nightdiff/index.html', 'http://localhost/ph-ot-nightdiff/',
    'https://example.org/ph-ot-nightdiff/', entry + 'other.html', entry + 'offline.html', entry + 'nested/']) {
    assert.equal(simulate(addr).length, 0);
  }
  assert.equal(simulate(entry, false).length, 0);
  assert.equal(simulate(entry, true, true).length, 0);
});

test('history stays on demand, separate from offline files and automatic upgrades', () => {
  const page = read('index.html'), worker = read('sw.js');
  assert.match(page, /<dialog\b[^>]*aria-labelledby="guide"[\s\S]*?id="versions"[\s\S]*?<\/dialog>/);
  assert.match(page, /src="\.\/versions\.js"/);
  assert.ok(worker.includes("'./versions.js'"));
  assert.doesNotMatch(worker, /\.\/history\//);
  assert.doesNotMatch(read('offline.html'), /id="versions"|\.\/history\/|src="\.\/versions\.js"/);
  for (const t of Object.values(messages)) {
    for (const key of ['pastTitle', 'pastCurrent', 'pastHint', 'openPast', 'savePast', 'pastAll',
        'pastLoading', 'pastEmpty', 'pastUnavailable']) assert.ok(t[key]?.trim(), key);
  }
});

test('archive index is complete, newest first, with isolated, fixed, licensed copies', () => {
  const rows = JSON.parse(read('history/index.json'));
  const blocked = JSON.parse(read('tools/blocked-versions.json'));
  assert.ok(Array.isArray(rows) && Array.isArray(blocked));
  const files = ['index.json'];
  let previous = Infinity;
  for (const version of blocked) assert.match(version, /^v\d{3,}$/);
  for (const { version, date, commit } of rows) {
    assert.match(version, /^v\d{3,}$/);
    assert.ok(!blocked.includes(version), version + ' is blocked');
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(commit, /^[0-9a-f]{40}$/);
    const number = Number(version.slice(1));
    assert.ok(number > 0 && number < previous);
    previous = number;
    const file = version + '.html';
    files.push(file);
    const html = read('history/' + file);
    assert.ok(html.includes("const RELEASE = '" + version + "';"));
    assert.match(html, /Content-Security-Policy.*default-src 'none'/);
    assert.match(html, /MIT License/);
    assert.doesNotMatch(html, /serviceWorker|goatcounter|sessionStorage|\bfetch\s*\(/i);
    for (const call of html.matchAll(/(?:localStorage\.\w+|indexedDB\.open)\((.*)/g)) {
      assert.ok(call[1].startsWith("'archive:ph-ot-nightdiff:" + version + ":' + "), file);
    }
  }
  assert.deepEqual(readdirSync('history').sort(), files.sort());
});

test('archive builder refuses networked, unlicensed or unsupported storage copies', () => {
  const html = read('offline.html'), license = read('LICENSE');
  const version = html.match(/const RELEASE = '(v\d+)';/)[1];
  assert.match(fixedHTML(html, version, license), /Content-Security-Policy/);
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>fetch(url)</script></body>'), version, license));
  assert.throws(() => fixedHTML(html, version, ''));
  assert.throws(() => fixedHTML(html.replace('</body>', '<script>localStorage.clear()</script></body>'), version, license));
});

test('preview server allows every local asset referenced by index.html and sw.js', () => {
  const files = new Set();
  const self = { registration: { scope: 'https://example.org/project/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) files.add(url);
  for (const f of files) {
    if (f === './') continue;
    const rel = f.replace(/^\.\//, '');
    assert.ok(isAllowedPreviewFile(rel), 'preview.mjs must allow ' + rel);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  const dialogFormCloseIds = new Set(
    [...html.matchAll(/<form[^>]*method="dialog"[^>]*>[\s\S]*?<\/form>/gi)]
      .flatMap(m => [...m[0].matchAll(/<button\b[^>]*\bid="([^"]+)"/gi)].map(b => b[1]))
  );
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    if (dialogFormCloseIds.has(id)) continue;
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wired = new RegExp(`(['"\`#])${escaped}\\b`).test(scripts);
    assert.ok(wired, `Orphan <${tag} id="${id}"> in index.html is never referenced by any script`);
  }
});
