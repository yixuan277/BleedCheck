import {
  SAMPLE_DETAILED_DATA,
  SAMPLE_MONTH_INPUTS,
  SAMPLE_STARTING_CASH,
  type DetailedCostData,
  type HeroProduct,
  type InvoiceLine,
  type MonthlyInput,
  type Overhead,
  type OverheadCategory,
  type ReviewTarget,
  type ReviewValueType,
} from "@/data/sampleData";
import {
  buildCashProjection,
  buildVerdict,
  calculateCashBufferDays,
  calculateRunwayMonths,
  formatRM,
  formatRunwayMonths,
  formatSignedRM,
  roundTo,
  type MonthPoint,
} from "@/lib/calculations";
import {
  formatQuantity,
  formatUnitPrice,
  parseLeadingQuantity,
} from "@/lib/format";

export type AnalysisReviewStatus = "pending" | "edited" | "approved";

/** Structural shape shared with the demo provider's review state. */
export type AnalysisReview = {
  id: string;
  title: string;
  valueType: ReviewValueType;
  currentValue: string;
  status: AnalysisReviewStatus;
  target: ReviewTarget;
};

export type EligibleOverheadCategory = "electricity" | "deliveryCommission";
export type OtherOverheadCategory = "rent" | "payroll" | "loanRepayment";

const ELIGIBLE_OVERHEADS: EligibleOverheadCategory[] = [
  "electricity",
  "deliveryCommission",
];
const OTHER_OVERHEADS: OtherOverheadCategory[] = [
  "rent",
  "payroll",
  "loanRepayment",
];

const OVERHEAD_LEAK_TITLES: Record<EligibleOverheadCategory, string> = {
  electricity: "Electricity bill drift",
  deliveryCommission: "Delivery commission drift",
};

const PAYROLL_GUIDANCE =
  "This may be a deliberate choice, such as hiring, so check staffing and overtime.";
const GENERAL_COST_GUIDANCE =
  "This may be a deliberate choice, so check the contract or invoice behind it.";

function normalizeMoney(value: number): number {
  const rounded = roundTo(value, 2);
  return rounded === 0 ? 0 : rounded;
}

function sumMoney(values: number[]): number {
  return normalizeMoney(values.reduce((total, value) => total + value, 0));
}

function uniqueStrings(values: string[]): string[] {
  return Array.from(new Set(values));
}

export type SupplierChange = {
  oldQuantity: number;
  oldUnitPrice: number;
  newQuantity: number;
  newUnitPrice: number;
  oldTotal: number;
  newTotal: number;
  priceEffect: number;
  volumeEffect: number;
  priceLeak: number;
  priceDecrease: number;
  volumeGrowth: number;
  volumeDecrease: number;
};

/**
 * Splits a supplier line's cost change into two exact pieces:
 * price effect = (new price - old price) x new quantity
 * volume effect = (new quantity - old quantity) x old price
 * Positive price effects are leaks; negative ones are price decreases.
 */
export function calculateSupplierChange(
  oldQuantity: number,
  oldUnitPrice: number,
  newQuantity: number,
  newUnitPrice: number,
): SupplierChange {
  const oldTotal = normalizeMoney(oldQuantity * oldUnitPrice);
  const newTotal = normalizeMoney(newQuantity * newUnitPrice);
  const priceEffect = normalizeMoney(
    (newUnitPrice - oldUnitPrice) * newQuantity,
  );
  const volumeEffect = normalizeMoney(
    (newQuantity - oldQuantity) * oldUnitPrice,
  );

  return {
    oldQuantity,
    oldUnitPrice,
    newQuantity,
    newUnitPrice,
    oldTotal,
    newTotal,
    priceEffect,
    volumeEffect,
    priceLeak: priceEffect > 0 ? priceEffect : 0,
    priceDecrease: priceEffect < 0 ? priceEffect : 0,
    volumeGrowth: volumeEffect > 0 ? volumeEffect : 0,
    volumeDecrease: volumeEffect < 0 ? volumeEffect : 0,
  };
}

export type OverheadLeakResult = {
  oldCost: number;
  newCost: number;
  oldSales: number;
  newSales: number;
  salesGrowthFactor: number;
  inLineGrowth: number;
  expectedCost: number;
  signedLeak: number;
  leak: number;
  decrease: number;
};

/**
 * Overhead leak = new cost - (old cost / old sales x new sales).
 * The rest of the change is growth (or decline) in line with sales.
 */
export function calculateOverheadLeak(
  oldCost: number,
  newCost: number,
  oldSales: number,
  newSales: number,
): OverheadLeakResult {
  const salesGrowthFactor = oldSales === 0 ? 1 : newSales / oldSales;
  const expectedCost = normalizeMoney(oldCost * salesGrowthFactor);
  const inLineGrowth = normalizeMoney(
    oldCost * (salesGrowthFactor - 1),
  );
  const signedLeak = normalizeMoney(newCost - expectedCost);

  return {
    oldCost,
    newCost,
    oldSales,
    newSales,
    salesGrowthFactor,
    inLineGrowth,
    expectedCost,
    signedLeak,
    leak: signedLeak > 0 ? signedLeak : 0,
    decrease: signedLeak < 0 ? signedLeak : 0,
  };
}

