# LAW-SPEC: Philippines DOLE Overtime & Night Shift Differential (`ph-ot-nightdiff`)

## 1. Metadata & Effective Window
- **App Slug**: `ph-ot-nightdiff`
- **Jurisdiction**: Philippines (PH — Department of Labor and Employment / DOLE)
- **Statute / Scheme**: Labor Code of the Philippines Art. 86 (10% Night Shift Differential 10 PM–6 AM) & Art. 87–94 (Overtime 125% Regular, 169% Rest/Special Day, 260% Regular Holiday)
- **Active Law Window**: `2018-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: PHP (₱); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Department of Labor and Employment (DOLE) | Handbook on Workers' Statutory Monetary Benefits — Overtime Pay & Holiday/Rest Day Multipliers | https://bwc.dole.gov.ph/ |
| S2 | Department of Labor and Employment (DOLE) | Labor Code Art. 86 — Night Shift Differential (At Least 10% for Work Between 10:00 PM and 6:00 AM) | https://www.dole.gov.ph/ |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `dailyBasicWagePhp` | number | `> 0` | `800` | Employee's daily basic wage (`hourlyRate = dailyBasicWagePhp / 8`). |
| `dayType` | enum | `regular` \| `rest_or_special` \| `regular_holiday` | `regular` | Day classification determining base and OT multipliers. |
| `hours` | number | `>= 0` | `2` | Hours worked in the specified overtime or night-shift category. |
| `isOvertime` | boolean | `true` \| `false` | `true` | Whether hours are beyond the normal 8-hour workday. |
| `isNightShift` | boolean | `true` \| `false` | `false` | Whether hours fall within 10:00 PM – 6:00 AM (`× 1.10` stacking). |

### 3.2 Core Statutory Multipliers (DOLE Labor Code, S1, S2)
1. **Base Hourly Rate**: `hourlyRate = dailyBasicWagePhp / 8`.
2. **Regular Working Day**: First 8h `1.00x`; NSD (`10 PM–6 AM`) `1.10x` (`+10%` premium); Regular OT **`1.25x`** (`125%`); Regular OT + NSD **`1.375x`** (`1.25 × 1.10 = 137.5%`).
3. **Rest Day or Special Non-Working Day**: First 8h **`1.30x`**; OT **`1.69x`** (`1.30 × 1.30 = 169%`); OT + NSD **`1.859x`** (`1.69 × 1.10`).
4. **Regular Holiday**: First 8h **`2.00x`**; OT **`2.60x`** (`2.00 × 1.30 = 260%`); OT + NSD **`2.86x`** (`2.60 × 1.10`).

### 3.3 Exact Calculation Algorithm
```text
hourlyRate = dailyBasicWagePhp / 8
baseMult = (dayType == 'regular') ? 1.0 : (dayType == 'rest_or_special' ? 1.3 : 2.0)
otMult = isOvertime ? ((dayType == 'regular') ? 1.25 : 1.30) : 1.0
nsdMult = isNightShift ? 1.10 : 1.0
payPhp = round2(hourlyRate * baseMult * otMult * nsdMult * hours)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Daily PHP 800 -> PHP 100/h, 2h Regular OT @ 125% -> PHP 250.00)**: `dailyBasicWagePhp=800, dayType=regular, hours=2, isOvertime=true, isNightShift=false, payPhp=250` (S1).
2. **Case 2 (Daily PHP 800 -> PHP 100/h, 4h Regular NSD @ 110% -> PHP 440.00 / NSD premium PHP 40.00)**: `dailyBasicWagePhp=800, dayType=regular, hours=4, isOvertime=false, isNightShift=true, payPhp=440, nsdPremiumPhp=40` (S2).
3. **Case 3 (Daily PHP 800 -> PHP 100/h, 2h Regular OT + NSD @ 137.5% -> PHP 275.00)**: `dailyBasicWagePhp=800, dayType=regular, hours=2, isOvertime=true, isNightShift=true, payPhp=275` (S1, S2).
4. **Case 4 (Daily PHP 800 -> PHP 100/h, 2h Rest/Special Day OT @ 169% -> PHP 338.00)**: `dailyBasicWagePhp=800, dayType=rest_or_special, hours=2, isOvertime=true, isNightShift=false, payPhp=338` (S1).
5. **Case 5 (Daily PHP 800 -> PHP 100/h, 2h Regular Holiday OT @ 260% -> PHP 520.00)**: `dailyBasicWagePhp=800, dayType=regular_holiday, hours=2, isOvertime=true, isNightShift=false, payPhp=520` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Philippines DOLE Labor Code OT (125%/169%/260%) and Art. 86 10% Night Shift Differential stacking multipliers across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B9 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched DOLE OT multipliers (1.25/1.69/2.60), +10% NSD stacking, and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
