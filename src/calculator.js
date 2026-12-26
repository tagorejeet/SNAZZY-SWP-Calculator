/**
 * Financial Calculation Engine for SIP -> SWP Planning
 * All math performed with full floating point precision.
 */

export const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const MONTH_NAMES_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Formats a 1-year planning period string starting from a specific month and year.
 * e.g., startMonth=11, yearIndex=1, baseStartYear=2026 -> "Nov 2026 - Oct 2027"
 * e.g., startMonth=1, yearIndex=1, baseStartYear=2026 -> "2026"
 *
 * @param {number} startMonth 1-12
 * @param {number} yearIndex 1, 2, ...
 * @param {number} baseStartYear e.g. 2026
 * @returns {string} Formatted year period
 */
export function formatYearPeriod(startMonth, yearIndex, baseStartYear) {
  const startY = baseStartYear + yearIndex - 1;
  const mo = Math.max(1, Math.min(12, Number(startMonth) || 1));
  if (mo === 1) {
    return `${startY}`;
  }
  const endMonth = mo === 1 ? 12 : mo - 1;
  const endY = mo === 1 ? startY : startY + 1;
  return `${MONTH_NAMES_SHORT[mo - 1]} ${startY} - ${MONTH_NAMES_SHORT[endMonth - 1]} ${endY}`;
}

/**
 * Formats a multi-year period span from start to finish.
 * e.g. startMonth=11, baseStartYear=2026, totalYears=20 -> "Nov 2026 - Oct 2046"
 * e.g. startMonth=1, baseStartYear=2026, totalYears=20 -> "2026 - 2045"
 */
export function formatPeriodSpan(startMonth, baseStartYear, totalYears) {
  const mo = Math.max(1, Math.min(12, Number(startMonth) || 1));
  const startY = Number(baseStartYear) || 2026;
  const numYears = Math.max(1, Number(totalYears) || 1);
  if (mo === 1) {
    return `${startY} - ${startY + numYears - 1}`;
  }
  const endMonth = mo === 1 ? 12 : mo - 1;
  const endY = startY + numYears;
  return `${MONTH_NAMES_SHORT[mo - 1]} ${startY} - ${MONTH_NAMES_SHORT[endMonth - 1]} ${endY}`;
}

/**
 * Simulates a single retirement year using true month-by-month SWP calculation.
 *
 * Order of operations at the START of each month:
 * 1. Take opening corpus.
 * 2. Deduct that month's household expense (annualExpense / 12).
 * 3. The remaining corpus stays invested.
 * 4. Apply monthly return (annualReturn / 12) to remaining corpus.
 * 5. Result becomes month's closing corpus.
 * 6. Next month starts with that closing corpus.
 * Repeat for all 12 months.
 *
 * Full precision is maintained across all intermediate calculations.
 */
export function simulateYearlySwp({
  openingCorpus = 0,
  annualExpense = 0,
  annualReturn = 0.09, // as decimal fraction, e.g. 0.06
  futureExpense = 0,   // Goal expense deducted at year start if any
  startMonth = 1,
  startYear = 2026,
}) {
  const monthlyReturn = annualReturn / 12;
  const targetMonthlyWithdrawal = annualExpense / 12;

  // Deduct future expense from opening corpus at year start if applicable
  const netOpeningCorpus = Math.max(0, openingCorpus - futureExpense);

  const months = [];
  let currentCorpus = netOpeningCorpus;
  let totalAnnualGain = 0;
  let totalAnnualWithdrawal = 0;
  let isDepletedInYear = false;
  let depletionMonth = null;

  const startMo = Math.max(1, Math.min(12, Number(startMonth) || 1));
  const startYr = Number(startYear) || 2026;

  for (let m = 1; m <= 12; m++) {
    const monthOpening = currentCorpus;
    let withdrawal = 0;
    let remaining = 0;
    let gain = 0;
    let closing = 0;

    if (monthOpening <= 0) {
      withdrawal = 0;
      remaining = 0;
      gain = 0;
      closing = 0;
    } else if (monthOpening < targetMonthlyWithdrawal) {
      // Corpus depletes in this month: withdraw what remains
      isDepletedInYear = true;
      if (depletionMonth === null) depletionMonth = m;
      withdrawal = monthOpening;
      remaining = 0;
      gain = 0;
      closing = 0;
    } else {
      withdrawal = targetMonthlyWithdrawal;
      remaining = monthOpening - withdrawal;
      gain = remaining * monthlyReturn;
      closing = remaining + gain;
    }

    totalAnnualWithdrawal += withdrawal;
    totalAnnualGain += gain;
    currentCorpus = closing;

    const monthOffset = (startMo - 1) + (m - 1);
    const calYear = startYr + Math.floor(monthOffset / 12);
    const calMonth = (monthOffset % 12) + 1;
    const monthName = MONTH_NAMES_SHORT[calMonth - 1];
    const monthFullName = MONTH_NAMES_FULL[calMonth - 1];
    const monthLabel = `${monthName} ${calYear}`;

    months.push({
      month: m,
      monthName,
      monthFullName,
      monthLabel,
      calendarYear: calYear,
      calendarMonth: calMonth,
      openingCorpus: monthOpening,
      monthlyWithdrawal: withdrawal,
      remainingAfterWithdrawal: remaining,
      monthlyGain: gain,
      closingCorpus: closing,
    });
  }

  return {
    openingCorpus,
    futureExpense,
    netOpeningCorpus,
    months,
    totalAnnualGain,
    totalAnnualWithdrawal,
    endCorpus: currentCorpus,
    isDepletedInYear,
    depletionMonth,
  };
}