export type AdjustedInvoiceLine = InvoiceLine & {
  lineTotal: number;
  provisional: boolean;
  reviewIds: string[];
  pendingReviewTitles: string[];
};

export type AdjustedOverhead = Overhead & {
  provisional: boolean;
  reviewIds: string[];
  pendingReviewTitles: string[];
};

function applyReviewsToLine(
  line: InvoiceLine,
  reviews: readonly AnalysisReview[],
): AdjustedInvoiceLine {
  const linked = reviews.filter(
    (review) =>
      review.target.kind === "invoiceLine" &&
      review.target.lineId === line.id,
  );
  const pending = linked.filter((review) => review.status !== "approved");

  let quantity = line.quantity;
  let unitPrice = line.unitPrice;
  let lineTotal = normalizeMoney(quantity * unitPrice);

  for (const review of linked) {
    if (review.valueType === "text") {
      const parsedQuantity = parseLeadingQuantity(review.currentValue);
      if (parsedQuantity !== null) {
        quantity = parsedQuantity;
        lineTotal = normalizeMoney(quantity * unitPrice);
      }
      continue;
    }

    const total = Number(review.currentValue);
    if (Number.isFinite(total) && total >= 0) {
      lineTotal = normalizeMoney(total);
      unitPrice = quantity > 0 ? lineTotal / quantity : 0;
    }
  }

  return {
    ...line,
    quantity,
    unitPrice,
    lineTotal,
    provisional: pending.length > 0,
    reviewIds: linked.map((review) => review.id),
    pendingReviewTitles: uniqueStrings(pending.map((review) => review.title)),
  };
}

function applyReviewsToOverhead(
  overhead: Overhead,
  reviews: readonly AnalysisReview[],
): AdjustedOverhead {
  const linked = reviews.filter(
    (review) =>
      review.target.kind === "overhead" &&
      review.target.overheadId === overhead.id,
  );
  const pending = linked.filter((review) => review.status !== "approved");

  let amount = normalizeMoney(overhead.amount);

  for (const review of linked) {
    if (review.valueType !== "money") {
      continue;
    }

    const value = Number(review.currentValue);
    if (Number.isFinite(value) && value >= 0) {
      amount = normalizeMoney(value);
    }
  }

  return {
    ...overhead,
    amount,
    provisional: pending.length > 0,
    reviewIds: linked.map((review) => review.id),
    pendingReviewTitles: uniqueStrings(pending.map((review) => review.title)),
  };
}

export type AdjustedCostData = {
  invoiceLines: AdjustedInvoiceLine[];
  overheads: AdjustedOverhead[];
};

/** Applies saved review values to the canonical detailed cost data. */
export function applyReviewValues(
  data: DetailedCostData,
  reviews: readonly AnalysisReview[],
): AdjustedCostData {
  return {
    invoiceLines: data.invoiceLines.map((line) =>
      applyReviewsToLine(line, reviews),
    ),
    overheads: data.overheads.map((overhead) =>
      applyReviewsToOverhead(overhead, reviews),
    ),
  };
}

export type MonthCostDetail = {
  month: number;
  invoiceLines: AdjustedInvoiceLine[];
  overheads: AdjustedOverhead[];
  invoiceSubtotal: number;
  overheadSubtotal: number;
  totalCosts: number;
  provisionalInvoice: boolean;
  provisionalOverheads: boolean;
  provisionalTotal: boolean;
  pendingReviewTitles: string[];
};

function buildMonthDetail(
  month: number,
  lines: AdjustedInvoiceLine[],
  overheads: AdjustedOverhead[],
): MonthCostDetail {
  const monthLines = lines.filter((line) => line.month === month);
  const monthOverheads = overheads.filter(
    (overhead) => overhead.month === month,
  );
  const invoiceSubtotal = sumMoney(monthLines.map((line) => line.lineTotal));
  const overheadSubtotal = sumMoney(
    monthOverheads.map((overhead) => overhead.amount),
  );
  const provisionalInvoice = monthLines.some((line) => line.provisional);
  const provisionalOverheads = monthOverheads.some(
    (overhead) => overhead.provisional,
  );

  return {
    month,
    invoiceLines: monthLines,
    overheads: monthOverheads,
    invoiceSubtotal,
    overheadSubtotal,
    totalCosts: normalizeMoney(invoiceSubtotal + overheadSubtotal),
    provisionalInvoice,
    provisionalOverheads,
    provisionalTotal: provisionalInvoice || provisionalOverheads,
    pendingReviewTitles: uniqueStrings([
      ...monthLines.flatMap((line) => line.pendingReviewTitles),
      ...monthOverheads.flatMap((overhead) => overhead.pendingReviewTitles),
    ]),
  };
}

export type SupplierLeakEvidence = {
  kind: "supplierPrice";
  itemKey: string;
  supplier: string;
  item: string;
  unit: string;
  oldLine: AdjustedInvoiceLine;
  newLine: AdjustedInvoiceLine;
  oldUnitPrice: number;
  newUnitPrice: number;
  newQuantity: number;
  oldTotal: number;
  newTotal: number;
  formula: string;
};

