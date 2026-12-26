import {
  calculateFinancialPlan,
  calculateSipThreeFundPlan,
  calculateRequiredRetirementCorpus,
  calculateRequiredMonthlySip,
  reverseEngineerRetirementGoal,
  formatYearPeriod,
  formatPeriodSpan,
  MONTH_NAMES_SHORT,
  MONTH_NAMES_FULL,
} from './calculator.js';
import { downloadExcelFile } from './excelExport.js';
import { downloadFinancialProjectionPdf } from './pdfReport.js';
import { renderCharts, generateChartImagesForReport } from './chartManager.js';
import {
  formatINR,
  formatCompactINR,
  formatPercent,
  parseNumberInput
} from './utils/formatters.js';

// Planning Mode State ('goal' | 'sip' | 'report')
let currentPlanningMode = 'goal';
const modeGoalBtn = document.getElementById('modeGoalBtn');
const modeSipBtn = document.getElementById('modeSipBtn');
const modeReportBtn = document.getElementById('modeReportBtn');

// Card 4: Report Scenario Analysis & PDF Export Elements
const reportScenarioCard = document.getElementById('reportScenarioCard');
const addScenarioBtn = document.getElementById('addScenarioBtn');
const scenariosListContainer = document.getElementById('scenariosListContainer');
const includeBreakdownSwitch = document.getElementById('includeBreakdownSwitch');
const reportStructureBreakdownItem = document.getElementById('reportStructureBreakdownItem');
const reportPageCountBadge = document.getElementById('reportPageCountBadge');
const generatePdfBtn = document.getElementById('generatePdfBtn');
const generatePdfNavBtn = document.getElementById('generatePdfNavBtn');
const quickGeneratePdfBtn = document.getElementById('quickGeneratePdfBtn');
const reportStructureStepUpItem = document.getElementById('reportStructureStepUpItem');

let reportScenarios = [12]; // Default: single scenario @ 12%

// Card 1: Retirement Goal & Lifestyle Elements
const currentAgeEl = document.getElementById('currentAge');
const currentAgeHelp = document.getElementById('currentAgeHelp');
const retirementAgeEl = document.getElementById('retirementAge');
const retirementAgeBadge = document.getElementById('retirementAgeBadge');
const currentMonthlyExpenseEl = document.getElementById('currentMonthlyExpense');
const currentMonthlyExpenseWords = document.getElementById('currentMonthlyExpenseWords');
const preRetirementInflationEl = document.getElementById('preRetirementInflation');
const preRetirementInflationHelp = document.getElementById('preRetirementInflationHelp');
const retirementSustainabilityYearsEl = document.getElementById('retirementSustainabilityYears');
const sustainabilityHelp = document.getElementById('sustainabilityHelp');
const sustainabilityPresetChips = document.getElementById('sustainabilityPresetChips');

// Card 1: Estimated Lifestyle at Retirement Box
const dispHouseholdHorizon = document.getElementById('dispHouseholdHorizon');
const dispMonthlyExpenseAtRetirement = document.getElementById('dispMonthlyExpenseAtRetirement');
const dispAnnualExpenseAtRetirement = document.getElementById('dispAnnualExpenseAtRetirement');
const dispHouseholdCompoundingNote = document.getElementById('dispHouseholdCompoundingNote');

// Card 2: Investment Inputs Elements
const sipCurrentAgeGroup = document.getElementById('sipCurrentAgeGroup');
const sipCurrentAgeEl = document.getElementById('sipCurrentAge');
const sipCurrentAgeHelp = document.getElementById('sipCurrentAgeHelp');
const sipRetirementAgeGroup = document.getElementById('sipRetirementAgeGroup');
const sipRetirementAgeEl = document.getElementById('sipRetirementAge');
const sipRetirementAgeBadge = document.getElementById('sipRetirementAgeBadge');
const directLumpsumSwpBar = document.getElementById('directLumpsumSwpBar');
const directLumpsumSwpBtn = document.getElementById('directLumpsumSwpBtn');
const monthlySipEl = document.getElementById('monthlySip');
const monthlySipLabelText = document.getElementById('monthlySipLabelText');
const sipModeBadge = document.getElementById('sipModeBadge');
const monthlySipWords = document.getElementById('monthlySipWords');
const sipPeriodYearsEl = document.getElementById('sipPeriodYears');
const sipPeriodYearsLabel = document.getElementById('sipPeriodYearsLabel');
const sipPeriodYearsSubHint = document.getElementById('sipPeriodYearsSubHint');
const sipMonthsWords = document.getElementById('sipMonthsWords');
const lumpsumEl = document.getElementById('lumpsum');
const lumpsumWords = document.getElementById('lumpsumWords');
const expectedReturnEl = document.getElementById('expectedReturn');
const startMonthEl = document.getElementById('startMonth');
const startMonthHelp = document.getElementById('startMonthHelp');
const startYearEl = document.getElementById('startYear');
const startYearHelp = document.getElementById('startYearHelp');

// Card 3: Retirement / SWP Assumptions Elements
const annualExpensesEl = document.getElementById('annualExpenses');
const annualExpensesSubHint = document.getElementById('annualExpensesSubHint');
const annualExpensesWords = document.getElementById('annualExpensesWords');
const inflationEl = document.getElementById('inflation');
const swpReturnEl = document.getElementById('swpReturn');
const swpReturnGroup = document.getElementById('swpReturnGroup');
const projectionYearsEl = document.getElementById('projectionYears');

// Card 3: SIP-Based Three-Fund SWP & Withdrawal Date Elements
const sipThreeFundSection = document.getElementById('sipThreeFundSection');
const sipCurrentMonthlyExpenseEl = document.getElementById('sipCurrentMonthlyExpense');
const sipCurrentMonthlyExpenseWords = document.getElementById('sipCurrentMonthlyExpenseWords');
const sipPreRetirementInflationEl = document.getElementById('sipPreRetirementInflation');
const swpStartMonthEl = document.getElementById('swpStartMonth');
const swpStartYearEl = document.getElementById('swpStartYear');
const swpStartMonthHelp = document.getElementById('swpStartMonthHelp');
const swpStartDateHelp = document.getElementById('swpStartDateHelp');
const sipSwpDurationYearsEl = document.getElementById('sipSwpDurationYears');
const sipSwpDurationHelp = document.getElementById('sipSwpDurationHelp');
const eqAllocPercentEl = document.getElementById('eqAllocPercent');
const eqReturnPercentEl = document.getElementById('eqReturnPercent');
const eqInitialCorpusText = document.getElementById('eqInitialCorpusText');
const bafAllocPercentEl = document.getElementById('bafAllocPercent');
const bafReturnPercentEl = document.getElementById('bafReturnPercent');
const bafInitialCorpusText = document.getElementById('bafInitialCorpusText');
const liqAllocPercentEl = document.getElementById('liqAllocPercent');
const liqReturnPercentEl = document.getElementById('liqReturnPercent');
const liqInitialCorpusText = document.getElementById('liqInitialCorpusText');
const threeFundAllocTotalBadge = document.getElementById('threeFundAllocTotalBadge');
const dispReserve36mVal = document.getElementById('dispReserve36mVal');
const dispReserveCoverageStatus = document.getElementById('dispReserveCoverageStatus');
const retTableHead = document.getElementById('retTableHead');

// Card 3: Required Retirement Corpus Highlight Box
const dispRequiredCorpus = document.getElementById('dispRequiredCorpus');
const dispRequiredCorpusWords = document.getElementById('dispRequiredCorpusWords');
const dispRequiredCorpusDetailText = document.getElementById('dispRequiredCorpusDetailText');
const dispRequiredCorpusDurationBadge = document.getElementById('dispRequiredCorpusDurationBadge');
const dispCorpusStatusPill = document.getElementById('dispCorpusStatusPill');
const dispCorpusStatusIcon = document.getElementById('dispCorpusStatusIcon');
const dispCorpusStatusText = document.getElementById('dispCorpusStatusText');

// Hero Roadmap Banner Elements
const roadmapHeroBanner = document.getElementById('roadmapHeroBanner');
const roadmapModeBadge = document.getElementById('roadmapModeBadge');
const roadmapTimelineBadge = document.getElementById('roadmapTimelineBadge');
const roadmapStatusBadge = document.getElementById('roadmapStatusBadge');
const roadmapSipLabel = document.getElementById('roadmapSipLabel');
const roadmapSipVal = document.getElementById('roadmapSipVal');
const roadmapSipSub = document.getElementById('roadmapSipSub');
const roadmapCorpusLabel = document.getElementById('roadmapCorpusLabel');
const roadmapCorpusVal = document.getElementById('roadmapCorpusVal');
const roadmapCorpusSub = document.getElementById('roadmapCorpusSub');
const roadmapExpenseVal = document.getElementById('roadmapExpenseVal');
const roadmapExpenseSub = document.getElementById('roadmapExpenseSub');
const roadmapLumpVal = document.getElementById('roadmapLumpVal');
const roadmapLumpSub = document.getElementById('roadmapLumpSub');
const roadmapSustainVal = document.getElementById('roadmapSustainVal');
const roadmapSustainSub = document.getElementById('roadmapSustainSub');

// Step-Up SIP Elements
const stepUpCheckbox = document.getElementById('stepUpCheckbox');
const stepUpToggleCard = document.getElementById('stepUpToggleCard');
const stepUpHeaderRow = document.getElementById('stepUpHeaderRow');
const stepUpFieldsWrapper = document.getElementById('stepUpFieldsWrapper');
const stepUpValue = document.getElementById('stepUpValue');
const stepUpPrefix = document.getElementById('stepUpPrefix');
const stepUpSuffix = document.getElementById('stepUpSuffix');
const stepUpModeHint = document.getElementById('stepUpModeHint');
const stepUpHelpText = document.getElementById('stepUpHelpText');
const unitBtnPercent = document.getElementById('unitBtnPercent');
const unitBtnRupee = document.getElementById('unitBtnRupee');
let currentStepUpMode = 'percent'; // 'percent' or 'amount'

// Future Expenses Elements
const futureExpenseCheckbox = document.getElementById('futureExpenseCheckbox');
const futureExpenseToggleCard = document.getElementById('futureExpenseToggleCard');
const futureExpenseFieldsWrapper = document.getElementById('futureExpenseFieldsWrapper');
const feStartYearEl = document.getElementById('feStartYear');
const feEndYearEl = document.getElementById('feEndYear');
const feQuickFillAmount = document.getElementById('feQuickFillAmount');
const feApplyQuickFillBtn = document.getElementById('feApplyQuickFillBtn');
const feYearsInputsList = document.getElementById('feYearsInputsList');
const thFutureExpense = document.getElementById('thFutureExpense');

// Future expense state dictionary { [year]: number } and reasons { [year]: string }
const futureExpensesMap = {};
const futureExpenseReasonsMap = {};

let isSyncingGoalFlow = false;
let swpStartDateManuallyEdited = false;
let sipManualAnnualExpOverride = false;

// Action Buttons
const calculateBtn = document.getElementById('calculateBtn');
const calculateBtnText = document.getElementById('calculateBtnText');
const viewTablesBtn = document.getElementById('viewTablesBtn');
const downloadExcelBtn = document.getElementById('downloadExcelBtn');
const quickDownloadExcelBtn = document.getElementById('quickDownloadExcelBtn');

// Client Details Elements
const clientNameCard = document.getElementById('clientNameCard');
const clientNameInput = document.getElementById('clientNameInput');
const reportDateBadge = document.getElementById('reportDateBadge');

// KPI Snapshot Elements
const kpiTotalInvested = document.getElementById('kpiTotalInvested');
const kpiSipTotal = document.getElementById('kpiSipTotal');
const kpiLumpTotal = document.getElementById('kpiLumpTotal');
const kpiCorpus = document.getElementById('kpiCorpus');
const kpiGainMultiple = document.getElementById('kpiGainMultiple');
const kpiMonthlySip = document.getElementById('kpiMonthlySip');
const kpiSipPeriodYears = document.getElementById('kpiSipPeriodYears');
const kpiAnnualExpense = document.getElementById('kpiAnnualExpense');
const kpiMonthlyExpense = document.getElementById('kpiMonthlyExpense');
const kpiInflation = document.getElementById('kpiInflation');
const kpiSwpReturn = document.getElementById('kpiSwpReturn');
const kpiSustainabilityYears = document.getElementById('kpiSustainabilityYears');
const kpiSustainabilitySub = document.getElementById('kpiSustainabilitySub');
const kpiSustainabilityCard = document.getElementById('kpiSustainabilityCard');
const kpiStatusIcon = document.getElementById('kpiStatusIcon');
const kpiRetirementAge = document.getElementById('kpiRetirementAge');
const kpiCurrentAge = document.getElementById('kpiCurrentAge');

// Advisory Insights
const advisorySection = document.getElementById('advisorySection');
const insightIconBox = document.getElementById('insightIconBox');
const insightHeading = document.getElementById('insightHeading');
const insightText = document.getElementById('insightText');
const metaAccReturn = document.getElementById('metaAccReturn');
const metaSwpReturn = document.getElementById('metaSwpReturn');
const metaInflation = document.getElementById('metaInflation');
const metaWithdrawalRate = document.getElementById('metaWithdrawalRate');

// Tables
const thDynamicAccGain = document.getElementById('thDynamicAccGain');
const thDynamicGain = document.getElementById('thDynamicGain');
const accTableSubheader = document.getElementById('accTableSubheader');
const retTableSubheader = document.getElementById('retTableSubheader');
const accumulationTableBody = document.getElementById('accumulationTableBody');
const retirementTableBody = document.getElementById('retirementTableBody');

const accTableWrapper = document.getElementById('accTableWrapper');
const retTableWrapper = document.getElementById('retTableWrapper');
const dualTableContainer = document.getElementById('dualTableContainer');

const accRowCountText = document.getElementById('accRowCountText');
const retRowCountText = document.getElementById('retRowCountText');
const toggleAccExpandBtn = document.getElementById('toggleAccExpandBtn');
const toggleRetExpandBtn = document.getElementById('toggleRetExpandBtn');
// Mode-specific and Section Control Elements
const inputsSectionDesc = document.getElementById('inputsSectionDesc');
const inputsGridContainer = document.getElementById('inputsGridContainer');
const retirementGoalCard = document.getElementById('retirementGoalCard');
const investmentInputsCard = document.getElementById('investmentInputsCard');
const investmentCardTitle = document.getElementById('investmentCardTitle');
const investmentCardStagePill = document.getElementById('investmentCardStagePill');
const retirementSwpCard = document.getElementById('retirementSwpCard');
const sipActionButtonsRow = document.getElementById('sipActionButtonsRow');
const calculateSipBtn = document.getElementById('calculateSipBtn');
const calculateSipBtnText = document.getElementById('calculateSipBtnText');
const goalActionButtonsRow = document.getElementById('goalActionButtonsRow');
const viewSipTablesBtn = document.getElementById('viewSipTablesBtn');

const snapshotSectionTitle = document.getElementById('snapshotSectionTitle');
const snapshotSectionDesc = document.getElementById('snapshotSectionDesc');
const roadmapMetric3Label = document.getElementById('roadmapMetric3Label');
const roadmapMetric4Label = document.getElementById('roadmapMetric4Label');
const roadmapMetric5Label = document.getElementById('roadmapMetric5Label');

const kpiAnnualExpenseCard = document.getElementById('kpiAnnualExpenseCard');
const kpiInflationCard = document.getElementById('kpiInflationCard');
const kpiSwpReturnCard = document.getElementById('kpiSwpReturnCard');
const kpiRetirementAgeCard = document.getElementById('kpiRetirementAgeCard');
const kpiWealthGainCard = document.getElementById('kpiWealthGainCard');
const kpiTotalGain = document.getElementById('kpiTotalGain');
const kpiGainPercent = document.getElementById('kpiGainPercent');

const tablesSectionTitle = document.getElementById('tablesSectionTitle');
const tablesSectionDesc = document.getElementById('tablesSectionDesc');
const tableTabPills = document.getElementById('tableTabPills');

const chart2Card = document.getElementById('chart2Card');
const chart1Title = document.getElementById('chart1Title');
const chart1Sub = document.getElementById('chart1Sub');
const chart2Title = document.getElementById('chart2Title');
const chart2Sub = document.getElementById('chart2Sub');
const chartsSectionTitle = document.getElementById('chartsSectionTitle');
const chartsSectionDesc = document.getElementById('chartsSectionDesc');

let currentPlan = null;
let debounceTimeout = null;

/**
 * Synchronizes the Start Year and End Year select dropdowns for Future Expenses
 */
function syncFutureExpenseYearOptions() {
  if (!feStartYearEl || !feEndYearEl) return;
  const startYr = parseNumberInput(startYearEl ? startYearEl.value : 2026, 2026);
  const startMo = parseNumberInput(startMonthEl ? startMonthEl.value : 11, 11);
  const curAge = parseNumberInput(currentAgeEl ? currentAgeEl.value : 40, 40);
  const retAge = parseNumberInput(retirementAgeEl ? retirementAgeEl.value : 60, 60);
  const isSip = currentPlanningMode === 'sip';
  const sipYears = parseNumberInput(sipPeriodYearsEl ? sipPeriodYearsEl.value : 20, 20);
  const retSustainYears = isSip && sipSwpDurationYearsEl
    ? Math.max(1, parseNumberInput(sipSwpDurationYearsEl.value, 20))
    : parseNumberInput(retirementSustainabilityYearsEl ? retirementSustainabilityYearsEl.value : 20, 20);

  let maxFeYear = 0;
  if (futureExpensesMap) {
    Object.keys(futureExpensesMap).forEach((k) => {
      if (Number(futureExpensesMap[k]) > 0) {
        maxFeYear = Math.max(maxFeYear, Number(k));
      }
    });
  }
  const currentEndVal = Number(feEndYearEl.value) || 0;
  if (currentEndVal > 0) {
    maxFeYear = Math.max(maxFeYear, currentEndVal);
  }

  const horizon = Math.max(1, retAge - curAge);
  const baseAccYears = isSip ? Math.max(sipYears, horizon) : horizon;
  const totalAccYears = baseAccYears;
  const accEndYr = startYr + totalAccYears;
  const swpStartYr = (isSip && swpStartYearEl)
    ? Math.max(accEndYr, parseNumberInput(swpStartYearEl.value, accEndYr))
    : accEndYr;
  const maxPlanYear = Math.max(swpStartYr + retSustainYears - 1, maxFeYear);

  const prevStartVal = Number(feStartYearEl.value) || (startYr + 1);
  const prevEndVal = Number(feEndYearEl.value) || Math.min(startYr + 4, maxPlanYear);

  feStartYearEl.innerHTML = '';
  feEndYearEl.innerHTML = '';

  for (let y = startYr; y <= maxPlanYear; y++) {
    const yearIdx = y - startYr + 1;
    const yearPeriodLabel = formatYearPeriod(startMo, yearIdx, startYr);
    const age = curAge + (y - startYr);
    const isRetirement = y >= swpStartYr;
    const phaseLabel = isRetirement
      ? `Retirement Yr ${y - swpStartYr + 1}`
      : (y >= accEndYr ? `Deferred Growth Yr` : `SIP Yr ${yearIdx}`);
    const labelText = startMo !== 1
      ? `${yearPeriodLabel} (Age ${age} • ${phaseLabel})`
      : `${y} (Age ${age} • ${phaseLabel})`;

    const optStart = document.createElement('option');
    optStart.value = y;
    optStart.textContent = labelText;
    feStartYearEl.appendChild(optStart);

    const optEnd = document.createElement('option');
    optEnd.value = y;
    optEnd.textContent = labelText;
    feEndYearEl.appendChild(optEnd);
  }

  // Set selected values within valid bounds
  const clampedStart = Math.max(startYr, Math.min(prevStartVal, maxPlanYear));
  feStartYearEl.value = clampedStart;

  const clampedEnd = Math.max(clampedStart, Math.min(prevEndVal, maxPlanYear));
  feEndYearEl.value = clampedEnd;

  renderFutureExpenseYearInputs();
}

