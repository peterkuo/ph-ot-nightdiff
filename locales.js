'use strict';

// (A)-class Philippines-specific app (Beta): UI uses English (en), with #language hidden per R127.
const messages = {
  "en": {
    "name": "English",
    "appTitle": "PH Overtime & Holiday Pay",
    "regionBadge": "PH",
    "help": "Help & DOLE Rules",
    "close": "Close",
    "tabCalc": "Calculator",
    "tabBreakdown": "Breakdown & Log",
    "lawExpiryBanner": "Statutory review date passed (2025–2026 baseline). Please verify rates against the latest DOLE advisory; calculations remain open for reference.",
    "mobileTotalLabel": "Total Gross Shift Pay",
    "mobileViewDetails": "Breakdown",
    "basisLabel": "Wage rate basis",
    "basisDaily": "Daily (÷ 8h)",
    "basisHourly": "Hourly",
    "basisMonthly": "Monthly",
    "monthlyFactorLabel": "DOLE annual workdays factor",
    "factor261": "261 days (5-day wk)",
    "factor313": "313 days (6-day wk)",
    "rateLabel": "Base rate (PHP)",
    "dayTypeLabel": "DOLE day classification",
    "dayOrdinary": "Ordinary Day",
    "dayOrdinarySub": "100% · OT 125%",
    "dayRest": "Rest Day",
    "dayRestSub": "130% · OT 169%",
    "daySpecial": "Special Non-Work",
    "daySpecialSub": "130% · OT 169%",
    "daySpecialRest": "Special + Rest",
    "daySpecialRestSub": "150% · OT 195%",
    "dayRegularHoliday": "Regular Holiday",
    "dayRegularHolidaySub": "200% · OT 260%",
    "dayRegularHolidayRest": "Reg. Hol. + Rest",
    "dayRegularHolidayRestSub": "260% · OT 338%",
    "dayDoubleHoliday": "Double Reg. Holiday",
    "dayDoubleHolidayRest": "Double Hol. + Rest",
    "hoursSectionLabel": "Hours & NSD (10PM–6AM)",
    "modeHours": "By Hours",
    "modeClock": "By Shift Clock",
    "regHoursLabel": "Regular hrs (max 8)",
    "otHoursLabel": "Overtime hrs (> 8h)",
    "nsdRegHoursLabel": "NSD hrs (Reg, +10%)",
    "nsdOtHoursLabel": "NSD hrs (OT, +10%)",
    "shiftStartLabel": "Clock in",
    "shiftEndLabel": "Clock out",
    "breakMinsLabel": "Unpaid break",
    "clockHint": "Break deducted mid-shift · 1st 8h = Regular · >8h = OT · 10:00 PM–6:00 AM = +10% NSD",
    "exceptionsSummary": "Statutory exceptions (Double Holiday / Unworked Holiday)",
    "exceptionsHintInactive": "Applies when Regular Holiday (or Reg. Hol. + Rest) is selected above.",
    "exceptionsHintActive": "Active for Regular Holiday calculations.",
    "doubleHolidayLabel": "Double Regular Holiday (300% base / 390% OT; 390% / 507% on Rest Day)",
    "paidUnworkedLabel": "Paid unworked Regular Holiday (100% daily pay when 0h worked)",
    "sampleBtn": "Load Sample",
    "resetBtn": "Reset",
    "heroLabel": "Total Gross Shift Pay",
    "rowRegular": "Regular Hours Pay",
    "rowOvertime": "Overtime Pay",
    "rowNsdReg": "Night Diff (Regular +10%)",
    "rowNsdOt": "Night Diff (Overtime +10%)",
    "rowTotal": "Total Gross Shift Pay",
    "rateStripReg": "Base / hr",
    "rateStripOt": "OT / hr",
    "rateStripNsd": "NSD +10% / hr",
    "addToLogBtn": "Add to Cut-off Log",
    "copySummaryBtn": "Copy Summary",
    "printSlipBtn": "Print A4 Slip",
    "logTitle": "Cut-off Shift Log",
    "logEmpty": "No shifts logged yet. Tap “Add to Cut-off Log” to total a 15-day payroll cut-off.",
    "exportCsvBtn": "Export CSV",
    "clearLogBtn": "Clear Log",
    "disclaimerShort": "Local estimate only (Philippines DOLE 2025–2026 rules). Not official legal, HR, or tax advice.",
    "copied": "Pay breakdown copied to clipboard.",
    "copyFailed": "Copy failed. Please select and copy from screen.",
    "sampleLoaded": "Sample holiday + night shift loaded.",
    "resetDone": "Inputs reset to default.",
    "logAdded": "Shift added to cut-off log.",
    "logRemoved": "Shift removed.",
    "logCleared": "Cut-off log cleared.",
    "csvExported": "Cut-off CSV downloaded.",
    "undo": "Undo",
    "share": "Share",
    "shareCopied": "Link copied.",
    "shareFailed": "Unable to share or copy the link.",
    "rulesHeading": "Philippines DOLE Statutory Basis (2025–2026)",
    "rulesFormulaNote": "Computed strictly per Philippine Labor Code Articles 83, 86, 87, 93, and 94: Ordinary Day = 100% (OT 125%); Rest Day or Special Non-Working Day = 130% (OT 130% × 130% = 169%); Special Day falling on Rest Day = 150% (OT 195%); Regular Holiday = 200% (OT 260%); Regular Holiday on Rest Day = 260% (OT 338%).",
    "rulesNsdNote": "Night Shift Differential (Art. 86) adds +10% of the applicable hourly rate for work performed between 10:00 PM and 6:00 AM, applied separately on Regular hours (+10% of day hourly rate) and Overtime hours (+10% of OT hourly rate). Monthly-paid conversions use standard DOLE factors (261 days for 5-day workweeks, 313 days for 6-day workweeks).",
    "regionHeading": "Applicable Region & Disclaimer",
    "regionNotice": "Built specifically for Republic of the Philippines (PH) private-sector DOLE wage computations. All calculations run 100% locally in integer centavos on your device with zero uploads. Results are for local reference and estimation only and do not constitute official legal, payroll, or tax advice—verify company CBAs, exemptions, and DOLE Wage Orders with your HR or DOLE.",
    "moreApps": "More apps by TaiOne ↗",
    "moreAppsAria": "More apps by TaiOne (opens in a new tab)",
    "pastTitle": "Version history",
    "pastCurrent": "Current version",
    "pastHint": "Open a fixed version in a new tab with separate settings, or download its HTML file. Your current app stays unchanged.",
    "openPast": "Open",
    "savePast": "Download",
    "pastAll": "Show all versions",
    "pastLoading": "Loading…",
    "pastEmpty": "No earlier versions available.",
    "pastUnavailable": "Connect to the internet and reopen version history to retry.",
    "installApple": "In Safari, tap Share → Add to Home Screen → Add.",
    "installAndroid": "In Chrome, open the ⋮ menu and choose Install or Add to Home screen. Follow the prompts.",
    "download": "Download offline HTML",
    "browserUpdates": "Your browser checks for updates when you open this page.",
    "updates": "To update this installed app, select “Check for updates and install”. The new version takes effect next time you open it.",
    "downloadHelp": "Save the current version as an offline HTML file. This does not update the installed app. Download again for a newer version.",
    "fixedVersion": "The HTML file never updates itself, even online. Download it again for a newer version.",
    "author": "TaiOne sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.",
    "feedback": "Report issue / suggestion / wish",
    "checkUpdate": "Check for updates and install",
    "checking": "Checking…",
    "latest": "Already up to date.",
    "updated": "Update saved. It will apply next time you open the app.",
    "updateFailed": "Update failed. Try again when online."
  }
};