export type OverheadLeakEvidence = {
  kind: "overhead";
  category: EligibleOverheadCategory;
  oldOverhead: AdjustedOverhead;
  newOverhead: AdjustedOverhead;
  oldSales: number;
  newSales: number;
  salesGrowthFactor: number;
  expectedCost: number;
  inLineGrowth: number;
  formula: string;
};

export type Leak = {
  id: string;
  kind: "supplierPrice" | "overhead";
  category: "supplier" | EligibleOverheadCategory;
  title: string;
  subtitle: string;
  amount: number;
  provisional: boolean;
  pendingReviewTitles: string[];
  evidence: SupplierLeakEvidence | OverheadLeakEvidence;
};

export type BuyingMoreItem = {
  id: string;
  itemKey: string;
  item: string;
  supplier: string;
  unit: string;
  oldQuantity: number;
  newQuantity: number;
  oldUnitPrice: number;
  amount: number;
  provisional: boolean;
  pendingReviewTitles: string[];
  formula: string;
};

export type CostDecreaseItem = {
  id: string;
  label: string;
  kind: "supplierPrice" | "volume" | "overhead";
  amount: number;
  provisional: boolean;
  pendingReviewTitles: string[];
  formula: string;
};

export type OverheadChangeItem = {
  category: OtherOverheadCategory;
  label: string;
  oldAmount: number;
  newAmount: number;
  change: number;
  provisional: boolean;
  pendingReviewTitles: string[];
};

export type CostBreakdown = {
  totalIncreaseInOutflow: number;
  breakdownTotal: number;
  actualOutflowChange: number;
  reconciles: boolean;
  allLeaksFound: number;
  supplierPriceIncreases: number;
  supplierPriceDecreases: number;
  electricityLeak: number;
  deliveryCommissionLeak: number;
  overheadLeaks: number;
  buyingMore: number;
  electricityGrowthInLine: number;
  deliveryCommissionGrowthInLine: number;
  overheadGrowthInLine: number;
  rentChange: number;
  payrollChange: number;
  loanChange: number;
  rentPayrollLoanChanges: number;
  overheadChanges: OverheadChangeItem[];
  costDecreases: number;
  decreaseItems: CostDecreaseItem[];
  summary: string;
  provisional: {
    supplierPriceIncreases: boolean;
    supplierPriceDecreases: boolean;
    allLeaksFound: boolean;
    electricityLeak: boolean;
    deliveryCommissionLeak: boolean;
    overheadLeaks: boolean;
    buyingMore: boolean;
    electricityGrowthInLine: boolean;
    deliveryCommissionGrowthInLine: boolean;
    overheadGrowthInLine: boolean;
    rentPayrollLoanChanges: boolean;
    costDecreases: boolean;
    total: boolean;
  };
};

export type HeroProductMargin = HeroProduct & {
  marginPerCup: number;
  monthlyMargin: number;
  marginPct: number;
};

export type BiggestCostIncrease = {
  label: string;
  kind: "invoiceItem" | "overhead";
  category: OverheadCategory | null;
  oldCost: number;
  newCost: number;
  increase: number;
  expectedAtSalesGrowth: number;
  aboveSalesGrowth: number;
  salesGrowthPct: number;
  provisional: boolean;
  pendingReviewTitles: string[];
  message: string;
};

export type CafeAnalysis = {
  months: MonthPoint[];
  month0: MonthPoint;
  month6: MonthPoint;
  verdict: string;
  bufferMonth0: number;
  bufferMonth6: number;
  bufferMonth0Days: number;
  bufferMonth6Days: number;
  runwayMonth0: number | null;
  runwayMonth6: number | null;
  runwayMonth0Text: string;
  runwayMonth6Text: string;
  salesGrowthPct: number;
  detail: {
    month0: MonthCostDetail;
    month6: MonthCostDetail;
  };
  leaks: Leak[];
  topLeaks: Leak[];
  topLeaksTotal: number;
  allLeaksFound: number;
  supplierPriceIncreases: number;
  overheadLeaks: number;
  buyingMoreItems: BuyingMoreItem[];
  buyingMore: number;
  decreases: CostDecreaseItem[];
  costDecreases: number;
  breakdown: CostBreakdown;
  heroProductMargin: HeroProductMargin;
  biggestCostIncrease: BiggestCostIncrease | null;
  provisional: {
    month0: boolean;
    month6: boolean;
    metrics: boolean;
    verdict: boolean;
    topLeaks: boolean;
    allLeaksFound: boolean;
    breakdown: boolean;
    pendingReviewTitles: string[];
  };
};

function indexLinesByItem(
  lines: AdjustedInvoiceLine[],
): Map<string, AdjustedInvoiceLine> {
  const map = new Map<string, AdjustedInvoiceLine>();
  for (const line of lines) {
    if (!map.has(line.itemKey)) {
      map.set(line.itemKey, line);
    }
  }
  return map;
}

