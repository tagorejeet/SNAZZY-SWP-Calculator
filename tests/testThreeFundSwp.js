import assert from 'assert';
import {
  simulateYearlySwp,
  calculateFinancialPlan,
  calculateThreeYearReserve,
  simulateThreeFundYearlySwp,
  calculateSipThreeFundPlan,
} from '../src/calculator.js';
import { generateExcelWorkbook } from '../src/excelExport.js';

console.log('========================================================');
console.log('RUNNING THREE-FUND SWP REGRESSION & LOGIC VERIFICATION');
console.log('========================================================');

// 1. Regression Baseline: Old simulateYearlySwp untouched
const baseline1 = simulateYearlySwp({
  openingCorpus: 100000,
  annualExpense: 120000,
  annualReturn: 0.09,
  futureExpense: 0,
  startMonth: 1,
  startYear: 2026,
});
assert.strictEqual(baseline1.months[0].remainingAfterWithdrawal, 90000);
assert.strictEqual(baseline1.months[0].monthlyGain, 675);
assert.strictEqual(baseline1.months[0].closingCorpus, 90675);
assert.strictEqual(baseline1.isDepletedInYear, true);
assert.strictEqual(baseline1.depletionMonth, 11);
assert.strictEqual(baseline1.endCorpus, 0);
console.log('✔ Test 1: Existing simulateYearlySwp monthly timing & depletion preserved');

// 2. Parity when all 3 funds earn same return (9%) and no shortage
const oldSwp = simulateYearlySwp({
  openingCorpus: 1500000,
  annualExpense: 120000,
  annualReturn: 0.09,
  futureExpense: 0,
  startMonth: 11,
  startYear: 2046,
});
const equalRateThreeFund = simulateThreeFundYearlySwp({
  openingEquity: 900000,
  openingBaf: 300000,
  openingLiquid: 300000,
  swpStartAnnualExpense: 120000,
  swpYearNumber: 1,
  postSwpInflation: 0.06,
  equityReturn: 0.09,
  bafReturn: 0.09,
  liquidReturn: 0.09,
  futureExpense: 0,
  startMonth: 11,
  startYear: 2046,
});
assert(Math.abs(oldSwp.endCorpus - equalRateThreeFund.endCorpus) < 1e-6);
assert(Math.abs(oldSwp.totalAnnualGain - equalRateThreeFund.totalAnnualGain) < 1e-6);
console.log('✔ Test 2: Equal-rate 3-fund simulation matches simulateYearlySwp exactly');

// 3. 36-Month Inflation-Aware Reserve
const resYr1 = calculateThreeYearReserve({
  swpStartAnnualExpense: 1200000, // 1L/mo in Yr 1
  postSwpInflation: 0.06,
  globalMonthIndex: 0,
});
// Yr1=12L + Yr2=12.72L + Yr3=13.4832L = 38.2032L
assert(Math.abs(resYr1 - 3820320) < 1e-6);

// Mid-year check at globalMonthIndex = 6: 6m Yr1 + 12m Yr2 + 12m Yr3 + 6m Yr4
const expectedMidYr = (6 * 100000) + 1272000 + 1348320 + (6 * (1200000 * Math.pow(1.06, 3)) / 12);
const resMidYr = calculateThreeYearReserve({
  swpStartAnnualExpense: 1200000,
  postSwpInflation: 0.06,
  globalMonthIndex: 6,
});
assert(Math.abs(resMidYr - expectedMidYr) < 1e-6);
console.log('✔ Test 3: 36-month reserve accurately sums next 36 monthly inflation-adjusted withdrawals');

// 4. Threshold-only trigger + Equity -> BAF -> Liquid -> Client hierarchy
const hierarchySim = simulateThreeFundYearlySwp({
  openingEquity: 10000000,
  openingBaf: 2000000,
  openingLiquid: 150000, // Covers Month 1 (100k), triggers in Month 2 (50.2k < 100k)
  swpStartAnnualExpense: 1200000,
  swpYearNumber: 1,
  postSwpInflation: 0.06,
  equityReturn: 0.12,
  bafReturn: 0.10,
  liquidReturn: 0.05,
  futureExpense: 0,
  startMonth: 1,
  startYear: 2046,
});
const m1 = hierarchySim.months[0];
const m2 = hierarchySim.months[1];
assert.strictEqual(m1.replenishmentTriggered, false);
assert.strictEqual(m1.transferEqToBaf, 0);
assert.strictEqual(m1.transferBafToLiq, 0);
assert.strictEqual(m1.liquidClose, (150000 - 100000) * (1 + 0.05 / 12));

