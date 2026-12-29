export type MonthlyInput = {
  month: number;
  sales: number;
  outflow: number;
};

export type ProfitLeak = {
  id: string;
  title: string;
  description: string;
  monthlyAmount: number;
};

export type ReviewValueType = "money" | "text";
export type ReviewSeverity = "red" | "yellow";

export type ReviewItem = {
  id: string;
  title: string;
  detail: string;
  valueType: ReviewValueType;
  originalValue: string;
  severity: ReviewSeverity;
  issue: string;
};

export type SimulatorInputs = {
  price: number;
  ingredientCost: number;
  monthlyCups: number;
  priceIncrease: number;
  expectedVolumeDropPct: number;
};

export const DEMO_CAFE_NAME = "Sample Cafe";

/**
 * Month 0 opens with RM42,000 cash.
 * Each month after that, sales rise by RM900 and outflow rises by RM1,500.
 * Month 0 already reflects its own sales and outflow, so it is the opening
 * balance for the projection.
 */
const OPENING_CASH = 42_000;
const MONTH_ZERO_SALES = 45_000;
const MONTH_ZERO_OUTFLOW = 45_000;
const MONTHLY_SALES_STEP = 900;
const MONTHLY_OUTFLOW_STEP = 1_500;
const MONTHS_IN_DEMO = 7; // Month 0 through Month 6

export const SAMPLE_STARTING_CASH = OPENING_CASH;

export const SAMPLE_MONTH_INPUTS: MonthlyInput[] = Array.from(
  { length: MONTHS_IN_DEMO },
  (_, month) => ({
    month,
    sales: MONTH_ZERO_SALES + month * MONTHLY_SALES_STEP,
    outflow: MONTH_ZERO_OUTFLOW + month * MONTHLY_OUTFLOW_STEP,
  }),
);

export const SAMPLE_PROFIT_LEAKS: ProfitLeak[] = [
  {
    id: "supplier-cost-creep",
    title: "Supplier cost creep",
    description:
      "Repeat orders from two suppliers quietly moved to higher unit prices.",
    monthlyAmount: 260,
  },
  {
    id: "delivery-commission-drift",
    title: "Delivery commission drift",
    description:
      "Delivery orders tipped into a higher commission band after menu prices changed.",
    monthlyAmount: 640,
  },
  {
    id: "hero-product-illusion",
    title: "Hero-product illusion",
    description:
      "The best-selling drink earns little once ingredients, waste and add-ons are counted.",
    monthlyAmount: 1_100,
  },
];

export const SAMPLE_REVIEW_ITEMS: ReviewItem[] = [
  {
    id: "blurry-supplier-invoice",
    title: "Blurry supplier invoice",
    detail:
      "The photo is blurry and the total is unreadable. AI estimated RM1,280 from the line items.",
    valueType: "money",
    originalValue: "1280.00",
    severity: "red",
    issue: "Missing total",
  },
  {
    id: "utility-bill",
    title: "Utility bill",
    detail:
      "The scan is low quality. AI read RM312.40, but has low confidence in the amount.",
    valueType: "money",
    originalValue: "312.40",
    severity: "yellow",
    issue: "Low confidence",
  },
  {
    id: "packaging-line",
    title: "Packaging line",
    detail:
      "The invoice says “1 ctn” with no pack size, so the real quantity is unclear.",
    valueType: "text",
    originalValue: "1 ctn",
    severity: "yellow",
    issue: "Ambiguous unit",
  },
];

export const DEFAULT_SIMULATOR_INPUTS: SimulatorInputs = {
  price: 12,
  ingredientCost: 8,
  monthlyCups: 1_000,
  priceIncrease: 1,
  expectedVolumeDropPct: 10,
};

export const SIMULATOR_LIMITS = {
  priceIncreaseMax: 5,
  priceIncreaseStep: 0.1,
  expectedVolumeDropMaxPct: 50,
  expectedVolumeDropStepPct: 1,
} as const;