function findOverhead(
  overheads: AdjustedOverhead[],
  category: OverheadCategory,
): AdjustedOverhead | undefined {
  return overheads.find((overhead) => overhead.category === category);
}

function calculateHeroProductMargin(hero: HeroProduct): HeroProductMargin {
  const marginPerCup = normalizeMoney(hero.pricePerCup - hero.ingredientCostPerCup);
  const monthlyMargin = normalizeMoney(hero.monthlyCups * marginPerCup);
  const marginPct =
    hero.pricePerCup > 0
      ? roundTo((marginPerCup / hero.pricePerCup) * 100, 1)
      : 0;

  return {
    ...hero,
    marginPerCup,
    monthlyMargin,
    marginPct,
  };
}

function formatGrowthPercent(value: number): string {
  const rounded = roundTo(value, 1);
  const absolute = Math.abs(rounded);
  const text = Number.isInteger(absolute) ? String(absolute) : absolute.toFixed(1);
  return `${rounded >= 0 ? "+" : "-"}${text}%`;
}

function findBiggestCostIncrease(
  month0Detail: MonthCostDetail,
  month6Detail: MonthCostDetail,
  salesGrowthFactor: number,
  salesGrowthPct: number,
): BiggestCostIncrease | null {
  type Candidate = {
    label: string;
    kind: "invoiceItem" | "overhead";
    category: OverheadCategory | null;
    oldCost: number;
    newCost: number;
    increase: number;
    provisional: boolean;
    pendingReviewTitles: string[];
  };

  const candidates: Candidate[] = [];

  for (const overhead of month6Detail.overheads) {
    const oldOverhead = findOverhead(month0Detail.overheads, overhead.category);
    if (!oldOverhead) {
      continue;
    }

    candidates.push({
      label: overhead.label,
      kind: "overhead",
      category: overhead.category,
      oldCost: oldOverhead.amount,
      newCost: overhead.amount,
      increase: normalizeMoney(overhead.amount - oldOverhead.amount),
      provisional: oldOverhead.provisional || overhead.provisional,
      pendingReviewTitles: uniqueStrings([
        ...oldOverhead.pendingReviewTitles,
        ...overhead.pendingReviewTitles,
      ]),
    });
  }

  const oldLines = indexLinesByItem(month0Detail.invoiceLines);
  const newLines = indexLinesByItem(month6Detail.invoiceLines);

  for (const [itemKey, newLine] of newLines) {
    const oldLine = oldLines.get(itemKey);
    if (!oldLine) {
      continue;
    }

    candidates.push({
      label: newLine.item,
      kind: "invoiceItem",
      category: null,
      oldCost: oldLine.lineTotal,
      newCost: newLine.lineTotal,
      increase: normalizeMoney(newLine.lineTotal - oldLine.lineTotal),
      provisional: oldLine.provisional || newLine.provisional,
      pendingReviewTitles: uniqueStrings([
        ...oldLine.pendingReviewTitles,
        ...newLine.pendingReviewTitles,
      ]),
    });
  }

  let biggest: Candidate | null = null;
  for (const candidate of candidates) {
    if (candidate.increase > 0 && (!biggest || candidate.increase > biggest.increase)) {
      biggest = candidate;
    }
  }

  if (!biggest) {
    return null;
  }

  const expectedAtSalesGrowth = normalizeMoney(
    biggest.oldCost * salesGrowthFactor,
  );
  const aboveSalesGrowth = normalizeMoney(
    biggest.newCost - expectedAtSalesGrowth,
  );
  const growthText = formatGrowthPercent(salesGrowthPct);

  let comparison: string;
  if (aboveSalesGrowth > 0) {
    comparison = `That is ${formatRM(aboveSalesGrowth)} more than if it had grown in line with sales (${growthText}).`;
  } else if (aboveSalesGrowth < 0) {
    comparison = `That is ${formatRM(Math.abs(aboveSalesGrowth))} less than if it had grown in line with sales (${growthText}).`;
  } else {
    comparison = `That is the same as if it had grown in line with sales (${growthText}).`;
  }

  const guidance =
    biggest.category === "payroll" ? PAYROLL_GUIDANCE : GENERAL_COST_GUIDANCE;

  return {
    label: biggest.label,
    kind: biggest.kind,
    category: biggest.category,
    oldCost: biggest.oldCost,
    newCost: biggest.newCost,
    increase: biggest.increase,
    expectedAtSalesGrowth,
    aboveSalesGrowth,
    salesGrowthPct: roundTo(salesGrowthPct, 1),
    provisional: biggest.provisional,
    pendingReviewTitles: biggest.pendingReviewTitles,
    message: `${biggest.label} rose ${formatRM(biggest.increase)}. ${comparison} ${guidance}`,
  };
}