assert.strictEqual(m2.replenishmentTriggered, true);
assert(m2.transferBafToLiq > m2.transferEqToBaf, 'BAF balance must be used before pulling from Equity');
// Transferred out funds earn 0 return in BAF (baf emptied to 0) and Equity (only post-transfer Equity earns 12%/12)
assert.strictEqual(m2.bafClose, 0);
const expectedEqRemaining = m2.equityOpen - m2.transferEqToBaf;
assert(Math.abs(m2.equityGain - expectedEqRemaining * (0.12 / 12)) < 1e-6);
assert(Math.abs(m2.liquidClose - (m2.reserve36m - 100000) * (1 + 0.05 / 12)) < 1e-6);
console.log('✔ Test 4: Threshold-only trigger & Equity -> BAF -> Liquid -> Client transfer timing verified');

// 5. Additional expense funded strictly through Liquid (no double deduction)
// 5a: BAF = 60L suffices for shortfall (38.2032L + 25L - 10L = 53.2032L) -> Equity untouched
const addlExpSim = simulateThreeFundYearlySwp({
  openingEquity: 10000000,
  openingBaf: 6000000,
  openingLiquid: 1000000,
  swpStartAnnualExpense: 1200000,
  swpYearNumber: 1,
  postSwpInflation: 0.06,
  equityReturn: 0.12,
  bafReturn: 0.10,
  liquidReturn: 0.05,
  futureExpense: 2500000,
  startMonth: 1,
  startYear: 2046,
});
const am1 = addlExpSim.months[0];
assert.strictEqual(am1.replenishmentTriggered, true);
assert.strictEqual(am1.transferEqToBaf, 0, 'BAF (60L) suffices for Liquid replenishment; Equity untouched');
assert.strictEqual(am1.additionalExpensePaid, 2500000);
assert.strictEqual(am1.householdWithdrawal, 100000);
assert.strictEqual(am1.monthlyWithdrawal, 2600000);
// Conservation check: totalOpen - totalOutflow + totalGain === totalClose
assert(Math.abs((am1.openingCorpus - am1.monthlyWithdrawal + am1.monthlyGain) - am1.closingCorpus) < 1e-6);

// 5b: BAF = 50L is short by 3,20,320 -> pulls exactly 3,20,320 from Equity -> BAF -> Liquid
const addlExpShortBaf = simulateThreeFundYearlySwp({
  openingEquity: 10000000,
  openingBaf: 5000000,
  openingLiquid: 1000000,
  swpStartAnnualExpense: 1200000,
  swpYearNumber: 1,
  postSwpInflation: 0.06,
  equityReturn: 0.12,
  bafReturn: 0.10,
  liquidReturn: 0.05,
  futureExpense: 2500000,
  startMonth: 1,
  startYear: 2046,
});
assert.strictEqual(Math.round(addlExpShortBaf.months[0].transferEqToBaf), 320320);
assert.strictEqual(addlExpShortBaf.months[0].bafClose, 0);
console.log('✔ Test 5: Retirement additional expense funded exclusively through Liquid with zero double-deduction');

