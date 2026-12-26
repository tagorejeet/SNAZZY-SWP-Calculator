import ExcelJS from 'exceljs';
import { SNAZZY_LOGO_BASE64 } from './utils/logoBase64.js';

/**
 * Generates and downloads a professionally styled Excel workbook
 * replicating the reference structure with live formulas, Times New Roman font,
 * Indian Rupee formatting, and clean side-by-side tables.
 */
export async function generateExcelWorkbook(planData) {
  const { inputs, summary, accumulationRows, retirementRows, isThreeFundSwp } = planData;
  const isThreeFund = Boolean(isThreeFundSwp);
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Snazzy Financial Planning';
  workbook.lastModifiedBy = 'Snazzy Financial Planning Advisor';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sheet = workbook.addWorksheet('Financial Planning', {
    views: [{ state: 'frozen', xSplit: 0, ySplit: 6 }],
    properties: { defaultRowHeight: 20 },
  });

  // Base font is Times New Roman throughout the workbook
  const FONT_NAME = 'Times New Roman';

  // Palette (Inspired by Snazzy Wealth & Excel reference)
  const COLOR_TITLE_BG = 'FF061C41'; // Snazzy Deep Navy Blue
  const COLOR_TITLE_TEXT = 'FFFFFFFF';
  const COLOR_INPUT_BG = 'FFFFF2CC'; // Soft gold/yellow highlight for editable inputs
  const COLOR_CALC_BG = 'FFF1F5F9'; // Soft gray-blue for calculated top summary
  const COLOR_LABEL_BG = 'FFF8FAFC'; // Soft header gray
  const COLOR_ACC_HEADER = 'FF92D050'; // Fresh Green (matches reference)
  const COLOR_RET_HEADER = 'FFFFC000'; // Amber/Gold (matches reference)
  const COLOR_ACC_AGE = 'FFF7CAAC'; // Soft Peach
  const COLOR_RET_AGE = 'FFBDD6EE'; // Soft Sky Blue
  const COLOR_BORDER = 'FFD1D5DB'; // Subtle border
  const COLOR_DARK_BORDER = 'FF9CA3AF'; // Distinct border
  const COLOR_EXHAUSTED_BG = 'FFFEE2E2'; // Soft Red for exhausted corpus
  const COLOR_EXHAUSTED_TEXT = 'FF991B1B';

  const thinBorder = {
    top: { style: 'thin', color: { argb: COLOR_BORDER } },
    left: { style: 'thin', color: { argb: COLOR_BORDER } },
    bottom: { style: 'thin', color: { argb: COLOR_BORDER } },
    right: { style: 'thin', color: { argb: COLOR_BORDER } },
  };

  const mediumBorder = {
    top: { style: 'medium', color: { argb: COLOR_DARK_BORDER } },
    left: { style: 'medium', color: { argb: COLOR_DARK_BORDER } },
    bottom: { style: 'medium', color: { argb: COLOR_DARK_BORDER } },
    right: { style: 'medium', color: { argb: COLOR_DARK_BORDER } },
  };

  // Indian currency format
  const CURRENCY_FMT = '[$₹-en-IN] #,##,##0';
  const PERCENT_FMT = '0.00%';

  // Set column widths (14 Columns: A through N)
  sheet.columns = [
    { key: 'A', width: (inputs.startMonth && inputs.startMonth !== 1) ? 22 : 12 }, // Year
    { key: 'B', width: 22 }, // Amount @ Start of Year
    { key: 'C', width: 18 }, // Future Expense
    { key: 'D', width: 18 }, // Monthly SIP Amt
    { key: 'E', width: 22 }, // Amt Invested Each Year
    { key: 'F', width: 20 }, // Gain / Yr
    { key: 'G', width: 22 }, // Amt @ Yr End
    { key: 'H', width: 13 }, // Your Age (Acc)
    { key: 'I', width: 13 }, // Your Age (Ret)
    { key: 'J', width: 24 }, // Amount @ Year Beginning
    { key: 'K', width: 22 }, // Gain @ X% / Annum
    { key: 'L', width: 14 }, // Inflation
    { key: 'M', width: 26 }, // Annual Household Expenses
    { key: 'N', width: 24 }, // Amount @ Year End
  ];

  // ROW 1: Banner Tagline with Snazzy Wealth branding
  sheet.mergeCells('A1:N1');
  const r1 = sheet.getCell('A1');
  r1.value = 'SNAZZY WEALTHPLAN  •  PLAN TODAY. BUILD TOMORROW. RETIRE WITH CONFIDENCE.';
  r1.font = { name: FONT_NAME, size: 13, bold: true, color: { argb: COLOR_TITLE_TEXT }, letterSpacing: 0.8 };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_TITLE_BG } };
  sheet.getRow(1).height = 40;

  // Embed Snazzy Wealth Logo right in Row 1 after the tagline
  try {
    const logoImageId = workbook.addImage({
      base64: SNAZZY_LOGO_BASE64,
      extension: 'png',
    });
    sheet.addImage(logoImageId, {
      tl: { col: 12.2, row: 0.12 },
      ext: { width: 110, height: 34 },
      editAs: 'oneCell',
    });
  } catch (err) {
    console.warn('Could not embed logo image in Excel:', err);
  }

  // Top Section: Inputs & Assumptions (Rows 2 to 4)
  // Row 2:
  // A2: "SIP / Month" | B2: sip | C2: "Initial Lumpsum" | D2: lumpsum | E2: "Total Investment" | F2: formula | G2: Quote banner (G2:L3 merged)
  // Row 3:
  // A3: "SIP Period (Yrs)" | B3: sipYears | C3: "Expected Return" | D3: expectedReturn % | E3: "Annual Expenses" | F3: annualExpenses
  // Row 4:
  // A4: "Current Age" | B4: currentAge | C4: "SWP Return" | D4: swpReturn % | E4: "Inflation" | F4: inflation % | G4: Status banner

  const setHeaderLabel = (cellRef, text) => {
    const c = sheet.getCell(cellRef);
    c.value = text;
    c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF334155' } };
    c.alignment = { horizontal: 'left', vertical: 'middle' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_LABEL_BG } };
    c.border = thinBorder;
  };

  const setInputValue = (cellRef, value, format = null) => {
    const c = sheet.getCell(cellRef);
    c.value = value;
    c.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF0F172A' } };
    c.alignment = { horizontal: 'right', vertical: 'middle' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_INPUT_BG } };
    c.border = mediumBorder;
    if (format) c.numFmt = format;
  };

  const setCalcValue = (cellRef, formula, precalculated, format = null) => {
    const c = sheet.getCell(cellRef);
    c.value = { formula, result: precalculated };
    c.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF1E3A8A' } };
    c.alignment = { horizontal: 'right', vertical: 'middle' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_CALC_BG } };
    c.border = thinBorder;
    if (format) c.numFmt = format;
  };

  const colLetterToIndex = (col) => col.charCodeAt(0) - 64; // A=1 .. N=14

  const setMergedCell = (colStart, colEnd, row, { value, font, alignment, fill, border, numFmt }) => {
    const startIdx = colLetterToIndex(colStart);
    const endIdx = colLetterToIndex(colEnd);
    sheet.mergeCells(`${colStart}${row}:${colEnd}${row}`);
    const master = sheet.getCell(`${colStart}${row}`);
    master.value = value;
    if (font) master.font = font;
    if (alignment) master.alignment = alignment;
    if (numFmt) master.numFmt = numFmt;
    for (let c = startIdx; c <= endIdx; c++) {
      const cell = sheet.getRow(row).getCell(c);
      if (fill) cell.fill = fill;
      if (border) {
        cell.border = {
          top: border.top,
          bottom: border.bottom,
          left: c === startIdx ? border.left : undefined,
          right: c === endIdx ? border.right : undefined,
        };
      }
    }
    return master;
  };

  const setMergedHeaderLabel = (colStart, colEnd, row, text) =>
    setMergedCell(colStart, colEnd, row, {
      value: text,
      font: { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF334155' } },
      alignment: { horizontal: 'left', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_LABEL_BG } },
      border: thinBorder,
    });

  const setMergedInputValue = (colStart, colEnd, row, value, format = null) =>
    setMergedCell(colStart, colEnd, row, {
      value,
      font: { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF0F172A' } },
      alignment: { horizontal: 'right', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_INPUT_BG } },
      border: mediumBorder,
      numFmt: format,
    });

  const setMergedCalcValue = (colStart, colEnd, row, formula, precalculated, format = null, fontColor = 'FF1E3A8A') =>
    setMergedCell(colStart, colEnd, row, {
      value: formula !== null ? { formula, result: precalculated } : precalculated,
      font: { name: FONT_NAME, size: 11, bold: true, color: { argb: fontColor } },
      alignment: { horizontal: 'right', vertical: 'middle' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_CALC_BG } },
      border: thinBorder,
      numFmt: format,
    });

  const lastAccRow = 6 + accumulationRows.length;
  const hasAccRows = accumulationRows.length > 0;
  const curMoExp = inputs.currentMonthlyExpense || Math.round((inputs.annualExpensesToday || 600000) / 12) || 50000;
  const preRetInf = (inputs.preRetirementInflation !== undefined ? inputs.preRetirementInflation : 8) / 100;
  const monthlyExpAtRet = Math.round(inputs.annualExpenses / 12);
  const targetRetAge = inputs.retirementAge || (inputs.currentAge + inputs.sipPeriodYears);
  const reqCorpusVal = summary.requiredRetirementCorpus || summary.finalAccumulationCorpus;

  // Row 2
  sheet.getRow(2).height = 24;
  setHeaderLabel('A2', 'SIP / Month');
  setInputValue('B2', inputs.monthlySip, CURRENCY_FMT);
  setHeaderLabel('C2', 'Initial Lumpsum');
  setInputValue('D2', inputs.lumpsum, CURRENCY_FMT);
  setHeaderLabel('E2', 'Total Investment');
  const totalInvFormula = hasAccRows ? `SUM(E7:E${lastAccRow})+D2` : `D2`;
  setCalcValue('F2', totalInvFormula, summary.totalInvested, CURRENCY_FMT);

  let curMoExpRef = 'I2';
  let preRetInfRef = 'M2';
  if (inputs.stepUpEnabled) {
    setHeaderLabel('G2', 'Annual Step-Up');
    if (inputs.stepUpType === 'percent') {
      setInputValue('H2', inputs.stepUpValue / 100, PERCENT_FMT);
    } else {
      setInputValue('H2', inputs.stepUpValue, CURRENCY_FMT);
    }
    setMergedHeaderLabel('I', 'J', 2, 'Current Mo. Exp');
    setInputValue('K2', curMoExp, CURRENCY_FMT);
    setMergedHeaderLabel('L', 'M', 2, 'Pre-Ret Inflation');
    setInputValue('N2', preRetInf, PERCENT_FMT);
    curMoExpRef = 'K2';
    preRetInfRef = 'N2';
  } else {
    setMergedHeaderLabel('G', 'H', 2, 'Current Mo. Exp');
    setMergedInputValue('I', 'J', 2, curMoExp, CURRENCY_FMT);
    setMergedHeaderLabel('K', 'L', 2, 'Pre-Ret Inflation');
    setMergedInputValue('M', 'N', 2, preRetInf, PERCENT_FMT);
  }

  // Row 3
  sheet.getRow(3).height = 24;
  setHeaderLabel('A3', 'SIP Period (Years)');
  setInputValue('B3', inputs.sipPeriodYears);
  setHeaderLabel('C3', 'Expected Return');
  setInputValue('D3', inputs.expectedReturn / 100, PERCENT_FMT);

  // E3:F3 - Annual Household Expenses at Retirement (Formula connected to I3)
  setHeaderLabel('E3', 'Annual Exp @ Ret');
  const cellF3 = sheet.getCell('F3');
  const annualExpInit = (isThreeFund && summary.initialAnnualExpense !== undefined) ? summary.initialAnnualExpense : inputs.annualExpenses;
  const monthlyExpInit = Math.round(annualExpInit / 12);
  cellF3.value = (isThreeFund && inputs.useManualAnnualExpense)
    ? annualExpInit
    : { formula: `I3*12`, result: annualExpInit };
  cellF3.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: 'FF0F172A' } };
  cellF3.alignment = { horizontal: 'right', vertical: 'middle' };
  cellF3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_INPUT_BG } };
  cellF3.border = mediumBorder;
  cellF3.numFmt = CURRENCY_FMT;

  // G3:J3 - Monthly Expense at Retirement
  setMergedHeaderLabel('G', 'H', 3, 'Monthly Exp @ Ret');
  let monthlyExpFormula = `ROUND(${curMoExpRef}*(1+${preRetInfRef})^B3, 0)`;
  if (isThreeFund) {
    const monthsToSwp = Math.max(0, (((summary.swpStartYear || inputs.startYear) - inputs.startYear) * 12) + ((summary.swpStartMonth || inputs.startMonth) - inputs.startMonth));
    const yearsToSwp = monthsToSwp / 12;
    monthlyExpFormula = inputs.useManualAnnualExpense
      ? null
      : `ROUND(${curMoExpRef}*(1+${preRetInfRef})^${yearsToSwp}, 0)`;
  }
  setMergedCalcValue('I', 'J', 3, monthlyExpFormula, monthlyExpInit, CURRENCY_FMT);

  // K3:N3 - Required Retirement Corpus
  setMergedHeaderLabel('K', 'L', 3, 'Required Corpus');
  setMergedCalcValue('M', 'N', 3, null, reqCorpusVal, CURRENCY_FMT, 'FF0D9488');

  // Row 4
  sheet.getRow(4).height = 24;
  setHeaderLabel('A4', 'Current Age');
  setInputValue('B4', inputs.currentAge);
  setHeaderLabel('C4', 'SWP Return');
  setInputValue('D4', inputs.swpReturn / 100, PERCENT_FMT);
  setHeaderLabel('E4', 'Ret. Inflation');
  setInputValue('F4', inputs.inflation / 100, PERCENT_FMT);

  // G4:J4 - Retirement Age
  setMergedHeaderLabel('G', 'H', 4, 'Retirement Age');
  const displayRetAge = (isThreeFund && summary.swpStartAge !== undefined) ? summary.swpStartAge : targetRetAge;
  setMergedCalcValue('I', 'J', 4, (summary.growthPauseYears > 0 || (isThreeFund && summary.defermentGapMonths > 0)) ? null : `B4+B3`, displayRetAge);

  // K4:N4 - Final Projected Corpus
  setMergedHeaderLabel('K', 'L', 4, 'Projected Corpus');
  const projectedSwpCorpus = (isThreeFund && summary.corpusAtSwpStart !== undefined) ? summary.corpusAtSwpStart : summary.finalAccumulationCorpus;
  const projectedCorpusBaseRef = hasAccRows ? `G${lastAccRow}` : `D2`;
  const projectedCorpusFormula = (isThreeFund && summary.defermentGapMonths > 0)
    ? `${projectedCorpusBaseRef}*(1+D3/12)^${summary.defermentGapMonths}`
    : projectedCorpusBaseRef;
  setMergedCalcValue('M', 'N', 4, projectedCorpusFormula, projectedSwpCorpus, CURRENCY_FMT);

  // ROW 5: SECTION HEADERS
  sheet.getRow(5).height = 28;
  sheet.mergeCells('A5:H5');
  const accHead = sheet.getCell('A5');
  accHead.value = 'ACCUMULATION STAGE';
  accHead.font = { name: FONT_NAME, size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  accHead.alignment = { horizontal: 'center', vertical: 'middle' };
  accHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E7D32' } }; // Deep Green
  accHead.border = thinBorder;

  sheet.mergeCells('I5:N5');
  const retHead = sheet.getCell('I5');
  retHead.value = 'RETIREMENT / SWP STAGE';
  retHead.font = { name: FONT_NAME, size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  retHead.alignment = { horizontal: 'center', vertical: 'middle' };
  retHead.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD97706' } }; // Deep Amber
  retHead.border = thinBorder;

  // ROW 6: TABLE COLUMN HEADERS
  sheet.getRow(6).height = 30;
  const accReturnText = `${inputs.expectedReturn}%`;
  const colHeadersAcc = [
    { col: 'A', text: 'Year' },
    { col: 'B', text: 'Amount @ Start of Year' },
    { col: 'C', text: 'Future Expense' },
    { col: 'D', text: 'Monthly SIP Amt' },
    { col: 'E', text: 'Amt Invested Each Year' },
    { col: 'F', text: `Gain / Yr (${accReturnText})` },
    { col: 'G', text: 'Amt @ Yr End' },
    { col: 'H', text: 'Your Age' },
  ];

  colHeadersAcc.forEach(({ col, text }) => {
    const c = sheet.getCell(`${col}6`);
    c.value = text;
    c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF000000' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_ACC_HEADER } };
    c.border = thinBorder;
  });

  const swpReturnText = `${inputs.swpReturn}%`;
  const colHeadersRet = [
    { col: 'I', text: 'Your Age' },
    { col: 'J', text: 'Amount @ Year Beginning' },
    { col: 'K', text: isThreeFund ? 'Total Gain (3 Funds)' : `Gain @ ${swpReturnText} / Annum` },
    { col: 'L', text: 'Inflation' },
    { col: 'M', text: 'Annual Household Expenses' },
    { col: 'N', text: 'Amount @ Year End' },
  ];

  colHeadersRet.forEach(({ col, text }) => {
    const c = sheet.getCell(`${col}6`);
    c.value = text;
    c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF000000' } };
    c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_RET_HEADER } };
    c.border = thinBorder;
  });

  // Populate Table Data Rows (Starting at row 7)
  const maxRows = Math.max(accumulationRows.length, retirementRows.length);

  for (let i = 0; i < maxRows; i++) {
    const rowNum = 7 + i;
    sheet.getRow(rowNum).height = 20;

    // Accumulation Stage (Columns A - H)
    if (i < accumulationRows.length) {
      const acc = accumulationRows[i];

      // A: Year
      const cellA = sheet.getCell(`A${rowNum}`);
      if (inputs.startMonth && inputs.startMonth !== 1) {
        cellA.value = acc.yearLabel || `${acc.calendarYear}`;
      } else {
        if (i === 0) {
          cellA.value = inputs.startYear;
        } else {
          cellA.value = { formula: `A${rowNum - 1}+1`, result: acc.calendarYear };
        }
      }
      cellA.alignment = { horizontal: 'center', vertical: 'middle' };
      cellA.font = { name: FONT_NAME, size: 10 };
      cellA.border = thinBorder;

      // B: Amount @ Start of Year
      // Year 1: $D$2 (Initial Lumpsum)
      // Year N: G{r-1} (Amt @ Yr End of previous row)
      const cellB = sheet.getCell(`B${rowNum}`);
      if (i === 0) {
        cellB.value = { formula: `$D$2`, result: acc.startAmount };
      } else {
        cellB.value = { formula: `G${rowNum - 1}`, result: acc.startAmount };
      }
      cellB.alignment = { horizontal: 'right', vertical: 'middle' };
      cellB.font = { name: FONT_NAME, size: 10 };
      cellB.numFmt = CURRENCY_FMT;
      cellB.border = thinBorder;

      // C: Future Expense (Deducted from opening corpus)
      const cellC = sheet.getCell(`C${rowNum}`);
      cellC.value = acc.futureExpense || 0;
      cellC.alignment = { horizontal: 'right', vertical: 'middle' };
      cellC.font = { name: FONT_NAME, size: 10 };
      cellC.numFmt = CURRENCY_FMT;
      cellC.border = thinBorder;
      if (acc.hasCorpusError) {
        cellC.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
        cellC.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FFDC2626' } };
      }

      // D: Monthly SIP Amt
      const cellD = sheet.getCell(`D${rowNum}`);
      if (acc.isSipActive === false) {
        cellD.value = 0;
      } else if (i === 0) {
        cellD.value = { formula: `$B$2`, result: acc.monthlySip };
      } else {
        if (inputs.stepUpEnabled) {
          if (inputs.stepUpType === 'percent') {
            cellD.value = { formula: `ROUND(D${rowNum - 1}*(1+$H$2), 0)`, result: acc.monthlySip };
          } else {
            cellD.value = { formula: `D${rowNum - 1}+$H$2`, result: acc.monthlySip };
          }
        } else {
          cellD.value = { formula: `$B$2`, result: acc.monthlySip };
        }
      }
      cellD.alignment = { horizontal: 'right', vertical: 'middle' };
      cellD.font = { name: FONT_NAME, size: 10 };
      cellD.numFmt = CURRENCY_FMT;
      cellD.border = thinBorder;

      // E: Amt Invested Each Year (= D{rowNum} * 12)
      const cellE = sheet.getCell(`E${rowNum}`);
      cellE.value = { formula: `D${rowNum}*12`, result: acc.annualSip };
      cellE.alignment = { horizontal: 'right', vertical: 'middle' };
      cellE.font = { name: FONT_NAME, size: 10 };
      cellE.numFmt = CURRENCY_FMT;
      cellE.border = thinBorder;

      // F: Gain / Yr (= ((B{r} - C{r}) * $D$3) + (E{r} * ($D$3 / 2)))
      const cellF = sheet.getCell(`F${rowNum}`);
      cellF.value = { formula: `((B${rowNum}-C${rowNum})*$D$3)+(E${rowNum}*($D$3/2))`, result: acc.gain };
      cellF.alignment = { horizontal: 'right', vertical: 'middle' };
      cellF.font = { name: FONT_NAME, size: 10 };
      cellF.numFmt = CURRENCY_FMT;
      cellF.border = thinBorder;

      // G: Amt @ Yr End (= (B{r} - C{r}) + E{r} + F{r})
      const cellG = sheet.getCell(`G${rowNum}`);
      cellG.value = { formula: `(B${rowNum}-C${rowNum})+E${rowNum}+F${rowNum}`, result: acc.endAmount };
      cellG.alignment = { horizontal: 'right', vertical: 'middle' };
      cellG.font = { name: FONT_NAME, size: 10, bold: true };
      cellG.numFmt = CURRENCY_FMT;
      cellG.border = thinBorder;

      // H: Your Age
      const cellH = sheet.getCell(`H${rowNum}`);
      if (i === 0) {
        cellH.value = { formula: `$B$4`, result: acc.age };
      } else {
        cellH.value = { formula: `H${rowNum - 1}+1`, result: acc.age };
      }
      cellH.alignment = { horizontal: 'center', vertical: 'middle' };
      cellH.font = { name: FONT_NAME, size: 10, bold: true };
      cellH.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_ACC_AGE } };
      cellH.border = thinBorder;
    } else {
      // Empty accumulation cells for rows beyond accumulation stage
      ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].forEach(c => {
        const cell = sheet.getCell(`${c}${rowNum}`);
        cell.value = '';
        cell.border = thinBorder;
      });
    }

    // Retirement / SWP Stage (Columns I - N)
    if (i < retirementRows.length) {
      const ret = retirementRows[i];
      const isDepletedOrExhausted = ret.yearStatus === 'depleted' || ret.yearStatus === 'exhausted';

      // I: Your Age
      const cellI = sheet.getCell(`I${rowNum}`);
      if (i === 0) {
        // Points to age after last accumulation row, or Current/SWP Start Age if 0 accumulation years
        cellI.value = { formula: (hasAccRows && !isThreeFund) ? `H${lastAccRow}+1` : (isThreeFund ? `$I$4` : `$B$4`), result: ret.age };
      } else {
        cellI.value = { formula: `I${rowNum - 1}+1`, result: ret.age };
      }
      cellI.alignment = { horizontal: 'center', vertical: 'middle' };
      cellI.font = { name: FONT_NAME, size: 10, bold: true };
      cellI.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_RET_AGE } };
      cellI.border = thinBorder;

      // J: Amount @ Year Beginning
      const cellJ = sheet.getCell(`J${rowNum}`);
      if (i === 0) {
        cellJ.value = { formula: isThreeFund ? `$M$4` : (hasAccRows ? `G${lastAccRow}` : `$D$2`), result: ret.beginningCorpus };
      } else {
        cellJ.value = { formula: `N${rowNum - 1}`, result: ret.beginningCorpus };
      }
      cellJ.alignment = { horizontal: 'right', vertical: 'middle' };
      cellJ.font = { name: FONT_NAME, size: 10 };
      cellJ.numFmt = CURRENCY_FMT;
      cellJ.border = thinBorder;

      // K: Total Gain (3-Fund monthly sum on Sheet 2 when isThreeFund, else single-fund FV formula)
      const threeFundSheetName = '3-Fund Monthly Breakdown';
      const mStartRow = 6 + (i * 12);
      const mEndRow = mStartRow + 11;
      const cellK = sheet.getCell(`K${rowNum}`);
      if (isThreeFund) {
        cellK.value = {
          formula: `SUM('${threeFundSheetName}'!O${mStartRow}:O${mEndRow})`,
          result: ret.gain,
        };
      } else if (isDepletedOrExhausted) {
        cellK.value = ret.gain;
      } else {
        cellK.value = {
          formula: `IF(J${rowNum}<=0, 0, MAX(0, FV($D$4/12, 12, M${rowNum}/12, -J${rowNum}, 1) - J${rowNum} + M${rowNum}))`,
          result: ret.gain,
        };
      }
      cellK.alignment = { horizontal: 'right', vertical: 'middle' };
      cellK.font = { name: FONT_NAME, size: 10 };
      cellK.numFmt = CURRENCY_FMT;
      cellK.border = thinBorder;

      // L: Inflation
      const cellL = sheet.getCell(`L${rowNum}`);
      cellL.value = { formula: `$F$4`, result: inputs.inflation / 100 };
      cellL.alignment = { horizontal: 'center', vertical: 'middle' };
      cellL.font = { name: FONT_NAME, size: 10 };
      cellL.numFmt = PERCENT_FMT;
      cellL.border = thinBorder;

      // M: Annual Household Expenses (matches website schedule in all years)
      const cellM = sheet.getCell(`M${rowNum}`);
      if (i === 0) {
        cellM.value = { formula: `$F$3`, result: ret.householdExpense };
      } else {
        cellM.value = isThreeFund
          ? { formula: `M${rowNum - 1}*(1+L${rowNum})`, result: ret.householdExpense }
          : { formula: `IF(J${rowNum}<=0, 0, M${rowNum - 1}*(1+L${rowNum}))`, result: ret.householdExpense };
      }
      cellM.alignment = { horizontal: 'right', vertical: 'middle' };
      cellM.font = { name: FONT_NAME, size: 10 };
      cellM.numFmt = CURRENCY_FMT;
      cellM.border = thinBorder;

      // N: Amount @ Year End
      const cellN = sheet.getCell(`N${rowNum}`);
      if (isThreeFund) {
        cellN.value = {
          formula: `'${threeFundSheetName}'!S${mEndRow}`,
          result: ret.endCorpus,
        };
      } else {
        cellN.value = { formula: `IF(J${rowNum}<=0, 0, MAX(0, J${rowNum}+K${rowNum}-M${rowNum}))`, result: ret.endCorpus };
      }
      cellN.alignment = { horizontal: 'right', vertical: 'middle' };
      cellN.font = { name: FONT_NAME, size: 10, bold: true };
      cellN.numFmt = CURRENCY_FMT;
      cellN.border = thinBorder;

      if (isDepletedOrExhausted) {
        cellN.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_EXHAUSTED_BG } };
        cellN.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: COLOR_EXHAUSTED_TEXT } };
      }
    }
  }

  // Summary footer note
  const footerRow = 7 + maxRows + 1;
  sheet.mergeCells(`A${footerRow}:N${footerRow}`);
  const footerCell = sheet.getCell(`A${footerRow}`);
  footerCell.value = 'Disclaimer: This calculator is an illustration based on the assumptions entered. Actual investment returns, inflation, and expenses may vary. This calculation does not guarantee future returns.';
  footerCell.font = { name: FONT_NAME, size: 9, italic: true, color: { argb: 'FF64748B' } };
  footerCell.alignment = { horizontal: 'left', vertical: 'middle' };

  // Sheet 2: Full Month-by-Month 3-Fund SWP Breakdown (SIP-Based 3-Fund SWP Mode ONLY)
  if (isThreeFund && retirementRows && retirementRows.length > 0) {
    const tfSheet = workbook.addWorksheet('3-Fund Monthly Breakdown', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 5 }],
      properties: { defaultRowHeight: 20 },
    });

    tfSheet.columns = [
      { key: 'A', width: 24 }, // SWP Year
      { key: 'B', width: 16 }, // Month
      { key: 'C', width: 20 }, // 36-Mo Reserve Target
      { key: 'D', width: 18 }, // Opening Equity
      { key: 'E', width: 18 }, // Opening BAF
      { key: 'F', width: 18 }, // Opening Liquid
      { key: 'G', width: 18 }, // Eq -> BAF
      { key: 'H', width: 18 }, // BAF -> Liq
      { key: 'I', width: 18 }, // BAF Refill
      { key: 'J', width: 18 }, // Household Withdrawal
      { key: 'K', width: 18 }, // Additional Expense
      { key: 'L', width: 17 }, // Equity Gain
      { key: 'M', width: 17 }, // BAF Gain
      { key: 'N', width: 17 }, // Liquid Gain
      { key: 'O', width: 18 }, // Total Monthly Gain
      { key: 'P', width: 18 }, // Closing Equity
      { key: 'Q', width: 18 }, // Closing BAF
      { key: 'R', width: 18 }, // Closing Liquid
      { key: 'S', width: 20 }, // Total Ending Corpus
    ];

    tfSheet.mergeCells('A1:S1');
    const tfTitle = tfSheet.getCell('A1');
    tfTitle.value = 'THREE-FUND SWP MONTH-BY-MONTH BREAKDOWN  (EQUITY → BALANCED ADVANTAGE → LIQUID → CLIENT)';
    tfTitle.font = { name: FONT_NAME, size: 12, bold: true, color: { argb: COLOR_TITLE_TEXT } };
    tfTitle.alignment = { horizontal: 'center', vertical: 'middle' };
    tfTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_TITLE_BG } };
    tfSheet.getRow(1).height = 32;

    const setTfLabel = (ref, txt) => {
      const c = tfSheet.getCell(ref);
      c.value = txt;
      c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF334155' } };
      c.alignment = { horizontal: 'left', vertical: 'middle' };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_LABEL_BG } };
      c.border = thinBorder;
    };
    const setTfParam = (ref, val, fmt) => {
      const c = tfSheet.getCell(ref);
      c.value = val;
      c.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF0F172A' } };
      c.alignment = { horizontal: 'right', vertical: 'middle' };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_INPUT_BG } };
      c.border = mediumBorder;
      if (fmt) c.numFmt = fmt;
    };

    tfSheet.getRow(2).height = 22;
    setTfLabel('A2', 'Equity Return');
    setTfParam('B2', (inputs.equityReturn !== undefined ? inputs.equityReturn : 12) / 100, PERCENT_FMT);
    setTfLabel('C2', 'BAF Return');
    setTfParam('D2', (inputs.bafReturn !== undefined ? inputs.bafReturn : 10) / 100, PERCENT_FMT);
    setTfLabel('E2', 'Liquid Return');
    setTfParam('F2', (inputs.liquidReturn !== undefined ? inputs.liquidReturn : 5) / 100, PERCENT_FMT);
    setTfLabel('G2', 'Equity Alloc %');
    setTfParam('H2', (inputs.equityAllocation !== undefined ? inputs.equityAllocation : 60) / 100, PERCENT_FMT);
    setTfLabel('I2', 'BAF Alloc %');
    setTfParam('J2', (inputs.bafAllocation !== undefined ? inputs.bafAllocation : 20) / 100, PERCENT_FMT);
    setTfLabel('K2', 'Liquid Alloc %');
    setTfParam('L2', (inputs.liquidAllocation !== undefined ? inputs.liquidAllocation : 20) / 100, PERCENT_FMT);

    tfSheet.getRow(3).height = 10;
    tfSheet.getRow(4).height = 10;

    tfSheet.getRow(5).height = 28;
    const tfHeaders = [
      'SWP Year (Age)', 'Month', '36-Mo Reserve Target',
      'Opening Equity', 'Opening BAF', 'Opening Liquid',
      'Eq → BAF Transfer', 'BAF → Liq Transfer', 'BAF Refill (from Eq)',
      'Household Withdrawal', 'Additional Goal Exp',
      `Equity Gain (${inputs.equityReturn ?? 12}%)`, `BAF Gain (${inputs.bafReturn ?? 10}%)`, `Liquid Gain (${inputs.liquidReturn ?? 5}%)`,
      'Total Monthly Gain', 'Closing Equity', 'Closing BAF', 'Closing Liquid', 'Total Ending Corpus',
    ];
    tfHeaders.forEach((txt, idx) => {
      const cell = tfSheet.getRow(5).getCell(idx + 1);
      cell.value = txt;
      cell.font = { name: FONT_NAME, size: 10, bold: true, color: { argb: 'FF000000' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx >= 11 ? COLOR_RET_HEADER : COLOR_LABEL_BG } };
      cell.border = thinBorder;
    });

    let tfRow = 6;
    retirementRows.forEach((yrRow) => {
      (yrRow.months || []).forEach((m) => {
        tfSheet.getRow(tfRow).height = 19;
        const isFirstMonthEver = tfRow === 6;

        const cA = tfSheet.getCell(`A${tfRow}`);
        cA.value = `Yr ${yrRow.yearNumber} (${yrRow.yearLabel || yrRow.calendarYear}) • Age ${yrRow.age}`;
        cA.font = { name: FONT_NAME, size: 9.5, bold: true };
        cA.alignment = { horizontal: 'left', vertical: 'middle' };
        cA.border = thinBorder;

        const cB = tfSheet.getCell(`B${tfRow}`);
        cB.value = m.monthLabel ? `M${m.month} (${m.monthLabel})` : `Month ${m.month}`;
        cB.font = { name: FONT_NAME, size: 9.5 };
        cB.alignment = { horizontal: 'center', vertical: 'middle' };
        cB.border = thinBorder;

        const setNum = (col, val, bold = false, colorArgb = null) => {
          const cell = tfSheet.getCell(`${col}${tfRow}`);
          cell.value = val;
          cell.font = { name: FONT_NAME, size: 9.5, bold, ...(colorArgb ? { color: { argb: colorArgb } } : {}) };
          cell.alignment = { horizontal: 'right', vertical: 'middle' };
          cell.numFmt = CURRENCY_FMT;
          cell.border = thinBorder;
          return cell;
        };

        setNum('C', m.reserve36m);
        setNum('D', isFirstMonthEver ? m.equityOpen : { formula: `P${tfRow - 1}`, result: m.equityOpen });
        setNum('E', isFirstMonthEver ? m.bafOpen : { formula: `Q${tfRow - 1}`, result: m.bafOpen });
        setNum('F', isFirstMonthEver ? m.liquidOpen : { formula: `R${tfRow - 1}`, result: m.liquidOpen });
        setNum('G', m.transferEqToBaf);
        setNum('H', m.transferBafToLiq);
        setNum('I', m.bafRefilledFromEq || 0);
        setNum('J', m.householdWithdrawal, false, 'FF991B1B');
        setNum('K', m.additionalExpensePaid || 0, false, 'FF991B1B');
        setNum('L', { formula: `MAX(0, D${tfRow}-G${tfRow})*($B$2/12)`, result: m.equityGain }, false, 'FF15803D');
        setNum('M', { formula: `MAX(0, E${tfRow}+G${tfRow}-H${tfRow})*($D$2/12)`, result: m.bafGain }, false, 'FF15803D');
        setNum('N', { formula: `MAX(0, F${tfRow}+H${tfRow}-J${tfRow}-K${tfRow})*($F$2/12)`, result: m.liquidGain }, false, 'FF15803D');
        setNum('O', { formula: `L${tfRow}+M${tfRow}+N${tfRow}`, result: m.monthlyGain }, true, 'FF061C41');
        setNum('P', { formula: `MAX(0, D${tfRow}-G${tfRow})+L${tfRow}`, result: m.equityClose });
        setNum('Q', { formula: `MAX(0, E${tfRow}+G${tfRow}-H${tfRow})+M${tfRow}`, result: m.bafClose });
        setNum('R', { formula: `MAX(0, F${tfRow}+H${tfRow}-J${tfRow}-K${tfRow})+N${tfRow}`, result: m.liquidClose });
        setNum('S', { formula: `P${tfRow}+Q${tfRow}+R${tfRow}`, result: m.closingCorpus }, true, 'FF061C41');

        tfRow += 1;
      });
    });
  }

  return workbook;
}

/**
 * Browser download helper
 */
export async function downloadExcelFile(planData, filename = 'Financial_Plan_SIP_SWP.xlsx') {
  const workbook = await generateExcelWorkbook(planData);
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