function buildBreakdownSummary(input: {
  totalIncreaseInOutflow: number;
  allLeaksFound: number;
  supplierPriceIncreases: number;
  electricityLeak: number;
  deliveryCommissionLeak: number;
  buyingMore: number;
  overheadGrowthInLine: number;
  rentPayrollLoanChanges: number;
  rentChange: number;
  payrollChange: number;
  loanChange: number;
  costDecreases: number;
  decreaseItems: CostDecreaseItem[];
}): string {
  const direction = input.totalIncreaseInOutflow >= 0 ? "increase" : "decrease";
  const totalText = formatRM(Math.abs(input.totalIncreaseInOutflow));
  const loanText =
    input.loanChange === 0
      ? "loan unchanged"
      : `loan ${formatSignedRM(input.loanChange)}`;
  const otherOverheadDetail = `rent ${formatSignedRM(input.rentChange)}, payroll ${formatSignedRM(input.payrollChange)}, ${loanText}`;

  let decreaseClause: string;
  if (input.costDecreases < 0) {
    const onlySupplierDecreases =
      input.decreaseItems.length > 0 &&
      input.decreaseItems.every((item) => item.kind === "supplierPrice");
    const decreaseLabel = onlySupplierDecreases
      ? "supplier price decreases"
      : "supplier price and other cost decreases";
    decreaseClause = `${decreaseLabel} reduced costs by ${formatRM(Math.abs(input.costDecreases))}`;
  } else {
    decreaseClause = "there were no cost decreases";
  }

  return `Of the ${totalText} ${direction} in monthly outflow, ${formatRM(input.allLeaksFound)} was leaks (${formatRM(input.supplierPriceIncreases)} supplier price increases, ${formatRM(input.electricityLeak)} electricity and ${formatRM(input.deliveryCommissionLeak)} delivery commission), ${formatRM(input.buyingMore)} came from buying more, ${formatRM(input.overheadGrowthInLine)} was electricity and delivery commission growth in line with sales, ${formatRM(input.rentPayrollLoanChanges)} came from rent, payroll and loan changes (${otherOverheadDetail}), and ${decreaseClause}.`;
}

/**
 * Full cost analysis for the detailed synthetic data and current review state.
 * Months other than the latest keep their base figures; the latest month's
 * outflow is driven by its detailed costs, so review edits flow into cash,
 * buffer days, runway and the verdict.
 */
