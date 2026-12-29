import type {
  MonthlyInput,
  SimulatorInputs,
} from "@/data/sampleData";

export type MonthPoint = MonthlyInput & {
  cashBalance: number;
};

export type DrinkSimulatorResult = {
  currentMonthlyProfit: number;
  newMonthlyProfit: number;
  monthlyProfitChange: number;
  newPrice: number;
  newMonthlyCups: number;
  /** Null when the drink has no positive margin to protect. */
  breakEvenVolumeDropPct: number | null;
};

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Builds the month-by-month cash projection.
 * Month 0 is the opening balance. Every later month adds its own
 * sales and subtracts its own outflow: cash[m] = cash[m-1] + sales[m] - outflow[m].
 */
export function buildCashProjection(
  months: MonthlyInput[],
  startingCash: number,
): MonthPoint[] {
  let balance = startingCash;

  return months.map((month, index) => {
    if (index > 0) {
      balance = balance + month.sales - month.outflow;
    }

    return { ...month, cashBalance: balance };
  });
}

/** Cash Buffer Days = cash balance / (monthly outflow / 30). */
export function calculateCashBufferDays(
  cashBalance: number,
  monthlyOutflow: number,
): number {
  if (monthlyOutflow <= 0) {
    return Number.POSITIVE_INFINITY;
  }

  return cashBalance / (monthlyOutflow / 30);
}

/**
 * Runway in months = cash balance / (monthly outflow - monthly sales).
 * Returns null when sales cover outflow, meaning the cafe is not losing cash.
 */
export function calculateRunwayMonths(
  cashBalance: number,
  monthlySales: number,
  monthlyOutflow: number,
): number | null {
  const monthlyLoss = monthlyOutflow - monthlySales;

  if (monthlyLoss <= 0) {
    return null;
  }

  return cashBalance / monthlyLoss;
}

export function formatRunwayMonths(runwayMonths: number | null): string {
  if (runwayMonths === null) {
    return "Not currently losing cash";
  }

  const rounded = roundTo(runwayMonths, 1);
  return `${rounded.toFixed(1)} ${rounded === 1 ? "month" : "months"}`;
}

export function formatRM(value: number, decimals = 2): string {
  const absolute = Math.abs(value).toLocaleString("en-MY", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return `${value < 0 ? "-" : ""}RM${absolute}`;
}

export function formatSignedRM(value: number, decimals = 2): string {
  const rounded = roundTo(value, decimals);

  if (rounded === 0) {
    return formatRM(0, decimals);
  }

  return `${rounded > 0 ? "+" : "-"}${formatRM(Math.abs(rounded), decimals)}`;
}

function formatPercentForVerdict(value: number): string {
  const rounded = roundTo(value, 1);
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

/**
 * Builds the one-sentence verdict by comparing the first month (Month 0)
 * with the latest month (Month 6 in the sample).
 */
export function buildVerdict(months: MonthPoint[]): string {
  if (months.length < 2) {
    throw new Error("At least two months are needed to build a verdict.");
  }

  const first = months[0];
  const latest = months[months.length - 1];

  const salesChangePct =
    first.sales === 0
      ? 0
      : ((latest.sales - first.sales) / first.sales) * 100;
  const salesChangeText = formatPercentForVerdict(salesChangePct);

  let salesClause: string;
  if (salesChangePct > 0) {
    salesClause = `Sales rose +${salesChangeText}%`;
  } else if (salesChangePct < 0) {
    salesClause = `Sales fell ${salesChangeText.replace("-", "")}%`;
  } else {
    salesClause = "Sales were flat";
  }

  const firstBufferDays = Math.round(
    calculateCashBufferDays(first.cashBalance, first.outflow),
  );
  const latestBufferDays = Math.round(
    calculateCashBufferDays(latest.cashBalance, latest.outflow),
  );

  let bufferClause: string;
  if (latestBufferDays < firstBufferDays) {
    bufferClause = `but your cash buffer fell from ${firstBufferDays} to ${latestBufferDays} days`;
  } else if (latestBufferDays > firstBufferDays) {
    bufferClause = `and your cash buffer rose from ${firstBufferDays} to ${latestBufferDays} days`;
  } else {
    bufferClause = `and your cash buffer held at ${firstBufferDays} days`;
  }

  return `${salesClause}, ${bufferClause}.`;
}

/**
 * Break-even volume drop = price increase / (price + price increase - ingredient cost).
 * Example: RM12 price, RM8 cost, RM1 increase -> 1 / (12 + 1 - 8) = 20%.
 */
export function calculateBreakEvenVolumeDropPct(
  price: number,
  ingredientCost: number,
  priceIncrease: number,
): number | null {
  const margin = price - ingredientCost;

  if (margin <= 0) {
    return null;
  }

  const increase = Math.max(0, priceIncrease);
  return (increase / (margin + increase)) * 100;
}

export function simulateDrinkChange(
  inputs: SimulatorInputs,
): DrinkSimulatorResult {
  const priceIncrease = Math.max(0, inputs.priceIncrease);
  const expectedDropPct = Math.min(
    100,
    Math.max(0, inputs.expectedVolumeDropPct),
  );
  const monthlyCups = Math.max(0, inputs.monthlyCups);

  const currentMonthlyProfit =
    monthlyCups * (inputs.price - inputs.ingredientCost);

  const newPrice = inputs.price + priceIncrease;
  const newMonthlyCups = monthlyCups * (1 - expectedDropPct / 100);
  const newMonthlyProfit =
    newMonthlyCups * (newPrice - inputs.ingredientCost);

  return {
    currentMonthlyProfit,
    newMonthlyProfit,
    monthlyProfitChange: newMonthlyProfit - currentMonthlyProfit,
    newPrice,
    newMonthlyCups,
    breakEvenVolumeDropPct: calculateBreakEvenVolumeDropPct(
      inputs.price,
      inputs.ingredientCost,
      priceIncrease,
    ),
  };
}