/**
 * Renders the year-by-year input rows for the chosen start & end year range
 */
function renderFutureExpenseYearInputs() {
  if (!feYearsInputsList || !feStartYearEl || !feEndYearEl) return;
  const startYr = parseNumberInput(startYearEl ? startYearEl.value : 2026, 2026);
  const startMo = parseNumberInput(startMonthEl ? startMonthEl.value : 11, 11);
  const curAge = parseNumberInput(currentAgeEl ? currentAgeEl.value : 40, 40);
  const retAge = parseNumberInput(retirementAgeEl ? retirementAgeEl.value : 60, 60);
  const isSip = currentPlanningMode === 'sip';
  const sipYears = parseNumberInput(sipPeriodYearsEl ? sipPeriodYearsEl.value : 20, 20);
  const horizon = Math.max(1, retAge - curAge);
  const totalAccYears = isSip ? Math.max(sipYears, horizon) : horizon;
  const accEndYr = startYr + totalAccYears;
  const swpStartYr = (isSip && swpStartYearEl)
    ? Math.max(accEndYr, parseNumberInput(swpStartYearEl.value, accEndYr))
    : accEndYr;

  let fromY = Number(feStartYearEl.value) || startYr;
  let toY = Number(feEndYearEl.value) || (startYr + 4);

  if (toY < fromY) {
    toY = fromY;
    feEndYearEl.value = toY;
  }

  let html = '';
  for (let y = fromY; y <= toY; y++) {
    const yearIdx = y - startYr + 1;
    const yearPeriodLabel = formatYearPeriod(startMo, yearIdx, startYr);
    const age = curAge + (y - startYr);
    const isRetirement = y >= swpStartYr;
    const phaseBadge = isRetirement
      ? `<span class="fe-phase-badge fe-phase-swp">Retirement (SWP Yr ${y - swpStartYr + 1})</span>`
      : (y >= accEndYr
        ? `<span class="fe-phase-badge fe-phase-sip">Pre-SWP Deferment</span>`
        : `<span class="fe-phase-badge fe-phase-sip">SIP Accumulation (Yr ${yearIdx})</span>`);
    const existingVal = futureExpensesMap[y] !== undefined && futureExpensesMap[y] > 0 ? futureExpensesMap[y] : '';
    const existingReason = futureExpenseReasonsMap[y] || '';
    html += `
      <div class="fe-year-row">
        <div class="fe-year-label">
          <span>${startMo !== 1 ? yearPeriodLabel : y}</span>
          <span class="fe-year-badge">Age ${age}</span>
          ${phaseBadge}
        </div>
        <div class="fe-year-inputs-group">
          <div class="fe-reason-input-wrap">
            <input type="text" class="snazzy-input fe-reason-input" data-year="${y}" value="${existingReason}" placeholder="Goal (e.g. Marriage)" />
          </div>
          <div class="input-control-wrap fe-year-input-wrap">
            <span class="input-symbol-prefix">₹</span>
            <input type="number" class="snazzy-input has-prefix fe-amount-input" data-year="${y}" value="${existingVal}" placeholder="0" min="0" step="5000" />
          </div>
        </div>
      </div>
    `;
  }

  feYearsInputsList.innerHTML = html;

  // Add event listeners to each year's amount input
  feYearsInputsList.querySelectorAll('.fe-amount-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const year = Number(e.target.dataset.year);
      const val = parseNumberInput(e.target.value, 0);
      futureExpensesMap[year] = val;
      syncGoalRetirementParameters({ source: 'futureExpense' });
    });
  });

  // Add event listeners to each year's reason input
  feYearsInputsList.querySelectorAll('.fe-reason-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      const year = Number(e.target.dataset.year);
      const reason = e.target.value.trim();
      futureExpenseReasonsMap[year] = reason;
      syncGoalRetirementParameters({ source: 'futureExpenseReason' });
    });
  });
}

/**
 * Renders the dynamic scenario input fields in the Scenario Analysis card
 */