export function calculateFinancialPlan({
  monthlySip = 35000,
  sipPeriodYears = 17,
  lumpsum = 0,
  expectedReturn = 12,
  swpReturn = 9,
  inflation = 5,
  preRetirementInflation = 5,
  annualExpenses = 2400000,
  annualExpensesToday = null,
  currentAge = 43,
  projectionYears = 50,
  startYear = new Date().getFullYear(),
  startMonth = 11,
  stepUpEnabled = false,
  stepUpType = 'percent', // 'percent' or 'amount'
  stepUpValue = 0,
  futureExpensesEnabled = false,
  futureExpenses = {}, // map of calendarYear or yearNumber -> amount
  futureExpenseReasons = {}, // map of calendarYear or yearNumber -> reason description
  futureExpenseStartYear = null,
  futureExpenseEndYear = null,
  retirementAge = null,
  planningMode = 'goal',
  currentMonthlyExpense = null,
  retirementSustainabilityYears = null,
  requiredRetirementCorpus = null,
  requiredMonthlySip = null,
}) {
  // Validate and sanitize inputs with defaults
  const startYr = (startYear !== undefined && startYear !== null && startYear !== '' && !isNaN(Number(startYear)))
    ? Math.max(1900, Math.min(2100, Math.round(Number(startYear))))
    : new Date().getFullYear();
  const startMo = (startMonth !== undefined && startMonth !== null && startMonth !== '' && !isNaN(Number(startMonth)))
    ? Math.max(1, Math.min(12, Math.round(Number(startMonth))))
    : 11;
  const sip = Math.max(0, Number(monthlySip) || 0);
  const sipYears = Math.max(1, Math.round(Number(sipPeriodYears) || 1));
  const initialLump = Math.max(0, Number(lumpsum) || 0);

  const isStepUp = Boolean(stepUpEnabled && Number(stepUpValue) > 0);
  const stepType = (stepUpType === 'amount') ? 'amount' : 'percent';
  const stepVal = Math.max(0, Number(stepUpValue) || 0);

  const isFutureExpense = Boolean(futureExpensesEnabled);
  
  // Return defaults if empty/invalid
  const rAccPercent = (expectedReturn !== undefined && expectedReturn !== null && expectedReturn !== '' && !isNaN(Number(expectedReturn)))
    ? Number(expectedReturn)
    : 12;
  const rAcc = rAccPercent / 100;

  const rSwpPercent = (swpReturn !== undefined && swpReturn !== null && swpReturn !== '' && !isNaN(Number(swpReturn)))
    ? Number(swpReturn)
    : 9;
  const rSwp = rSwpPercent / 100;

  const infPercent = (inflation !== undefined && inflation !== null && inflation !== '' && !isNaN(Number(inflation)))
    ? Number(inflation)
    : 5;
  const inf = infPercent / 100;

  const initialExpenses = Math.max(0, Number(annualExpenses) || 0);
  const startAge = Math.max(1, Math.round(Number(currentAge) || 43));
  const projYears = Math.max(1, Math.min(100, Math.round(Number(retirementSustainabilityYears !== null && retirementSustainabilityYears !== undefined && retirementSustainabilityYears !== '' ? retirementSustainabilityYears : projectionYears) || 50)));

  // Support custom planned retirement age
  const hasExplicitRetAge = (retirementAge !== undefined && retirementAge !== null && retirementAge !== '' && !isNaN(Number(retirementAge)));
  const targetRetAge = hasExplicitRetAge
    ? Math.max(startAge + 1, Math.round(Number(retirementAge)))
    : (startAge + sipYears);

  // Look up max future expense calendar year if future expenses are enabled
  let maxExpenseYearNum = 0;
  if (isFutureExpense) {
    if (futureExpenses) {
      Object.keys(futureExpenses).forEach((key) => {
        const amt = Number(futureExpenses[key]) || 0;
        if (amt > 0) {
          const k = Number(key);
          if (k >= startYr) {
            maxExpenseYearNum = Math.max(maxExpenseYearNum, k - startYr + 1);
          } else if (k > 0) {
            maxExpenseYearNum = Math.max(maxExpenseYearNum, k);
          }
        }
      });
    }
    if (futureExpenseEndYear && Number(futureExpenseEndYear) >= startYr) {
      maxExpenseYearNum = Math.max(maxExpenseYearNum, Number(futureExpenseEndYear) - startYr + 1);
    }
  }

  // When retirement age is explicitly provided (e.g. 60), accumulation stops strictly at retirement age.
  // Any expense occurring after retirement age belongs to the SWP retirement phase (earning 9% SWP return).
  // If retirement age was not specified, accumulation covers active SIP or pre-retirement goals.
  const totalAccYears = hasExplicitRetAge
    ? Math.max(sipYears, targetRetAge - startAge)
    : Math.max(sipYears, maxExpenseYearNum);
  const retirementStartAge = startAge + totalAccYears;
  const sipActiveYears = Math.min(sipYears, totalAccYears);
  const growthPauseYears = totalAccYears - sipActiveYears;

  const preInfPercent = (preRetirementInflation !== undefined && preRetirementInflation !== null && preRetirementInflation !== '' && !isNaN(Number(preRetirementInflation)))
    ? Number(preRetirementInflation)
    : 5;
  const preInf = preInfPercent / 100;

  const horizonToRetirement = Math.max(0, targetRetAge - startAge);
  const expTodayVal = (annualExpensesToday !== null && annualExpensesToday !== undefined && !isNaN(Number(annualExpensesToday)) && Number(annualExpensesToday) > 0)
    ? Number(annualExpensesToday)
    : Math.round(initialExpenses / Math.pow(1 + preInf, horizonToRetirement));

  // Accumulation calculation
  const accumulationRows = [];
  let currentCorpus = initialLump;

  let currentMonthlySip = sip;

  for (let year = 1; year <= totalAccYears; year++) {
    const calendarYear = startYr + year - 1;
    const yearLabel = formatYearPeriod(startMo, year, startYr);
    const age = startAge + year - 1;
    const isSipActive = (year <= sipActiveYears);

    // Opening amount at the start of the year (before any new monthly SIP investment)
    // Year 1: Initial Lumpsum; Year 2+: Previous Year's End Amount
    const startAmount = (year === 1) ? initialLump : currentCorpus;

    // Look up future expense for this year
    let futureExpense = 0;
    let futureExpenseReason = '';
    if (isFutureExpense && futureExpenses) {
      const rawFe = (futureExpenses[calendarYear] !== undefined)
        ? futureExpenses[calendarYear]
        : futureExpenses[year];

      if (typeof rawFe === 'object' && rawFe !== null) {
        futureExpense = Math.max(0, Number(rawFe.amount) || 0);
        futureExpenseReason = rawFe.reason || '';
      } else if (rawFe !== undefined) {
        futureExpense = Math.max(0, Number(rawFe) || 0);
      }

      if (!futureExpenseReason && futureExpenseReasons) {
        futureExpenseReason = futureExpenseReasons[calendarYear] || futureExpenseReasons[year] || '';
      }
    }

    // Check if expense exceeds the opening corpus from which it should be depleted
    const hasCorpusError = Boolean(futureExpense > startAmount);
    const corpusShortfall = hasCorpusError ? (futureExpense - startAmount) : 0;
    const netStartAmount = Math.max(0, startAmount - futureExpense);

    // Apply annual step-up starting from Year 2 (only during active SIP years)
    if (isSipActive) {
      if (year > 1 && isStepUp) {
        if (stepType === 'percent') {
          currentMonthlySip = Math.round(currentMonthlySip * (1 + (stepVal / 100)));
        } else {
          currentMonthlySip = currentMonthlySip + stepVal;
        }
      }
    }

    // Amt Invested Each Year: 0 if SIP contribution period has ended
    const monthlySipInYear = isSipActive ? currentMonthlySip : 0;
    const annualSip = monthlySipInYear * 12;
    const beginningAmount = netStartAmount + annualSip;

    // Remaining opening corpus earns full annual return; active annual SIP earns ~half year return
    const gain = (netStartAmount * rAcc) + (annualSip * (rAcc / 2));

    const endAmount = beginningAmount + gain;
    currentCorpus = endAmount;

    accumulationRows.push({
      yearNumber: year,
      calendarYear,
      yearLabel,
      startMonth: startMo,
      monthlySip: monthlySipInYear,
      isSipActive,
      startAmount,
      futureExpense,
      futureExpenseReason,
      netStartAmount,
      annualSip,
      beginningAmount,
      gain,
      endAmount,
      age,
      hasCorpusError,
      corpusShortfall,
    });
  }

  const finalAccumulationCorpus = currentCorpus;
  const totalSipInvested = accumulationRows.reduce((sum, r) => sum + r.annualSip, 0);
  const totalAccFutureExpenses = accumulationRows.reduce((sum, r) => sum + r.futureExpense, 0);
  const totalInvested = totalSipInvested + initialLump;
  const hasAnyCorpusError = accumulationRows.some(r => r.hasCorpusError);
  const corpusErrorYears = accumulationRows.filter(r => r.hasCorpusError).map(r => r.calendarYear);

  // Retirement / SWP calculation
  const retirementRows = [];
  let swpCorpus = finalAccumulationCorpus;
  let currentExpense = initialExpenses;
  let exhaustionAge = null;
  let exhaustionYear = null;
  let isExhausted = false;

  for (let year = 1; year <= projYears; year++) {
    const calendarYear = startYr + totalAccYears + year - 1;
    const yearLabel = formatYearPeriod(startMo, year, startYr + totalAccYears);
    const age = retirementStartAge + year - 1;

    if (year > 1) {
      currentExpense = currentExpense * (1 + inf);
    }

    // Look up future / goal expense for this retirement year if any
    let futureExpense = 0;
    let futureExpenseReason = '';
    if (isFutureExpense && futureExpenses) {
      const rawFe = (futureExpenses[calendarYear] !== undefined)
        ? futureExpenses[calendarYear]
        : futureExpenses[year];

      if (typeof rawFe === 'object' && rawFe !== null) {
        futureExpense = Math.max(0, Number(rawFe.amount) || 0);
        futureExpenseReason = rawFe.reason || '';
      } else if (rawFe !== undefined) {
        futureExpense = Math.max(0, Number(rawFe) || 0);
      }

      if (!futureExpenseReason && futureExpenseReasons) {
        futureExpenseReason = futureExpenseReasons[calendarYear] || futureExpenseReasons[year] || '';
      }
    }

    const beginningCorpus = isExhausted ? 0 : swpCorpus;
    let yearStatus = 'active'; // 'active', 'depleted', 'exhausted'

    if (isExhausted || beginningCorpus <= 0) {
      yearStatus = 'exhausted';
      const sim = simulateYearlySwp({
        openingCorpus: 0,
        annualExpense: currentExpense,
        annualReturn: rSwp,
        futureExpense: 0,
        startMonth: startMo,
        startYear: calendarYear,
      });

      retirementRows.push({
        yearNumber: year,
        calendarYear,
        yearLabel,
        startMonth: startMo,
        age,
        beginningCorpus: 0,
        futureExpense: 0,
        futureExpenseReason: '',
        startingCorpusAfterFutureExpense: 0,
        gain: 0,
        inflationRate: inf,
        householdExpense: currentExpense,
        actualWithdrawal: 0,
        endCorpus: 0,
        isExhausted: true,
        yearStatus,
        months: sim.months,
      });
      swpCorpus = 0;
    } else {
      const sim = simulateYearlySwp({
        openingCorpus: beginningCorpus,
        annualExpense: currentExpense,
        annualReturn: rSwp,
        futureExpense,
        startMonth: startMo,
        startYear: calendarYear,
      });

      if (sim.isDepletedInYear || sim.endCorpus <= 0) {
        isExhausted = true;
        exhaustionAge = age;
        exhaustionYear = year;
        yearStatus = 'depleted';
      }

      swpCorpus = sim.endCorpus;

      retirementRows.push({
        yearNumber: year,
        calendarYear,
        yearLabel,
        startMonth: startMo,
        age,
        beginningCorpus,
        futureExpense,
        futureExpenseReason,
        startingCorpusAfterFutureExpense: sim.netOpeningCorpus,
        gain: sim.totalAnnualGain,
        inflationRate: inf,
        householdExpense: currentExpense,
        actualWithdrawal: sim.totalAnnualWithdrawal,
        endCorpus: sim.endCorpus,
        isExhausted,
        yearStatus,
        depletionMonth: sim.depletionMonth,
        months: sim.months,
      });
    }
  }

  // Sustainability summary
  const totalRetFutureExpenses = retirementRows.reduce((sum, r) => sum + (r.futureExpense || 0), 0);
  const totalFutureExpenses = totalAccFutureExpenses + totalRetFutureExpenses;
  let sustainabilityText = '';
  let sustainabilityYears = projYears;
  if (exhaustionYear) {
    sustainabilityYears = exhaustionYear;
    sustainabilityText = `Corpus sustains for approximately ${exhaustionYear} years (exhausted at age ${exhaustionAge}).`;
  } else {
    sustainabilityText = `Corpus remains positive throughout the entire ${projYears}-year projection period.`;
  }

  const initialWithdrawalRate = finalAccumulationCorpus > 0
    ? (initialExpenses / finalAccumulationCorpus) * 100
    : 0;

  const curMoExpVal = (currentMonthlyExpense !== null && currentMonthlyExpense !== undefined && !isNaN(Number(currentMonthlyExpense)) && Number(currentMonthlyExpense) > 0)
    ? Number(currentMonthlyExpense)
    : Math.round(expTodayVal / 12);
  const lumpsumFv = Math.round(initialLump * Math.pow(1 + rAcc, totalAccYears));
  const reqCorpusVal = (requiredRetirementCorpus !== null && requiredRetirementCorpus !== undefined && !isNaN(Number(requiredRetirementCorpus)))
    ? Number(requiredRetirementCorpus)
    : null;
  const reqSipVal = (requiredMonthlySip !== null && requiredMonthlySip !== undefined && !isNaN(Number(requiredMonthlySip)))
    ? Number(requiredMonthlySip)
    : null;

  return {
    inputs: {
      monthlySip: sip,
      sipPeriodYears: sipYears,
      retirementAge: targetRetAge,
      lumpsum: initialLump,
      expectedReturn: rAccPercent,
      swpReturn: rSwpPercent,
      inflation: infPercent,
      preRetirementInflation: preInfPercent,
      annualExpenses: initialExpenses,
      annualExpensesToday: expTodayVal,
      currentAge: startAge,
      projectionYears: projYears,
      retirementSustainabilityYears: projYears,
      startYear: startYr,
      startMonth: startMo,
      stepUpEnabled: isStepUp,
      stepUpType: stepType,
      stepUpValue: stepVal,
      futureExpensesEnabled: isFutureExpense,
      futureExpenses: isFutureExpense ? futureExpenses : {},
      futureExpenseStartYear,
      futureExpenseEndYear,
      planningMode,
      currentMonthlyExpense: curMoExpVal,
      requiredRetirementCorpus: reqCorpusVal,
      requiredMonthlySip: reqSipVal,
    },
    summary: {
      startYear: startYr,
      startMonth: startMo,
      startYearPeriod: formatPeriodSpan(startMo, startYr, totalAccYears),
      sipActiveYears,
      totalAccYears,
      growthPauseYears,
      retirementStartAge,
      retirementAge: targetRetAge,
      stepUpEnabled: isStepUp,
      stepUpType: stepType,
      stepUpValue: stepVal,
      futureExpensesEnabled: isFutureExpense,
      totalFutureExpenses,
      hasAnyCorpusError,
      corpusErrorYears,
      totalSipInvested,
      initialLumpsum: initialLump,
      totalInvested,
      finalAccumulationCorpus,
      annualExpensesToday: expTodayVal,
      currentMonthlyExpense: curMoExpVal,
      initialAnnualExpense: initialExpenses,
      initialMonthlyExpense: initialExpenses / 12,
      expectedReturn: rAccPercent,
      swpReturn: rSwpPercent,
      preRetirementInflation: preInfPercent,
      inflationRate: infPercent,
      sustainabilityYears,
      retirementSustainabilityYears: projYears,
      exhaustionAge,
      exhaustionYear,
      isExhaustedEver: isExhausted,
      sustainabilityText,
      initialWithdrawalRate,
      planningMode,
      requiredRetirementCorpus: reqCorpusVal,
      requiredMonthlySip: reqSipVal,
      lumpsumFutureValue: lumpsumFv,
      isGoalMet: reqCorpusVal ? (finalAccumulationCorpus >= reqCorpusVal) : true,
      surplusOrShortfall: reqCorpusVal ? Math.round(finalAccumulationCorpus - reqCorpusVal) : 0,
    },
    accumulationRows,
    retirementRows,
  };
}