// 6. Full SIP Plan Accumulation Parity + Withdrawal Start Date Deferment + Pre-SWP Inflation
const sipOnlyOld = calculateFinancialPlan({
  planningMode: 'sip',
  monthlySip: 35000,
  sipPeriodYears: 20,
  lumpsum: 500000,
  expectedReturn: 12,
  currentAge: 40,
  retirementAge: 60,
  startMonth: 11,
  startYear: 2026,
});
const sipThreeFundAligned = calculateSipThreeFundPlan({
  monthlySip: 35000,
  sipPeriodYears: 20,
  lumpsum: 500000,
  expectedReturn: 12,
  currentAge: 40,
  retirementAge: 60,
  startMonth: 11,
  startYear: 2026,
  swpStartMonth: 11,
  swpStartYear: 2046,
  currentMonthlyExpense: 50000,
  preRetirementInflation: 8,
  inflation: 6,
  retirementSustainabilityYears: 20,
  equityAllocation: 60,
  bafAllocation: 20,
  liquidAllocation: 20,
  equityReturn: 12,
  bafReturn: 10,
  liquidReturn: 5,
});
assert.strictEqual(sipThreeFundAligned.summary.finalAccumulationCorpus, sipOnlyOld.summary.finalAccumulationCorpus);
assert.strictEqual(sipThreeFundAligned.accumulationRows.length, sipOnlyOld.accumulationRows.length);
assert.strictEqual(sipThreeFundAligned.summary.defermentGapMonths, 0);
assert.strictEqual(Math.round(sipThreeFundAligned.summary.initialEquityCorpus), Math.round(sipOnlyOld.summary.finalAccumulationCorpus * 0.6));
assert.strictEqual(Math.round(sipThreeFundAligned.summary.initialBafCorpus), Math.round(sipOnlyOld.summary.finalAccumulationCorpus * 0.2));
assert.strictEqual(Math.round(sipThreeFundAligned.summary.initialLiquidCorpus), Math.round(sipOnlyOld.summary.finalAccumulationCorpus * 0.2));

// Deferred SWP Start Date (+6 months to May 2047)
const sipThreeFundDeferred = calculateSipThreeFundPlan({
  monthlySip: 35000,
  sipPeriodYears: 20,
  lumpsum: 500000,
  expectedReturn: 12,
  currentAge: 40,
  retirementAge: 60,
  startMonth: 11,
  startYear: 2026,
  swpStartMonth: 5,
  swpStartYear: 2047,
  currentMonthlyExpense: 50000,
  preRetirementInflation: 8,
  inflation: 6,
  retirementSustainabilityYears: 20,
  equityAllocation: 60,
  bafAllocation: 20,
  liquidAllocation: 20,
  equityReturn: 12,
  bafReturn: 10,
  liquidReturn: 5,
});
assert.strictEqual(sipThreeFundDeferred.summary.defermentGapMonths, 6);
assert(sipThreeFundDeferred.summary.corpusAtSwpStart > sipThreeFundAligned.summary.corpusAtSwpStart);
assert(sipThreeFundDeferred.summary.initialMonthlyExpense > sipThreeFundAligned.summary.initialMonthlyExpense);
console.log('✔ Test 6: SIP accumulation parity, 60/20/20 allocation, and Withdrawal Start Date deferment verified');

// 7. Direct SWP from Lumpsum (No SIP at all!)
// 7a: Immediate Direct SWP from Lumpsum (Age 60 -> 60, monthlySip = 0, sipPeriodYears = 0, lumpsum = 1 Cr)
const directImmediatePlan = calculateSipThreeFundPlan({
  monthlySip: 0,
  sipPeriodYears: 0,
  lumpsum: 10000000,
  expectedReturn: 12,
  currentAge: 60,
  retirementAge: 60,
  startMonth: 11,
  startYear: 2026,
  swpStartMonth: 11,
  swpStartYear: 2026,
  currentMonthlyExpense: 50000,
  preRetirementInflation: 8,
  inflation: 6,
  retirementSustainabilityYears: 20,
  equityAllocation: 60,
  bafAllocation: 20,
  liquidAllocation: 20,
  equityReturn: 12,
  bafReturn: 10,
  liquidReturn: 5,
});
assert.strictEqual(directImmediatePlan.accumulationRows.length, 0);
assert.strictEqual(directImmediatePlan.summary.totalSipInvested, 0);
assert.strictEqual(directImmediatePlan.summary.totalInvested, 10000000);
assert.strictEqual(directImmediatePlan.summary.finalAccumulationCorpus, 10000000);
assert.strictEqual(directImmediatePlan.summary.corpusAtSwpStart, 10000000);
assert.strictEqual(directImmediatePlan.summary.initialEquityCorpus, 6000000);
assert.strictEqual(directImmediatePlan.summary.initialBafCorpus, 2000000);
assert.strictEqual(directImmediatePlan.summary.initialLiquidCorpus, 2000000);
assert.strictEqual(directImmediatePlan.summary.initialAnnualExpense, 600000); // 0 yrs pre-SWP inflation -> 50k*12
assert.strictEqual(directImmediatePlan.retirementRows[0].age, 60);