function renderReportScenarios() {
  if (!scenariosListContainer) return;
  scenariosListContainer.innerHTML = '';

  reportScenarios.forEach((rate, idx) => {
    const row = document.createElement('div');
    row.className = 'scenario-input-row';

    const canDelete = reportScenarios.length > 1;

    row.innerHTML = `
      <div class="scenario-badge-wrap">
        <span class="scenario-badge">Scenario ${idx + 1}</span>
      </div>
      <div class="input-control-wrap scenario-input-wrap">
        <input
          type="number"
          class="snazzy-input has-suffix scenario-rate-input"
          data-index="${idx}"
          min="1"
          max="35"
          step="0.5"
          value="${rate}"
          placeholder="12"
        />
        <span class="input-symbol-suffix">% p.a.</span>
      </div>
      <button
        type="button"
        class="btn-delete-scenario ${canDelete ? '' : 'is-disabled'}"
        data-index="${idx}"
        title="${canDelete ? 'Remove this scenario' : 'At least one scenario is required'}"
        ${canDelete ? '' : 'disabled'}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;

    scenariosListContainer.appendChild(row);
  });

  // Attach input event listeners
  const inputs = scenariosListContainer.querySelectorAll('.scenario-rate-input');
  inputs.forEach((input) => {
    input.addEventListener('input', (e) => {
      const index = parseInt(e.target.dataset.index, 10);
      const val = parseFloat(e.target.value);
      if (!isNaN(val) && val > 0) {
        reportScenarios[index] = val;
      }
    });
  });

  // Attach delete button listeners
  const deleteBtns = scenariosListContainer.querySelectorAll('.btn-delete-scenario');
  deleteBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.currentTarget.dataset.index, 10);
      if (reportScenarios.length > 1) {
        reportScenarios.splice(index, 1);
        renderReportScenarios();
        updateReportStructurePageCount();
      }
    });
  });
}

/**
 * Updates the visual page count badge and breakdown item opacity in the report preview
 */
function updateReportStructurePageCount() {
  const isBreakdownOn = Boolean(includeBreakdownSwitch && includeBreakdownSwitch.checked);
  if (reportStructureBreakdownItem) {
    reportStructureBreakdownItem.style.opacity = isBreakdownOn ? '1' : '0.45';
  }
  if (reportPageCountBadge) {
    const pageCount = isBreakdownOn ? '2 Pages Total' : '1 Page Total';
    reportPageCountBadge.textContent = pageCount;
  }
}

/**
 * Toggles UI structure and element states between:
 * 1. 'goal': Comprehensive Goal-Based Retirement Planning (all 3 cards, reverse SIP solver, SWP schedule)
 * 2. 'sip': Pure SIP Calculator (Card 2 only, centered layout, pure accumulation schedule & charts)
 * 3. 'report': Financial Projection PDF Report generation mode
 */
function applyPlanningModeUI(mode) {
  currentPlanningMode = mode;
  const isSip = mode === 'sip';
  const isReport = mode === 'report';
  const isGoal = mode === 'goal';

  // Toggle segmented mode buttons
  if (modeGoalBtn) {
    modeGoalBtn.classList.toggle('active', isGoal);
    modeGoalBtn.setAttribute('aria-selected', isGoal ? 'true' : 'false');
  }
  if (modeSipBtn) {
    modeSipBtn.classList.toggle('active', isSip);
    modeSipBtn.setAttribute('aria-selected', isSip ? 'true' : 'false');
  }
  if (modeReportBtn) {
    modeReportBtn.classList.toggle('active', isReport);
    modeReportBtn.setAttribute('aria-selected', isReport ? 'true' : 'false');
  }

  // Section 1: Inputs grid layout & card visibility
  if (retirementGoalCard) {
    retirementGoalCard.style.display = isGoal ? '' : 'none';
  }
  if (retirementSwpCard) {
    retirementSwpCard.style.display = '';
    const card3StagePill = retirementSwpCard.querySelector('.card-stage-pill');
    if (card3StagePill) {
      card3StagePill.textContent = isSip ? 'Stage 2: 3-Fund SWP' : (isReport ? 'Stage 2: SWP Assumptions' : 'Stage 2: Income');
    }
    const card3TargetBadge = document.querySelector('.ret-corpus-target-badge');
    if (card3TargetBadge) {
      card3TargetBadge.textContent = (isSip || isReport) ? 'PROJECTED SWP SUSTAINABILITY' : 'REQUIRED RETIREMENT CORPUS';
    }
  }
  if (swpReturnGroup) {
    swpReturnGroup.style.display = isSip ? 'none' : '';
  }
  if (sipThreeFundSection) {
    sipThreeFundSection.style.display = isSip ? '' : 'none';
  }
  if (reportScenarioCard) {
    reportScenarioCard.style.display = isReport ? '' : 'none';
  }
  if (inputsGridContainer) {
    inputsGridContainer.classList.toggle('is-sip-mode', isSip);
  }

  // Card 2 title & styling
  if (investmentCardTitle) {
    if (isReport) {
      investmentCardTitle.textContent = 'SIP & Accumulation (Report Inputs)';
    } else {
      investmentCardTitle.textContent = isSip ? 'SIP Calculator (Wealth Accumulation)' : 'Investment Inputs (Accumulation)';
    }
  }
  if (investmentCardStagePill) {
    investmentCardStagePill.textContent = 'Stage 1: Growth';
  }

  // Current Age & Retirement Age in Card 2 for SIP and Report modes
  if (sipCurrentAgeGroup) {
    sipCurrentAgeGroup.style.display = (isSip || isReport) ? '' : 'none';
  }
  if (sipRetirementAgeGroup) {
    sipRetirementAgeGroup.style.display = (isSip || isReport) ? '' : 'none';
  }
  if (directLumpsumSwpBar) {
    directLumpsumSwpBar.style.display = isSip ? '' : 'none';
  }
  if (isSip || isReport) {
    if (sipCurrentAgeEl && currentAgeEl) {
      sipCurrentAgeEl.value = currentAgeEl.value;
    }
    if (sipRetirementAgeEl && retirementAgeEl) {
      sipRetirementAgeEl.value = retirementAgeEl.value;
    }
  } else {
    if (currentAgeEl && sipCurrentAgeEl) {
      currentAgeEl.value = sipCurrentAgeEl.value;
    }
    if (retirementAgeEl && sipRetirementAgeEl) {
      retirementAgeEl.value = sipRetirementAgeEl.value;
    }
  }
  if (sipPeriodYearsLabel) {
    sipPeriodYearsLabel.textContent = isGoal ? 'SIP Period' : 'SIP Contribution Duration';
  }
  if (sipPeriodYearsSubHint) {
    sipPeriodYearsSubHint.textContent = isGoal ? 'Years' : 'Active SIP Years';
  }

  // Monthly SIP label, badge & editable status
  if (monthlySipLabelText) {
    monthlySipLabelText.textContent = isGoal ? 'Required Monthly SIP' : 'Monthly SIP Amount';
  }
  if (sipModeBadge) {
    if (isReport) {
      sipModeBadge.textContent = '📄 Report Input';
      sipModeBadge.className = 'sip-mode-badge pill-blue';
    } else if (isSip) {
      sipModeBadge.textContent = '📈 Planned SIP';
      sipModeBadge.className = 'sip-mode-badge pill-green';
    } else {
      sipModeBadge.textContent = '🎯 Auto-Calculated';
      sipModeBadge.className = 'sip-mode-badge pill-gold';
    }
  }
  if (monthlySipEl) {
    monthlySipEl.readOnly = isGoal;
    monthlySipEl.classList.toggle('is-auto-calc', isGoal);
  }

  // Action buttons inside Card 2 and Card 3
  if (sipActionButtonsRow) {
    sipActionButtonsRow.style.display = isReport ? 'none' : 'block';
  }
  if (calculateSipBtnText) {
    calculateSipBtnText.textContent = isSip ? 'Calculate SIP Growth →' : 'Calculate Financial Plan →';
  }
  if (goalActionButtonsRow) {
    goalActionButtonsRow.style.display = isReport ? 'none' : 'block';
  }

  // Keep Client Name Card visible in Client View
  if (clientNameCard) {
    clientNameCard.classList.add('active');
  }

  // Step-up preview item state
  if (reportStructureStepUpItem && stepUpCheckbox) {
    reportStructureStepUpItem.style.opacity = stepUpCheckbox.checked ? '1' : '0.5';
  }

  // Section 1 description
  if (inputsSectionDesc) {
    if (isReport) {
      inputsSectionDesc.textContent = 'Financial Projection Report: generate a client-ready multi-page PDF proposal with customizable return scenarios, optional year-wise schedule, and retirement SWP longevity.';
      if (reportScenarios.length <= 1 && expectedReturnEl) {
        const currentRate = parseNumberInput(expectedReturnEl.value, 12);
        reportScenarios = [currentRate];
      }
      renderReportScenarios();
      updateReportStructurePageCount();
    } else if (isSip) {
      inputsSectionDesc.textContent = 'SIP Wealth Accumulation & SWP Calculator: calculate how your monthly SIP grows into a wealth corpus, and simulate your SWP retirement drawdown longevity.';
    } else {
      inputsSectionDesc.textContent = 'Goal-based retirement planning: determine the exact SIP required to sustain your lifestyle through retirement.';
    }
  }

  // Section 2: Snapshot Title & Descriptions
  if (snapshotSectionTitle) {
    snapshotSectionTitle.textContent = isSip ? 'Your Wealth Accumulation & SWP Roadmap' : 'Your Retirement Roadmap';
  }
  if (snapshotSectionDesc) {
    snapshotSectionDesc.textContent = isSip
      ? 'Comprehensive summary of your systematic investment plan: total contributions, wealth created, and SWP longevity.'
      : 'Comprehensive retirement plan summary: investment requirements, lifestyle inflation, and wealth sustainability.';
  }

  // Hero Banner Labels
  if (roadmapMetric3Label) {
    roadmapMetric3Label.textContent = isSip ? 'Total Investment' : 'Expense at Retirement';
  }
  if (roadmapMetric4Label) {
    roadmapMetric4Label.textContent = isSip ? 'Total Wealth Gain' : 'Lumpsum Contribution';
  }
  if (roadmapMetric5Label) {
    roadmapMetric5Label.textContent = isSip ? 'SWP Sustainability' : 'Retirement Sustainability';
  }

  // Snapshot KPI Cards Visibility
  const snapshotGrid = document.querySelector('.snapshot-cards-grid');
  if (snapshotGrid) {
    snapshotGrid.classList.toggle('is-sip-mode', isSip);
  }
  if (kpiAnnualExpenseCard) kpiAnnualExpenseCard.style.display = '';
  if (kpiInflationCard) kpiInflationCard.style.display = '';
  if (kpiSwpReturnCard) kpiSwpReturnCard.style.display = '';
  if (kpiSustainabilityCard) kpiSustainabilityCard.style.display = '';
  if (kpiRetirementAgeCard) kpiRetirementAgeCard.style.display = '';
  if (kpiWealthGainCard) kpiWealthGainCard.style.display = isSip ? 'flex' : 'none';

  // Section 3: Tables Section
  if (tableTabPills) tableTabPills.style.display = 'flex';
  if (retTableWrapper) retTableWrapper.style.display = 'flex';
  if (accTableWrapper) accTableWrapper.style.display = 'flex';
  if (dualTableContainer) {
    dualTableContainer.style.gridTemplateColumns = '1fr 1fr';
  }
  document.querySelectorAll('.table-tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === 'both');
  });
  if (tablesSectionTitle) {
    tablesSectionTitle.textContent = isSip ? 'SIP Wealth Accumulation & SWP Schedules' : 'Financial Projections & Schedules';
  }
  if (tablesSectionDesc) {
    tablesSectionDesc.textContent = isSip
      ? 'Side-by-side year-by-year schedule of your monthly SIP contributions, compounding wealth corpus, and SWP retirement drawdown sustainability.'
      : 'Detailed year-by-year accumulation growth and retirement systematic withdrawal plan schedule.';
  }

  // Section 4: Charts Section
  if (chartsSectionTitle) {
    chartsSectionTitle.textContent = isSip ? 'SIP Growth & Compounding Visualizer' : 'Projected Wealth Journey';
  }
  if (chartsSectionDesc) {
    chartsSectionDesc.textContent = isSip
      ? 'Visual trajectories illustrating your principal contributions vs compounding wealth returns.'
      : 'Visual trajectory tracking wealth accumulation, peak retirement corpus, and SWP longevity.';
  }
  if (chart1Title) {
    chart1Title.textContent = isSip ? 'Wealth Accumulation Trajectory' : 'Corpus Progression Trajectory (Accumulation → SWP Phase)';
  }
  if (chart1Sub) {
    chart1Sub.textContent = isSip ? 'Total Principal Invested vs Accumulated Corpus' : 'Principal Invested vs Projected Wealth';
  }
  if (chart2Card) {
    chart2Card.style.display = 'block';
  }
  if (chart2Title) {
    chart2Title.textContent = isSip ? 'Annual Investment vs Wealth Gain' : 'Inflation-Adjusted Household Expenses';
  }
  if (chart2Sub) {
    chart2Sub.textContent = isSip ? 'Annual SIP Contributions vs Annual Compounded Interest' : 'Rising Expenses vs Annual Portfolio Gains';
  }
}

/**
 * Core Orchestrator:
 * Connects the goal-based retirement workflow from Current Monthly Expense and Pre-Retirement Inflation
 * to Required Retirement Corpus and Required Monthly SIP.
 *
 * Current Household Expense
 * ↓ Pre-Retirement Inflation
 * Expense Required at Retirement
 * ↓ User-Defined Retirement Sustainability Period (Years)
 * Required Retirement Corpus (True Month-by-Month SWP backward simulation)
 * ↓ Lumpsum Contribution (flexible, 0 or any amount)
 * Required Monthly SIP (accumulation backward solver)
 * ↓ True Month-by-Month SWP Simulation
 */
/**
 * Validates current age and planned retirement age.
 * Does NOT mutate input values so user can freely backspace and type.
 * Shows instant error guidance if retirement age is empty or <= current age.
 */
function validateAgeInputs() {
  const isSip = currentPlanningMode === 'sip';
  const curAgeInput = isSip ? (sipCurrentAgeEl || currentAgeEl) : (currentAgeEl || sipCurrentAgeEl);
  const retAgeInput = isSip ? (sipRetirementAgeEl || retirementAgeEl) : (retirementAgeEl || sipRetirementAgeEl);

  const curAgeStr = curAgeInput ? curAgeInput.value.trim() : '';
  const retAgeStr = retAgeInput ? retAgeInput.value.trim() : '';

  const curBadge = isSip ? sipCurrentAgeHelp : currentAgeHelp;
  const retBadge = isSip ? sipRetirementAgeBadge : retirementAgeBadge;

  // Clear previous error states
  [currentAgeEl, sipCurrentAgeEl, retirementAgeEl, sipRetirementAgeEl].forEach((el) => {
    if (el) el.classList.remove('has-error');
  });
  if (retirementAgeBadge) retirementAgeBadge.classList.remove('has-error-text');
  if (sipRetirementAgeBadge) sipRetirementAgeBadge.classList.remove('has-error-text');

  // Validate Current Age
  if (curAgeStr === '') {
    [currentAgeEl, sipCurrentAgeEl].forEach((el) => el && el.classList.add('has-error'));
    if (curBadge) curBadge.textContent = '⚠️ Please enter current client age';
    return { isValid: false, reason: 'curAgeEmpty' };
  }
  const curAge = Number(curAgeStr);
  if (isNaN(curAge) || curAge < 1) {
    [currentAgeEl, sipCurrentAgeEl].forEach((el) => el && el.classList.add('has-error'));
    if (curBadge) curBadge.textContent = '⚠️ Current age must be at least 1 yr old';
    return { isValid: false, reason: 'curAgeInvalid' };
  }
  if (curBadge) {
    curBadge.textContent = isSip ? `Current client age (${curAge} yrs old)` : 'Current client age';
  }

  // Validate Retirement Age
  if (retAgeStr === '') {
    [retirementAgeEl, sipRetirementAgeEl].forEach((el) => el && el.classList.add('has-error'));
    const msg = `⚠️ Enter retirement age (must be > current age ${curAge})`;
    if (retirementAgeBadge) {
      retirementAgeBadge.classList.add('has-error-text');
      retirementAgeBadge.textContent = msg;
    }
    if (sipRetirementAgeBadge) {
      sipRetirementAgeBadge.classList.add('has-error-text');
      sipRetirementAgeBadge.textContent = msg;
    }
    if (sipMonthsWords) {
      sipMonthsWords.textContent = '⚠️ Enter retirement age to calculate monthly contributions';
    }
    return { isValid: false, reason: 'retAgeEmpty', curAge };
  }

  const retAge = Number(retAgeStr);
  const invalidAgeCond = isSip ? (isNaN(retAge) || retAge < curAge) : (isNaN(retAge) || retAge <= curAge);
  if (invalidAgeCond) {
    [retirementAgeEl, sipRetirementAgeEl].forEach((el) => el && el.classList.add('has-error'));
    let msg = '';
    if (isNaN(retAge)) {
      msg = `⚠️ Enter a valid retirement age (${isSip ? `>= ${curAge}` : `> ${curAge}`})`;
    } else if (!isSip && retAge === curAge) {
      msg = `⚠️ Retirement age (${retAge}) cannot be equal to current age (${curAge}). Min retirement age is ${curAge + 1}.`;
    } else {
      msg = `⚠️ Retirement age (${retAge}) cannot be less than current age (${curAge}). Min retirement age is ${isSip ? curAge : curAge + 1}.`;
    }
    if (retirementAgeBadge) {
      retirementAgeBadge.classList.add('has-error-text');
      retirementAgeBadge.textContent = msg;
    }
    if (sipRetirementAgeBadge) {
      sipRetirementAgeBadge.classList.add('has-error-text');
      sipRetirementAgeBadge.textContent = msg;
    }
    if (sipMonthsWords) {
      sipMonthsWords.textContent = `⚠️ Retirement age must be ${isSip ? `at least ${curAge}` : `greater than current age (min age ${curAge + 1})`}`;
    }
    return { isValid: false, reason: 'retAgeTooLow', curAge, retAge, message: msg };
  }

  return { isValid: true, curAge, retAge };
}

function syncGoalRetirementParameters({ source = 'input' } = {}) {
  if (isSyncingGoalFlow) return;
  isSyncingGoalFlow = true;

  try {
    const ageValidation = validateAgeInputs();
    if (!ageValidation.isValid) {
      return;
    }

    const { curAge, retAge } = ageValidation;
    let horizon = retAge - curAge;
    const isSip = currentPlanningMode === 'sip';

    // In SIP-Based Planning mode: retirement is calculated forward from SIP (or direct Lumpsum SWP if SIP = 0)
    if (currentPlanningMode === 'sip') {
      const curSip = parseNumberInput(monthlySipEl ? monthlySipEl.value : 0, 0);
      let sipYears = horizon;
      let effectiveRetAge = retAge;

      if (source === 'sipAgeInput' || source === 'ageInput' || source === 'init' || source === 'directLumpsumSwp') {
        sipYears = horizon;
        if (sipPeriodYearsEl) sipPeriodYearsEl.value = horizon;
      } else if (source === 'sipPeriodInput') {
        const rawSip = parseNumberInput(sipPeriodYearsEl ? sipPeriodYearsEl.value : horizon, horizon);
        if (rawSip > horizon) {
          effectiveRetAge = curAge + rawSip;
          if (sipRetirementAgeEl) sipRetirementAgeEl.value = effectiveRetAge;
          if (retirementAgeEl) retirementAgeEl.value = effectiveRetAge;
          horizon = effectiveRetAge - curAge;
          sipYears = rawSip;
        } else {
          sipYears = Math.max(0, rawSip);
        }
      } else {
        const rawSip = parseNumberInput(sipPeriodYearsEl ? sipPeriodYearsEl.value : horizon, horizon);
        sipYears = Math.max(0, Math.min(horizon, rawSip));
      }

      const pauseYears = Math.max(0, horizon - sipYears);
      const isDirectSwpActive = (horizon === 0 && sipYears === 0) || (curSip === 0 && sipYears === 0);

      if (directLumpsumSwpBtn) {
        directLumpsumSwpBtn.classList.toggle('active', horizon === 0 && sipYears === 0 && curSip === 0);
      }

      if (sipCurrentAgeHelp) {
        sipCurrentAgeHelp.textContent = `Current client age (${curAge} yrs old)`;
      }
      if (sipRetirementAgeBadge) {
        sipRetirementAgeBadge.textContent = horizon === 0
          ? `Immediate SWP at Age ${curAge} (Direct Lumpsum)`
          : `${horizon} yrs to retirement (Age ${curAge} → ${effectiveRetAge})`;
      }
      if (monthlySipWords) {
        monthlySipWords.textContent = curSip > 0
          ? `${formatINR(curSip)} / month (${formatCompactINR(curSip * 12)} / yr)`
          : '₹0 / month (Direct Lumpsum — No SIP)';
      }
      if (sipMonthsWords) {
        if (horizon === 0 && sipYears === 0) {
          sipMonthsWords.textContent = '0 accumulation years (Immediate Direct Lumpsum SWP)';
        } else if (curSip === 0 || sipYears === 0) {
          sipMonthsWords.textContent = `No SIP contributions (Pure Lumpsum growth for ${horizon} yrs to Age ${effectiveRetAge})`;
        } else if (pauseYears > 0) {
          sipMonthsWords.textContent = `${sipYears * 12} monthly contributions (Age ${curAge} to ${curAge + sipYears}) • ${pauseYears} yrs compounding pause (no contributions) to Age ${effectiveRetAge}`;
        } else {
          sipMonthsWords.textContent = `${sipYears * 12} monthly contributions (${sipYears} years to Age ${effectiveRetAge})`;
        }
      }

      // Sync Withdrawal Start Date & Pre-SWP Inflated Expense in SIP Mode
      const planStartYr = parseNumberInput(startYearEl ? startYearEl.value : 2026, 2026);
      const planStartMo = parseNumberInput(startMonthEl ? startMonthEl.value : 11, 11);
      const totalAccHorizon = Math.max(sipYears, effectiveRetAge - curAge);
      const accEndYr = planStartYr + totalAccHorizon;
      const accEndMo = planStartMo;

      if (!swpStartDateManuallyEdited) {
        if (swpStartMonthEl) swpStartMonthEl.value = String(accEndMo);
        if (swpStartYearEl) swpStartYearEl.value = accEndYr;
      } else {
        const curSwpYr = parseNumberInput(swpStartYearEl ? swpStartYearEl.value : accEndYr, accEndYr);
        const curSwpMo = parseNumberInput(swpStartMonthEl ? swpStartMonthEl.value : accEndMo, accEndMo);
        if (((curSwpYr - accEndYr) * 12 + (curSwpMo - accEndMo)) < 0 && source !== 'swpDateInput') {
          if (swpStartMonthEl) swpStartMonthEl.value = String(accEndMo);
          if (swpStartYearEl) swpStartYearEl.value = accEndYr;
        }
      }

      const effSwpMo = parseNumberInput(swpStartMonthEl ? swpStartMonthEl.value : accEndMo, accEndMo);
      const effSwpYr = parseNumberInput(swpStartYearEl ? swpStartYearEl.value : accEndYr, accEndYr);
      const rawGapMonths = ((effSwpYr - accEndYr) * 12) + (effSwpMo - accEndMo);
      const totalMonthsToSwp = (totalAccHorizon * 12) + Math.max(0, rawGapMonths);
      const sipMoExpToday = Math.max(0, parseNumberInput(sipCurrentMonthlyExpenseEl ? sipCurrentMonthlyExpenseEl.value : 50000, 50000));
      const sipPreInf = parseNumberInput(sipPreRetirementInflationEl ? sipPreRetirementInflationEl.value : 8, 8);

      if (sipCurrentMonthlyExpenseWords) {
        sipCurrentMonthlyExpenseWords.textContent = `${formatINR(sipMoExpToday)} / mo (${formatCompactINR(sipMoExpToday * 12)} / yr today)`;
      }

      if (!sipManualAnnualExpOverride && annualExpensesEl) {
        const inflatedMo = Math.round(sipMoExpToday * Math.pow(1 + (sipPreInf / 100), totalMonthsToSwp / 12));
        annualExpensesEl.value = inflatedMo * 12;
      }

      updatePlanInternal({ sipPeriodYears: sipYears });
      return;
    }

    let effectiveRetAge = retAge;
    // Read or synchronize SIP Period Years: prefilled automatically as difference (horizon)
    let sipYears = horizon;
    if (source === 'ageInput' || source === 'sipAgeInput' || source === 'init') {
      sipYears = horizon;
      if (sipPeriodYearsEl) sipPeriodYearsEl.value = horizon;
    } else if (sipPeriodYearsEl && sipPeriodYearsEl.value.trim() !== '') {
      const parsedSip = parseNumberInput(sipPeriodYearsEl.value, horizon);
      if (source === 'sipPeriodInput') {
        if (parsedSip > horizon) {
          effectiveRetAge = curAge + parsedSip;
          if (retirementAgeEl) retirementAgeEl.value = effectiveRetAge;
          if (sipRetirementAgeEl) sipRetirementAgeEl.value = effectiveRetAge;
          horizon = effectiveRetAge - curAge;
          sipYears = parsedSip;
        } else {
          sipYears = Math.max(1, parsedSip);
        }
      } else {
        // Keep whatever custom duration user set (e.g. 15 yrs), clamped to horizon
        sipYears = Math.max(1, Math.min(horizon, parsedSip));
      }
    } else if (sipPeriodYearsEl) {
      sipPeriodYearsEl.value = horizon;
    }

    // Current Monthly Household Expense today
    const monthlyExpToday = Math.max(0, parseNumberInput(currentMonthlyExpenseEl ? currentMonthlyExpenseEl.value : 50000, 50000));

    // Pre-Retirement Inflation (% p.a.)
    const preInfPercent = parseNumberInput(preRetirementInflationEl ? preRetirementInflationEl.value : 8, 8);
    const preInfRate = preInfPercent / 100;

    // Retirement Sustainability Period (Years, user-defined, min 1)
    const sustainYears = Math.max(1, parseNumberInput(retirementSustainabilityYearsEl ? retirementSustainabilityYearsEl.value : 20, 20));
    if (projectionYearsEl) {
      projectionYearsEl.value = sustainYears;
    }

    // Post-Retirement Inflation (% p.a.)
    const retInfPercent = parseNumberInput(inflationEl ? inflationEl.value : 6, 6);

    // SWP Return (% p.a.)
    const swpRetPercent = parseNumberInput(swpReturnEl ? swpReturnEl.value : 9, 9);

    // Initial Lumpsum (flexible, 0 or any amount)
    const lumpsumVal = Math.max(0, parseNumberInput(lumpsumEl ? lumpsumEl.value : 0, 0));

    // Expected Accumulation Return (% p.a.)
    const expReturnVal = parseNumberInput(expectedReturnEl ? expectedReturnEl.value : 12, 12);

    // 1. Calculate Household Expense at Retirement
    // Future Monthly Expense = Today's Expense * (1 + PreRetInflation)^horizon
    const monthlyExpAtRet = Math.round(monthlyExpToday * Math.pow(1 + preInfRate, horizon));
    const annualExpAtRet = monthlyExpAtRet * 12;

    // Synchronize Card 3 Starting Annual Expense input
    if (annualExpensesEl) {
      annualExpensesEl.value = annualExpAtRet;
    }

    // Update Card 1 Estimated Lifestyle at Retirement display
    if (dispMonthlyExpenseAtRetirement) {
      dispMonthlyExpenseAtRetirement.textContent = formatINR(monthlyExpAtRet);
    }
    if (dispAnnualExpenseAtRetirement) {
      dispAnnualExpenseAtRetirement.textContent = formatINR(annualExpAtRet);
    }
    if (dispHouseholdHorizon) {
      dispHouseholdHorizon.textContent = `At Age ${effectiveRetAge} (in ${horizon} yrs)`;
    }
    if (dispHouseholdCompoundingNote) {
      dispHouseholdCompoundingNote.textContent = `Compounded from ${formatINR(monthlyExpToday)}/mo over ${horizon} years @ ${preInfPercent}% pre-retirement inflation`;
    }
    if (currentMonthlyExpenseWords) {
      currentMonthlyExpenseWords.textContent = `${formatINR(monthlyExpToday)} / month (${formatINR(monthlyExpToday * 12)} / yr today)`;
    }
    if (retirementAgeBadge) {
      retirementAgeBadge.textContent = `${horizon} yrs accumulation horizon (Age ${curAge} to ${effectiveRetAge})`;
    }
    if (sustainabilityHelp) {
      sustainabilityHelp.textContent = `Sustains household from Age ${effectiveRetAge} to ${effectiveRetAge + sustainYears} (${sustainYears * 12} monthly withdrawals)`;
    }

    // Update sustainability preset chips active class
    if (sustainabilityPresetChips) {
      sustainabilityPresetChips.querySelectorAll('.preset-chip').forEach(chip => {
        const y = Number(chip.dataset.years);
        if (y === sustainYears) {
          chip.classList.add('active');
        } else {
          chip.classList.remove('active');
        }
      });
    }

    // 2. Calculate Required Retirement Corpus using True Month-by-Month SWP Engine
    const startYr = parseNumberInput(startYearEl ? startYearEl.value : 2026, 2026);
    const startMo = parseNumberInput(startMonthEl ? startMonthEl.value : 11, 11);
    const reqCorpus = calculateRequiredRetirementCorpus({
      annualExpensesAtRetirement: annualExpAtRet,
      monthlyExpenseAtRetirement: monthlyExpAtRet,
      retirementInflation: retInfPercent,
      swpReturn: swpRetPercent,
      retirementSustainabilityYears: sustainYears,
      futureExpenses: futureExpensesMap,
      startYear: startYr,
      startMonth: startMo,
      totalAccYears: isSip ? Math.max(sipYears, horizon) : horizon,
    });

    // Update Card 3 Required Retirement Corpus box
    if (dispRequiredCorpus) {
      dispRequiredCorpus.textContent = formatINR(reqCorpus);
    }
    if (dispRequiredCorpusWords) {
      dispRequiredCorpusWords.textContent = `(${formatCompactINR(reqCorpus)})`;
    }
    if (dispRequiredCorpusDurationBadge) {
      dispRequiredCorpusDurationBadge.textContent = `${sustainYears} Years SWP`;
    }
    if (dispRequiredCorpusDetailText) {
      dispRequiredCorpusDetailText.textContent = `Exact month-by-month SWP corpus needed to fund ${formatCompactINR(monthlyExpAtRet)}/mo growing @ ${retInfPercent}% inflation for ${sustainYears} years.`;
    }

    // 3. Mode Orchestration: Goal-Based vs SIP-Based
    let reqMonthlySip = 0;
    const isStepUp = Boolean(stepUpCheckbox && stepUpCheckbox.checked);
    const stepVal = parseNumberInput(stepUpValue ? stepUpValue.value : 0, 0);

    // Calculate Required Monthly SIP
    reqMonthlySip = calculateRequiredMonthlySip({
      targetCorpus: reqCorpus,
      currentAge: curAge,
      retirementAge: effectiveRetAge,
      sipPeriodYears: sipYears,
      lumpsum: lumpsumVal,
      expectedReturn: expReturnVal,
      stepUpEnabled: isStepUp,
      stepUpType: currentStepUpMode,
      stepUpValue: stepVal,
      futureExpensesEnabled: Boolean(futureExpenseCheckbox && futureExpenseCheckbox.checked),
      futureExpenses: futureExpensesMap,
      startYear: startYr,
      startMonth: startMo,
    });

    if (currentPlanningMode === 'goal') {
      if (monthlySipEl) {
        monthlySipEl.value = reqMonthlySip;
        monthlySipEl.readOnly = true;
        monthlySipEl.classList.add('is-auto-calc');
      }
      if (monthlySipLabelText) monthlySipLabelText.textContent = 'Required Monthly SIP';
      if (sipModeBadge) {
        sipModeBadge.textContent = '🎯 Auto-Calculated';
        sipModeBadge.className = 'sip-mode-badge pill-gold';
      }
      if (monthlySipWords) {
        monthlySipWords.textContent = `${formatINR(reqMonthlySip)} / month • Auto-calculated to reach retirement corpus of ${formatCompactINR(reqCorpus)}`;
      }
    } else {
      if (monthlySipEl) {
        monthlySipEl.readOnly = false;
        monthlySipEl.classList.remove('is-auto-calc');
      }
      if (monthlySipLabelText) monthlySipLabelText.textContent = 'Planned Monthly SIP';
      if (sipModeBadge) {
        sipModeBadge.textContent = '📈 User Planned';
        sipModeBadge.className = 'sip-mode-badge pill-green';
      }
      const curSip = parseNumberInput(monthlySipEl ? monthlySipEl.value : 35000, 35000);
      if (monthlySipWords) {
        monthlySipWords.textContent = `${formatINR(curSip)} / month (${formatCompactINR(curSip * 12)} / yr)`;
      }
    }

    // Run full plan calculation
    updatePlanInternal({
      requiredRetirementCorpus: reqCorpus,
      requiredMonthlySip: reqMonthlySip,
      currentMonthlyExpense: monthlyExpToday,
      retirementSustainabilityYears: sustainYears,
      preRetirementInflation: preInfPercent,
      annualExpenses: annualExpAtRet,
      sipPeriodYears: sipYears,
    });
  } finally {
    isSyncingGoalFlow = false;
  }
}

/**
 * Reads all inputs from the form with proper fallbacks
 */
function readInputs() {
  const isSip = currentPlanningMode === 'sip';
  const curAge = isSip
    ? parseNumberInput(sipCurrentAgeEl ? sipCurrentAgeEl.value : (currentAgeEl ? currentAgeEl.value : 40), 40)
    : parseNumberInput(currentAgeEl ? currentAgeEl.value : 40, 40);

  const rawSipYears = sipPeriodYearsEl ? parseNumberInput(sipPeriodYearsEl.value, isSip ? 0 : 20) : 20;
  const sipYears = isSip ? Math.max(0, rawSipYears) : Math.max(1, rawSipYears);

  const rawRetAge = isSip
    ? parseNumberInput(sipRetirementAgeEl ? sipRetirementAgeEl.value : (retirementAgeEl ? retirementAgeEl.value : 60), 60)
    : parseNumberInput(retirementAgeEl ? retirementAgeEl.value : 60, 60);

  // In SIP mode: allow retirementAge === currentAge (immediate SWP from lumpsum, 0 acc years)
  const retAge = isSip
    ? Math.max(curAge + sipYears, Math.max(curAge, rawRetAge))
    : Math.max(curAge + sipYears, Math.max(curAge + 1, rawRetAge));
  const horizon = Math.max(sipYears, retAge - curAge);
  const sustainYears = isSip && sipSwpDurationYearsEl
    ? Math.max(1, parseNumberInput(sipSwpDurationYearsEl.value, 20))
    : Math.max(1, parseNumberInput(retirementSustainabilityYearsEl ? retirementSustainabilityYearsEl.value : 20, 20));

  const startYr = startYearEl ? parseNumberInput(startYearEl.value, 2026) : 2026;
  const startMo = startMonthEl ? parseNumberInput(startMonthEl.value, 11) : 11;

  const baseInputs = {
    monthlySip: isSip
      ? parseNumberInput(monthlySipEl ? monthlySipEl.value : 0, 0)
      : parseNumberInput(monthlySipEl ? monthlySipEl.value : 35000, 35000),
    sipPeriodYears: sipYears,
    lumpsum: parseNumberInput(lumpsumEl ? lumpsumEl.value : 0, 0),
    expectedReturn: (expectedReturnEl && expectedReturnEl.value.trim() !== '') ? parseNumberInput(expectedReturnEl.value, 12) : 12,
    currentAge: curAge,
    retirementAge: retAge,
    annualExpenses: parseNumberInput(annualExpensesEl ? annualExpensesEl.value : 2796576, 2796576),
    annualExpensesToday: parseNumberInput(currentMonthlyExpenseEl ? currentMonthlyExpenseEl.value : 50000, 50000) * 12,
    currentMonthlyExpense: parseNumberInput(currentMonthlyExpenseEl ? currentMonthlyExpenseEl.value : 50000, 50000),
    preRetirementInflation: (preRetirementInflationEl && preRetirementInflationEl.value.trim() !== '') ? parseNumberInput(preRetirementInflationEl.value, 8) : 8,
    inflation: (inflationEl && inflationEl.value.trim() !== '') ? parseNumberInput(inflationEl.value, 6) : 6,
    swpReturn: (swpReturnEl && swpReturnEl.value.trim() !== '') ? parseNumberInput(swpReturnEl.value, 9) : 9,
    projectionYears: sustainYears,
    retirementSustainabilityYears: sustainYears,
    startYear: startYr,
    startMonth: startMo,
    stepUpEnabled: stepUpCheckbox ? stepUpCheckbox.checked : false,
    stepUpType: currentStepUpMode,
    stepUpValue: parseNumberInput(stepUpValue ? stepUpValue.value : 0, 0),
    futureExpensesEnabled: futureExpenseCheckbox ? futureExpenseCheckbox.checked : false,
    futureExpenses: { ...futureExpensesMap },
    futureExpenseReasons: { ...futureExpenseReasonsMap },
    futureExpenseStartYear: feStartYearEl ? Number(feStartYearEl.value) : undefined,
    futureExpenseEndYear: feEndYearEl ? Number(feEndYearEl.value) : undefined,
    planningMode: currentPlanningMode,
  };

  if (isSip) {
    const sipMoExp = Math.max(0, parseNumberInput(sipCurrentMonthlyExpenseEl ? sipCurrentMonthlyExpenseEl.value : 50000, 50000));
    const sipPreInf = (sipPreRetirementInflationEl && sipPreRetirementInflationEl.value.trim() !== '') ? parseNumberInput(sipPreRetirementInflationEl.value, 8) : 8;
    const swpMo = swpStartMonthEl ? parseNumberInput(swpStartMonthEl.value, startMo) : startMo;
    const swpYr = swpStartYearEl ? parseNumberInput(swpStartYearEl.value, startYr + horizon) : (startYr + horizon);
    const eqAlloc = eqAllocPercentEl && eqAllocPercentEl.value.trim() !== '' ? parseNumberInput(eqAllocPercentEl.value, 60) : 60;
    const bafAlloc = bafAllocPercentEl && bafAllocPercentEl.value.trim() !== '' ? parseNumberInput(bafAllocPercentEl.value, 20) : 20;
    const liqAlloc = liqAllocPercentEl && liqAllocPercentEl.value.trim() !== '' ? parseNumberInput(liqAllocPercentEl.value, 20) : 20;
    const eqRet = eqReturnPercentEl && eqReturnPercentEl.value.trim() !== '' ? parseNumberInput(eqReturnPercentEl.value, 12) : 12;
    const bafRet = bafReturnPercentEl && bafReturnPercentEl.value.trim() !== '' ? parseNumberInput(bafReturnPercentEl.value, 10) : 10;
    const liqRet = liqReturnPercentEl && liqReturnPercentEl.value.trim() !== '' ? parseNumberInput(liqReturnPercentEl.value, 5) : 5;

    return {
      ...baseInputs,
      currentMonthlyExpense: sipMoExp,
      annualExpensesToday: sipMoExp * 12,
      preRetirementInflation: sipPreInf,
      swpStartMonth: swpMo,
      swpStartYear: swpYr,
      equityAllocation: eqAlloc,
      bafAllocation: bafAlloc,
      liquidAllocation: liqAlloc,
      equityReturn: eqRet,
      bafReturn: bafRet,
      liquidReturn: liqRet,
      useManualAnnualExpense: sipManualAnnualExpOverride,
    };
  }

  return baseInputs;
}

/**
 * Updates UI subtexts beneath form fields
 */
function updateInputSubtexts(inputs) {
  if (inputs.stepUpEnabled) {
    const s1 = inputs.monthlySip;
    let s2 = s1;
    let s3 = s1;
    if (inputs.stepUpType === 'percent') {
      s2 = Math.round(s1 * (1 + (inputs.stepUpValue / 100)));
      s3 = Math.round(s2 * (1 + (inputs.stepUpValue / 100)));
      if (currentPlanningMode === 'sip') {
        monthlySipWords.textContent = `${formatINR(inputs.monthlySip)} / month (Year 1 • Stepped-up +${inputs.stepUpValue}% annually)`;
      }
      if (stepUpHelpText) {
        stepUpHelpText.innerHTML = `<strong>+${inputs.stepUpValue}%</strong> annual increase: Yr 1 = <strong>${formatINR(s1)}/mo</strong> &rarr; Yr 2 = <strong>${formatINR(s2)}/mo</strong> &rarr; Yr 3 = <strong>${formatINR(s3)}/mo</strong>`;
      }
    } else {
      s2 = s1 + inputs.stepUpValue;
      s3 = s1 + (2 * inputs.stepUpValue);
      if (currentPlanningMode === 'sip') {
        monthlySipWords.textContent = `${formatINR(inputs.monthlySip)} / month (Year 1 • Stepped-up +${formatINR(inputs.stepUpValue)} annually)`;
      }
      if (stepUpHelpText) {
        stepUpHelpText.innerHTML = `<strong>+${formatINR(inputs.stepUpValue)}</strong> annual increase: Yr 1 = <strong>${formatINR(s1)}/mo</strong> &rarr; Yr 2 = <strong>${formatINR(s2)}/mo</strong> &rarr; Yr 3 = <strong>${formatINR(s3)}/mo</strong>`;
      }
    }
  } else if (currentPlanningMode === 'sip') {
    monthlySipWords.textContent = `${formatINR(inputs.monthlySip)} / month (${formatCompactINR(inputs.monthlySip * 12)} / yr)`;
  }

  const horizon = Math.max(0, inputs.retirementAge - inputs.currentAge);
  const pauseYears = inputs.sipPeriodYears < horizon ? (horizon - inputs.sipPeriodYears) : 0;

  if (sipMonthsWords) {
    if (pauseYears > 0) {
      sipMonthsWords.textContent = `${inputs.sipPeriodYears * 12} monthly contributions (Age ${inputs.currentAge} to ${inputs.currentAge + inputs.sipPeriodYears}) • ${pauseYears} yrs compounding pause (no contributions) to Age ${inputs.retirementAge}`;
    } else {
      sipMonthsWords.textContent = `${inputs.sipPeriodYears * 12} monthly contributions (${inputs.sipPeriodYears} years to Age ${inputs.retirementAge})`;
    }
  }
  if (lumpsumWords) {
    lumpsumWords.textContent = inputs.lumpsum > 0 ? `${formatCompactINR(inputs.lumpsum)} (Invested in Year 1)` : '₹0 (No initial lumpsum)';
  }

  if (retirementAgeBadge) {
    retirementAgeBadge.textContent = `${horizon} yrs accumulation horizon (Age ${inputs.currentAge} to ${inputs.retirementAge})`;
  }
  if (sipRetirementAgeBadge) {
    sipRetirementAgeBadge.textContent = horizon === 0
      ? `Immediate SWP at Age ${inputs.currentAge} (Direct Lumpsum)`
      : `${horizon} yrs to retirement (Age ${inputs.currentAge} → ${inputs.retirementAge})`;
  }
  if (sipCurrentAgeHelp) {
    sipCurrentAgeHelp.textContent = `Current client age (${inputs.currentAge} yrs old)`;
  }
  if (annualExpensesSubHint) {
    annualExpensesSubHint.textContent = `At Age ${inputs.retirementAge} (Year 1 of SWP)`;
  }

  const moIdx = Math.max(1, Math.min(12, inputs.startMonth || 11)) - 1;
  const monthNameShort = MONTH_NAMES_SHORT[moIdx];
  const monthNameFull = MONTH_NAMES_FULL[moIdx];

  if (startYearHelp) {
    startYearHelp.textContent = currentPlanningMode === 'sip'
      ? `Projections begin in ${monthNameShort} ${inputs.startYear}`
      : `Projections begin in ${monthNameShort} ${inputs.startYear} (Age ${inputs.currentAge})`;
  }

  if (startMonthHelp) {
    startMonthHelp.textContent = `Starts in ${monthNameFull}`;
  }

  const monthlyExpToday = Math.round(inputs.annualExpensesToday / 12);
  let inflatedSubtext = '';
  if (currentPlanningMode === 'goal' && monthlyExpToday > 0 && horizon > 0) {
    inflatedSubtext = ` • Inflated from ${formatCompactINR(monthlyExpToday)}/mo today (${horizon} yrs @ ${inputs.preRetirementInflation}%)`;
  } else if (currentPlanningMode === 'sip' && monthlyExpToday > 0 && !inputs.useManualAnnualExpense) {
    const swpMoName = MONTH_NAMES_SHORT[Math.max(0, Math.min(11, (inputs.swpStartMonth || 11) - 1))];
    inflatedSubtext = ` • Inflated from ${formatCompactINR(monthlyExpToday)}/mo @ ${inputs.preRetirementInflation}% till ${swpMoName} ${inputs.swpStartYear || (inputs.startYear + horizon)}`;
  }

  if (annualExpensesWords) {
    annualExpensesWords.textContent = `${formatINR(inputs.annualExpenses)} / yr (${formatINR(inputs.annualExpenses / 12)} / month)${inflatedSubtext}`;
  }
  if (annualExpensesSubHint && currentPlanningMode === 'sip') {
    const swpMoName = MONTH_NAMES_SHORT[Math.max(0, Math.min(11, (inputs.swpStartMonth || 11) - 1))];
    annualExpensesSubHint.textContent = `At SWP Start (${swpMoName} ${inputs.swpStartYear || (inputs.startYear + horizon)})`;
  }
}

/**
 * Internal executor that calculates the financial plan and renders the UI
 */
function updatePlanInternal(overrides = {}) {
  const inputs = readInputs();
  if (overrides.requiredRetirementCorpus !== undefined) {
    inputs.requiredRetirementCorpus = overrides.requiredRetirementCorpus;
  }
  if (overrides.requiredMonthlySip !== undefined) {
    inputs.requiredMonthlySip = overrides.requiredMonthlySip;
  }
  if (overrides.retirementSustainabilityYears !== undefined) {
    inputs.retirementSustainabilityYears = overrides.retirementSustainabilityYears;
    inputs.projectionYears = overrides.retirementSustainabilityYears;
  }
  if (overrides.sipPeriodYears !== undefined) {
    inputs.sipPeriodYears = overrides.sipPeriodYears;
  }

  const isSip = currentPlanningMode === 'sip';
  currentPlan = isSip ? calculateSipThreeFundPlan(inputs) : calculateFinancialPlan(inputs);
  updateInputSubtexts(currentPlan.inputs);
  const { summary, accumulationRows, retirementRows } = currentPlan;
  const totalWealthGain = Math.max(0, summary.finalAccumulationCorpus - summary.totalInvested);
  const gainMultiple = summary.totalInvested > 0
    ? (summary.finalAccumulationCorpus / summary.totalInvested).toFixed(1) + 'x'
    : '0x';

  // 1. Update Hero Roadmap Banner
  if (roadmapModeBadge) {
    if (isSip) {
      roadmapModeBadge.textContent = summary.totalAccYears === 0
        ? '💼 DIRECT LUMPSUM 3-FUND SWP ROADMAP'
        : '📈 SIP WEALTH ACCUMULATION ROADMAP';
    } else {
      roadmapModeBadge.textContent = '🎯 GOAL-BASED RETIREMENT ROADMAP';
    }
  }
  if (roadmapTimelineBadge) {
    if (isSip) {
      if (summary.totalAccYears === 0) {
        const swpSpanText = formatPeriodSpan(summary.swpStartMonth || 11, summary.swpStartYear || inputs.startYear, summary.retirementSustainabilityYears);
        roadmapTimelineBadge.textContent = `Direct Lumpsum SWP • ${summary.retirementSustainabilityYears} Yrs (${swpSpanText})`;
      } else {
        const periodSpanText = formatPeriodSpan(inputs.startMonth || 11, inputs.startYear, summary.totalAccYears);
        roadmapTimelineBadge.textContent = `${summary.totalAccYears} Years Growth (${periodSpanText})`;
      }
    } else {
      const endRetAge = summary.retirementStartAge + summary.retirementSustainabilityYears;
      roadmapTimelineBadge.textContent = `Age ${inputs.currentAge} → Age ${summary.retirementStartAge} → Age ${endRetAge} (${summary.retirementSustainabilityYears} Yrs SWP)`;
    }
  }
  if (roadmapStatusBadge) {
    if (summary.isExhaustedEver) {
      roadmapStatusBadge.textContent = `⚠️ Depleted in Yr ${summary.exhaustionYear} (Age ${summary.exhaustionAge})`;
      roadmapStatusBadge.className = 'roadmap-status-badge is-depleted';
    } else {
      roadmapStatusBadge.textContent = isSip
        ? `✓ ${gainMultiple} Growth • Sustains ${summary.retirementSustainabilityYears} Yrs SWP`
        : `✓ Fully Funded (${summary.retirementSustainabilityYears} Yrs Guaranteed)`;
      roadmapStatusBadge.className = 'roadmap-status-badge';
    }
  }

  if (roadmapSipLabel) {
    roadmapSipLabel.textContent = isSip ? 'Monthly SIP Amount' : 'Required Monthly SIP';
  }
  if (roadmapSipVal) {
    roadmapSipVal.textContent = formatINR(inputs.monthlySip);
  }
  if (roadmapSipSub) {
    roadmapSipSub.textContent = isSip
      ? (inputs.monthlySip > 0 ? `${formatCompactINR(inputs.monthlySip * 12)} / yr invested` : 'Direct Lumpsum — No Monthly SIP')
      : `To retire at Age ${inputs.retirementAge}`;
  }

  if (roadmapCorpusLabel) {
    roadmapCorpusLabel.textContent = isSip ? 'Projected Wealth Corpus' : 'Required Retirement Corpus';
  }
  if (roadmapCorpusVal) {
    roadmapCorpusVal.textContent = isSip
      ? formatCompactINR(summary.finalAccumulationCorpus)
      : formatCompactINR(summary.requiredRetirementCorpus || summary.finalAccumulationCorpus);
  }
  if (roadmapCorpusSub) {
    if (isSip) {
      roadmapCorpusSub.textContent = formatINR(summary.finalAccumulationCorpus);
    } else {
      roadmapCorpusSub.textContent = `Projected: ${formatCompactINR(summary.finalAccumulationCorpus)}`;
    }
  }

  if (roadmapExpenseVal) {
    roadmapExpenseVal.textContent = isSip
      ? formatCompactINR(summary.totalInvested)
      : `${formatCompactINR(summary.initialMonthlyExpense)} / mo`;
  }
  if (roadmapExpenseSub) {
    roadmapExpenseSub.textContent = isSip
      ? `SIP: ${formatCompactINR(summary.totalSipInvested)} • Lump: ${formatCompactINR(summary.initialLumpsum)}`
      : `${formatCompactINR(summary.initialAnnualExpense)} / yr (Age ${inputs.retirementAge})`;
  }

  if (roadmapLumpVal) {
    roadmapLumpVal.textContent = isSip
      ? formatCompactINR(totalWealthGain)
      : formatCompactINR(summary.initialLumpsum);
  }
  if (roadmapLumpSub) {
    roadmapLumpSub.textContent = isSip
      ? `Net Gain: ${formatINR(totalWealthGain)}`
      : (summary.initialLumpsum > 0 ? `Grows to ${formatCompactINR(summary.lumpsumFutureValue)} at ret.` : 'No lumpsum invested');
  }

  if (roadmapSustainVal) {
    roadmapSustainVal.textContent = isSip
      ? (summary.isExhaustedEver ? `${summary.sustainabilityYears} Years` : `${summary.retirementSustainabilityYears} Years`)
      : `${summary.sustainabilityYears} Years`;
  }
  if (roadmapSustainSub) {
    roadmapSustainSub.textContent = isSip
      ? (summary.isExhaustedEver ? `Depleted at Age ${summary.exhaustionAge}` : `Sustains to Age ${summary.retirementStartAge + summary.retirementSustainabilityYears}`)
      : (summary.isExhaustedEver ? `Depleted at Age ${summary.exhaustionAge}` : `Sustains to Age ${inputs.retirementAge + summary.retirementSustainabilityYears}`);
  }

  // 2. Card 3 Box & Three-Fund SWP Updates in SIP Mode
  if (isSip) {
    const startCorpusAtSwp = summary.corpusAtSwpStart !== undefined ? summary.corpusAtSwpStart : summary.finalAccumulationCorpus;
    if (dispRequiredCorpus) {
      dispRequiredCorpus.textContent = formatINR(startCorpusAtSwp);
    }
    if (dispRequiredCorpusWords) {
      dispRequiredCorpusWords.textContent = `(${formatCompactINR(startCorpusAtSwp)})`;
    }
    if (dispRequiredCorpusDurationBadge) {
      dispRequiredCorpusDurationBadge.textContent = summary.isExhaustedEver
        ? `Depletes in Yr ${summary.exhaustionYear}`
        : `${summary.retirementSustainabilityYears} Years SWP`;
    }
    if (dispRequiredCorpusDetailText) {
      const deferNote = summary.defermentGapMonths > 0
        ? ` (incl. ${summary.defermentGapMonths} mos deferred growth @ ${inputs.expectedReturn}%)`
        : '';
      dispRequiredCorpusDetailText.textContent = summary.isExhaustedEver
        ? `SWP corpus of ${formatCompactINR(startCorpusAtSwp)}${deferNote} (Eq ${summary.equityAllocation}% / BAF ${summary.bafAllocation}% / Liq ${summary.liquidAllocation}%) sustains ${formatCompactINR(summary.initialMonthlyExpense)}/mo withdrawals for ${summary.exhaustionYear} years until Age ${summary.exhaustionAge}.`
        : `SWP corpus of ${formatCompactINR(startCorpusAtSwp)}${deferNote} (Eq ${summary.equityAllocation}% / BAF ${summary.bafAllocation}% / Liq ${summary.liquidAllocation}%) fully funds ${formatCompactINR(summary.initialMonthlyExpense)}/mo withdrawals for all ${summary.retirementSustainabilityYears} years.`;
    }

    // Update Three-Fund Panel displays
    if (eqInitialCorpusText) {
      eqInitialCorpusText.textContent = `${formatINR(summary.initialEquityCorpus || 0)} (${formatCompactINR(summary.initialEquityCorpus || 0)})`;
    }
    if (bafInitialCorpusText) {
      bafInitialCorpusText.textContent = `${formatINR(summary.initialBafCorpus || 0)} (${formatCompactINR(summary.initialBafCorpus || 0)})`;
    }
    if (liqInitialCorpusText) {
      liqInitialCorpusText.textContent = `${formatINR(summary.initialLiquidCorpus || 0)} (${formatCompactINR(summary.initialLiquidCorpus || 0)})`;
    }
    if (threeFundAllocTotalBadge) {
      if (summary.isAllocationValid) {
        threeFundAllocTotalBadge.textContent = '✓ Total: 100%';
        threeFundAllocTotalBadge.className = 'alloc-badge alloc-badge-valid';
      } else {
        threeFundAllocTotalBadge.textContent = `⚠️ Total: ${Number(summary.allocTotalRaw || 0).toFixed(0)}% (Must be 100%)`;
        threeFundAllocTotalBadge.className = 'alloc-badge alloc-badge-error';
      }
    }
    if (dispReserve36mVal) {
      dispReserve36mVal.textContent = `${formatINR(summary.initialReserve36m || 0)} (${formatCompactINR(summary.initialReserve36m || 0)})`;
    }
    if (dispReserveCoverageStatus) {
      const initLiq = summary.initialLiquidCorpus || 0;
      const res36 = summary.initialReserve36m || 0;
      const mo1Need = summary.initialMonthlyExpense || 0;
      if (initLiq >= res36) {
        dispReserveCoverageStatus.innerHTML = `<span style="color: var(--snazzy-emerald); font-weight: 600;">✓ Initial Liquid (${formatCompactINR(initLiq)}) exceeds the 36-month reserve target.</span> Withdrawals &amp; additional expenses pay strictly from Liquid; replenishes via BAF → Equity if Liquid falls below current month's outflow.`;
      } else if (initLiq >= mo1Need) {
        dispReserveCoverageStatus.innerHTML = `Initial Liquid (${formatCompactINR(initLiq)}) covers Month 1 withdrawal (${formatCompactINR(mo1Need)}). When Liquid drops below a month's required outflow, it automatically replenishes up to the 36-month reserve via <strong>BAF → Equity</strong>.`;
      } else {
        dispReserveCoverageStatus.innerHTML = `<span style="color: var(--snazzy-gold-hover); font-weight: 600;">⚡ Initial Liquid (${formatCompactINR(initLiq)}) &lt; Month 1 outflow (${formatCompactINR(mo1Need)}):</span> Month 1 immediately replenishes Liquid up to 36-month reserve via <strong>Equity → BAF → Liquid</strong>.`;
      }
    }
    if (swpStartDateHelp) {
      const swpMoName = MONTH_NAMES_SHORT[Math.max(0, Math.min(11, (summary.swpStartMonth || 11) - 1))];
      const swpMoFull = MONTH_NAMES_FULL[Math.max(0, Math.min(11, (summary.swpStartMonth || 11) - 1))];
      if (swpStartMonthHelp) {
        swpStartMonthHelp.textContent = `Starts in ${swpMoFull}`;
      }
      if (summary.hasSwpDateBeforeAccEnd) {
        swpStartDateHelp.textContent = `⚠️ Clamped to accumulation end (${swpMoName} ${summary.swpStartYear})`;
        swpStartDateHelp.className = 'input-help-line has-error-text';
      } else if (summary.defermentGapMonths > 0) {
        swpStartDateHelp.textContent = `SWP starts ${swpMoName} ${summary.swpStartYear} (+${summary.defermentGapMonths} mos post-acc growth)`;
        swpStartDateHelp.className = 'input-help-line highlight';
      } else {
        swpStartDateHelp.textContent = `SWP begins ${swpMoName} ${summary.swpStartYear} (Age ${summary.swpStartAge})`;
        swpStartDateHelp.className = 'input-help-line highlight';
      }
    }
    if (sipSwpDurationHelp) {
      sipSwpDurationHelp.textContent = `Simulates ${summary.retirementSustainabilityYears} years (${summary.retirementSustainabilityYears * 12} months) of 3-fund SWP`;
    }
  }

  // Card 3 Status Pill
  if (dispCorpusStatusPill) {
    if (summary.isExhaustedEver) {
      if (dispCorpusStatusIcon) dispCorpusStatusIcon.textContent = '⚠️';
      if (dispCorpusStatusText) dispCorpusStatusText.textContent = `Corpus depletes in Year ${summary.exhaustionYear} (at Age ${summary.exhaustionAge})`;
      dispCorpusStatusPill.className = 'ret-corpus-status-pill is-depleted';
    } else {
      if (dispCorpusStatusIcon) dispCorpusStatusIcon.textContent = '🛡️';
      if (dispCorpusStatusText) dispCorpusStatusText.textContent = `Corpus fully sustains ${summary.retirementSustainabilityYears}-year retirement period`;
      dispCorpusStatusPill.className = 'ret-corpus-status-pill';
    }
  }

  // 3. Update Snapshot KPI Cards (if elements exist)
  if (kpiTotalInvested) kpiTotalInvested.textContent = formatINR(summary.totalInvested);
  if (kpiSipTotal) kpiSipTotal.textContent = formatCompactINR(summary.totalSipInvested);
  if (kpiLumpTotal) kpiLumpTotal.textContent = formatCompactINR(summary.initialLumpsum);
  if (kpiCorpus) kpiCorpus.textContent = formatINR(summary.finalAccumulationCorpus);
  if (kpiGainMultiple) kpiGainMultiple.textContent = gainMultiple + ' Invested';

  if (kpiMonthlySip) kpiMonthlySip.textContent = formatINR(inputs.monthlySip);
  if (kpiSipPeriodYears) kpiSipPeriodYears.textContent = `${inputs.sipPeriodYears} Years`;

  if (kpiTotalGain) {
    kpiTotalGain.textContent = formatINR(totalWealthGain);
  }
  if (kpiGainPercent) {
    const pct = summary.totalInvested > 0 ? ((totalWealthGain / summary.totalInvested) * 100).toFixed(1) : '0';
    kpiGainPercent.textContent = `+${pct}% returns`;
  }

  if (kpiAnnualExpense) kpiAnnualExpense.textContent = formatINR(summary.initialAnnualExpense);
  if (kpiMonthlyExpense) kpiMonthlyExpense.textContent = `${formatINR(summary.initialMonthlyExpense)} / mo`;

  if (kpiInflation) kpiInflation.textContent = formatPercent(summary.inflationRate);
  if (kpiSwpReturn) kpiSwpReturn.textContent = formatPercent(summary.swpReturn);

  if (kpiRetirementAge) kpiRetirementAge.textContent = `Age ${summary.retirementStartAge}`;
  if (kpiCurrentAge) kpiCurrentAge.textContent = `${inputs.currentAge}`;

  // Sustainability KPI Card
  if (kpiSustainabilityYears) {
    if (summary.isExhaustedEver) {
      kpiSustainabilityYears.textContent = `${summary.sustainabilityYears} Years`;
      if (kpiSustainabilitySub) kpiSustainabilitySub.innerHTML = `<span style="color: var(--snazzy-burgundy); font-weight: 600;">⚠️ Depleted at Age ${summary.exhaustionAge}</span>`;
      if (kpiStatusIcon) kpiStatusIcon.textContent = '⚠️';
    } else {
      kpiSustainabilityYears.textContent = `${summary.retirementSustainabilityYears} Years`;
      if (kpiSustainabilitySub) kpiSustainabilitySub.innerHTML = `<span style="color: var(--snazzy-emerald); font-weight: 600;">✓ Sustains full ${summary.retirementSustainabilityYears} yrs (to Age ${summary.retirementStartAge + summary.retirementSustainabilityYears})</span>`;
      if (kpiStatusIcon) kpiStatusIcon.textContent = '🛡️';
    }
  }

  // 4. Advisory Insights & Alerts
  if (isSip) {
    advisorySection.className = summary.isExhaustedEver ? 'snazzy-insights-card warning' : 'snazzy-insights-card';
    insightIconBox.textContent = summary.isExhaustedEver ? '⚠️' : (summary.totalAccYears === 0 ? '💼' : '📈');
    const swpCorpusVal = summary.corpusAtSwpStart !== undefined ? summary.corpusAtSwpStart : summary.finalAccumulationCorpus;
    if (summary.totalAccYears === 0) {
      insightHeading.textContent = `Direct Lumpsum 3-Fund SWP: ${formatCompactINR(swpCorpusVal)} Starting Corpus`;
      insightText.textContent = `Allocated directly from your initial lumpsum of ${formatINR(inputs.lumpsum)} (No SIP) into Equity (${summary.equityAllocation}% @ ${summary.equityReturn}%), Balanced Advantage (${summary.bafAllocation}% @ ${summary.bafReturn}%), and Liquid (${summary.liquidAllocation}% @ ${summary.liquidReturn}%). ${summary.sustainabilityText}`;
    } else if (inputs.monthlySip === 0) {
      insightHeading.textContent = `Lumpsum Accumulation & 3-Fund SWP: ${formatCompactINR(swpCorpusVal)} at ${inputs.expectedReturn}% Return`;
      insightText.textContent = `Your lumpsum of ${formatINR(inputs.lumpsum)} (No Monthly SIP) compounds for ${summary.totalAccYears} years at ${inputs.expectedReturn}% p.a. into ${formatINR(summary.finalAccumulationCorpus)}, then transitions into your 3-Fund SWP. ${summary.sustainabilityText}`;
    } else {
      insightHeading.textContent = `SIP Wealth Accumulation: ${formatCompactINR(summary.finalAccumulationCorpus)} at ${inputs.expectedReturn}% Return`;
      insightText.textContent = `By investing ${formatINR(inputs.monthlySip)}/month for ${inputs.sipPeriodYears} years at ${inputs.expectedReturn}% p.a. expected return${inputs.lumpsum > 0 ? ' (with initial lumpsum of ' + formatINR(inputs.lumpsum) + ')' : ''}, your total investment of ${formatINR(summary.totalInvested)} is projected to grow into a maturity corpus of ${formatINR(summary.finalAccumulationCorpus)}, creating ${formatINR(totalWealthGain)} in compounding wealth returns.`;
    }
    metaAccReturn.textContent = formatPercent(summary.expectedReturn);
    metaSwpReturn.textContent = formatCompactINR(totalWealthGain);
    metaInflation.textContent = formatCompactINR(summary.totalInvested);
    metaWithdrawalRate.textContent = gainMultiple;
  } else {
    metaAccReturn.textContent = formatPercent(summary.expectedReturn);
    metaSwpReturn.textContent = formatPercent(summary.swpReturn);
    metaInflation.textContent = formatPercent(summary.inflationRate);
    metaWithdrawalRate.textContent = formatPercent(summary.initialWithdrawalRate);

    if (summary.hasAnyCorpusError) {
      advisorySection.className = 'snazzy-insights-card warning';
      insightIconBox.textContent = '⚠️';
      insightHeading.textContent = `Insufficient Corpus for Planned Future Expenses (${summary.corpusErrorYears.join(', ')})`;
      insightText.textContent = `Warning: In Year(s) ${summary.corpusErrorYears.join(', ')}, planned milestone expenses exceed available corpus balance. Please adjust milestone expense amounts or inject additional lumpsum/SIP.`;
    } else if (summary.isExhaustedEver) {
      advisorySection.className = 'snazzy-insights-card warning';
      insightIconBox.textContent = '⚠️';
      insightHeading.textContent = `Retirement Corpus Depletion Warning (Depletes in ${summary.sustainabilityYears} Years at Age ${summary.exhaustionAge})`;
      insightText.textContent = `Under the simulated withdrawals, the portfolio is exhausted in Year ${summary.sustainabilityYears} (Age ${summary.exhaustionAge}). To sustain your full ${summary.retirementSustainabilityYears}-year retirement horizon, consider increasing your monthly SIP to the goal-calculated target of ${formatINR(summary.requiredMonthlySip || 0)} or adjusting expenses.`;
    } else {
      advisorySection.className = 'snazzy-insights-card';
      insightIconBox.textContent = '🛡️';
      insightHeading.textContent = `Retirement Plan Fully Sustained for ${summary.retirementSustainabilityYears} Years`;
      insightText.textContent = `Based on your lifestyle and assumptions, your retirement corpus of ${formatINR(summary.finalAccumulationCorpus)} successfully preserves household purchasing power and sustains inflation-adjusted withdrawals across your entire ${summary.retirementSustainabilityYears}-year retirement duration up to Age ${summary.retirementStartAge + summary.retirementSustainabilityYears}.`;
    }
  }

  // 5. Dynamic Table Column Headers
  thDynamicAccGain.textContent = `Gain / Yr (${summary.expectedReturn}%)`;
  const dynGainEl = document.getElementById('thDynamicGain');
  if (dynGainEl) {
    dynGainEl.textContent = isSip ? 'Total Gain (3 Funds)' : `Total Gain (${summary.swpReturn}%)`;
  }

  if (summary.totalAccYears === 0) {
    accTableSubheader.textContent = `Direct Lumpsum SWP (${formatINR(inputs.lumpsum)}) • No SIP Stage`;
  } else if (inputs.monthlySip === 0) {
    accTableSubheader.textContent = `Lumpsum Only (${formatINR(inputs.lumpsum)}) • ${summary.totalAccYears} Yrs @ ${summary.expectedReturn}% • No SIP`;
  } else if (summary.growthPauseYears > 0) {
    accTableSubheader.textContent = `SIP ${formatINR(inputs.monthlySip)}/mo (${summary.sipActiveYears} Yrs) + ${summary.growthPauseYears} Yrs Compounding @ ${summary.expectedReturn}% • Retires Age ${summary.retirementStartAge}`;
  } else if (inputs.stepUpEnabled) {
    const stepLabel = inputs.stepUpType === 'percent' ? `+${inputs.stepUpValue}%/yr Step-Up` : `+${formatINR(inputs.stepUpValue)}/yr Step-Up`;
    accTableSubheader.textContent = `SIP ${formatINR(inputs.monthlySip)}/mo (${stepLabel}) @ ${summary.expectedReturn}% p.a. • ${inputs.sipPeriodYears} Yrs Accumulation`;
  } else {
    accTableSubheader.textContent = `SIP ${formatINR(inputs.monthlySip)}/mo @ ${summary.expectedReturn}% p.a. • ${inputs.sipPeriodYears} Yrs Accumulation`;
  }
  if (isSip) {
    const fundLabel = `Eq ${summary.equityAllocation}% (${summary.equityReturn}%) • BAF ${summary.bafAllocation}% (${summary.bafReturn}%) • Liq ${summary.liquidAllocation}% (${summary.liquidReturn}%)`;
    retTableSubheader.textContent = summary.isExhaustedEver
      ? `${fundLabel} • ⚠️ Exhausts at Age ${summary.exhaustionAge} (${summary.sustainabilityYears} Yrs)`
      : `${fundLabel} • ${inputs.inflation}% Inflation • Sustains ${summary.retirementSustainabilityYears} Yrs`;
  } else if (summary.isExhaustedEver) {
    retTableSubheader.textContent = `SWP Gain @ ${summary.swpReturn}% • ⚠️ Exhausts at Age ${summary.exhaustionAge} (${summary.sustainabilityYears} Yrs)`;
  } else {
    retTableSubheader.textContent = `SWP Gain @ ${summary.swpReturn}% p.a. • ${inputs.inflation}% Inflation • Sustains ${summary.retirementSustainabilityYears} Yrs`;
  }

  // Table Row Count Texts
  const endAccYear = summary.startYear + summary.totalAccYears - 1;
  const endAccAge = inputs.currentAge + summary.totalAccYears - 1;
  const periodSpanText = formatPeriodSpan(inputs.startMonth || 11, summary.startYear, Math.max(1, summary.totalAccYears));
  if (accRowCountText) {
    if (isSip && summary.totalAccYears === 0) {
      accRowCountText.textContent = `0 Accumulation Years (Immediate Direct Lumpsum SWP • Age ${inputs.currentAge})`;
    } else if (isSip) {
      const detailNote = inputs.monthlySip === 0
        ? ` (Pure Lumpsum growth — No SIP)`
        : (summary.growthPauseYears > 0 ? ` (${summary.sipActiveYears} yrs active SIP + ${summary.growthPauseYears} yrs compounding / withdrawals)` : '');
      accRowCountText.textContent = `Showing all ${summary.totalAccYears} Years (${periodSpanText}${detailNote})`;
    } else {
      const detailNote = summary.growthPauseYears > 0 ? ` (${summary.sipActiveYears} yrs active SIP + ${summary.growthPauseYears} yrs compounding)` : '';
      accRowCountText.textContent = `Showing all ${summary.totalAccYears} Years (${periodSpanText} • Age ${inputs.currentAge} to ${endAccAge}${detailNote})`;
    }
  }

  if (retRowCountText) {
    const endRetAge = summary.retirementStartAge + summary.retirementSustainabilityYears - 1;
    if (summary.isExhaustedEver) {
      retRowCountText.textContent = `Showing ${summary.retirementSustainabilityYears} Years (Age ${summary.retirementStartAge} to ${endRetAge} • Exhausts in Year ${summary.sustainabilityYears})`;
    } else {
      retRowCountText.textContent = `Showing ${summary.retirementSustainabilityYears} Years (Age ${summary.retirementStartAge} to ${endRetAge} • Fully Sustained)`;
    }
  }

  // 6. Render Tables & Charts
  renderAccumulationTable(accumulationRows);
  renderRetirementTable(retirementRows, summary);
  renderCharts(currentPlan);
}