export function analyzeCafeCosts(
  data: DetailedCostData,
  reviews: readonly AnalysisReview[],
  options: {
    months?: MonthlyInput[];
    startingCash?: number;
  } = {},
): CafeAnalysis {
  const baseMonths = options.months ?? SAMPLE_MONTH_INPUTS;
  const startingCash = options.startingCash ?? SAMPLE_STARTING_CASH;
  const firstBaseMonth = baseMonths[0];
  const lastBaseMonth = baseMonths[baseMonths.length - 1];

  const adjusted = applyReviewValues(data, reviews);
  const month0Detail = buildMonthDetail(
    firstBaseMonth.month,
    adjusted.invoiceLines,
    adjusted.overheads,
  );
  const month6Detail = buildMonthDetail(
    lastBaseMonth.month,
    adjusted.invoiceLines,
    adjusted.overheads,
  );

  const oldSales = firstBaseMonth.sales;
  const newSales = lastBaseMonth.sales;
  const salesGrowthFactor = oldSales === 0 ? 1 : newSales / oldSales;
  const salesGrowthPct = roundTo((salesGrowthFactor - 1) * 100, 4);

  const supplierLeaks: Leak[] = [];
  const overheadLeaks: Leak[] = [];
  const buyingMoreItems: BuyingMoreItem[] = [];
  const decreases: CostDecreaseItem[] = [];
  const otherOverheadChanges: OverheadChangeItem[] = [];

  let supplierPriceIncreases = 0;
  let supplierPriceDecreases = 0;
  let buyingMore = 0;
  let volumeDecreases = 0;
  let overheadLeaksTotal = 0;
  let electricityLeak = 0;
  let deliveryCommissionLeak = 0;
  let electricityGrowthInLine = 0;
  let deliveryCommissionGrowthInLine = 0;
  let overheadCostDecreases = 0;

  let provisionalSupplierPriceIncreases = false;
  let provisionalSupplierPriceDecreases = false;
  let provisionalBuyingMore = false;
  let provisionalVolumeDecreases = false;
  let provisionalOverheadLeaks = false;
  let provisionalElectricityLeak = false;
  let provisionalDeliveryCommissionLeak = false;
  let provisionalElectricityGrowth = false;
  let provisionalDeliveryGrowth = false;
  let provisionalOverheadCostDecreases = false;
  let provisionalOtherOverheads = false;

  const oldLines = indexLinesByItem(month0Detail.invoiceLines);
  const newLines = indexLinesByItem(month6Detail.invoiceLines);
  const itemKeys = Array.from(new Set([...oldLines.keys(), ...newLines.keys()]));

  for (const itemKey of itemKeys) {
    const oldLine = oldLines.get(itemKey);
    const newLine = newLines.get(itemKey);
    if (!oldLine || !newLine) {
      continue;
    }

    const change = calculateSupplierChange(
      oldLine.quantity,
      oldLine.unitPrice,
      newLine.quantity,
      newLine.unitPrice,
    );
    const provisional = oldLine.provisional || newLine.provisional;
    const pendingReviewTitles = uniqueStrings([
      ...oldLine.pendingReviewTitles,
      ...newLine.pendingReviewTitles,
    ]);

    if (change.priceLeak > 0) {
      supplierPriceIncreases = normalizeMoney(
        supplierPriceIncreases + change.priceLeak,
      );
      provisionalSupplierPriceIncreases =
        provisionalSupplierPriceIncreases || provisional;

      supplierLeaks.push({
        id: `supplier-price:${itemKey}`,
        kind: "supplierPrice",
        category: "supplier",
        title: `${newLine.item} price rise`,
        subtitle: `${newLine.supplier} · ${oldLine.invoiceId} → ${newLine.invoiceId}`,
        amount: change.priceLeak,
        provisional,
        pendingReviewTitles,
        evidence: {
          kind: "supplierPrice",
          itemKey,
          supplier: newLine.supplier,
          item: newLine.item,
          unit: newLine.unit,
          oldLine,
          newLine,
          oldUnitPrice: oldLine.unitPrice,
          newUnitPrice: newLine.unitPrice,
          newQuantity: newLine.quantity,
          oldTotal: change.oldTotal,
          newTotal: change.newTotal,
          formula: `(${formatUnitPrice(newLine.unitPrice)} − ${formatUnitPrice(oldLine.unitPrice)}) × ${formatQuantity(newLine.quantity)} ${newLine.unit} = ${formatRM(change.priceLeak)}`,
        },
      });
    } else if (change.priceDecrease < 0) {
      supplierPriceDecreases = normalizeMoney(
        supplierPriceDecreases + change.priceDecrease,
      );
      provisionalSupplierPriceDecreases =
        provisionalSupplierPriceDecreases || provisional;

      decreases.push({
        id: `supplier-price-decrease:${itemKey}`,
        label: `${newLine.item} supplier price decrease`,
        kind: "supplierPrice",
        amount: change.priceDecrease,
        provisional,
        pendingReviewTitles,
        formula: `(${formatUnitPrice(newLine.unitPrice)} − ${formatUnitPrice(oldLine.unitPrice)}) × ${formatQuantity(newLine.quantity)} ${newLine.unit} = ${formatRM(change.priceDecrease)}`,
      });
    }

    if (change.volumeGrowth > 0) {
      buyingMore = normalizeMoney(buyingMore + change.volumeGrowth);
      provisionalBuyingMore = provisionalBuyingMore || provisional;

      buyingMoreItems.push({
        id: `buying-more:${itemKey}`,
        itemKey,
        item: newLine.item,
        supplier: newLine.supplier,
        unit: newLine.unit,
        oldQuantity: oldLine.quantity,
        newQuantity: newLine.quantity,
        oldUnitPrice: oldLine.unitPrice,
        amount: change.volumeGrowth,
        provisional,
        pendingReviewTitles,
        formula: `(${formatQuantity(newLine.quantity)} − ${formatQuantity(oldLine.quantity)}) ${newLine.unit} × ${formatUnitPrice(oldLine.unitPrice)} = ${formatRM(change.volumeGrowth)}`,
      });
    } else if (change.volumeDecrease < 0) {
      volumeDecreases = normalizeMoney(
        volumeDecreases + change.volumeDecrease,
      );
      provisionalVolumeDecreases =
        provisionalVolumeDecreases || provisional;

      decreases.push({
        id: `volume-decrease:${itemKey}`,
        label: `${newLine.item} lower purchase volume`,
        kind: "volume",
        amount: change.volumeDecrease,
        provisional,
        pendingReviewTitles,
        formula: `(${formatQuantity(newLine.quantity)} − ${formatQuantity(oldLine.quantity)}) ${newLine.unit} × ${formatUnitPrice(oldLine.unitPrice)} = ${formatRM(change.volumeDecrease)}`,
      });
    }
  }

  buyingMoreItems.sort(
    (first, second) =>
      second.amount - first.amount || first.item.localeCompare(second.item),
  );

  for (const category of ELIGIBLE_OVERHEADS) {
    const oldOverhead = findOverhead(month0Detail.overheads, category);
    const newOverhead = findOverhead(month6Detail.overheads, category);
    if (!oldOverhead || !newOverhead) {
      continue;
    }

    const change = calculateOverheadLeak(
      oldOverhead.amount,
      newOverhead.amount,
      oldSales,
      newSales,
    );
    const provisional = oldOverhead.provisional || newOverhead.provisional;
    const pendingReviewTitles = uniqueStrings([
      ...oldOverhead.pendingReviewTitles,
      ...newOverhead.pendingReviewTitles,
    ]);

    if (category === "electricity") {
      electricityGrowthInLine = change.inLineGrowth;
      provisionalElectricityGrowth = provisional;
    } else {
      deliveryCommissionGrowthInLine = change.inLineGrowth;
      provisionalDeliveryGrowth = provisional;
    }

    if (change.leak > 0) {
      overheadLeaksTotal = normalizeMoney(overheadLeaksTotal + change.leak);
      provisionalOverheadLeaks = provisionalOverheadLeaks || provisional;

      if (category === "electricity") {
        electricityLeak = change.leak;
        provisionalElectricityLeak =
          provisionalElectricityLeak || provisional;
      } else {
        deliveryCommissionLeak = change.leak;
        provisionalDeliveryCommissionLeak =
          provisionalDeliveryCommissionLeak || provisional;
      }

      const formula = `${formatRM(newOverhead.amount)} − (${formatRM(oldOverhead.amount)} ÷ ${formatRM(oldSales)} × ${formatRM(newSales)}) = ${formatRM(change.leak)}`;

      overheadLeaks.push({
        id: `overhead-leak:${category}`,
        kind: "overhead",
        category,
        title: OVERHEAD_LEAK_TITLES[category],
        subtitle: `${newOverhead.label} · Month ${newOverhead.month} cost vs sales-scaled Month ${oldOverhead.month} cost`,
        amount: change.leak,
        provisional,
        pendingReviewTitles,
        evidence: {
          kind: "overhead",
          category,
          oldOverhead,
          newOverhead,
          oldSales,
          newSales,
          salesGrowthFactor: change.salesGrowthFactor,
          expectedCost: change.expectedCost,
          inLineGrowth: change.inLineGrowth,
          formula,
        },
      });
    } else if (change.decrease < 0) {
      overheadCostDecreases = normalizeMoney(
        overheadCostDecreases + change.decrease,
      );
      provisionalOverheadCostDecreases =
        provisionalOverheadCostDecreases || provisional;

      decreases.push({
        id: `overhead-decrease:${category}`,
        label: `${newOverhead.label} below sales-scaled cost`,
        kind: "overhead",
        amount: change.decrease,
        provisional,
        pendingReviewTitles,
        formula: `${formatRM(newOverhead.amount)} − (${formatRM(oldOverhead.amount)} ÷ ${formatRM(oldSales)} × ${formatRM(newSales)}) = ${formatRM(change.decrease)}`,
      });
    }
  }

  let rentChange = 0;
  let payrollChange = 0;
  let loanChange = 0;

  for (const category of OTHER_OVERHEADS) {
    const oldOverhead = findOverhead(month0Detail.overheads, category);
    const newOverhead = findOverhead(month6Detail.overheads, category);
    if (!oldOverhead || !newOverhead) {
      continue;
    }

    const change = normalizeMoney(newOverhead.amount - oldOverhead.amount);
    const provisional = oldOverhead.provisional || newOverhead.provisional;
    provisionalOtherOverheads = provisionalOtherOverheads || provisional;

    if (category === "rent") {
      rentChange = change;
    } else if (category === "payroll") {
      payrollChange = change;
    } else {
      loanChange = change;
    }

    otherOverheadChanges.push({
      category,
      label: newOverhead.label,
      oldAmount: oldOverhead.amount,
      newAmount: newOverhead.amount,
      change,
      provisional,
      pendingReviewTitles: uniqueStrings([
        ...oldOverhead.pendingReviewTitles,
        ...newOverhead.pendingReviewTitles,
      ]),
    });
  }

  const leaks = [...supplierLeaks, ...overheadLeaks].sort(
    (first, second) =>
      second.amount - first.amount || first.title.localeCompare(second.title),
  );
  const topLeaks = leaks.slice(0, 3);
  const topLeaksTotal = sumMoney(topLeaks.map((leak) => leak.amount));
  const allLeaksFound = normalizeMoney(
    supplierPriceIncreases + overheadLeaksTotal,
  );
  const overheadGrowthInLine = normalizeMoney(
    electricityGrowthInLine + deliveryCommissionGrowthInLine,
  );
  const rentPayrollLoanChanges = normalizeMoney(
    rentChange + payrollChange + loanChange,
  );
  const costDecreases = normalizeMoney(
    supplierPriceDecreases + volumeDecreases + overheadCostDecreases,
  );

  const actualOutflowChange = normalizeMoney(
    month6Detail.totalCosts - month0Detail.totalCosts,
  );
  const breakdownTotal = normalizeMoney(
    allLeaksFound +
      buyingMore +
      overheadGrowthInLine +
      rentPayrollLoanChanges +
      costDecreases,
  );
  const reconciles =
    Math.abs(breakdownTotal - actualOutflowChange) < 0.005;

  const breakdownProvisional = {
    supplierPriceIncreases: provisionalSupplierPriceIncreases,
    supplierPriceDecreases:
      provisionalSupplierPriceDecreases ||
      provisionalVolumeDecreases ||
      provisionalOverheadCostDecreases,
    allLeaksFound: supplierLeaks
      .concat(overheadLeaks)
      .some((leak) => leak.provisional),
    electricityLeak: provisionalElectricityLeak,
    deliveryCommissionLeak: provisionalDeliveryCommissionLeak,
    overheadLeaks: provisionalOverheadLeaks,
    buyingMore: provisionalBuyingMore,
    electricityGrowthInLine: provisionalElectricityGrowth,
    deliveryCommissionGrowthInLine: provisionalDeliveryGrowth,
    overheadGrowthInLine:
      provisionalElectricityGrowth || provisionalDeliveryGrowth,
    rentPayrollLoanChanges: provisionalOtherOverheads,
    costDecreases: decreases.some((item) => item.provisional),
    total: month6Detail.provisionalTotal,
  };

  const summary = buildBreakdownSummary({
    totalIncreaseInOutflow: actualOutflowChange,
    allLeaksFound,
    supplierPriceIncreases,
    electricityLeak,
    deliveryCommissionLeak,
    buyingMore,
    overheadGrowthInLine,
    rentPayrollLoanChanges,
    rentChange,
    payrollChange,
    loanChange,
    costDecreases,
    decreaseItems: decreases,
  });

  const breakdown: CostBreakdown = {
    totalIncreaseInOutflow: actualOutflowChange,
    breakdownTotal,
    actualOutflowChange,
    reconciles,
    allLeaksFound,
    supplierPriceIncreases,
    supplierPriceDecreases,
    electricityLeak,
    deliveryCommissionLeak,
    overheadLeaks: overheadLeaksTotal,
    buyingMore,
    electricityGrowthInLine,
    deliveryCommissionGrowthInLine,
    overheadGrowthInLine,
    rentChange,
    payrollChange,
    loanChange,
    rentPayrollLoanChanges,
    overheadChanges: otherOverheadChanges,
    costDecreases,
    decreaseItems: decreases,
    summary,
    provisional: breakdownProvisional,
  };

  const monthsWithLatestOutflow = baseMonths.map((month, index) =>
    index === baseMonths.length - 1
      ? { ...month, outflow: month6Detail.totalCosts }
      : month,
  );
  const months = buildCashProjection(monthsWithLatestOutflow, startingCash);
  const month0 = months[0];
  const month6 = months[months.length - 1];
  const bufferMonth0 = calculateCashBufferDays(
    month0.cashBalance,
    month0.outflow,
  );
  const bufferMonth6 = calculateCashBufferDays(
    month6.cashBalance,
    month6.outflow,
  );
  const runwayMonth0 = calculateRunwayMonths(
    month0.cashBalance,
    month0.sales,
    month0.outflow,
  );
  const runwayMonth6 = calculateRunwayMonths(
    month6.cashBalance,
    month6.sales,
    month6.outflow,
  );

  const heroProductMargin = calculateHeroProductMargin(data.heroProduct);
  const biggestCostIncrease = findBiggestCostIncrease(
    month0Detail,
    month6Detail,
    salesGrowthFactor,
    salesGrowthPct,
  );

  return {
    months,
    month0,
    month6,
    verdict: buildVerdict(months),
    bufferMonth0,
    bufferMonth6,
    bufferMonth0Days: Math.round(bufferMonth0),
    bufferMonth6Days: Math.round(bufferMonth6),
    runwayMonth0,
    runwayMonth6,
    runwayMonth0Text: formatRunwayMonths(runwayMonth0),
    runwayMonth6Text: formatRunwayMonths(runwayMonth6),
    salesGrowthPct: roundTo(salesGrowthPct, 1),
    detail: {
      month0: month0Detail,
      month6: month6Detail,
    },
    leaks,
    topLeaks,
    topLeaksTotal,
    allLeaksFound,
    supplierPriceIncreases,
    overheadLeaks: overheadLeaksTotal,
    buyingMoreItems,
    buyingMore,
    decreases,
    costDecreases,
    breakdown,
    heroProductMargin,
    biggestCostIncrease,
    provisional: {
      month0: month0Detail.provisionalTotal,
      month6: month6Detail.provisionalTotal,
      metrics: month6Detail.provisionalTotal,
      verdict: month6Detail.provisionalTotal,
      topLeaks: topLeaks.some((leak) => leak.provisional),
      allLeaksFound: leaks.some((leak) => leak.provisional),
      breakdown: month6Detail.provisionalTotal,
      pendingReviewTitles: uniqueStrings([
        ...month0Detail.pendingReviewTitles,
        ...month6Detail.pendingReviewTitles,
      ]),
    },
  };
}

export function analyzeSampleCafe(
  reviews: readonly AnalysisReview[],
): CafeAnalysis {
  return analyzeCafeCosts(SAMPLE_DETAILED_DATA, reviews);
}

/** Human-readable link from a review item to its real invoice line or overhead. */
export function describeReviewTarget(
  analysis: CafeAnalysis,
  review: Pick<AnalysisReview, "target">,
): string {
  const { target } = review;

  if (target.kind === "invoiceLine") {
    const line = [
      ...analysis.detail.month0.invoiceLines,
      ...analysis.detail.month6.invoiceLines,
    ].find((item) => item.id === target.lineId);

    if (!line) {
      return "Linked invoice line not found";
    }

    return `Month ${line.month} invoice line · ${line.invoiceId} · ${line.item} · ${formatQuantity(line.quantity)} ${line.unit} × ${formatUnitPrice(line.unitPrice)}`;
  }

  const overhead = [
    ...analysis.detail.month0.overheads,
    ...analysis.detail.month6.overheads,
  ].find((item) => item.id === target.overheadId);

  if (!overhead) {
    return "Linked overhead not found";
  }

  return `Month ${overhead.month} overhead · ${overhead.label} · ${formatRM(overhead.amount)}`;
}