/**
 * Reverse engineers the required monthly SIP and accumulated portfolio to reach a retirement goal.
 *
 * @param {Object} params
 * @param {number} params.targetCorpus - Total desired corpus at retirement (e.g. 10000000 for 1 Cr)
 * @param {number} params.currentAge - Current client age (e.g. 43)
 * @param {number} params.retirementAge - Planned retirement age (e.g. 60 or 63)
 * @param {number} params.existingMonthlySip - Ongoing existing SIP per month (e.g. 10000)
 * @param {number} params.existingSipYears - How many years the existing SIP has already been running (e.g. 3)
 * @param {number} params.expectedReturn - Expected annual compounding rate (% p.a., e.g. 12)
 * @param {number} params.existingLumpsum - Any other current lump sum savings (default 0)
 * @returns {Object} Reverse-engineered figures
 */
export function reverseEngineerRetirementGoal({
  targetCorpus = 10000000,
  currentAge = 43,
  retirementAge = 60,
  existingMonthlySip = 0,
  existingSipYears = 0,
  expectedReturn = 12,
  existingLumpsum = 0,
}) {
  const target = Math.max(0, Number(targetCorpus) || 0);
  const curAge = Math.max(1, Math.round(Number(currentAge) || 43));
  const retAge = Math.max(curAge + 1, Math.round(Number(retirementAge) || (curAge + 15)));
  const horizonYears = Math.max(1, retAge - curAge);

  const existSip = Math.max(0, Number(existingMonthlySip) || 0);
  const existYears = Math.max(0, Number(existingSipYears) || 0);
  const rAccPercent = (expectedReturn !== undefined && expectedReturn !== null && expectedReturn !== '' && !isNaN(Number(expectedReturn)))
    ? Number(expectedReturn)
    : 12;
  const r = rAccPercent / 100;
  const otherLump = Math.max(0, Number(existingLumpsum) || 0);

  // 1. Calculate accumulated value of past ongoing SIP to date:
  // In our accumulation engine:
  // Yearly compounding with mid-year average SIP contribution:
  // Year 1: 12 * S * (1 + r/2)
  // Cumulative: (12 * S) * (( (1 + r)^t - 1 ) / r) * (1 + r / 2)
  let pastSipAccumulated = 0;
  if (existSip > 0 && existYears > 0) {
    if (r > 0) {
      const growthPast = Math.pow(1 + r, existYears);
      pastSipAccumulated = (existSip * 12) * ((growthPast - 1) / r) * (1 + r / 2);
    } else {
      pastSipAccumulated = existSip * 12 * existYears;
    }
  }

  const pastPrincipal = existSip * 12 * existYears;
  const pastGain = Math.max(0, pastSipAccumulated - pastPrincipal);

  // Total current portfolio today (past SIP accumulated + other lumpsum)
  const currentTotalLumpsum = pastSipAccumulated + otherLump;

  // 2. Future growth of this current portfolio till retirement (horizonYears):
  const horizonGrowth = Math.pow(1 + r, horizonYears);
  const futureLumpsumCorpus = currentTotalLumpsum * horizonGrowth;

  // 3. Remaining corpus needed at retirement from future SIP contributions:
  const remainingCorpusNeeded = Math.max(0, target - futureLumpsumCorpus);
  const isGoalAlreadyExceeded = futureLumpsumCorpus >= target;
  const surplusAtRetirement = isGoalAlreadyExceeded ? (futureLumpsumCorpus - target) : 0;

  // 4. Calculate required monthly SIP to cover the remaining corpus:
  let fvFactor = 0;
  if (r > 0) {
    fvFactor = 12 * ((horizonGrowth - 1) / r) * (1 + r / 2);
  } else {
    fvFactor = 12 * horizonYears;
  }

  const requiredMonthlySip = (remainingCorpusNeeded > 0 && fvFactor > 0)
    ? (remainingCorpusNeeded / fvFactor)
    : 0;

  // Additional SIP needed on top of existing ongoing SIP:
  const additionalMonthlySip = Math.max(0, requiredMonthlySip - existSip);
  const existingSipSurplus = (!isGoalAlreadyExceeded && requiredMonthlySip < existSip)
    ? (existSip - requiredMonthlySip)
    : 0;

  return {
    targetCorpus: target,
    currentAge: curAge,
    retirementAge: retAge,
    horizonYears,
    existingMonthlySip: existSip,
    existingSipYears: existYears,
    expectedReturn: rAccPercent,
    pastSipAccumulated: Math.round(pastSipAccumulated),
    pastPrincipal: Math.round(pastPrincipal),
    pastGain: Math.round(pastGain),
    currentTotalLumpsum: Math.round(currentTotalLumpsum),
    futureLumpsumCorpus: Math.round(futureLumpsumCorpus),
    remainingCorpusNeeded: Math.round(remainingCorpusNeeded),
    requiredMonthlySip: Math.round(requiredMonthlySip),
    additionalMonthlySip: Math.round(additionalMonthlySip),
    existingSipSurplus: Math.round(existingSipSurplus),
    isGoalAlreadyExceeded,
    surplusAtRetirement: Math.round(surplusAtRetirement),
    fvFactor,
  };
}