// 7b: Deferred Pure Lumpsum compounding (Age 50 -> 60, monthlySip = 0, sipPeriodYears = 0, lumpsum = 50L)
const directDeferredPlan = calculateSipThreeFundPlan({
  monthlySip: 0,
  sipPeriodYears: 0,
  lumpsum: 5000000,
  expectedReturn: 12,
  currentAge: 50,
  retirementAge: 60,
  startMonth: 11,
  startYear: 2026,
  swpStartMonth: 11,
  swpStartYear: 2036,
  currentMonthlyExpense: 50000,
  preRetirementInflation: 8,
  inflation: 6,
  retirementSustainabilityYears: 20,
  equityAllocation: 60,
  bafAllocation: 20,
  liquidAllocation: 20,
  equityReturn: 12,
  bafReturn: 10,
  liquidReturn: 5,
});
assert.strictEqual(directDeferredPlan.accumulationRows.length, 10);
assert.strictEqual(directDeferredPlan.summary.totalSipInvested, 0);
assert.strictEqual(directDeferredPlan.summary.totalInvested, 5000000);
assert.strictEqual(Math.round(directDeferredPlan.summary.finalAccumulationCorpus), Math.round(5000000 * Math.pow(1.12, 10)));
assert.strictEqual(directDeferredPlan.accumulationRows[0].isSipActive, false);

// 7c: Verify Excel workbook builds cleanly for 0 accumulation rows (no invalid header cell references)
const wbDirect = await generateExcelWorkbook(directImmediatePlan);
const sheetDirect = wbDirect.getWorksheet('Financial Planning');
assert.strictEqual(sheetDirect.getCell('F2').value.formula, 'D2');
assert.strictEqual(sheetDirect.getCell('M4').value.formula, 'D2');
assert.strictEqual(sheetDirect.getCell('I7').value.formula, '$I$4');
assert.strictEqual(sheetDirect.getCell('J7').value.formula, '$M$4');
console.log('✔ Test 7: Direct Lumpsum SWP (0 SIP, immediate & deferred) and Excel formulas verified');

// 8. BAF Refill Rule: When BAF becomes 0 after transferring to Liquid,
// Equity refills BAF to BAF's initial share of original corpus (e.g. 20% = 2L on 10L, or 20 on 100)
const bafRefillPlan = calculateSipThreeFundPlan({
  monthlySip: 0,
  sipPeriodYears: 0,
  lumpsum: 1000000, // ₹10L original corpus -> Equity 6L, BAF 2L, Liquid 2L
  expectedReturn: 12,
  currentAge: 40,
  retirementAge: 40,
  startMonth: 11,
  startYear: 2026,
  swpStartMonth: 11,
  swpStartYear: 2026,
  currentMonthlyExpense: 7000,
  preRetirementInflation: 8,
  inflation: 6,
  retirementSustainabilityYears: 20,
  equityAllocation: 60,
  bafAllocation: 20,
  liquidAllocation: 20,
  equityReturn: 12,
  bafReturn: 10,
  liquidReturn: 5,
});
// Find Month 5 of Year 3 (where Liquid replenishes & BAF drops to 0 before refill)
const yr3m5 = bafRefillPlan.retirementRows[2].months[4];
assert.strictEqual(yr3m5.replenishmentTriggered, true);
assert(yr3m5.bafRefilledFromEq > 0, 'BAF hit 0 after transfer to Liquid so Equity must refill BAF');
assert.strictEqual(Math.round(yr3m5.bafRefilledFromEq), 200000); // 20% of 10L original corpus = ₹2,00,000
// Monthly return earned on the ₹2,00,000 refilled BAF balance: 2,00,000 * (1 + 0.10/12) = 2,01,666.67
assert.strictEqual(Math.round(yr3m5.bafClose), Math.round(200000 * (1 + 0.10 / 12)));
// Conservation check across all 3 funds
assert(Math.abs((yr3m5.openingCorpus - yr3m5.monthlyWithdrawal + yr3m5.monthlyGain) - yr3m5.closingCorpus) < 1e-6);

