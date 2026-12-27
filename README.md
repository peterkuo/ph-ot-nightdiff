# PH Overtime & Holiday Pay

An offline-first Philippine DOLE Labor Code calculator for **Overtime (125% / 169%)**, **Night Shift Differential (+10% for 10:00 PM – 6:00 AM)**, **Regular Holiday (200% / 260%)**, and **Special Non-Working Day (130% / 169%)** pay, with a local **15-day Cut-off Shift Log**, **CSV export**, and **A4 print slip**. Built for iPhone, iPad, Android, and desktop browsers with 100% local integer-centavo calculations and zero data uploads.

Live directory: [TaiOne Web Apps](https://peterkuo.github.io/webApps/)

## Core DOLE Rates Supported (2025–2026 Baseline)

- **Ordinary Working Day**: 100% regular · 125% overtime
- **Rest Day / Special Non-Working Day**: 130% regular · 169% overtime (`130% × 130%`)
- **Special Non-Working Day on Rest Day**: 150% regular · 195% overtime (`150% × 130%`)
- **Regular Holiday**: 200% regular · 260% overtime (`200% × 130%`)
- **Regular Holiday on Rest Day**: 260% regular · 338% overtime (`260% × 130%`)
- **Night Shift Differential (10:00 PM – 6:00 AM)**: +10% of the applicable hourly rate on both regular and overtime hours
- **Statutory Exceptions (collapsed)**: Double Regular Holiday (300% / 390%; 390% / 507% on Rest Day) and Paid Unworked Regular Holiday (100% daily wage when 0h worked)
- **Dual Input Modes**: Direct **By Hours** entry or **By Shift Clock** (automatic mid-shift break deduction, >8h OT split, and overnight 10:00 PM – 6:00 AM NSD overlap)

## Page views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/ph-ot-nightdiff/`. The request uses a fixed title and a random cache buster. It excludes URL parameters, fragments, user input and actions. Local previews, offline launches and downloaded files skip counting.

## Updates and offline use

Browser tabs check for a new release each time you open or reload the page. An installed app keeps a separate copy. Use **? → Check for updates and install** in the installed app to upgrade it.

To keep a standalone copy, press `Ctrl+S`, `⌘S`, or **? → Download offline HTML**. The downloaded `offline.html` stays fixed at that version even when online.

For iPhone and iPad, use Safari's Share menu → **Add to Home Screen**. For Android, open Chrome's menu → **Install** or **Add to Home screen**.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
node tools/preview.mjs
```

## Author and license

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