function updatePlan() {
  syncGoalRetirementParameters({ source: 'updatePlan' });
}


/**
 * Renders Accumulation Stage Table
 */
function renderAccumulationTable(rows) {
  if (!rows || rows.length === 0) {
    const lump = currentPlan && currentPlan.inputs ? currentPlan.inputs.lumpsum : 0;
    accumulationTableBody.innerHTML = `
      <tr>
        <td colspan="8" style="padding: 28px 18px; text-align: center; color: var(--snazzy-text-muted); font-family: var(--font-brand); white-space: normal; line-height: 1.5;">
          <div style="font-size: 14px; font-weight: 700; color: var(--snazzy-navy); margin-bottom: 4px;">
            ⚡ Direct Lumpsum SWP Mode (No SIP Accumulation)
          </div>
          <div>
            Initial Lumpsum of <strong style="color: var(--snazzy-emerald);">${formatINR(lump)}</strong> enters the Three-Fund SWP directly on the Withdrawal Start Date without an accumulation stage.
          </div>
        </td>
      </tr>
    `;
    return;
  }

  let html = '';
  rows.forEach((row) => {
    let expenseDisplay = '<span style="color: #94A3B8;">-</span>';
    let rowClass = '';

    if (row.hasCorpusError) {
      rowClass = 'row-insufficient-corpus';
      expenseDisplay = `
        <div style="font-weight: 700; color: #DC2626;">${formatINR(row.futureExpense)}</div>
        <span class="badge-insufficient-corpus">⚠️ Not enough corpus</span>
      `;
    } else if (row.futureExpense > 0) {
      const reasonBadge = row.futureExpenseReason ? `<div style="font-size: 10px; color: var(--snazzy-text-muted); font-weight: 500;">(${row.futureExpenseReason})</div>` : '';
      expenseDisplay = `<span style="font-weight: 600; color: var(--snazzy-burgundy);">${formatINR(row.futureExpense)}</span>${reasonBadge}`;
    }

    const startAmtDisplay = row.startAmount > 0
      ? formatINR(row.startAmount)
      : '<span style="color: #94A3B8;">₹0</span>';

    const sipColDisplay = row.isSipActive === false
      ? `<div style="font-weight: 500; color: #94A3B8;">₹0</div><span style="font-size: 9.5px; background: #F1F5F9; color: #64748B; padding: 1px 5px; border-radius: 4px; font-weight: 600;">SIP Paused</span>`
      : `<span style="font-weight: 600;">${formatINR(row.monthlySip)}</span>`;

    const annualSipDisplay = row.isSipActive === false
      ? `<span style="color: #94A3B8;">₹0</span>`
      : `<span style="font-weight: 600;">${formatINR(row.annualSip)}</span>`;

    html += `
      <tr class="${rowClass}">
        <td class="col-center" style="font-weight: 600; color: var(--snazzy-text-dim);" title="${row.yearLabel || row.calendarYear}">${row.yearLabel || row.calendarYear}</td>
        <td style="font-weight: 600;">${startAmtDisplay}</td>
        <td>${expenseDisplay}</td>
        <td>${sipColDisplay}</td>
        <td>${annualSipDisplay}</td>
        <td style="color: var(--snazzy-emerald); font-weight: 600;">+${formatINR(row.gain)}</td>
        <td style="font-weight: 700; color: var(--snazzy-navy);">${formatINR(row.endAmount)}</td>
        <td class="col-center"><span class="table-age-badge acc-badge">${row.age}</span></td>
      </tr>
    `;
  });
  accumulationTableBody.innerHTML = html;
}