/**
 * Calculates the exact retirement corpus required at retirement age
 * such that monthly SWP withdrawals sustain the household for the entire
 * user-defined retirement sustainability period under true month-by-month SWP simulation.
 *
 * @param {Object} params
 * @param {number} params.annualExpensesAtRetirement - Starting annual household expense in Year 1 of retirement
 * @param {number} params.retirementInflation - Post-retirement annual expense escalation rate (% p.a., e.g. 6)
 * @param {number} params.swpReturn - Post-retirement portfolio return (% p.a., e.g. 9)
 * @param {number} params.retirementSustainabilityYears - User-defined retirement period (years, e.g. 20, 25, 30)
 * @param {Object} params.futureExpenses - Map of additional goal expenses during retirement { calendarYear: amount }
 * @param {number} params.startYear - Plan start year (e.g. 2026)
 * @param {number} params.totalAccYears - Number of years of accumulation until retirement
 * @returns {number} Exact required retirement corpus (rounded to integer INR)
 */
export function calculateRequiredRetirementCorpus({
  annualExpensesAtRetirement = 0,
  monthlyExpenseAtRetirement = 0,
  retirementInflation = 6,
  swpReturn = 9,
  retirementSustainabilityYears = 25,
  sustainabilityYears = null,
  futureExpenses = {},
  startYear = 2026,
  startMonth = 11,
  totalAccYears = 20,
}) {
  const years = Math.max(1, Math.round(Number(sustainabilityYears !== null ? sustainabilityYears : retirementSustainabilityYears) || 25));
  const rSwp = (swpReturn !== undefined && swpReturn !== null && !isNaN(Number(swpReturn)))
    ? Number(swpReturn) / 100
    : 0.09;
  const inf = (retirementInflation !== undefined && retirementInflation !== null && !isNaN(Number(retirementInflation)))
    ? Number(retirementInflation) / 100
    : 0.06;
  let initialExpense = Math.max(0, Number(annualExpensesAtRetirement) || 0);
  if (initialExpense <= 0 && monthlyExpenseAtRetirement) {
    initialExpense = Math.max(0, Number(monthlyExpenseAtRetirement) * 12);
  }
  const monthlyReturn = rSwp / 12;

  let corpus = 0; // Target end corpus after 'years' is 0

  for (let y = years; y >= 1; y--) {
    const calendarYear = startYear + totalAccYears + y - 1;
    let futureExpense = 0;
    if (futureExpenses) {
      if (futureExpenses[calendarYear] !== undefined) {
        futureExpense = Math.max(0, Number(futureExpenses[calendarYear]) || 0);
      } else if (futureExpenses[y] !== undefined) {
        futureExpense = Math.max(0, Number(futureExpenses[y]) || 0);
      }
    }

    const yearExpense = initialExpense * Math.pow(1 + inf, y - 1);
    const monthlyWithdrawal = yearExpense / 12;

    for (let m = 12; m >= 1; m--) {
      corpus = monthlyWithdrawal + (corpus / (1 + monthlyReturn));
    }
    corpus += futureExpense;
  }

  return Math.round(corpus);
}

/**
 * Calculates the exact required monthly SIP to achieve a target retirement corpus,
 * factoring in initial lumpsum, expected return, step-up SIP (% or ₹), and any future expenses.
 * Reuses the existing accumulation calculation engine without duplicating formulas.
 *
 * @param {Object} params
 * @param {number} params.targetCorpus - Required retirement corpus
 * @param {number} params.currentAge - Current client age
 * @param {number} params.retirementAge - Planned retirement age
 * @param {number} params.lumpsum - Available lumpsum today (flexible, default 0)
 * @param {number} params.expectedReturn - Accumulation expected return (% p.a., default 12)
 * @param {boolean} params.stepUpEnabled - Whether Step-Up SIP is enabled
 * @param {string} params.stepUpType - 'percent' or 'amount'
 * @param {number} params.stepUpValue - Step-up rate or rupee amount
 * @param {boolean} params.futureExpensesEnabled - Whether future expenses are enabled
 * @param {Object} params.futureExpenses - Map of { year: amount }
 * @param {number} params.startYear - Plan start year
 * @returns {number} Required initial monthly SIP (rounded to integer INR)
 */
