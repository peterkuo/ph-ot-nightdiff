'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ph-ot-nightdiff",
  "revision": "2.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "PH",
    "jurisdiction": "PH-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2018-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Department of Labor and Employment (DOLE), Republic of the Philippines",
    "officialUrl": "https://blr.dole.gov.ph/",
    "checkedAt": "2026-12-31",
    "timeZone": "UTC",
    "sources": [
      "DOLE Handbook on Workers' Statutory Monetary Benefits — Overtime Pay & Holiday/Rest Day Multipliers (https://bwc.dole.gov.ph/)",
      "Labor Code of the Philippines Art. 86 — Night Shift Differential 10% for 10:00 PM to 6:00 AM (https://www.dole.gov.ph/)",
      "Labor Code of the Philippines Arts. 83, 87, 93, 94 & DOLE BLR (https://blr.dole.gov.ph/)"
    ],
    "exclusions": [
      "Excludes SSS, PhilHealth, Pag-IBIG, and BIR withholding tax deductions (gross shift & cut-off pay only)",
      "Excludes company-specific CBA premiums above statutory minimums and DOLE Wage Order regional minimums"
    ],
    "assumptions": [
      "Standard 8-hour workday; monthly-to-daily factor defaults to 261 (5-day week) or 313 (6-day week)",
      "Each pay component (Regular, OT, NSD Regular, NSD OT) is rounded HALF_UP to the nearest centavo before summing for exact line-item conservation",
      "Cross-field guard enforces 0 <= NSD Regular <= Regular hours and 0 <= NSD OT <= OT hours (PH-OT-NIGHTDIFF-P2-001)"
    ]
  },
  "ruleSets": [
    {
      "id": "ph-dole-2018-2026",
      "from": "2018-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "phDole2026"
    }
  ],
  "format": {
    "currency": "PHP",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "basis",
      "type": "enum",
      "options": [
        "daily",
        "hourly",
        "monthly"
      ],
      "default": "daily",
      "privacy": "public",
      "required": true
    },
    {
      "id": "ratePhp",
      "type": "money",
      "min": "0",
      "max": "100000000",
      "default": "800.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "monthlyFactor",
      "type": "enum",
      "options": [
        "261",
        "313"
      ],
      "default": "261",
      "privacy": "public",
      "required": true
    },
    {
      "id": "dayType",
      "type": "enum",
      "options": [
        "ordinary",
        "rest",
        "special",
        "special_rest",
        "regular_holiday",
        "regular_holiday_rest"
      ],
      "default": "ordinary",
      "privacy": "public",
      "required": true
    },
    {
      "id": "regHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "800",
      "default": "8",
      "privacy": "public",
      "required": true
    },
    {
      "id": "otHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "1600",
      "default": "2",
      "privacy": "public",
      "required": true
    },
    {
      "id": "nsdRegHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "800",
      "default": "2",
      "privacy": "public",
      "required": true
    },
    {
      "id": "nsdOtHours",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "1600",
      "default": "0",
      "privacy": "public",
      "required": true
    },
    {
      "id": "doubleHoliday",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "paidUnworkedHoliday",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "default-ordinary",
      "kind": "synthetic",
      "values": {
        "basis": "daily",
        "ratePhp": "800.00",
        "monthlyFactor": "261",
        "dayType": "ordinary",
        "regHours": "8",
        "otHours": "2",
        "nsdRegHours": "2",
        "nsdOtHours": "0",
        "doubleHoliday": false,
        "paidUnworkedHoliday": false
      }
    },
    {
      "id": "sample-regular-holiday-nsd",
      "kind": "synthetic",
      "values": {
        "basis": "daily",
        "ratePhp": "645.00",
        "monthlyFactor": "261",
        "dayType": "regular_holiday",
        "regHours": "8",
        "otHours": "2",
        "nsdRegHours": "2",
        "nsdOtHours": "1",
        "doubleHoliday": false,
        "paidUnworkedHoliday": false
      }
    }
  ],
  "params": {
    "phDole2026": {
      "regularDayHours": "8",
      "nsdRatePct": "10",
      "monthlyFactors": {
        "261": {
          "days": "261"
        },
        "313": {
          "days": "313"
        }
      },
      "dayTypes": {
        "ordinary": {
          "baseMultPct": "100",
          "otMultPct": "125",
          "isRegularHoliday": false,
          "doubleEffectiveId": "ordinary",
          "doubleBaseMultPct": "100",
          "doubleOtMultPct": "125"
        },
        "rest": {
          "baseMultPct": "130",
          "otMultPct": "169",
          "isRegularHoliday": false,
          "doubleEffectiveId": "rest",
          "doubleBaseMultPct": "130",
          "doubleOtMultPct": "169"
        },
        "special": {
          "baseMultPct": "130",
          "otMultPct": "169",
          "isRegularHoliday": false,
          "doubleEffectiveId": "special",
          "doubleBaseMultPct": "130",
          "doubleOtMultPct": "169"
        },
        "special_rest": {
          "baseMultPct": "150",
          "otMultPct": "195",
          "isRegularHoliday": false,
          "doubleEffectiveId": "special_rest",
          "doubleBaseMultPct": "150",
          "doubleOtMultPct": "195"
        },
        "regular_holiday": {
          "baseMultPct": "200",
          "otMultPct": "260",
          "isRegularHoliday": true,
          "doubleEffectiveId": "double_holiday",
          "doubleBaseMultPct": "300",
          "doubleOtMultPct": "390"
        },
        "regular_holiday_rest": {
          "baseMultPct": "260",
          "otMultPct": "338",
          "isRegularHoliday": true,
          "doubleEffectiveId": "double_holiday_rest",
          "doubleBaseMultPct": "390",
          "doubleOtMultPct": "507"
        }
      }
    }
  },
  "nodes": [
    {
      "id": "isHourlyBasis",
      "op": "logic.eq",
      "args": [
        "$in.basis",
        {
          "literal": "hourly"
        }
      ]
    },
    {
      "id": "isMonthlyBasis",
      "op": "logic.eq",
      "args": [
        "$in.basis",
        {
          "literal": "monthly"
        }
      ]
    },
    {
      "id": "factorDays",
      "op": "lookup.exact",
      "args": [
        "$p.monthlyFactors",
        "$in.monthlyFactor"
      ],
      "field": "days"
    },
    {
      "id": "rateTimes8",
      "op": "math.mul",
      "args": [
        "$in.ratePhp",
        "$p.regularDayHours"
      ]
    },
    {
      "id": "rateTimes12",
      "op": "math.mul",
      "args": [
        "$in.ratePhp",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "dailyNumNonHourly",
      "op": "logic.if",
      "args": [
        "$n.isMonthlyBasis",
        "$n.rateTimes12",
        "$in.ratePhp"
      ]
    },
    {
      "id": "dailyNum",
      "op": "logic.if",
      "args": [
        "$n.isHourlyBasis",
        "$n.rateTimes8",
        "$n.dailyNumNonHourly"
      ]
    },
    {
      "id": "dailyDen",
      "op": "logic.if",
      "args": [
        "$n.isMonthlyBasis",
        "$n.factorDays",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "hourlyNum",
      "op": "logic.if",
      "args": [
        "$n.isMonthlyBasis",
        "$n.rateTimes12",
        "$in.ratePhp"
      ]
    },
    {
      "id": "hourlyDenMonthly",
      "op": "math.mul",
      "args": [
        "$n.factorDays",
        "$p.regularDayHours"
      ]
    },
    {
      "id": "hourlyDenNonHourly",
      "op": "logic.if",
      "args": [
        "$n.isMonthlyBasis",
        "$n.hourlyDenMonthly",
        "$p.regularDayHours"
      ]
    },
    {
      "id": "hourlyDen",
      "op": "logic.if",
      "args": [
        "$n.isHourlyBasis",
        {
          "int": "1"
        },
        "$n.hourlyDenNonHourly"
      ]
    },
    {
      "id": "dailyCentsRounded",
      "op": "math.divRound",
      "args": [
        "$n.dailyNum",
        "$n.dailyDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "hourlyCentsRounded",
      "op": "math.divRound",
      "args": [
        "$n.hourlyNum",
        "$n.hourlyDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isRegularHoliday",
      "op": "lookup.exact",
      "args": [
        "$p.dayTypes",
        "$in.dayType"
      ],
      "field": "isRegularHoliday"
    },
    {
      "id": "stdBaseMultPct",
      "op": "lookup.exact",
      "args": [
        "$p.dayTypes",
        "$in.dayType"
      ],
      "field": "baseMultPct"
    },
    {
      "id": "stdOtMultPct",
      "op": "lookup.exact",
      "args": [
        "$p.dayTypes",
        "$in.dayType"
      ],
      "field": "otMultPct"
    },
    {
      "id": "dblEffectiveId",
      "op": "lookup.exact",
      "args": [
        "$p.dayTypes",
        "$in.dayType"
      ],
      "field": "doubleEffectiveId"
    },
    {
      "id": "dblBaseMultPct",
      "op": "lookup.exact",
      "args": [
        "$p.dayTypes",
        "$in.dayType"
      ],
      "field": "doubleBaseMultPct"
    },
    {
      "id": "dblOtMultPct",
      "op": "lookup.exact",
      "args": [
        "$p.dayTypes",
        "$in.dayType"
      ],
      "field": "doubleOtMultPct"
    },
    {
      "id": "applyDoubleHoliday",
      "op": "logic.and",
      "args": [
        "$in.doubleHoliday",
        "$n.isRegularHoliday"
      ]
    },
    {
      "id": "effectiveDayCode",
      "op": "logic.if",
      "args": [
        "$n.applyDoubleHoliday",
        "$n.dblEffectiveId",
        "$in.dayType"
      ]
    },
    {
      "id": "baseMultPct",
      "op": "logic.if",
      "args": [
        "$n.applyDoubleHoliday",
        "$n.dblBaseMultPct",
        "$n.stdBaseMultPct"
      ]
    },
    {
      "id": "otMultPct",
      "op": "logic.if",
      "args": [
        "$n.applyDoubleHoliday",
        "$n.dblOtMultPct",
        "$n.stdOtMultPct"
      ]
    },
    {
      "id": "validNsdRegHours",
      "op": "round.clamp",
      "errorField": "nsdRegHours",
      "args": [
        "$in.nsdRegHours"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$in.regHours"
    },
    {
      "id": "validNsdOtHours",
      "op": "round.clamp",
      "errorField": "nsdOtHours",
      "args": [
        "$in.nsdOtHours"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$in.otHours"
    },
    {
      "id": "totalHours",
      "op": "math.add",
      "args": [
        "$in.regHours",
        "$in.otHours"
      ]
    },
    {
      "id": "isZeroWorked",
      "op": "logic.eq",
      "args": [
        "$n.totalHours",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "unworkedHolidayApplied",
      "op": "logic.and",
      "args": [
        "$in.paidUnworkedHoliday",
        "$n.isRegularHoliday",
        "$n.isZeroWorked"
      ]
    },
    {
      "id": "payDen",
      "op": "math.mul",
      "args": [
        "$n.hourlyDen",
        {
          "int": "10000"
        }
      ]
    },
    {
      "id": "nsdPayDen",
      "op": "math.mul",
      "args": [
        "$n.hourlyDen",
        {
          "int": "100000"
        }
      ]
    },
    {
      "id": "hourlyTimesBasePct",
      "op": "math.mul",
      "args": [
        "$n.hourlyNum",
        "$n.baseMultPct"
      ]
    },
    {
      "id": "hourlyTimesOtPct",
      "op": "math.mul",
      "args": [
        "$n.hourlyNum",
        "$n.otMultPct"
      ]
    },
    {
      "id": "regPayNum",
      "op": "math.mul",
      "args": [
        "$n.hourlyTimesBasePct",
        "$in.regHours"
      ]
    },
    {
      "id": "regPayWorked",
      "op": "math.divRound",
      "args": [
        "$n.regPayNum",
        "$n.payDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "regularPayCents",
      "op": "logic.if",
      "args": [
        "$n.unworkedHolidayApplied",
        "$n.dailyCentsRounded",
        "$n.regPayWorked"
      ]
    },
    {
      "id": "otPayNum",
      "op": "math.mul",
      "args": [
        "$n.hourlyTimesOtPct",
        "$in.otHours"
      ]
    },
    {
      "id": "otPayCents",
      "op": "math.divRound",
      "args": [
        "$n.otPayNum",
        "$n.payDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "nsdRegPayNum",
      "op": "math.mul",
      "args": [
        "$n.hourlyTimesBasePct",
        "$n.validNsdRegHours"
      ]
    },
    {
      "id": "nsdRegPayCents",
      "op": "math.divRound",
      "args": [
        "$n.nsdRegPayNum",
        "$n.nsdPayDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "nsdOtPayNum",
      "op": "math.mul",
      "args": [
        "$n.hourlyTimesOtPct",
        "$n.validNsdOtHours"
      ]
    },
    {
      "id": "nsdOtPayCents",
      "op": "math.divRound",
      "args": [
        "$n.nsdOtPayNum",
        "$n.nsdPayDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "totalNsdPayCents",
      "op": "math.add",
      "args": [
        "$n.nsdRegPayCents",
        "$n.nsdOtPayCents"
      ]
    },
    {
      "id": "regPlusOtCents",
      "op": "math.add",
      "args": [
        "$n.regularPayCents",
        "$n.otPayCents"
      ]
    },
    {
      "id": "totalPayCents",
      "op": "math.add",
      "args": [
        "$n.regPlusOtCents",
        "$n.totalNsdPayCents"
      ]
    },
    {
      "id": "effRateDen",
      "op": "math.mul",
      "args": [
        "$n.hourlyDen",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "effNsdRateDen",
      "op": "math.mul",
      "args": [
        "$n.hourlyDen",
        {
          "int": "1000"
        }
      ]
    },
    {
      "id": "regHourlyCents",
      "op": "math.divRound",
      "args": [
        "$n.hourlyTimesBasePct",
        "$n.effRateDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "otHourlyCents",
      "op": "math.divRound",
      "args": [
        "$n.hourlyTimesOtPct",
        "$n.effRateDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "nsdRegHourlyCents",
      "op": "math.divRound",
      "args": [
        "$n.hourlyTimesBasePct",
        "$n.effNsdRateDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "nsdOtHourlyCents",
      "op": "math.divRound",
      "args": [
        "$n.hourlyTimesOtPct",
        "$n.effNsdRateDen"
      ],
      "rounding": "HALF_UP"
    }
  ],
  "outputs": [
    {
      "id": "dailyCentsRounded",
      "ref": "$n.dailyCentsRounded",
      "type": "money"
    },
    {
      "id": "hourlyCentsRounded",
      "ref": "$n.hourlyCentsRounded",
      "type": "money"
    },
    {
      "id": "baseMultPct",
      "ref": "$n.baseMultPct",
      "type": "integer"
    },
    {
      "id": "otMultPct",
      "ref": "$n.otMultPct",
      "type": "integer"
    },
    {
      "id": "isRegularHoliday",
      "ref": "$n.isRegularHoliday",
      "type": "boolean"
    },
    {
      "id": "unworkedHolidayApplied",
      "ref": "$n.unworkedHolidayApplied",
      "type": "boolean"
    },
    {
      "id": "effectiveDayCode",
      "ref": "$n.effectiveDayCode",
      "type": "text"
    },
    {
      "id": "validNsdRegHours",
      "ref": "$n.validNsdRegHours",
      "type": "decimal",
      "scale": 2
    },
    {
      "id": "validNsdOtHours",
      "ref": "$n.validNsdOtHours",
      "type": "decimal",
      "scale": 2
    },
    {
      "id": "totalHours",
      "ref": "$n.totalHours",
      "type": "decimal",
      "scale": 2
    },
    {
      "id": "regHourlyCents",
      "ref": "$n.regHourlyCents",
      "type": "money"
    },
    {
      "id": "otHourlyCents",
      "ref": "$n.otHourlyCents",
      "type": "money"
    },
    {
      "id": "nsdRegHourlyCents",
      "ref": "$n.nsdRegHourlyCents",
      "type": "money"
    },
    {
      "id": "nsdOtHourlyCents",
      "ref": "$n.nsdOtHourlyCents",
      "type": "money"
    },
    {
      "id": "regularPayCents",
      "ref": "$n.regularPayCents",
      "type": "money"
    },
    {
      "id": "otPayCents",
      "ref": "$n.otPayCents",
      "type": "money"
    },
    {
      "id": "nsdRegPayCents",
      "ref": "$n.nsdRegPayCents",
      "type": "money"
    },
    {
      "id": "nsdOtPayCents",
      "ref": "$n.nsdOtPayCents",
      "type": "money"
    },
    {
      "id": "totalNsdPayCents",
      "ref": "$n.totalNsdPayCents",
      "type": "money"
    },
    {
      "id": "totalPayCents",
      "ref": "$n.totalPayCents",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalPayCents",
          "regularPayCents",
          "otPayCents",
          "totalNsdPayCents"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "calc",
      "breakdown"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "PH-LAW-CASE1-ORD-OT-2H",
      "PH-LAW-CASE2-ORD-NSD-4H",
      "PH-LAW-CASE3-ORD-OT-NSD-2H",
      "PH-LAW-CASE4-REST-OT-2H",
      "PH-LAW-CASE5-REGHOL-OT-2H",
      "PH-DEFAULT-ORD-FULL-SHIFT",
      "PH-REST-FULL-NSD-BOTH",
      "PH-SPECIAL-REST-150-195",
      "PH-REGHOL-645-OT-2H",
      "PH-REGHOL-REST-260-338",
      "PH-DOUBLE-HOLIDAY-300-390",
      "PH-DOUBLE-HOLIDAY-REST-390-507",
      "PH-UNWORKED-REGHOL-100",
      "PH-MONTHLY-261-FACTOR",
      "PH-MONTHLY-313-FACTOR",
      "PH-ROUNDING-HALF-UP-64501"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
