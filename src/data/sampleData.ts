export type MonthlyInput = {
  month: number;
  sales: number;
  outflow: number;
};

export type ReviewValueType = "money" | "text";
export type ReviewSeverity = "red" | "yellow";

export type ReviewTarget =
  | { kind: "invoiceLine"; lineId: string }
  | { kind: "overhead"; overheadId: string };

export type ReviewItem = {
  id: string;
  title: string;
  detail: string;
  valueType: ReviewValueType;
  originalValue: string;
  severity: ReviewSeverity;
  issue: string;
  /** The real Month 0 or Month 6 cost source this review item corrects. */
  target: ReviewTarget;
};

export type InvoiceLine = {
  id: string;
  month: number;
  invoiceId: string;
  supplier: string;
  itemKey: string;
  item: string;
  quantity: number;
  unit: string;
  unitPrice: number;
};

export type OverheadCategory =
  | "rent"
  | "payroll"
  | "electricity"
  | "deliveryCommission"
  | "loanRepayment";

export type Overhead = {
  id: string;
  month: number;
  category: OverheadCategory;
  label: string;
  amount: number;
};

export type HeroProduct = {
  name: string;
  month: number;
  pricePerCup: number;
  ingredientCostPerCup: number;
  monthlyCups: number;
};

export type DetailedCostData = {
  invoiceLines: InvoiceLine[];
  overheads: Overhead[];
  heroProduct: HeroProduct;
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

/**
 * Detailed synthetic invoices for the two months compared by the Leak X-Ray.
 * Month 0 invoices total RM10,050.00 and Month 6 invoices total RM12,040.00.
 */
export const SAMPLE_INVOICE_LINES: InvoiceLine[] = [
  {
    id: "m0-beans",
    month: 0,
    invoiceId: "INV-0101",
    supplier: "Kopi Lembah Roasters",
    itemKey: "beans",
    item: "House blend beans",
    quantity: 18,
    unit: "kg",
    unitPrice: 58,
  },
  {
    id: "m0-milk",
    month: 0,
    invoiceId: "INV-0102",
    supplier: "Susu Segar Dairy",
    itemKey: "fresh-milk",
    item: "Fresh milk",
    quantity: 500,
    unit: "L",
    unitPrice: 7.5,
  },
  {
    id: "m0-oat-milk",
    month: 0,
    invoiceId: "INV-0103",
    supplier: "Utara Oat Co.",
    itemKey: "oat-milk",
    item: "Oat milk",
    quantity: 100,
    unit: "L",
    unitPrice: 12,
  },
  {
    id: "m0-cups",
    month: 0,
    invoiceId: "INV-0104",
    supplier: "PackPro Supplies",
    itemKey: "takeaway-cups",
    item: "Takeaway cups",
    quantity: 5_000,
    unit: "pcs",
    unitPrice: 0.4,
  },
  {
    id: "m0-sleeves",
    month: 0,
    invoiceId: "INV-0104",
    supplier: "PackPro Supplies",
    itemKey: "cup-sleeves",
    item: "Cup sleeves",
    quantity: 1,
    unit: "ctn",
    unitPrice: 60,
  },
  {
    id: "m0-croissants",
    month: 0,
    invoiceId: "INV-0105",
    supplier: "Roti Pagi Bakery",
    itemKey: "croissants",
    item: "Butter croissants",
    quantity: 199,
    unit: "pcs",
    unitPrice: 4,
  },
  {
    id: "m0-syrup",
    month: 0,
    invoiceId: "INV-0106",
    supplier: "Gula & Co.",
    itemKey: "vanilla-syrup",
    item: "Vanilla syrup",
    quantity: 50,
    unit: "bottles",
    unitPrice: 14,
  },
  {
    id: "m0-sparkling-water",
    month: 0,
    invoiceId: "INV-0107",
    supplier: "Fizzy Enterprise",
    itemKey: "sparkling-water",
    item: "Sparkling water",
    quantity: 250,
    unit: "bottles",
    unitPrice: 2,
  },
  {
    id: "m6-beans",
    month: 6,
    invoiceId: "INV-0601",
    supplier: "Kopi Lembah Roasters",
    itemKey: "beans",
    item: "House blend beans",
    quantity: 20,
    unit: "kg",
    unitPrice: 64,
  },
  {
    id: "m6-milk",
    month: 6,
    invoiceId: "INV-0602",
    supplier: "Susu Segar Dairy",
    itemKey: "fresh-milk",
    item: "Fresh milk",
    quantity: 560,
    unit: "L",
    unitPrice: 8.2,
  },
  {
    id: "m6-oat-milk",
    month: 6,
    invoiceId: "INV-0603",
    supplier: "Utara Oat Co.",
    itemKey: "oat-milk",
    item: "Oat milk",
    quantity: 112,
    unit: "L",
    unitPrice: 12.6,
  },
  {
    id: "m6-cups",
    month: 6,
    invoiceId: "INV-0604",
    supplier: "PackPro Supplies",
    itemKey: "takeaway-cups",
    item: "Takeaway cups",
    quantity: 5_600,
    unit: "pcs",
    unitPrice: 0.42,
  },
  {
    id: "m6-sleeves",
    month: 6,
    invoiceId: "INV-0604",
    supplier: "PackPro Supplies",
    itemKey: "cup-sleeves",
    item: "Cup sleeves",
    quantity: 1,
    unit: "ctn",
    unitPrice: 68,
  },
  {
    id: "m6-croissants",
    month: 6,
    invoiceId: "INV-0605",
    supplier: "Roti Pagi Bakery",
    itemKey: "croissants",
    item: "Butter croissants",
    quantity: 224,
    unit: "pcs",
    unitPrice: 4.2,
  },
  {
    id: "m6-syrup",
    month: 6,
    invoiceId: "INV-0606",
    supplier: "Gula & Co.",
    itemKey: "vanilla-syrup",
    item: "Vanilla syrup",
    quantity: 54,
    unit: "bottles",
    unitPrice: 16,
  },
  {
    id: "m6-sparkling-water",
    month: 6,
    invoiceId: "INV-0607",
    supplier: "Fizzy Enterprise",
    itemKey: "sparkling-water",
    item: "Sparkling water",
    quantity: 280,
    unit: "bottles",
    unitPrice: 1.9,
  },
];

/**
 * Month 0 overheads total RM34,950.00 and Month 6 overheads total RM41,960.00.
 * Together with invoices, each month reconciles to its existing outflow.
 */
export const SAMPLE_OVERHEADS: Overhead[] = [
  {
    id: "m0-rent",
    month: 0,
    category: "rent",
    label: "Rent",
    amount: 9_000,
  },
  {
    id: "m0-payroll",
    month: 0,
    category: "payroll",
    label: "Payroll",
    amount: 18_000,
  },
  {
    id: "m0-electricity",
    month: 0,
    category: "electricity",
    label: "Electricity",
    amount: 1_950,
  },
  {
    id: "m0-delivery-commission",
    month: 0,
    category: "deliveryCommission",
    label: "Delivery commission",
    amount: 4_000,
  },
  {
    id: "m0-loan-repayment",
    month: 0,
    category: "loanRepayment",
    label: "Loan repayment",
    amount: 2_000,
  },
  {
    id: "m6-rent",
    month: 6,
    category: "rent",
    label: "Rent",
    amount: 9_600,
  },
  {
    id: "m6-payroll",
    month: 6,
    category: "payroll",
    label: "Payroll",
    amount: 23_000,
  },
  {
    id: "m6-electricity",
    month: 6,
    category: "electricity",
    label: "Electricity",
    amount: 2_240,
  },
  {
    id: "m6-delivery-commission",
    month: 6,
    category: "deliveryCommission",
    label: "Delivery commission",
    amount: 5_120,
  },
  {
    id: "m6-loan-repayment",
    month: 6,
    category: "loanRepayment",
    label: "Loan repayment",
    amount: 2_000,
  },
];

export const SAMPLE_HERO_PRODUCT: HeroProduct = {
  name: "Signature iced latte",
  month: 6,
  pricePerCup: 12,
  ingredientCostPerCup: 8,
  monthlyCups: 1_000,
};

export const SAMPLE_DETAILED_DATA: DetailedCostData = {
  invoiceLines: SAMPLE_INVOICE_LINES,
  overheads: SAMPLE_OVERHEADS,
  heroProduct: SAMPLE_HERO_PRODUCT,
};

export const SAMPLE_REVIEW_ITEMS: ReviewItem[] = [
  {
    id: "blurry-supplier-invoice",
    title: "Blurry supplier invoice",
    detail:
      "The photo is blurry and the total is unreadable. AI estimated RM1,280.00 for INV-0601 (20 kg × RM64.00).",
    valueType: "money",
    originalValue: "1280.00",
    severity: "red",
    issue: "Missing total",
    target: { kind: "invoiceLine", lineId: "m6-beans" },
  },
  {
    id: "utility-bill",
    title: "Utility bill",
    detail:
      "The scan is low quality. AI read RM2,240.00 for the Month 6 electricity bill, but has low confidence in the amount.",
    valueType: "money",
    originalValue: "2240.00",
    severity: "yellow",
    issue: "Low confidence",
    target: { kind: "overhead", overheadId: "m6-electricity" },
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
    target: { kind: "invoiceLine", lineId: "m6-sleeves" },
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