function matchLanguage(tag) {
  if (!tag) return;
  const [base] = String(tag).toLowerCase().replaceAll('_', '-').split('-');
  if (Object.hasOwn(messages, base)) return base;
}

function detectLanguage(preferences, language) {
  const primary = preferences?.[0] || language;
  return matchLanguage(primary) || 'en';
}


/* taione-share-result-i18n */
;(function(){
  var _sr = {"en":{"shareResult":"Share Result","shareCopied":"Result & link copied"},"zh-TW":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-HK":{"shareResult":"分享結果","shareCopied":"已複製試算結果與連結"},"zh-CN":{"shareResult":"分享结果","shareCopied":"已复制试算结果与链接"},"ja":{"shareResult":"結果を共有","shareCopied":"試算結果とリンクをコピーしました"},"ko":{"shareResult":"결과 공유","shareCopied":"계산 결과와 링크를 복사했습니다"},"de":{"shareResult":"Ergebnis teilen","shareCopied":"Ergebnis & Link kopiert"},"fr":{"shareResult":"Partager le résultat","shareCopied":"Résultat et lien copiés"},"es":{"shareResult":"Compartir resultado","shareCopied":"Resultado y enlace copiados"},"pt":{"shareResult":"Compartilhar resultado","shareCopied":"Resultado e link copiados"},"it":{"shareResult":"Condividi risultato","shareCopied":"Risultato e link copiati"},"nl":{"shareResult":"Resultaat delen","shareCopied":"Resultaat en link gekopieerd"},"sv":{"shareResult":"Dela resultat","shareCopied":"Resultat och länk kopierade"},"da":{"shareResult":"Del resultat","shareCopied":"Resultat og link kopieret"},"nb":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"no":{"shareResult":"Del resultat","shareCopied":"Resultat og lenke kopiert"},"pl":{"shareResult":"Udostępnij wynik","shareCopied":"Skopiowano wynik i link"},"ar":{"shareResult":"مشاركة النتيجة","shareCopied":"تم نسخ النتيجة والرابط"},"hi":{"shareResult":"परिणाम साझा करें","shareCopied":"परिणाम और लिंक कॉपी किए गए"},"id":{"shareResult":"Bagikan Hasil","shareCopied":"Hasil & tautan disalin"},"ms":{"shareResult":"Kongsi Hasil","shareCopied":"Hasil & pautan disalin"},"th":{"shareResult":"แชร์ผลลัพธ์","shareCopied":"คัดลอกผลลัพธ์และลิงก์แล้ว"},"vi":{"shareResult":"Chia sẻ kết quả","shareCopied":"Đã sao chép kết quả và liên kết"},"fil":{"shareResult":"Ibahagi ang Resulta","shareCopied":"Nakopya ang resulta at link"},"ru":{"shareResult":"Поделиться","shareCopied":"Результат и ссылка скопированы"},"tr":{"shareResult":"Sonucu Paylaş","shareCopied":"Sonuç ve bağlantı kopyalandı"},"bn":{"shareResult":"ফলাফল শেয়ার করুন","shareCopied":"ফলাফল ও লিঙ্ক কপি হয়েছে"}};
  if (typeof messages === 'object' && messages) {
    for (var _k in messages) {
      if (!Object.prototype.hasOwnProperty.call(messages, _k)) continue;
      var _src = _sr[_k] || _sr[_k.split('-')[0]] || _sr.en;
      var _o = messages[_k];
      if (!_o || typeof _o !== 'object') continue;
      var _add = {};
      if (!_o.shareResult) _add.shareResult = _src.shareResult;
      if (!_o.shareCopied) _add.shareCopied = _src.shareCopied;
      if (Object.keys(_add).length) {
        if (Object.isExtensible(_o)) Object.assign(_o, _add);
        else if (Object.isExtensible(messages)) messages[_k] = Object.freeze(Object.assign({}, _o, _add));
      }
    }
  }
})();
if (typeof module !== 'undefined') module.exports = { messages, matchLanguage, detectLanguage };