export function calculateRequiredMonthlySip({
  targetCorpus = 0,
  currentAge = 40,
  retirementAge = 60,
  sipPeriodYears = null,
  lumpsum = 0,
  expectedReturn = 12,
  stepUpEnabled = false,
  stepUpType = 'percent',
  stepUpValue = 0,
  futureExpensesEnabled = false,
  futureExpenses = {},
  startYear = 2026,
  startMonth = 11,
}) {
  const target = Math.max(0, Number(targetCorpus) || 0);
  if (target <= 0) return 0;

  const curAge = Math.max(1, Math.round(Number(currentAge) || 40));
  const retAge = Math.max(curAge + 1, Math.round(Number(retirementAge) || (curAge + 20)));
  const horizon = retAge - curAge;
  const sipYears = (sipPeriodYears !== null && sipPeriodYears !== undefined && !isNaN(Number(sipPeriodYears)) && Number(sipPeriodYears) > 0)
    ? Math.min(horizon, Math.round(Number(sipPeriodYears)))
    : horizon;

  // Check if lumpsum alone achieves or exceeds target
  const planZero = calculateFinancialPlan({
    monthlySip: 0,
    sipPeriodYears: sipYears,
    lumpsum,
    expectedReturn,
    currentAge: curAge,
    retirementAge: retAge,
    stepUpEnabled,
    stepUpType,
    stepUpValue,
    futureExpensesEnabled,
    futureExpenses,
    startYear,
    startMonth,
    projectionYears: 1,
  });

  if (planZero.summary.finalAccumulationCorpus >= target) {
    return 0;
  }

  // Rapid bisection using the existing accumulation engine
  let low = 0;
  let high = Math.max(1000000, target / 12);

  while (true) {
    const testPlan = calculateFinancialPlan({
      monthlySip: high,
      sipPeriodYears: sipYears,
      lumpsum,
      expectedReturn,
      currentAge: curAge,
      retirementAge: retAge,
      stepUpEnabled,
      stepUpType,
      stepUpValue,
      futureExpensesEnabled,
      futureExpenses,
      startYear,
      startMonth,
      projectionYears: 1,
    });
    if (testPlan.summary.finalAccumulationCorpus >= target) break;
    high *= 2;
  }

  for (let iter = 0; iter < 35; iter++) {
    const mid = (low + high) / 2;
    const plan = calculateFinancialPlan({
      monthlySip: mid,
      sipPeriodYears: sipYears,
      lumpsum,
      expectedReturn,
      currentAge: curAge,
      retirementAge: retAge,
      stepUpEnabled,
      stepUpType,
      stepUpValue,
      futureExpensesEnabled,
      futureExpenses,
      startYear,
      startMonth,
      projectionYears: 1,
    });

    if (plan.summary.finalAccumulationCorpus < target) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return Math.ceil(high);
}

/**
 * Calculates the inflation-aware 3-year (36-month) liquidity reserve
 * starting at a given global SWP month index (0-based).
 * Accounts for post-SWP annual inflation across SWP year boundaries.
 *
 * @param {Object} params
 * @param {number} params.swpStartAnnualExpense - Year 1 SWP annual household expense (inflated before SWP begins)
 * @param {number} params.postSwpInflation - Post-SWP annual inflation rate as decimal (e.g. 0.06)
 * @param {number} params.globalMonthIndex - 0-based month index from start of SWP
 * @returns {number} Exact 36-month projected household expense sum
 */
export function calculateThreeYearReserve({
  swpStartAnnualExpense = 0,
  postSwpInflation = 0.06,
  globalMonthIndex = 0,
}) {
  const baseAnnual = Math.max(0, Number(swpStartAnnualExpense) || 0);
  const inf = Number(postSwpInflation) || 0;
  const startMonthIdx = Math.max(0, Math.floor(Number(globalMonthIndex) || 0));

  let reserve36m = 0;
  for (let j = 0; j < 36; j++) {
    const swpYearOffset = Math.floor((startMonthIdx + j) / 12);
    const monthExp = (baseAnnual * Math.pow(1 + inf, swpYearOffset)) / 12;
    reserve36m += monthExp;
  }
  return reserve36m;
}

/**
 * Simulates one SWP year (12 months) for the Three-Fund SWP bucket system
 * following the strict hierarchy: EQUITY -> BALANCED ADVANTAGE -> LIQUID -> CLIENT.
 *
 * Preserves the exact monthly compounding timing of simulateYearlySwp:
 * 1. Check Liquid against current month's required outflow (household + any additional expense).
 * 2. Threshold replenishment: ONLY if Liquid < current month's required outflow,
 *    replenish Liquid back up to the 36-month inflation-aware reserve (+ additional expense if any)
 *    via BAF -> Liquid, and if BAF is insufficient, Equity -> BAF -> Liquid.
 * 3. Deduct household withdrawal and any additional expense EXCLUSIVELY from Liquid.
 * 4. Apply each fund's independent monthly return (annualReturn / 12) to its remaining balance.
 *    Funds transferred out earn zero return in the source fund for that month;
 *    funds received earn return in the destination fund per the existing monthly convention.
 */
export function simulateThreeFundYearlySwp({
  openingEquity = 0,
  openingBaf = 0,
  openingLiquid = 0,
  swpStartAnnualExpense = 0,
  swpYearNumber = 1,
  postSwpInflation = 0.06,
  equityReturn = 0.12,
  bafReturn = 0.10,
  liquidReturn = 0.05,
  futureExpense = 0,
  bafRefillTarget = 0,
  startMonth = 1,
  startYear = 2046,
}) {
  const rEqMonthly = (Number(equityReturn) || 0) / 12;
  const rBafMonthly = (Number(bafReturn) || 0) / 12;
  const rLiqMonthly = (Number(liquidReturn) || 0) / 12;
  const inf = Number(postSwpInflation) || 0;
  const annualExpense = Math.max(0, Number(swpStartAnnualExpense) || 0) * Math.pow(1 + inf, Math.max(0, swpYearNumber - 1));
  const targetMonthlyWithdrawal = annualExpense / 12;
  const addlYearExpense = Math.max(0, Number(futureExpense) || 0);
  const refillTarget = Math.max(0, Number(bafRefillTarget) || 0);

  let eq = Math.max(0, Number(openingEquity) || 0);
  let baf = Math.max(0, Number(openingBaf) || 0);
  let liq = Math.max(0, Number(openingLiquid) || 0);

  const months = [];
  let totalAnnualGain = 0;
  let totalEquityGain = 0;
  let totalBafGain = 0;
  let totalLiquidGain = 0;
  let totalAnnualWithdrawal = 0;
  let totalHouseholdWithdrawal = 0;
  let totalAdditionalPaid = 0;
  let totalEqToBaf = 0;
  let totalBafToLiq = 0;
  let totalBafRefilledFromEq = 0;
  let replenishmentCount = 0;
  let isDepletedInYear = false;
  let depletionMonth = null;

  const startMo = Math.max(1, Math.min(12, Number(startMonth) || 1));
  const startYr = Number(startYear) || 2046;

  for (let m = 1; m <= 12; m++) {
    const globalMonthIndex = ((Math.max(1, swpYearNumber) - 1) * 12) + (m - 1);
    const eqOpen = eq;
    const bafOpen = baf;
    const liqOpen = liq;
    const totalOpen = eqOpen + bafOpen + liqOpen;

    const addlExp = (m === 1) ? addlYearExpense : 0;
    const totalClientNeed = targetMonthlyWithdrawal + addlExp;
    const reserve36m = calculateThreeYearReserve({
      swpStartAnnualExpense,
      postSwpInflation: inf,
      globalMonthIndex,
    });

    let transferEqToBaf = 0;
    let transferBafToLiq = 0;
    let bafRefilledFromEq = 0;
    let replenishmentTriggered = false;

    // Threshold-only check: replenish Liquid ONLY when Liquid falls below current month's required outflow
    if (liq < totalClientNeed && (baf > 0 || eq > 0)) {
      replenishmentTriggered = true;
      replenishmentCount += 1;
      const targetLiquidBalance = reserve36m + addlExp;
      const shortfall = Math.max(0, targetLiquidBalance - liq);

      // Step 1 & 2: Check Balanced Advantage and transfer available money to Liquid
      const bafDirect = Math.min(baf, shortfall);
      baf -= bafDirect;
      liq += bafDirect;
      transferBafToLiq += bafDirect;
      const remainingNeeded = shortfall - bafDirect;

      // Step 3 & 4: If Balanced Advantage is insufficient, transfer Equity -> Balanced Advantage -> Liquid
      if (remainingNeeded > 0 && eq > 0) {
        const eqOut = Math.min(eq, remainingNeeded);
        eq -= eqOut;
        baf += eqOut;
        transferEqToBaf += eqOut;

        const bafOut2 = Math.min(baf, remainingNeeded);
        baf -= bafOut2;
        liq += bafOut2;
        transferBafToLiq += bafOut2;
      }

      // Step 4b: If BAF becomes zero after transferring funds into Liquid,
      // refill BAF from Equity up to BAF's initial share of the original corpus (e.g. 20%)
      if (baf <= 1e-6 && eq > 0 && refillTarget > 0) {
        bafRefilledFromEq = Math.min(eq, refillTarget);
        eq -= bafRefilledFromEq;
        baf += bafRefilledFromEq;
        transferEqToBaf += bafRefilledFromEq;
      }
    }

    // Step 5: Deduct additional expense & monthly household withdrawal exclusively from Liquid
    let actualAddlPaid = 0;
    let actualHhPaid = 0;
    let liqRemaining = 0;

    if (liq >= totalClientNeed) {
      actualAddlPaid = addlExp;
      actualHhPaid = targetMonthlyWithdrawal;
      liqRemaining = liq - totalClientNeed;
    } else {
      isDepletedInYear = true;
      if (depletionMonth === null) depletionMonth = m;
      actualAddlPaid = Math.min(liq, addlExp);
      const liqAfterAddl = liq - actualAddlPaid;
      actualHhPaid = Math.min(liqAfterAddl, targetMonthlyWithdrawal);
      liqRemaining = 0;
    }

    const actualTotalWithdrawal = actualAddlPaid + actualHhPaid;

    // Step 6: Calculate independent monthly returns on remaining balances after transfers & withdrawals
    const eqGain = eq > 0 ? eq * rEqMonthly : 0;
    const bafGain = baf > 0 ? baf * rBafMonthly : 0;
    const liqGain = liqRemaining > 0 ? liqRemaining * rLiqMonthly : 0;
    const monthGain = eqGain + bafGain + liqGain;

    const eqClose = eq + eqGain;
    const bafClose = baf + bafGain;
    const liqClose = liqRemaining + liqGain;
    const totalClose = eqClose + bafClose + liqClose;

    eq = eqClose;
    baf = bafClose;
    liq = liqClose;

    totalEquityGain += eqGain;
    totalBafGain += bafGain;
    totalLiquidGain += liqGain;
    totalAnnualGain += monthGain;
    totalHouseholdWithdrawal += actualHhPaid;
    totalAdditionalPaid += actualAddlPaid;
    totalAnnualWithdrawal += actualTotalWithdrawal;
    totalEqToBaf += transferEqToBaf;
    totalBafToLiq += transferBafToLiq;
    totalBafRefilledFromEq += bafRefilledFromEq;

    const monthOffset = (startMo - 1) + (m - 1);
    const calYear = startYr + Math.floor(monthOffset / 12);
    const calMonth = (monthOffset % 12) + 1;
    const monthName = MONTH_NAMES_SHORT[calMonth - 1];
    const monthFullName = MONTH_NAMES_FULL[calMonth - 1];
    const monthLabel = `${monthName} ${calYear}`;

    months.push({
      month: m,
      monthName,
      monthFullName,
      monthLabel,
      calendarYear: calYear,
      calendarMonth: calMonth,
      openingCorpus: totalOpen,
      equityOpen: eqOpen,
      bafOpen,
      liquidOpen: liqOpen,
      reserve36m,
      replenishmentTriggered,
      transferEqToBaf,
      transferBafToLiq,
      bafRefilledFromEq,
      householdWithdrawal: actualHhPaid,
      additionalExpensePaid: actualAddlPaid,
      monthlyWithdrawal: actualTotalWithdrawal,
      remainingAfterWithdrawal: eq + baf + liqRemaining,
      equityGain: eqGain,
      bafGain,
      liquidGain: liqGain,
      monthlyGain: monthGain,
      equityClose: eqClose,
      bafClose,
      liquidClose: liqClose,
      closingCorpus: totalClose,
    });
  }

  return {
    openingCorpus: openingEquity + openingBaf + openingLiquid,
    openingEquity,
    openingBaf,
    openingLiquid,
    futureExpense: addlYearExpense,
    netOpeningCorpus: Math.max(0, (openingEquity + openingBaf + openingLiquid) - addlYearExpense),
    annualHouseholdExpense: annualExpense,
    months,
    totalAnnualGain,
    totalEquityGain,
    totalBafGain,
    totalLiquidGain,
    totalHouseholdWithdrawal,
    totalAdditionalPaid,
    totalAnnualWithdrawal,
    totalEqToBaf,
    totalBafToLiq,
    totalBafRefilledFromEq,
    replenishmentCount,
    endEquity: eq,
    endBaf: baf,
    endLiquid: liq,
    endCorpus: eq + baf + liq,
    isDepletedInYear,
    depletionMonth,
  };
}

/**
 * Runs the existing SIP accumulation calculation unchanged and feeds its retirement corpus
 * into the Three-Fund SWP bucket engine (SIP-Based Planning ONLY).
 *
 * Goal-Based Planning does NOT use this function and remains 100% untouched.
 */
export function calculateSipThreeFundPlan(inputs = {}) {
  const curAge = Math.max(1, Math.round(Number(inputs.currentAge) || 40));
  const rawRetAge = (inputs.retirementAge !== undefined && inputs.retirementAge !== null && inputs.retirementAge !== '' && !isNaN(Number(inputs.retirementAge)))
    ? Math.max(curAge, Math.round(Number(inputs.retirementAge)))
    : curAge + Math.max(0, Math.round(Number(inputs.sipPeriodYears) || 0));
  const rawSipYears = (inputs.sipPeriodYears !== undefined && inputs.sipPeriodYears !== null && inputs.sipPeriodYears !== '' && !isNaN(Number(inputs.sipPeriodYears)))
    ? Math.max(0, Math.round(Number(inputs.sipPeriodYears)))
    : 20;
  const horizon = Math.max(0, rawRetAge - curAge);
  const rawMonthlySip = Math.max(0, Number(inputs.monthlySip) || 0);
  const isImmediateDirectSwp = (horizon === 0 && rawSipYears === 0);

  let basePlan;
  if (isImmediateDirectSwp) {
    // Immediate Direct SWP from Lumpsum (0 years of SIP accumulation)
    const startYr = (inputs.startYear !== undefined && inputs.startYear !== null && inputs.startYear !== '' && !isNaN(Number(inputs.startYear)))
      ? Math.max(1900, Math.min(2100, Math.round(Number(inputs.startYear))))
      : new Date().getFullYear();
    const startMo = (inputs.startMonth !== undefined && inputs.startMonth !== null && inputs.startMonth !== '' && !isNaN(Number(inputs.startMonth)))
      ? Math.max(1, Math.min(12, Math.round(Number(inputs.startMonth))))
      : 11;
    const initialLump = Math.max(0, Number(inputs.lumpsum) || 0);
    const rAccPercent = (inputs.expectedReturn !== undefined && inputs.expectedReturn !== null && inputs.expectedReturn !== '' && !isNaN(Number(inputs.expectedReturn)))
      ? Number(inputs.expectedReturn)
      : 12;
    const infPercent = (inputs.inflation !== undefined && inputs.inflation !== null && inputs.inflation !== '' && !isNaN(Number(inputs.inflation)))
      ? Number(inputs.inflation)
      : 6;
    const preInfPercent = (inputs.preRetirementInflation !== undefined && inputs.preRetirementInflation !== null && inputs.preRetirementInflation !== '' && !isNaN(Number(inputs.preRetirementInflation)))
      ? Number(inputs.preRetirementInflation)
      : 8;
    const projYears = Math.max(1, Math.min(100, Math.round(Number(inputs.retirementSustainabilityYears !== null && inputs.retirementSustainabilityYears !== undefined && inputs.retirementSustainabilityYears !== '' ? inputs.retirementSustainabilityYears : inputs.projectionYears) || 20)));
    const curMoExp = Math.max(0, Number(inputs.currentMonthlyExpense) || 50000);
    const initialExpenses = Math.max(0, Number(inputs.annualExpenses) || (curMoExp * 12));

    basePlan = {
      inputs: {
        monthlySip: 0,
        sipPeriodYears: 0,
        retirementAge: curAge,
        lumpsum: initialLump,
        expectedReturn: rAccPercent,
        swpReturn: Number(inputs.swpReturn) || 9,
        inflation: infPercent,
        preRetirementInflation: preInfPercent,
        annualExpenses: initialExpenses,
        annualExpensesToday: curMoExp * 12,
        currentAge: curAge,
        projectionYears: projYears,
        retirementSustainabilityYears: projYears,
        startYear: startYr,
        startMonth: startMo,
        stepUpEnabled: false,
        stepUpType: 'percent',
        stepUpValue: 0,
        futureExpensesEnabled: Boolean(inputs.futureExpensesEnabled),
        futureExpenses: inputs.futureExpensesEnabled ? (inputs.futureExpenses || {}) : {},
        futureExpenseStartYear: inputs.futureExpenseStartYear,
        futureExpenseEndYear: inputs.futureExpenseEndYear,
        planningMode: 'sip',
        currentMonthlyExpense: curMoExp,
        requiredRetirementCorpus: null,
        requiredMonthlySip: null,
      },
      summary: {
        startYear: startYr,
        startMonth: startMo,
        startYearPeriod: `${MONTH_NAMES_SHORT[startMo - 1]} ${startYr}`,
        sipActiveYears: 0,
        totalAccYears: 0,
        growthPauseYears: 0,
        retirementStartAge: curAge,
        retirementAge: curAge,
        stepUpEnabled: false,
        stepUpType: 'percent',
        stepUpValue: 0,
        futureExpensesEnabled: Boolean(inputs.futureExpensesEnabled),
        totalFutureExpenses: 0,
        hasAnyCorpusError: false,
        corpusErrorYears: [],
        totalSipInvested: 0,
        initialLumpsum: initialLump,
        totalInvested: initialLump,
        finalAccumulationCorpus: initialLump,
        annualExpensesToday: curMoExp * 12,
        currentMonthlyExpense: curMoExp,
        initialAnnualExpense: initialExpenses,
        initialMonthlyExpense: initialExpenses / 12,
        expectedReturn: rAccPercent,
        swpReturn: Number(inputs.swpReturn) || 9,
        preRetirementInflation: preInfPercent,
        inflationRate: infPercent,
        sustainabilityYears: projYears,
        retirementSustainabilityYears: projYears,
        exhaustionAge: null,
        exhaustionYear: null,
        isExhaustedEver: false,
        sustainabilityText: '',
        initialWithdrawalRate: 0,
        planningMode: 'sip',
        requiredRetirementCorpus: null,
        requiredMonthlySip: null,
        lumpsumFutureValue: initialLump,
        isGoalMet: true,
        surplusOrShortfall: 0,
      },
      accumulationRows: [],
      retirementRows: [],
    };
  } else if (rawSipYears === 0 || rawMonthlySip === 0) {
    // 0 SIP, but horizon > 0 (Pure Lumpsum compounding without SIP contributions)
    basePlan = calculateFinancialPlan({
      ...inputs,
      monthlySip: 0,
      sipPeriodYears: horizon,
      planningMode: 'sip',
    });
    basePlan.inputs.sipPeriodYears = 0;
    basePlan.summary.sipActiveYears = 0;
    basePlan.summary.growthPauseYears = basePlan.summary.totalAccYears;
    basePlan.accumulationRows = basePlan.accumulationRows.map((row) => ({
      ...row,
      monthlySip: 0,
      annualSip: 0,
      isSipActive: false,
    }));
  } else {
    // 1. Run the existing approved accumulation engine untouched
    basePlan = calculateFinancialPlan({
      ...inputs,
      planningMode: 'sip',
    });
  }

  const startYr = basePlan.inputs.startYear;
  const startMo = basePlan.inputs.startMonth;
  const totalAccYears = basePlan.summary.totalAccYears;
  const rAcc = basePlan.inputs.expectedReturn / 100;
  const inf = basePlan.inputs.inflation / 100;
  const preInf = basePlan.inputs.preRetirementInflation / 100;
  const projYears = basePlan.inputs.retirementSustainabilityYears;

  const accEndYear = startYr + totalAccYears;
  const accEndMonth = startMo;

  // Withdrawal Start Date (separate from SIP end)
  const rawSwpMo = (inputs.swpStartMonth !== undefined && inputs.swpStartMonth !== null && !isNaN(Number(inputs.swpStartMonth)))
    ? Math.max(1, Math.min(12, Math.round(Number(inputs.swpStartMonth))))
    : accEndMonth;
  const rawSwpYr = (inputs.swpStartYear !== undefined && inputs.swpStartYear !== null && !isNaN(Number(inputs.swpStartYear)))
    ? Math.round(Number(inputs.swpStartYear))
    : accEndYear;

  const rawGapMonths = ((rawSwpYr - accEndYear) * 12) + (rawSwpMo - accEndMonth);
  const hasSwpDateBeforeAccEnd = rawGapMonths < 0;
  const defermentGapMonths = Math.max(0, rawGapMonths);

  const swpStartMonth = hasSwpDateBeforeAccEnd ? accEndMonth : rawSwpMo;
  const swpStartYear = hasSwpDateBeforeAccEnd ? accEndYear : rawSwpYr;
  const monthsFromPlanStartToSwp = (totalAccYears * 12) + defermentGapMonths;
  const yearsBeforeSwp = monthsFromPlanStartToSwp / 12;

  // Compound corpus during any deferment gap months between accumulation end and SWP start date
  const baseFinalCorpus = basePlan.summary.finalAccumulationCorpus;
  const corpusAtSwpStart = defermentGapMonths > 0
    ? baseFinalCorpus * Math.pow(1 + (rAcc / 12), defermentGapMonths)
    : baseFinalCorpus;

  // Pre-SWP Inflated Household Expense at SWP Start Date
  const curMoExp = Math.max(0, Number(inputs.currentMonthlyExpense) || basePlan.inputs.currentMonthlyExpense || 0);
  const derivedSwpStartMonthlyExp = Math.round(curMoExp * Math.pow(1 + preInf, yearsBeforeSwp));
  const swpStartAnnualExpense = (inputs.useManualAnnualExpense && inputs.annualExpenses >= 0)
    ? Number(inputs.annualExpenses)
    : (derivedSwpStartMonthlyExp * 12);

  // User-defined 3-fund percentages & return rates (Defaults: Eq 60%@12%, BAF 20%@10%, Liq 20%@5%)
  const eqAllocRaw = (inputs.equityAllocation !== undefined && inputs.equityAllocation !== null && inputs.equityAllocation !== '' && !isNaN(Number(inputs.equityAllocation)))
    ? Math.max(0, Number(inputs.equityAllocation))
    : 60;
  const bafAllocRaw = (inputs.bafAllocation !== undefined && inputs.bafAllocation !== null && inputs.bafAllocation !== '' && !isNaN(Number(inputs.bafAllocation)))
    ? Math.max(0, Number(inputs.bafAllocation))
    : 20;
  const liqAllocRaw = (inputs.liquidAllocation !== undefined && inputs.liquidAllocation !== null && inputs.liquidAllocation !== '' && !isNaN(Number(inputs.liquidAllocation)))
    ? Math.max(0, Number(inputs.liquidAllocation))
    : 20;

  const allocTotalRaw = eqAllocRaw + bafAllocRaw + liqAllocRaw;
  const isAllocationValid = Math.abs(allocTotalRaw - 100) < 0.01;
  const allocNormDivisor = allocTotalRaw > 0 ? allocTotalRaw : 100;

  const eqWeight = allocTotalRaw > 0 ? (eqAllocRaw / allocNormDivisor) : 0.6;
  const bafWeight = allocTotalRaw > 0 ? (bafAllocRaw / allocNormDivisor) : 0.2;
  const liqWeight = allocTotalRaw > 0 ? (liqAllocRaw / allocNormDivisor) : 0.2;

  const eqReturnPct = (inputs.equityReturn !== undefined && inputs.equityReturn !== null && inputs.equityReturn !== '' && !isNaN(Number(inputs.equityReturn)))
    ? Number(inputs.equityReturn)
    : 12;
  const bafReturnPct = (inputs.bafReturn !== undefined && inputs.bafReturn !== null && inputs.bafReturn !== '' && !isNaN(Number(inputs.bafReturn)))
    ? Number(inputs.bafReturn)
    : 10;
  const liqReturnPct = (inputs.liquidReturn !== undefined && inputs.liquidReturn !== null && inputs.liquidReturn !== '' && !isNaN(Number(inputs.liquidReturn)))
    ? Number(inputs.liquidReturn)
    : 5;

  const weightedSwpReturnPct = (eqWeight * eqReturnPct) + (bafWeight * bafReturnPct) + (liqWeight * liqReturnPct);

  // Allocate corpus at SWP Start Date into Equity, Balanced Advantage, and Liquid
  let curEq = corpusAtSwpStart * eqWeight;
  let curBaf = corpusAtSwpStart * bafWeight;
  let curLiq = corpusAtSwpStart * liqWeight;

  const initialEquityCorpus = curEq;
  const initialBafCorpus = curBaf;
  const initialLiquidCorpus = curLiq;

  const initialReserve36m = calculateThreeYearReserve({
    swpStartAnnualExpense,
    postSwpInflation: inf,
    globalMonthIndex: 0,
  });

  const isFutureExpense = basePlan.inputs.futureExpensesEnabled;
  const futureExpenses = basePlan.inputs.futureExpenses || {};
  const futureExpenseReasons = inputs.futureExpenseReasons || {};

  const swpStartAge = basePlan.summary.retirementStartAge + Math.floor(defermentGapMonths / 12);

  const retirementRows = [];
  let exhaustionAge = null;
  let exhaustionYear = null;
  let isExhausted = false;

  for (let year = 1; year <= projYears; year++) {
    const calendarYear = swpStartYear + year - 1;
    const yearLabel = formatYearPeriod(swpStartMonth, year, swpStartYear);
    const age = swpStartAge + year - 1;
    const currentYearExpense = swpStartAnnualExpense * Math.pow(1 + inf, year - 1);

    // Additional / future expense scheduled in this retirement year (funded exclusively through Liquid)
    let futureExpense = 0;
    let futureExpenseReason = '';
    if (isFutureExpense && futureExpenses) {
      const rawFe = (futureExpenses[calendarYear] !== undefined)
        ? futureExpenses[calendarYear]
        : futureExpenses[year];

      if (typeof rawFe === 'object' && rawFe !== null) {
        futureExpense = Math.max(0, Number(rawFe.amount) || 0);
        futureExpenseReason = rawFe.reason || '';
      } else if (rawFe !== undefined) {
        futureExpense = Math.max(0, Number(rawFe) || 0);
      }

      if (!futureExpenseReason && futureExpenseReasons) {
        futureExpenseReason = futureExpenseReasons[calendarYear] || futureExpenseReasons[year] || '';
      }
    }

    const totalOpen = curEq + curBaf + curLiq;
    let yearStatus = 'active';

    if (isExhausted || totalOpen <= 0) {
      yearStatus = 'exhausted';
      const sim = simulateThreeFundYearlySwp({
        openingEquity: 0,
        openingBaf: 0,
        openingLiquid: 0,
        swpStartAnnualExpense,
        swpYearNumber: year,
        postSwpInflation: inf,
        equityReturn: eqReturnPct / 100,
        bafReturn: bafReturnPct / 100,
        liquidReturn: liqReturnPct / 100,
        futureExpense: 0,
        startMonth: swpStartMonth,
        startYear: calendarYear,
      });

      retirementRows.push({
        yearNumber: year,
        calendarYear,
        yearLabel,
        startMonth: swpStartMonth,
        age,
        beginningCorpus: 0,
        equityOpen: 0,
        bafOpen: 0,
        liquidOpen: 0,
        futureExpense: 0,
        futureExpenseReason: '',
        startingCorpusAfterFutureExpense: 0,
        gain: 0,
        equityGain: 0,
        bafGain: 0,
        liquidGain: 0,
        inflationRate: inf,
        householdExpense: currentYearExpense,
        actualWithdrawal: 0,
        totalEqToBaf: 0,
        totalBafToLiq: 0,
        replenishmentCount: 0,
        endEquity: 0,
        endBaf: 0,
        endLiquid: 0,
        endCorpus: 0,
        isExhausted: true,
        yearStatus,
        months: sim.months,
      });
      curEq = 0;
      curBaf = 0;
      curLiq = 0;
    } else {
      const sim = simulateThreeFundYearlySwp({
        openingEquity: curEq,
        openingBaf: curBaf,
        openingLiquid: curLiq,
        swpStartAnnualExpense,
        swpYearNumber: year,
        postSwpInflation: inf,
        equityReturn: eqReturnPct / 100,
        bafReturn: bafReturnPct / 100,
        liquidReturn: liqReturnPct / 100,
        futureExpense,
        bafRefillTarget: initialBafCorpus,
        startMonth: swpStartMonth,
        startYear: calendarYear,
      });

      if (sim.isDepletedInYear || sim.endCorpus <= 0) {
        isExhausted = true;
        exhaustionAge = age;
        exhaustionYear = year;
        yearStatus = 'depleted';
      }

      curEq = sim.endEquity;
      curBaf = sim.endBaf;
      curLiq = sim.endLiquid;

      retirementRows.push({
        yearNumber: year,
        calendarYear,
        yearLabel,
        startMonth: swpStartMonth,
        age,
        beginningCorpus: totalOpen,
        equityOpen: sim.openingEquity,
        bafOpen: sim.openingBaf,
        liquidOpen: sim.openingLiquid,
        futureExpense,
        futureExpenseReason,
        startingCorpusAfterFutureExpense: sim.netOpeningCorpus,
        gain: sim.totalAnnualGain,
        equityGain: sim.totalEquityGain,
        bafGain: sim.totalBafGain,
        liquidGain: sim.totalLiquidGain,
        inflationRate: inf,
        householdExpense: currentYearExpense,
        actualWithdrawal: sim.totalAnnualWithdrawal,
        totalEqToBaf: sim.totalEqToBaf,
        totalBafToLiq: sim.totalBafToLiq,
        totalBafRefilledFromEq: sim.totalBafRefilledFromEq,
        replenishmentCount: sim.replenishmentCount,
        endEquity: sim.endEquity,
        endBaf: sim.endBaf,
        endLiquid: sim.endLiquid,
        endCorpus: sim.endCorpus,
        isExhausted,
        yearStatus,
        depletionMonth: sim.depletionMonth,
        months: sim.months,
      });
    }
  }

  const totalAccFutureExpenses = basePlan.accumulationRows.reduce((sum, r) => sum + (r.futureExpense || 0), 0);
  const totalRetFutureExpenses = retirementRows.reduce((sum, r) => sum + (r.futureExpense || 0), 0);
  const totalFutureExpenses = totalAccFutureExpenses + totalRetFutureExpenses;

  let sustainabilityText = '';
  let sustainabilityYears = projYears;
  if (exhaustionYear) {
    sustainabilityYears = exhaustionYear;
    sustainabilityText = `Three-Fund portfolio sustains for approximately ${exhaustionYear} years (exhausted at age ${exhaustionAge}).`;
  } else {
    sustainabilityText = `Three-Fund portfolio remains positive throughout the entire ${projYears}-year SWP period.`;
  }

  const initialWithdrawalRate = corpusAtSwpStart > 0
    ? (swpStartAnnualExpense / corpusAtSwpStart) * 100
    : 0;

  return {
    isThreeFundSwp: true,
    inputs: {
      ...basePlan.inputs,
      annualExpenses: swpStartAnnualExpense,
      currentMonthlyExpense: curMoExp,
      swpReturn: Number(weightedSwpReturnPct.toFixed(2)),
      swpStartMonth,
      swpStartYear,
      defermentGapMonths,
      hasSwpDateBeforeAccEnd,
      equityAllocation: eqAllocRaw,
      bafAllocation: bafAllocRaw,
      liquidAllocation: liqAllocRaw,
      equityReturn: eqReturnPct,
      bafReturn: bafReturnPct,
      liquidReturn: liqReturnPct,
      allocTotalRaw,
      isAllocationValid,
    },
    summary: {
      ...basePlan.summary,
      swpStartMonth,
      swpStartYear,
      swpStartAge,
      defermentGapMonths,
      hasSwpDateBeforeAccEnd,
      corpusAtSwpStart,
      initialEquityCorpus,
      initialBafCorpus,
      initialLiquidCorpus,
      initialReserve36m,
      equityAllocation: eqAllocRaw,
      bafAllocation: bafAllocRaw,
      liquidAllocation: liqAllocRaw,
      equityReturn: eqReturnPct,
      bafReturn: bafReturnPct,
      liquidReturn: liqReturnPct,
      allocTotalRaw,
      isAllocationValid,
      weightedSwpReturn: Number(weightedSwpReturnPct.toFixed(2)),
      swpReturn: Number(weightedSwpReturnPct.toFixed(2)),
      initialAnnualExpense: swpStartAnnualExpense,
      initialMonthlyExpense: swpStartAnnualExpense / 12,
      totalFutureExpenses,
      sustainabilityYears,
      exhaustionAge,
      exhaustionYear,
      isExhaustedEver: isExhausted,
      sustainabilityText,
      initialWithdrawalRate,
    },
    accumulationRows: basePlan.accumulationRows,
    retirementRows,
  };
}