// User's ₹100 / ₹20 (20%) example directly via simulateThreeFundYearlySwp
const sim100 = simulateThreeFundYearlySwp({
  openingEquity: 60,
  openingBaf: 20,
  openingLiquid: 1, // < 10 needed -> pulls 20 from BAF (BAF hits 0) + rest from Eq, then Eq refills BAF to 20!
  swpStartAnnualExpense: 120, // 10/mo -> 36m reserve ~ 360+ (wait let's use 1/mo so total < 100!)
  swpYearNumber: 1,
  postSwpInflation: 0,
  equityReturn: 0.12,
  bafReturn: 0.10,
  liquidReturn: 0.05,
  futureExpense: 0,
  bafRefillTarget: 20,
  startMonth: 1,
  startYear: 2026,
});
// With 12/yr (1/mo -> 36m reserve = 36), openingLiquid=0.5 < 1 -> shortfall 35.5:
// Let's check exact 1/mo case with openingEquity=60, openingBaf=20, openingLiquid=0.5
const sim100Exact = simulateThreeFundYearlySwp({
  openingEquity: 60,
  openingBaf: 20,
  openingLiquid: 0.5,
  swpStartAnnualExpense: 12,
  swpYearNumber: 1,
  postSwpInflation: 0,
  equityReturn: 0.12,
  bafReturn: 0.10,
  liquidReturn: 0.05,
  futureExpense: 0,
  bafRefillTarget: 20,
  startMonth: 1,
  startYear: 2026,
});
const m100 = sim100Exact.months[0];
assert.strictEqual(m100.transferBafToLiq, 35.5); // 20 from BAF + 15.5 via Eq->BAF->Liq
assert.strictEqual(m100.bafRefilledFromEq, 20); // BAF refilled to 20% of ₹100 = ₹20
assert.strictEqual(m100.transferEqToBaf, 35.5); // 15.5 for Liq + 20 for BAF refill
assert.strictEqual(Number((m100.equityOpen - 35.5).toFixed(4)), 24.5); // remaining Equity = 60 - 35.5 = 24.5
assert(Math.abs(m100.bafClose - 20 * (1 + 0.10 / 12)) < 1e-6);
console.log('✔ Test 8: BAF refill rule (to 20% of original initial corpus) & monthly compounding verified');