/**
 * Renders Retirement Stage Table with Month-by-Month SWP Breakdown
 * Goal-Based Planning uses original 6-column layout untouched;
 * SIP-Based Planning renders the 3-Fund SWP bucket layout.
 */
function renderRetirementTable(rows, summary) {
  const isThreeFund = Boolean(currentPlan && currentPlan.isThreeFundSwp);

  if (retTableHead) {
    if (isThreeFund) {
      retTableHead.innerHTML = `
        <tr>
          <th class="col-center" style="cursor: pointer;" title="Click any year row to view 12 monthly 3-fund SWP calculations">Retirement Year</th>
          <th>Starting Corpus</th>
          <th>Equity (${summary.equityReturn}%)</th>
          <th>BAF (${summary.bafReturn}%)</th>
          <th>Liquid (${summary.liquidReturn}%)</th>
          <th>Annual Household Exp</th>
          <th id="thDynamicGain">Total Gain (3 Funds)</th>
          <th>Total Withdrawal</th>
          <th>Ending Corpus</th>
        </tr>
      `;
    } else {
      retTableHead.innerHTML = `
        <tr>
          <th class="col-center" style="cursor: pointer;" title="Click any year row to view 12 monthly SWP calculations">Retirement Year</th>
          <th>Starting Corpus</th>
          <th>Annual Household Expense</th>
          <th id="thDynamicGain">Total Gain (${summary.swpReturn}%)</th>
          <th>Total Withdrawal</th>
          <th>Ending Corpus</th>
        </tr>
      `;
    }
  }

  const colSpanCount = isThreeFund ? 9 : 6;
  let html = '';
  let exhaustionBannerAdded = false;

  rows.forEach((row) => {
    let rowClass = 'ret-year-row';
    let agePill = '';

    if (row.yearStatus === 'depleted') {
      rowClass += ' row-depleted';
      agePill = `<span style="background: var(--snazzy-burgundy); color: #FFFFFF; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">Exhausted</span>`;
    } else if (row.yearStatus === 'exhausted') {
      rowClass += ' row-exhausted';
      agePill = `<span style="font-size: 11px; color: var(--snazzy-text-dim); font-weight: 600;">Age ${row.age}</span>`;
    } else {
      agePill = `<span class="table-age-badge ret-badge">Age ${row.age}</span>`;
    }

    const inflationBadge = (row.yearNumber > 1 && row.inflationRate > 0)
      ? ` <span style="font-size: 9.5px; color: var(--snazzy-text-dim); background: #F1F5F9; padding: 1px 4px; border-radius: 3px;" title="Inflated at ${formatPercent(row.inflationRate * 100)} p.a.">(+${formatPercent(row.inflationRate * 100)})</span>`
      : '';

    const yearPeriodDisplay = row.yearLabel ? ` <span style="font-size: 11px; color: var(--snazzy-text-dim); font-weight: 500;">(${row.yearLabel})</span>` : '';

    const hasFutureExpense = Boolean(row.futureExpense && row.futureExpense > 0);
    const reasonText = row.futureExpenseReason ? ` (${row.futureExpenseReason})` : '';
    const futureExpenseBadge = hasFutureExpense
      ? ` <span class="fe-phase-badge fe-phase-swp" style="margin-left: 4px; font-size: 10px;" title="Milestone goal expense of ${formatINR(row.futureExpense)}${reasonText} funded via Liquid">-${formatINR(row.futureExpense)} Goal${reasonText}</span>`
      : '';

    if (isThreeFund) {
      const eqTransferNote = row.totalEqToBaf > 0
        ? `<div style="font-size: 10px; color: #B45309; font-weight: 600;">→ BAF: -${formatCompactINR(row.totalEqToBaf)}</div>`
        : '';
      const bafTransferNote = (row.totalEqToBaf > 0 || row.totalBafToLiq > 0 || row.totalBafRefilledFromEq > 0)
        ? `<div style="font-size: 10px; color: #1D4ED8; font-weight: 600;">${row.totalEqToBaf > 0 ? `+${formatCompactINR(row.totalEqToBaf)} ` : ''}→ Liq: -${formatCompactINR(row.totalBafToLiq)}${row.totalBafRefilledFromEq > 0 ? ` <span style="color:var(--snazzy-gold-hover);">(Refilled +${formatCompactINR(row.totalBafRefilledFromEq)})</span>` : ''}</div>`
        : '';
      const liqTransferNote = row.totalBafToLiq > 0
        ? `<div style="font-size: 10px; color: var(--snazzy-emerald); font-weight: 600;">+${formatCompactINR(row.totalBafToLiq)} from BAF</div>`
        : '';

      html += `
        <tr class="${rowClass}" data-year="${row.yearNumber}">
          <td class="col-center" style="font-weight: 600; text-align: left; padding-left: 14px;">
            <span class="ret-expand-icon">▶</span>
            <span style="font-weight: 700; color: var(--snazzy-navy);">Yr ${row.yearNumber}</span>${yearPeriodDisplay}
            &nbsp;${agePill}${futureExpenseBadge}
          </td>
          <td style="font-weight: 600;">
            ${row.beginningCorpus > 0 ? formatINR(row.beginningCorpus) : '<span style="color:#94A3B8;">₹0</span>'}
            ${hasFutureExpense ? `
              <div style="font-size: 10.5px; color: var(--snazzy-burgundy); font-weight: 600; margin-top: 2px;">
                Goal via Liquid: -${formatINR(row.futureExpense)}
              </div>
            ` : ''}
          </td>
          <td style="font-weight: 600; color: var(--snazzy-navy);">
            ${row.endEquity > 0 ? formatINR(row.endEquity) : '<span style="color:#94A3B8;">₹0</span>'}
            ${eqTransferNote}
          </td>
          <td style="font-weight: 600; color: #92400E;">
            ${row.endBaf > 0 ? formatINR(row.endBaf) : '<span style="color:#94A3B8;">₹0</span>'}
            ${bafTransferNote}
          </td>
          <td style="font-weight: 600; color: var(--snazzy-emerald);">
            ${row.endLiquid > 0 ? formatINR(row.endLiquid) : '<span style="color:#94A3B8;">₹0</span>'}
            ${liqTransferNote}
          </td>
          <td style="color: ${row.beginningCorpus > 0 ? 'var(--snazzy-burgundy)' : 'var(--snazzy-text-dim)'};">
            ${formatINR(row.householdExpense)}${inflationBadge}
          </td>
          <td style="color: ${row.gain > 0 ? 'var(--snazzy-gold)' : 'var(--snazzy-text-dim)'}; font-weight: 600;">
            ${row.gain > 0 ? '+' + formatINR(row.gain) : '<span style="color:#94A3B8;">₹0</span>'}
          </td>
          <td style="color: ${row.actualWithdrawal > 0 ? 'var(--snazzy-burgundy)' : 'var(--snazzy-text-dim)'}; font-weight: 600;">
            ${row.actualWithdrawal > 0 ? formatINR(row.actualWithdrawal) : '<span style="color:#94A3B8;">₹0</span>'}
          </td>
          <td style="font-weight: 700; color: ${row.endCorpus > 0 ? 'var(--snazzy-navy)' : 'var(--snazzy-burgundy)'};">
            ${row.endCorpus > 0 ? formatINR(row.endCorpus) : (row.yearStatus === 'depleted' ? '⚠️ Corpus Exhausted (₹0)' : '<span style="color:#94A3B8;">₹0 (Depleted)</span>')}
          </td>
        </tr>
      `;
    } else {
      html += `
        <tr class="${rowClass}" data-year="${row.yearNumber}">
          <td class="col-center" style="font-weight: 600; text-align: left; padding-left: 14px;">
            <span class="ret-expand-icon">▶</span>
            <span style="font-weight: 700; color: var(--snazzy-navy);">Yr ${row.yearNumber}</span>${yearPeriodDisplay}
            &nbsp;${agePill}${futureExpenseBadge}
          </td>
          <td style="font-weight: 600;">
            ${row.beginningCorpus > 0 ? formatINR(row.beginningCorpus) : '<span style="color:#94A3B8;">₹0</span>'}
            ${hasFutureExpense ? `
              <div style="font-size: 11px; color: var(--snazzy-burgundy); font-weight: 600; margin-top: 2px;">
                -${formatINR(row.futureExpense)} <span style="font-size: 9.5px; font-weight: 600; background: #FEF3C7; color: #B45309; padding: 1px 5px; border-radius: 3px; border: 1px solid #FDE68A;">${row.futureExpenseReason || 'Goal Expense'}</span>
              </div>
              <div style="font-size: 10px; color: var(--snazzy-text-dim); font-weight: 500;">
                Net Invested: ${formatINR(row.startingCorpusAfterFutureExpense)}
              </div>
            ` : ''}
          </td>
          <td style="color: ${row.beginningCorpus > 0 ? 'var(--snazzy-burgundy)' : 'var(--snazzy-text-dim)'};">
            ${formatINR(row.householdExpense)}${inflationBadge}
          </td>
          <td style="color: ${row.gain > 0 ? 'var(--snazzy-gold)' : 'var(--snazzy-text-dim)'}; font-weight: 600;">
            ${row.gain > 0 ? '+' + formatINR(row.gain) : '<span style="color:#94A3B8;">₹0</span>'}
          </td>
          <td style="color: ${row.actualWithdrawal > 0 ? 'var(--snazzy-burgundy)' : 'var(--snazzy-text-dim)'}; font-weight: 600;">
            ${row.actualWithdrawal > 0 ? formatINR(row.actualWithdrawal) : '<span style="color:#94A3B8;">₹0</span>'}
          </td>
          <td style="font-weight: 700; color: ${row.endCorpus > 0 ? 'var(--snazzy-navy)' : 'var(--snazzy-burgundy)'};">
            ${row.endCorpus > 0 ? formatINR(row.endCorpus) : (row.yearStatus === 'depleted' ? '⚠️ Corpus Exhausted (₹0)' : '<span style="color:#94A3B8;">₹0 (Depleted)</span>')}
          </td>
        </tr>
      `;
    }

    // Monthly breakdown sub-row
    if (row.months && row.months.length > 0) {
      const monthlyWithdrawalTarget = row.householdExpense / 12;

      if (isThreeFund) {
        html += `
          <tr class="ret-monthly-breakdown-row" id="retMonthlyRow_${row.yearNumber}" style="display: none;">
            <td colspan="${colSpanCount}">
              <div class="ret-monthly-card">
                <div class="ret-monthly-header">
                  <span>📅 Year ${row.yearNumber}${row.yearLabel ? ` (${row.yearLabel})` : ''} Month-by-Month 3-Fund SWP Breakdown (Age ${row.age})</span>
                  <span style="font-size: 11px; font-weight: 500; color: var(--snazzy-text-dim);">
                    Eq ${summary.equityReturn}%/12 • BAF ${summary.bafReturn}%/12 • Liq ${summary.liquidReturn}%/12 • Monthly Withdrawal: ${formatINR(monthlyWithdrawalTarget)}
                  </span>
                </div>
                <div style="overflow-x: auto;">
                  <table class="snazzy-report-table monthly-subtable">
                    <thead>
                      <tr>
                        <th class="col-center">Month</th>
                        <th>36-Mo Reserve Target</th>
                        <th>Eq → BAF</th>
                        <th>BAF → Liq</th>
                        <th>Liquid Open → Paid → Close</th>
                        <th>BAF Close</th>
                        <th>Equity Close</th>
                        <th>Total Gain (3 Funds)</th>
                        <th>Total Close</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${row.months.map(m => `
                        <tr>
                          <td class="col-center" style="font-weight: 600; color: var(--snazzy-text-dim);">
                            ${m.monthLabel ? `M${m.month} (${m.monthLabel})` : `Month ${m.month}`}
                            ${m.replenishmentTriggered ? `<span style="margin-left:4px;font-size:9px;background:#DBEAFE;color:#1D4ED8;padding:1px 4px;border-radius:3px;">Replenished</span>` : ''}
                          </td>
                          <td style="color: var(--snazzy-text-muted);">${formatINR(m.reserve36m)}</td>
                          <td style="color: ${m.transferEqToBaf > 0 ? '#B45309' : '#94A3B8'}; font-weight: 600;">
                            ${m.transferEqToBaf > 0 ? formatINR(m.transferEqToBaf) : '-'}
                          </td>
                          <td style="color: ${m.transferBafToLiq > 0 ? '#1D4ED8' : '#94A3B8'}; font-weight: 600;">
                            ${m.transferBafToLiq > 0 ? formatINR(m.transferBafToLiq) : '-'}
                          </td>
                          <td>
                            <span style="color:var(--snazzy-text-muted);">${formatCompactINR(m.liquidOpen)}</span>
                            <span style="color:var(--snazzy-burgundy); font-weight:600;"> -${formatCompactINR(m.monthlyWithdrawal)}</span>
                            <span style="color:var(--snazzy-emerald); font-weight:700;"> → ${formatINR(m.liquidClose)}</span>
                            ${m.additionalExpensePaid > 0 ? `<div style="font-size:9.5px;color:var(--snazzy-burgundy);">(Incl. ${formatINR(m.additionalExpensePaid)} Goal Exp)</div>` : ''}
                          </td>
                          <td style="font-weight: 600; color: #92400E;">
                            ${formatINR(m.bafClose)}
                            ${m.bafRefilledFromEq > 0 ? `<div style="font-size:9.5px;color:var(--snazzy-gold-hover);font-weight:600;">(Refilled +${formatINR(m.bafRefilledFromEq)} from Eq)</div>` : ''}
                          </td>
                          <td style="font-weight: 600; color: var(--snazzy-navy);">${formatINR(m.equityClose)}</td>
                          <td style="color: ${m.monthlyGain > 0 ? 'var(--snazzy-emerald)' : '#94A3B8'}; font-weight: 600;">
                            ${m.monthlyGain > 0 ? '+' + formatINR(m.monthlyGain) : '₹0'}
                          </td>
                          <td style="font-weight: 700; color: ${m.closingCorpus > 0 ? 'var(--snazzy-navy)' : 'var(--snazzy-burgundy)'};">
                            ${formatINR(m.closingCorpus)}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td class="col-center">Yr ${row.yearNumber} Total</td>
                        <td>-</td>
                        <td style="color:#B45309;">${row.totalEqToBaf > 0 ? formatINR(row.totalEqToBaf) : '-'}</td>
                        <td style="color:#1D4ED8;">${row.totalBafToLiq > 0 ? formatINR(row.totalBafToLiq) : '-'}</td>
                        <td style="color: var(--snazzy-emerald); font-weight: 700;">End: ${formatINR(row.endLiquid)}</td>
                        <td style="color: #92400E; font-weight: 700;">${formatINR(row.endBaf)}</td>
                        <td style="color: var(--snazzy-navy); font-weight: 700;">${formatINR(row.endEquity)}</td>
                        <td style="color: var(--snazzy-gold); font-weight: 700;">+${formatINR(row.gain)}</td>
                        <td style="font-weight: 800; color: var(--snazzy-navy);">${formatINR(row.endCorpus)}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </td>
          </tr>
        `;
      } else {
        const monthlySwpRate = (summary.swpReturn / 12).toFixed(3);
        html += `
          <tr class="ret-monthly-breakdown-row" id="retMonthlyRow_${row.yearNumber}" style="display: none;">
            <td colspan="${colSpanCount}">
              <div class="ret-monthly-card">
                <div class="ret-monthly-header">
                  <span>📅 Year ${row.yearNumber}${row.yearLabel ? ` (${row.yearLabel})` : ''} Month-by-Month SWP Breakdown (Age ${row.age})</span>
                  <span style="font-size: 11px; font-weight: 500; color: var(--snazzy-text-dim);">
                    Monthly Return: ${monthlySwpRate}% (${summary.swpReturn}%/12) • Monthly Withdrawal: ${formatINR(monthlyWithdrawalTarget)}
                  </span>
                </div>
                <div style="overflow-x: auto;">
                  <table class="snazzy-report-table monthly-subtable">
                    <thead>
                      <tr>
                        <th class="col-center">Month</th>
                        <th>Opening Corpus</th>
                        <th>Monthly Withdrawal</th>
                        <th>Remaining After Withdrawal</th>
                        <th>Monthly Gain</th>
                        <th>Closing Corpus</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${row.months.map(m => `
                        <tr>
                          <td class="col-center" style="font-weight: 600; color: var(--snazzy-text-dim);">${m.monthLabel ? `Month ${m.month} (${m.monthLabel})` : `Month ${m.month}`}</td>
                          <td style="font-weight: 600;">
                            ${m.openingCorpus > 0 ? formatINR(m.openingCorpus) : '₹0'}
                            ${m.month === 1 && hasFutureExpense ? `
                              <div style="font-size: 9.5px; color: var(--snazzy-burgundy); font-weight: 600; margin-top: 2px;">
                                (After -${formatINR(row.futureExpense)} Goal Expense)
                              </div>
                            ` : ''}
                          </td>
                          <td style="color: ${m.monthlyWithdrawal > 0 ? 'var(--snazzy-burgundy)' : '#94A3B8'}; font-weight: 600;">
                            ${m.monthlyWithdrawal > 0 ? formatINR(m.monthlyWithdrawal) : '₹0'}
                          </td>
                          <td style="color: var(--snazzy-navy);">${m.remainingAfterWithdrawal > 0 ? formatINR(m.remainingAfterWithdrawal) : '₹0'}</td>
                          <td style="color: ${m.monthlyGain > 0 ? 'var(--snazzy-emerald)' : '#94A3B8'}; font-weight: 600;">
                            ${m.monthlyGain > 0 ? '+' + formatINR(m.monthlyGain) : '₹0'}
                          </td>
                          <td style="font-weight: 700; color: ${m.closingCorpus > 0 ? 'var(--snazzy-navy)' : 'var(--snazzy-burgundy)'};">
                            ${m.closingCorpus > 0 ? formatINR(m.closingCorpus) : '₹0'}
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td class="col-center">Year ${row.yearNumber} Total</td>
                        <td style="font-weight: 700;">${row.beginningCorpus > 0 ? formatINR(row.beginningCorpus) : '₹0'}</td>
                        <td style="color: var(--snazzy-burgundy); font-weight: 700;">${formatINR(row.actualWithdrawal)}</td>
                        <td style="color: #94A3B8;">-</td>
                        <td style="color: var(--snazzy-gold); font-weight: 700;">+${formatINR(row.gain)}</td>
                        <td style="font-weight: 800; color: var(--snazzy-navy);">${row.endCorpus > 0 ? formatINR(row.endCorpus) : '₹0'}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </td>
          </tr>
        `;
      }
    }

    // Add explanatory notice right below the depleted year
    if (row.yearStatus === 'depleted' && !exhaustionBannerAdded) {
      exhaustionBannerAdded = true;
      html += `
        <tr>
          <td colspan="${colSpanCount}" style="background: #FFF5F5; border: 1px solid #FECACA; padding: 12px 16px; text-align: center; color: var(--snazzy-burgundy); font-size: 12px; line-height: 1.5;">
            <strong>⚠️ Retirement Corpus Fully Depleted at Age ${summary.exhaustionAge}:</strong> The accumulated corpus of ${formatINR(summary.finalAccumulationCorpus)} was exhausted in Year ${summary.sustainabilityYears} due to annual withdrawals (${formatINR(row.householdExpense)}). Subsequent years show ₹0 remaining.
          </td>
        </tr>
      `;
    }
  });

  retirementTableBody.innerHTML = html;

  // Add click listeners to expand/collapse each individual year's 12-month table
  retirementTableBody.querySelectorAll('.ret-year-row').forEach(tr => {
    tr.addEventListener('click', () => {
      const yr = tr.dataset.year;
      const subRow = document.getElementById(`retMonthlyRow_${yr}`);
      if (subRow) {
        const isShown = (subRow.style.display !== 'none');
        subRow.style.display = isShown ? 'none' : 'table-row';
        tr.classList.toggle('expanded', !isShown);
      }
    });
  });

  // Attach listener for the global toggle button in table banner
  const toggleMonthlyBtn = document.getElementById('toggleMonthlyBreakdownBtn');
  if (toggleMonthlyBtn && !toggleMonthlyBtn.dataset.listenerAttached) {
    toggleMonthlyBtn.dataset.listenerAttached = 'true';
    let allExpanded = false;
    toggleMonthlyBtn.addEventListener('click', () => {
      allExpanded = !allExpanded;
      document.querySelectorAll('.ret-monthly-breakdown-row').forEach(r => {
        r.style.display = allExpanded ? 'table-row' : 'none';
      });
      document.querySelectorAll('.ret-year-row').forEach(r => {
        r.classList.toggle('expanded', allExpanded);
      });
      toggleMonthlyBtn.innerHTML = allExpanded ? '<span>📅 Collapse All Months</span>' : '<span>📅 Expand All Months</span>';
    });
  }
}

/**
 * Debounced live update handler
 */
function onInputChange() {
  clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(() => {
    updatePlan();
  }, 150);
}

/**
 * Handle Excel Export with UI loading indicator
 */
async function handleExcelDownload(btn) {
  if (!currentPlan) return;
  const originalHtml = btn.innerHTML;
  btn.innerHTML = `<span class="spinner" style="display:inline-block;width:13px;height:13px;border:2px solid #FFF;border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite;"></span> <span>Exporting Excel...</span>`;
  btn.disabled = true;

  try {
    const clientName = clientNameInput ? clientNameInput.value.trim().replace(/[^a-zA-Z0-9_-]/g, '_') : 'Client';
    const filename = `Snazzy_Financial_Planning_${clientName}_Age${currentPlan.inputs.currentAge}_${currentPlan.inputs.sipPeriodYears}Yrs.xlsx`;
    await downloadExcelFile(currentPlan, filename);
  } catch (err) {
    console.error('Failed to generate Excel file:', err);
    alert('There was an issue generating the Excel document. Please check console.');
  } finally {
    btn.innerHTML = originalHtml;
    btn.disabled = false;
  }
}

/**
 * Handles generating and downloading the Financial Projection PDF Report
 * @param {HTMLElement} btn The triggering button element
 */
async function handlePdfDownload(btn) {
  const originalHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.innerHTML = `<span class="spinner" style="display:inline-block;width:13px;height:13px;border:2px solid #FFF;border-top-color:transparent;border-radius:50%;animation:spin 0.8s linear infinite;"></span> <span>Generating PDF...</span>`;
    btn.disabled = true;
  }

  try {
    const isSipOrReport = currentPlanningMode === 'sip' || currentPlanningMode === 'report';
    const clientName = (clientNameInput && clientNameInput.value.trim()) || 'Valued Client';
    const curAge = parseNumberInput(isSipOrReport && sipCurrentAgeEl ? sipCurrentAgeEl.value : (currentAgeEl ? currentAgeEl.value : 40), 40);
    const retAge = parseNumberInput(isSipOrReport && sipRetirementAgeEl ? sipRetirementAgeEl.value : (retirementAgeEl ? retirementAgeEl.value : 60), 60);
    const monthlySip = parseNumberInput(monthlySipEl ? monthlySipEl.value : 10000, 10000);
    const sipYears = parseNumberInput(sipPeriodYearsEl ? sipPeriodYearsEl.value : 20, 20);
    const lumpsum = parseNumberInput(lumpsumEl ? lumpsumEl.value : 0, 0);
    const startMonth = parseNumberInput(startMonthEl ? startMonthEl.value : 11, 11);
    const startYear = parseNumberInput(startYearEl ? startYearEl.value : 2026, 2026);
    const isStepUp = Boolean(stepUpCheckbox && stepUpCheckbox.checked);
    const stepVal = parseNumberInput(stepUpValue ? stepUpValue.value : 0, 0);
    const stepUpType = currentStepUpMode;

    const expReturnVal = parseNumberInput(expectedReturnEl ? expectedReturnEl.value : 12, 12);

    // Dynamic scenarios list:
    // When generating report from SIP-based mode or Goal-based mode, the primary expected return
    // must strictly reflect the Expected Return entered by user (e.g. 10%).
    // In Report mode, if multiple scenarios were added, respect reportScenarios.
    let currentScenarios;
    if (currentPlanningMode === 'report' && reportScenarios && reportScenarios.length > 1) {
      currentScenarios = reportScenarios.map((n) => Math.max(0.1, Number(n) || 12));
    } else {
      currentScenarios = [expReturnVal];
    }

    // Optional breakdown toggle switch (default: false)
    const includeBreakdown = Boolean(includeBreakdownSwitch && includeBreakdownSwitch.checked);

    const inflation = parseNumberInput(inflationEl ? inflationEl.value : 6, 6);
    const swpReturn = (currentPlanningMode === 'sip' && currentPlan && currentPlan.isThreeFundSwp)
      ? currentPlan.summary.weightedSwpReturn
      : parseNumberInput(swpReturnEl ? swpReturnEl.value : 9, 9);
    const preRetInflation = currentPlanningMode === 'sip'
      ? parseNumberInput(sipPreRetirementInflationEl ? sipPreRetirementInflationEl.value : 8, 8)
      : parseNumberInput(preRetirementInflationEl ? preRetirementInflationEl.value : 8, 8);
    const curMonthlyExp = currentPlanningMode === 'sip'
      ? parseNumberInput(sipCurrentMonthlyExpenseEl ? sipCurrentMonthlyExpenseEl.value : 50000, 50000)
      : parseNumberInput(currentMonthlyExpenseEl ? currentMonthlyExpenseEl.value : 50000, 50000);
    const annualExp = parseNumberInput(annualExpensesEl ? annualExpensesEl.value : 0, 0);
    const retSustainYears = currentPlanningMode === 'sip'
      ? parseNumberInput(sipSwpDurationYearsEl ? sipSwpDurationYearsEl.value : 20, 20)
      : parseNumberInput(retirementSustainabilityYearsEl ? retirementSustainabilityYearsEl.value : 20, 20);

    const isFutureExpense = Boolean(futureExpenseCheckbox && futureExpenseCheckbox.checked);

    // Short timeout to allow spinner to paint before heavy PDF compilation
    await new Promise((resolve) => setTimeout(resolve, 60));

    // Capture or generate crisp high-DPI chart images for the PDF report
    let chartImages = { corpusImg: null, cashflowImg: null };
    try {
      const activePlanForCharts = (currentPlanningMode === 'sip' && currentPlan)
        ? currentPlan
        : calculateFinancialPlan({
            planningMode: currentPlanningMode,
            monthlySip,
            sipPeriodYears: sipYears,
            currentAge: curAge,
            retirementAge: retAge,
            lumpsum,
            startMonth,
            startYear,
            stepUpEnabled: isStepUp,
            stepUpType,
            stepUpValue: stepVal,
            futureExpensesEnabled: isFutureExpense,
            futureExpenses: { ...futureExpensesMap },
            futureExpenseReasons: { ...futureExpenseReasonsMap },
            expectedReturn: currentScenarios[0] || expReturnVal,
            inflation,
            swpReturn,
            preRetirementInflation: preRetInflation,
            currentMonthlyExpense: curMonthlyExp,
            annualExpenses: annualExp,
            retirementSustainabilityYears: retSustainYears,
          });

      chartImages = await generateChartImagesForReport(activePlanForCharts);
    } catch (chartErr) {
      console.warn('Notice generating chart images for PDF report:', chartErr);
    }

    downloadFinancialProjectionPdf({
      planningMode: currentPlanningMode,
      expectedReturn: expReturnVal,
      clientName,
      currentAge: curAge,
      retirementAge: retAge,
      monthlySip,
      sipPeriodYears: sipYears,
      lumpsum,
      startMonth,
      startYear,
      stepUpEnabled: isStepUp,
      stepUpType,
      stepUpValue: stepVal,
      futureExpensesEnabled: isFutureExpense,
      futureExpenses: { ...futureExpensesMap },
      futureExpenseReasons: { ...futureExpenseReasonsMap },
      scenarios: currentScenarios,
      includeBreakdown,
      inflation,
      swpReturn,
      preRetirementInflation: preRetInflation,
      currentMonthlyExpense: curMonthlyExp,
      annualExpenses: annualExp,
      retirementSustainabilityYears: retSustainYears,
      chart1Image: chartImages.corpusImg,
      chart2Image: chartImages.cashflowImg,
    });
  } catch (err) {
    console.error('Failed to generate PDF Report:', err);
    alert('There was an issue generating the PDF report. Please verify inputs.');
  } finally {
    if (btn) {
      btn.innerHTML = originalHtml;
      btn.disabled = false;
    }
  }
}

/**
 * Setup Event Listeners
 */
function setupListeners() {
  // 1. Planning Mode Switcher (Goal-Based vs SIP-Based vs Report)
  if (modeGoalBtn && modeSipBtn) {
    modeGoalBtn.addEventListener('click', () => {
      applyPlanningModeUI('goal');
      syncFutureExpenseYearOptions();
      syncGoalRetirementParameters({ source: 'modeSwitch' });
    });

    modeSipBtn.addEventListener('click', () => {
      applyPlanningModeUI('sip');
      syncFutureExpenseYearOptions();
      syncGoalRetirementParameters({ source: 'modeSwitch' });
    });

    if (modeReportBtn) {
      modeReportBtn.addEventListener('click', () => {
        applyPlanningModeUI('report');
        syncFutureExpenseYearOptions();
        syncGoalRetirementParameters({ source: 'modeSwitch' });
      });
    }
  }

  // Action Buttons inside SIP Calculator Card (SIP Mode)
  if (calculateSipBtn) {
    calculateSipBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const ageVal = validateAgeInputs();
      if (!ageVal.isValid) {
        if (sipRetirementAgeEl) sipRetirementAgeEl.focus();
        return;
      }
      updatePlan();

      const sipYrs = parseNumberInput(sipPeriodYearsEl.value, 20);
      const originalText = calculateSipBtn.innerHTML;
      calculateSipBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>✓ ${sipYrs}-Year Plan Calculated!</span>
      `;
      calculateSipBtn.style.background = 'var(--snazzy-emerald)';
      calculateSipBtn.style.borderColor = 'var(--snazzy-emerald)';

      setTimeout(() => {
        calculateSipBtn.innerHTML = originalText;
        calculateSipBtn.style.background = '';
        calculateSipBtn.style.borderColor = '';
      }, 1500);

      const tablesSection = document.getElementById('tablesSection');
      const snapshotSection = document.getElementById('snapshotSection');
      if (tablesSection) {
        tablesSection.classList.remove('section-highlight-pulse');
        void tablesSection.offsetWidth;
        tablesSection.classList.add('section-highlight-pulse');
        tablesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (snapshotSection) {
        snapshotSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  if (viewSipTablesBtn) {
    viewSipTablesBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const tablesSection = document.getElementById('tablesSection');
      if (tablesSection) {
        tablesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // 2. Retirement Sustainability Quick Preset Chips
  if (sustainabilityPresetChips) {
    sustainabilityPresetChips.addEventListener('click', (e) => {
      const chip = e.target.closest('.preset-chip');
      if (!chip) return;
      const years = Number(chip.dataset.years);
      if (years && retirementSustainabilityYearsEl) {
        retirementSustainabilityYearsEl.value = years;
        syncGoalRetirementParameters({ source: 'presetYears' });
      }
    });
  }

  // 3. Card 1 & Card 2 Age Inputs
  const handleCurrentAgeChange = () => {
    if (sipCurrentAgeEl) sipCurrentAgeEl.value = currentAgeEl.value;
    syncGoalRetirementParameters({ source: 'ageInput' });
    syncFutureExpenseYearOptions();
  };
  if (currentAgeEl) {
    currentAgeEl.addEventListener('input', handleCurrentAgeChange);
    currentAgeEl.addEventListener('change', handleCurrentAgeChange);
  }

  const handleRetirementAgeChange = () => {
    if (sipRetirementAgeEl) sipRetirementAgeEl.value = retirementAgeEl.value;
    syncGoalRetirementParameters({ source: 'ageInput' });
    syncFutureExpenseYearOptions();
  };
  if (retirementAgeEl) {
    retirementAgeEl.addEventListener('input', handleRetirementAgeChange);
    retirementAgeEl.addEventListener('change', handleRetirementAgeChange);
  }

  const handleSipCurrentAgeChange = () => {
    if (currentAgeEl) currentAgeEl.value = sipCurrentAgeEl.value;
    syncGoalRetirementParameters({ source: 'sipAgeInput' });
    syncFutureExpenseYearOptions();
  };
  if (sipCurrentAgeEl) {
    sipCurrentAgeEl.addEventListener('input', handleSipCurrentAgeChange);
    sipCurrentAgeEl.addEventListener('change', handleSipCurrentAgeChange);
  }

  const handleSipRetirementAgeChange = () => {
    if (retirementAgeEl) retirementAgeEl.value = sipRetirementAgeEl.value;
    syncGoalRetirementParameters({ source: 'sipAgeInput' });
    syncFutureExpenseYearOptions();
  };
  if (sipRetirementAgeEl) {
    sipRetirementAgeEl.addEventListener('input', handleSipRetirementAgeChange);
    sipRetirementAgeEl.addEventListener('change', handleSipRetirementAgeChange);
  }

  const otherGoalInputs = [
    currentMonthlyExpenseEl,
    preRetirementInflationEl,
    retirementSustainabilityYearsEl,
  ].filter(Boolean);

  otherGoalInputs.forEach((input) => {
    input.addEventListener('input', () => {
      syncGoalRetirementParameters({ source: 'goalInput' });
      syncFutureExpenseYearOptions();
    });
  });

  // 4. Card 2 Inputs: Investment Inputs
  if (sipPeriodYearsEl) {
    const handleSipPeriodChange = () => {
      syncGoalRetirementParameters({ source: 'sipPeriodInput' });
      syncFutureExpenseYearOptions();
    };
    sipPeriodYearsEl.addEventListener('input', handleSipPeriodChange);
    sipPeriodYearsEl.addEventListener('change', handleSipPeriodChange);
  }

  if (monthlySipEl) {
    monthlySipEl.addEventListener('input', () => {
      if (currentPlanningMode === 'sip') {
        const curSip = parseNumberInput(monthlySipEl.value, 0);
        if (monthlySipWords) {
          monthlySipWords.textContent = curSip > 0
            ? `${formatINR(curSip)} / month (${formatCompactINR(curSip * 12)} / yr)`
            : '₹0 / month (Direct Lumpsum — No SIP)';
        }
        syncGoalRetirementParameters({ source: 'sipAmountInput' });
      }
    });
  }

  if (directLumpsumSwpBtn) {
    directLumpsumSwpBtn.addEventListener('click', () => {
      if (currentPlanningMode !== 'sip') return;
      const curAge = parseNumberInput(sipCurrentAgeEl ? sipCurrentAgeEl.value : 40, 40);
      const retAge = parseNumberInput(sipRetirementAgeEl ? sipRetirementAgeEl.value : 60, 60);
      const curSip = parseNumberInput(monthlySipEl ? monthlySipEl.value : 0, 0);
      const curSipYrs = parseNumberInput(sipPeriodYearsEl ? sipPeriodYearsEl.value : 20, 20);
      const alreadyDirect = (curSip === 0 && curSipYrs === 0 && retAge === curAge);

      if (alreadyDirect) {
        if (monthlySipEl) monthlySipEl.value = 35000;
        if (sipRetirementAgeEl) sipRetirementAgeEl.value = curAge + 20;
        if (retirementAgeEl) retirementAgeEl.value = curAge + 20;
        if (sipPeriodYearsEl) sipPeriodYearsEl.value = 20;
      } else {
        if (monthlySipEl) monthlySipEl.value = 0;
        if (sipPeriodYearsEl) sipPeriodYearsEl.value = 0;
        if (sipRetirementAgeEl) sipRetirementAgeEl.value = curAge;
        if (retirementAgeEl) retirementAgeEl.value = curAge;
        if (lumpsumEl && parseNumberInput(lumpsumEl.value, 0) <= 0) {
          lumpsumEl.value = 10000000;
        }
      }
      swpStartDateManuallyEdited = false;
      sipManualAnnualExpOverride = false;
      syncGoalRetirementParameters({ source: 'directLumpsumSwp' });
      syncFutureExpenseYearOptions();
    });
  }

  const investInputs = [
    lumpsumEl,
    expectedReturnEl,
    startMonthEl,
    startYearEl,
    stepUpValue,
  ].filter(Boolean);

  investInputs.forEach((input) => {
    input.addEventListener('input', () => {
      syncGoalRetirementParameters({ source: 'investInput' });
    });
    input.addEventListener('change', () => {
      syncGoalRetirementParameters({ source: 'investChange' });
    });
  });

  if (expectedReturnEl) {
    expectedReturnEl.addEventListener('input', () => {
      const val = parseNumberInput(expectedReturnEl.value, 12);
      if (reportScenarios.length <= 1) {
        reportScenarios = [val];
        renderReportScenarios();
      }
    });
  }

  // 5. Card 3 Inputs: Retirement / SWP Assumptions
  const swpInputs = [
    inflationEl,
    swpReturnEl,
  ].filter(Boolean);

  swpInputs.forEach((input) => {
    input.addEventListener('input', () => {
      syncGoalRetirementParameters({ source: 'swpInput' });
    });
  });

  if (annualExpensesEl) {
    annualExpensesEl.addEventListener('input', () => {
      if (currentPlanningMode === 'sip') {
        sipManualAnnualExpOverride = true;
        updatePlanInternal();
      }
    });
  }

  // SIP-Based Mode Three-Fund & Pre-SWP Listeners
  [sipCurrentMonthlyExpenseEl, sipPreRetirementInflationEl].filter(Boolean).forEach((el) => {
    el.addEventListener('input', () => {
      if (currentPlanningMode === 'sip') {
        sipManualAnnualExpOverride = false;
        syncGoalRetirementParameters({ source: 'sipExpenseInput' });
      }
    });
  });

  [swpStartMonthEl, swpStartYearEl].filter(Boolean).forEach((el) => {
    const handleSwpDateChange = () => {
      if (currentPlanningMode === 'sip') {
        swpStartDateManuallyEdited = true;
        sipManualAnnualExpOverride = false;
        syncGoalRetirementParameters({ source: 'swpDateInput' });
        syncFutureExpenseYearOptions();
      }
    };
    el.addEventListener('input', handleSwpDateChange);
    el.addEventListener('change', handleSwpDateChange);
  });

  if (sipSwpDurationYearsEl) {
    sipSwpDurationYearsEl.addEventListener('input', () => {
      if (currentPlanningMode === 'sip') {
        syncGoalRetirementParameters({ source: 'sipSwpDuration' });
        syncFutureExpenseYearOptions();
      }
    });
  }

  [
    eqAllocPercentEl,
    eqReturnPercentEl,
    bafAllocPercentEl,
    bafReturnPercentEl,
    liqAllocPercentEl,
    liqReturnPercentEl,
  ].filter(Boolean).forEach((el) => {
    el.addEventListener('input', () => {
      if (currentPlanningMode === 'sip') {
        updatePlanInternal();
      }
    });
  });


  // Step-Up SIP Toggle Switch and Box Click
  if (stepUpCheckbox) {
    stepUpCheckbox.addEventListener('change', () => {
      const active = stepUpCheckbox.checked;
      if (active) {
        stepUpToggleCard.classList.add('active');
        stepUpFieldsWrapper.style.display = 'block';
      } else {
        stepUpToggleCard.classList.remove('active');
        stepUpFieldsWrapper.style.display = 'none';
      }
      if (reportStructureStepUpItem) {
        reportStructureStepUpItem.style.opacity = active ? '1' : '0.5';
      }
      updatePlan();
    });
  }

  if (stepUpHeaderRow) {
    stepUpHeaderRow.addEventListener('click', (e) => {
      if (e.target.closest('.snazzy-switch') || e.target === stepUpCheckbox) return;
      stepUpCheckbox.checked = !stepUpCheckbox.checked;
      stepUpCheckbox.dispatchEvent(new Event('change'));
    });
  }

  // Future Expense Toggle Switch
  if (futureExpenseCheckbox) {
    futureExpenseCheckbox.addEventListener('change', () => {
      const active = futureExpenseCheckbox.checked;
      if (active) {
        futureExpenseToggleCard.classList.add('active');
        futureExpenseFieldsWrapper.style.display = 'block';
        syncFutureExpenseYearOptions();
      } else {
        futureExpenseToggleCard.classList.remove('active');
        futureExpenseFieldsWrapper.style.display = 'none';
      }
      updatePlan();
    });
  }

  // Future Expense Year Selects
  if (feStartYearEl) {
    feStartYearEl.addEventListener('change', () => {
      const sY = Number(feStartYearEl.value);
      const eY = Number(feEndYearEl.value);
      if (eY < sY) {
        feEndYearEl.value = sY;
      }
      renderFutureExpenseYearInputs();
      updatePlan();
    });
  }

  if (feEndYearEl) {
    feEndYearEl.addEventListener('change', () => {
      const sY = Number(feStartYearEl.value);
      const eY = Number(feEndYearEl.value);
      if (eY < sY) {
        feStartYearEl.value = eY;
      }
      renderFutureExpenseYearInputs();
      updatePlan();
    });
  }

  // Quick-Fill Apply Button
  if (feApplyQuickFillBtn && feQuickFillAmount) {
    feApplyQuickFillBtn.addEventListener('click', () => {
      const qfVal = parseNumberInput(feQuickFillAmount.value, 0);
      const fromY = Number(feStartYearEl.value);
      const toY = Number(feEndYearEl.value);
      for (let y = fromY; y <= toY; y++) {
        futureExpensesMap[y] = qfVal;
      }
      renderFutureExpenseYearInputs();
      updatePlan();
    });
  }

  // Resync year options when sip period or start year changes
  if (sipPeriodYearsEl) {
    sipPeriodYearsEl.addEventListener('change', () => {
      syncFutureExpenseYearOptions();
    });
  }
  if (startYearEl) {
    startYearEl.addEventListener('change', () => {
      syncFutureExpenseYearOptions();
    });
  }
  if (startMonthEl) {
    startMonthEl.addEventListener('change', () => {
      syncFutureExpenseYearOptions();
    });
  }

  // Step-Up Unit Switcher (% vs ₹)
  if (unitBtnPercent && unitBtnRupee) {
    unitBtnPercent.addEventListener('click', () => {
      currentStepUpMode = 'percent';
      unitBtnPercent.classList.add('active');
      unitBtnRupee.classList.remove('active');
      stepUpPrefix.style.display = 'none';
      stepUpSuffix.style.display = 'inline-flex';
      stepUpSuffix.textContent = '%';
      stepUpModeHint.textContent = 'Percentage Mode';
      if (stepUpValue) {
        stepUpValue.placeholder = '10';
        if (Number(stepUpValue.value) > 100) stepUpValue.value = '10';
      }
      updatePlan();
    });

    unitBtnRupee.addEventListener('click', () => {
      currentStepUpMode = 'amount';
      unitBtnRupee.classList.add('active');
      unitBtnPercent.classList.remove('active');
      stepUpPrefix.style.display = 'inline-flex';
      stepUpSuffix.style.display = 'none';
      stepUpModeHint.textContent = 'Rupees (₹) Mode';
      if (stepUpValue) {
        stepUpValue.placeholder = '1000';
        if (Number(stepUpValue.value) <= 50) stepUpValue.value = '1000';
      }
      updatePlan();
    });
  }

  // View Calculation Table button
  if (viewTablesBtn) {
    viewTablesBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const tablesSection = document.getElementById('tablesSection');
      if (tablesSection) {
        tablesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  if (calculateBtn) {
    calculateBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const ageVal = validateAgeInputs();
      if (!ageVal.isValid) {
        if (retirementAgeEl) retirementAgeEl.focus();
        return;
      }
      updatePlan();

      const sipYrs = parseNumberInput(sipPeriodYearsEl.value, 20);
      const originalText = calculateBtn.innerHTML;
      calculateBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>✓ ${sipYrs}-Year Plan Calculated!</span>
      `;
      calculateBtn.style.background = 'var(--snazzy-emerald)';
      calculateBtn.style.borderColor = 'var(--snazzy-emerald)';

      setTimeout(() => {
        calculateBtn.innerHTML = originalText;
        calculateBtn.style.background = '';
        calculateBtn.style.borderColor = '';
      }, 1500);

      // Pulse effect and scroll directly to Tables section
      const tablesSection = document.getElementById('tablesSection');
      const snapshotSection = document.getElementById('snapshotSection');
      if (tablesSection) {
        tablesSection.classList.remove('section-highlight-pulse');
        void tablesSection.offsetWidth;
        tablesSection.classList.add('section-highlight-pulse');
        tablesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (snapshotSection) {
        snapshotSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // Table Expand / Collapse Height Toggles
  if (toggleAccExpandBtn) {
    toggleAccExpandBtn.addEventListener('click', () => {
      const container = accTableWrapper.querySelector('.table-scroll-container');
      if (container) {
        container.classList.toggle('is-expanded');
        const isExp = container.classList.contains('is-expanded');
        toggleAccExpandBtn.innerHTML = isExp ? `<span>⤢ Collapse View</span>` : `<span>⤢ Expand Full Table</span>`;
      }
    });
  }

  if (toggleRetExpandBtn) {
    toggleRetExpandBtn.addEventListener('click', () => {
      const container = retTableWrapper.querySelector('.table-scroll-container');
      if (container) {
        container.classList.toggle('is-expanded');
        const isExp = container.classList.contains('is-expanded');
        toggleRetExpandBtn.innerHTML = isExp ? `<span>⤢ Collapse View</span>` : `<span>⤢ Expand Full Table</span>`;
      }
    });
  }

  downloadExcelBtn.addEventListener('click', () => handleExcelDownload(downloadExcelBtn));
  if (quickDownloadExcelBtn) {
    quickDownloadExcelBtn.addEventListener('click', () => handleExcelDownload(quickDownloadExcelBtn));
  }

  // PDF Report Generation Buttons
  if (generatePdfBtn) {
    generatePdfBtn.addEventListener('click', () => handlePdfDownload(generatePdfBtn));
  }
  if (generatePdfNavBtn) {
    generatePdfNavBtn.addEventListener('click', () => handlePdfDownload(generatePdfNavBtn));
  }
  if (quickGeneratePdfBtn) {
    quickGeneratePdfBtn.addEventListener('click', () => handlePdfDownload(quickGeneratePdfBtn));
  }

  // PDF Report Dynamic Scenarios & Breakdown Toggle Listeners
  if (addScenarioBtn) {
    addScenarioBtn.addEventListener('click', () => {
      let nextRate = 10;
      if (reportScenarios.includes(12) && !reportScenarios.includes(10)) {
        nextRate = 10;
      } else if (reportScenarios.includes(10) && !reportScenarios.includes(14)) {
        nextRate = 14;
      } else {
        const lastRate = reportScenarios[reportScenarios.length - 1];
        nextRate = Math.round(lastRate + 2) || 12;
      }
      reportScenarios.push(nextRate);
      renderReportScenarios();
      updateReportStructurePageCount();
    });
  }

  if (includeBreakdownSwitch) {
    includeBreakdownSwitch.addEventListener('change', () => {
      updateReportStructurePageCount();
    });
  }

  // Table Tabs (Dual Side-by-Side, Accumulation only, Retirement only)
  document.querySelectorAll('.table-tab-btn').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      document.querySelectorAll('.table-tab-btn').forEach(b => b.classList.remove('active'));
      tabBtn.classList.add('active');

      const mode = tabBtn.dataset.tab;
      if (mode === 'both') {
        dualTableContainer.style.gridTemplateColumns = '1fr 1fr';
        accTableWrapper.style.display = 'flex';
        retTableWrapper.style.display = 'flex';
      } else if (mode === 'acc') {
        dualTableContainer.style.gridTemplateColumns = '1fr';
        accTableWrapper.style.display = 'flex';
        retTableWrapper.style.display = 'none';
      } else if (mode === 'ret') {
        dualTableContainer.style.gridTemplateColumns = '1fr';
        accTableWrapper.style.display = 'none';
        retTableWrapper.style.display = 'flex';
      }
    });
  });

  // Set report date badge
  if (reportDateBadge) {
    const now = new Date();
    reportDateBadge.textContent = now.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
  }
}

// Initialize Application
function initApp() {
  syncFutureExpenseYearOptions();
  setupListeners();
  document.body.classList.add('client-view-active');
  renderReportScenarios();
  updateReportStructurePageCount();
  applyPlanningModeUI(currentPlanningMode);
  syncGoalRetirementParameters({ source: 'init' });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