// 9. Three-Fund Excel Export Verification & Goal-Based Excel Parity
async function verifyThreeFundAndGoalExcel() {
  const userInputs = {
    monthlySip: 0,
    sipPeriodYears: 0,
    lumpsum: 1000000,
    expectedReturn: 12,
    currentAge: 40,
    retirementAge: 40,
    startMonth: 11,
    startYear: 2026,
    swpStartMonth: 11,
    swpStartYear: 2026,
    currentMonthlyExpense: 7000,
    preRetirementInflation: 8,
    inflation: 5,
    retirementSustainabilityYears: 20,
    equityAllocation: 60,
    bafAllocation: 20,
    liquidAllocation: 20,
    equityReturn: 12,
    bafReturn: 10,
    liquidReturn: 5,
  };
  const threeFundPlan = calculateSipThreeFundPlan(userInputs);
  const wbThree = await generateExcelWorkbook(threeFundPlan, userInputs);

  assert.strictEqual(wbThree.worksheets.length, 2, '3-Fund Excel should contain 2 sheets');
  const wsMain = wbThree.getWorksheet('Financial Planning');
  const wsMonthly = wbThree.getWorksheet('3-Fund Monthly Breakdown');
  assert(wsMain && wsMonthly, 'Expected Financial Planning and 3-Fund Monthly Breakdown sheets');

  // Verify Year 1 Gain, Ending Corpus, and Household Annual Expense match website exactly
  const yr1GainCell = wsMain.getCell('K7').value;
  const yr1EndCell = wsMain.getCell('N7').value;
  const yr1ExpCell = wsMain.getCell('M7').value;
  const yr2ExpCell = wsMain.getCell('M8').value;
  assert.strictEqual(yr1GainCell.formula, "SUM('3-Fund Monthly Breakdown'!O6:O17)");
  assert.strictEqual(Math.round(yr1GainCell.result), 104960);
  assert.strictEqual(yr1EndCell.formula, "'3-Fund Monthly Breakdown'!S17");
  assert.strictEqual(Math.round(yr1EndCell.result), 1020960);
  assert.strictEqual(yr1ExpCell.formula, '$F$3');
  assert.strictEqual(Math.round(yr1ExpCell.result), 84000);
  assert.strictEqual(yr2ExpCell.formula, 'M7*(1+L8)');
  assert.strictEqual(Math.round(yr2ExpCell.result), 88200);

  // Verify all 20 retirement years reconcile Sheet 1 formula references & stored results
  threeFundPlan.retirementRows.forEach((ret, idx) => {
    const r = 7 + idx;
    const mStart = 6 + idx * 12;
    const mEnd = mStart + 11;
    assert.strictEqual(wsMain.getCell(`K${r}`).value.formula, `SUM('3-Fund Monthly Breakdown'!O${mStart}:O${mEnd})`);
    assert.strictEqual(wsMain.getCell(`N${r}`).value.formula, `'3-Fund Monthly Breakdown'!S${mEnd}`);
    assert.strictEqual(Math.round(wsMain.getCell(`K${r}`).value.result ?? 0), Math.round(ret.gain));
    assert.strictEqual(Math.round(wsMain.getCell(`N${r}`).value.result ?? 0), Math.round(ret.endCorpus));
    assert.strictEqual(Math.round(wsMain.getCell(`M${r}`).value.result ?? 0), Math.round(ret.householdExpense));
  });

  // Verify Year 3 Month 5 replenishment + BAF refill in Sheet 2
  const yr3M5Row = 6 + 2 * 12 + 4; // row index for Yr 3 M5 (Nov26..Oct28 = 24 months -> rows 6..29, M5 = row 34)
  const yr3M5Data = threeFundPlan.retirementRows[2].months[4];
  assert.strictEqual(wsMonthly.getCell(`G${yr3M5Row}`).value, yr3M5Data.transferEqToBaf);
  assert.strictEqual(wsMonthly.getCell(`H${yr3M5Row}`).value, yr3M5Data.transferBafToLiq);
  assert.strictEqual(wsMonthly.getCell(`I${yr3M5Row}`).value, yr3M5Data.bafRefilledFromEq);
  assert.strictEqual(wsMonthly.getCell(`L${yr3M5Row}`).value.formula, `MAX(0, D${yr3M5Row}-G${yr3M5Row})*($B$2/12)`);
  assert.strictEqual(wsMonthly.getCell(`M${yr3M5Row}`).value.formula, `MAX(0, E${yr3M5Row}+G${yr3M5Row}-H${yr3M5Row})*($D$2/12)`);
  assert.strictEqual(wsMonthly.getCell(`N${yr3M5Row}`).value.formula, `MAX(0, F${yr3M5Row}+H${yr3M5Row}-J${yr3M5Row}-K${yr3M5Row})*($F$2/12)`);
  assert.strictEqual(Math.round(wsMonthly.getCell(`S${yr3M5Row}`).value.result ?? 0), Math.round(yr3M5Data.closingCorpus));

  // Verify Goal-Based Excel export remains untouched (single sheet + FV formula)
  const goalPlan = calculateFinancialPlan({
    planningMode: 'goal',
    monthlySip: 35000,
    sipPeriodYears: 20,
    lumpsum: 500000,
    expectedReturn: 12,
    swpReturn: 9,
    inflation: 5,
    annualExpenses: 2400000,
    currentAge: 43,
    projectionYears: 50,
  });
  const wbGoal = await generateExcelWorkbook(goalPlan);
  assert.strictEqual(wbGoal.worksheets.length, 1, 'Goal-Based Excel must still have only 1 sheet');
  const wsGoalMain = wbGoal.getWorksheet('Financial Planning');
  assert(wsGoalMain.getCell('K7').value.formula.includes('FV($D$4/12'), 'Goal-Based Excel must preserve FV formula');

  // Verify ExcelJS serialization succeeds cleanly
  const buf = await wbThree.xlsx.writeBuffer();
  assert(buf.byteLength > 5000);
  console.log('✔ Test 9: Three-Fund Excel formulas/values (Gain ₹1,04,960, End ₹10,20,960) & Goal-Based Excel parity verified');
}

await verifyThreeFundAndGoalExcel();

console.log('\nALL THREE-FUND SWP REGRESSION & LOGIC TESTS PASSED 100%!');
