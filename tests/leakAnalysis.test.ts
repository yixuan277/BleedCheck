import { describe, expect, it } from "vitest";
import {
  SAMPLE_DETAILED_DATA,
  SAMPLE_MONTH_INPUTS,
  SAMPLE_REVIEW_ITEMS,
  type DetailedCostData,
  type ReviewItem,
} from "../src/data/sampleData";
import { formatRM } from "../src/lib/calculations";
import { parseLeadingQuantity } from "../src/lib/format";
import {
  analyzeCafeCosts,
  analyzeSampleCafe,
  applyReviewValues,
  calculateOverheadLeak,
  calculateSupplierChange,
  describeReviewTarget,
  type AnalysisReview,
} from "../src/lib/leakAnalysis";

const PENDING_REVIEWS: AnalysisReview[] = SAMPLE_REVIEW_ITEMS.map((item) => ({
  ...item,
  currentValue: item.originalValue,
  status: "pending",
}));

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function withReview(
  id: string,
  changes: Partial<AnalysisReview>,
): AnalysisReview[] {
  return PENDING_REVIEWS.map((review) =>
    review.id === id ? { ...review, ...changes } : review,
  );
}

function cloneDetailedData(
  patchOverheads: Record<string, number> = {},
): DetailedCostData {
  return {
    ...SAMPLE_DETAILED_DATA,
    invoiceLines: SAMPLE_DETAILED_DATA.invoiceLines.map((line) => ({
      ...line,
    })),
    overheads: SAMPLE_DETAILED_DATA.overheads.map((overhead) => ({
      ...overhead,
      amount: patchOverheads[overhead.id] ?? overhead.amount,
    })),
    heroProduct: { ...SAMPLE_DETAILED_DATA.heroProduct },
  };
}

describe("detailed synthetic cost data", () => {
  it("reconciles Month 0 and Month 6 invoice lines plus overheads to existing outflow", () => {
    const adjusted = applyReviewValues(SAMPLE_DETAILED_DATA, []);

    for (const month of [0, 6]) {
      const invoiceTotal = adjusted.invoiceLines
        .filter((line) => line.month === month)
        .reduce((total, line) => total + line.lineTotal, 0);
      const overheadTotal = adjusted.overheads
        .filter((overhead) => overhead.month === month)
        .reduce((total, overhead) => total + overhead.amount, 0);
      const expectedOutflow = SAMPLE_MONTH_INPUTS.find(
        (entry) => entry.month === month,
      )?.outflow;

      expect(roundMoney(invoiceTotal + overheadTotal)).toBe(expectedOutflow);
    }

    expect(
      adjusted.invoiceLines
        .filter((line) => line.month === 0)
        .reduce((total, line) => total + line.lineTotal, 0),
    ).toBe(10_050);
    expect(
      adjusted.invoiceLines
        .filter((line) => line.month === 6)
        .reduce((total, line) => total + line.lineTotal, 0),
    ).toBe(12_040);
  });

  it("keeps the existing sales, cash, buffer, runway, verdict and simulator figures", () => {
    const analysis = analyzeSampleCafe(PENDING_REVIEWS);

    expect(analysis.months.map((month) => month.sales)).toEqual(
      SAMPLE_MONTH_INPUTS.map((month) => month.sales),
    );
    expect(analysis.months.map((month) => month.outflow)).toEqual(
      SAMPLE_MONTH_INPUTS.map((month) => month.outflow),
    );
    expect(analysis.month0.cashBalance).toBe(42_000);
    expect(analysis.month6.cashBalance).toBe(29_400);
    expect(analysis.bufferMonth0Days).toBe(28);
    expect(analysis.bufferMonth6Days).toBe(16);
    expect(analysis.runwayMonth0).toBeNull();
    expect(analysis.runwayMonth0Text).toBe("Not currently losing cash");
    expect(analysis.runwayMonth6).toBeCloseTo(8.1667, 4);
    expect(analysis.runwayMonth6Text).toBe("8.2 months");
    expect(analysis.verdict).toBe(
      "Sales rose +12%, but your cash buffer fell from 28 to 16 days.",
    );
  });
});

describe("supplier and overhead leak formulas", () => {
  it("calculates a supplier price leak as (new price - old price) x new quantity", () => {
    const change = calculateSupplierChange(500, 7.5, 560, 8.2);

    expect(change.priceEffect).toBe(392);
    expect(change.priceLeak).toBe(392);
    expect(change.priceDecrease).toBe(0);
    expect(change.volumeGrowth).toBe(450);
    expect(change.oldTotal).toBe(3_750);
    expect(change.newTotal).toBe(4_592);
  });

  it("shows no leak when costs rise only because quantity rose", () => {
    const change = calculateSupplierChange(10, 5, 12, 5);

    expect(change.priceEffect).toBe(0);
    expect(change.priceLeak).toBe(0);
    expect(change.priceDecrease).toBe(0);
    expect(change.volumeEffect).toBe(10);
    expect(change.volumeGrowth).toBe(10);

    const quantityOnlyData: DetailedCostData = {
      invoiceLines: [
        {
          id: "q0-beans",
          month: 0,
          invoiceId: "INV-Q0",
          supplier: "Test Supplier",
          itemKey: "beans",
          item: "Test beans",
          quantity: 10,
          unit: "kg",
          unitPrice: 5,
        },
        {
          id: "q6-beans",
          month: 6,
          invoiceId: "INV-Q6",
          supplier: "Test Supplier",
          itemKey: "beans",
          item: "Test beans",
          quantity: 12,
          unit: "kg",
          unitPrice: 5,
        },
      ],
      overheads: [],
      heroProduct: SAMPLE_DETAILED_DATA.heroProduct,
    };
    const analysis = analyzeCafeCosts(quantityOnlyData, []);

    expect(analysis.leaks).toEqual([]);
    expect(analysis.topLeaks).toEqual([]);
    expect(analysis.allLeaksFound).toBe(0);
    expect(analysis.supplierPriceIncreases).toBe(0);
    expect(analysis.buyingMore).toBe(10);
    expect(analysis.breakdown.allLeaksFound).toBe(0);
    expect(analysis.breakdown.buyingMore).toBe(10);
    expect(analysis.breakdown.totalIncreaseInOutflow).toBe(10);
    expect(analysis.breakdown.reconciles).toBe(true);
  });

  it("ignores negative price results as leaks and records them as decreases", () => {
    const change = calculateSupplierChange(250, 2, 280, 1.9);

    expect(change.priceEffect).toBe(-28);
    expect(change.priceLeak).toBe(0);
    expect(change.priceDecrease).toBe(-28);
    expect(change.volumeGrowth).toBe(60);

    const analysis = analyzeSampleCafe(PENDING_REVIEWS);

    expect(analysis.leaks.some((leak) => leak.id.includes("sparkling-water"))).toBe(
      false,
    );
    expect(analysis.costDecreases).toBe(-28);
    expect(analysis.decreases).toHaveLength(1);
    expect(analysis.decreases[0]).toMatchObject({
      kind: "supplierPrice",
      amount: -28,
    });
  });

  it("calculates an overhead leak as new cost - (old cost / old sales x new sales)", () => {
    const commission = calculateOverheadLeak(4_000, 5_120, 45_000, 50_400);

    expect(commission.expectedCost).toBe(4_480);
    expect(commission.inLineGrowth).toBe(480);
    expect(commission.leak).toBe(640);
    expect(commission.decrease).toBe(0);

    const electricity = calculateOverheadLeak(1_950, 2_240, 45_000, 50_400);

    expect(electricity.expectedCost).toBe(2_184);
    expect(electricity.inLineGrowth).toBe(234);
    expect(electricity.leak).toBe(56);
  });

  it("treats overhead results below the sales-scaled cost as decreases, not leaks", () => {
    const result = calculateOverheadLeak(4_000, 4_000, 45_000, 50_400);

    expect(result.expectedCost).toBe(4_480);
    expect(result.signedLeak).toBe(-480);
    expect(result.leak).toBe(0);
    expect(result.decrease).toBe(-480);
  });

  it("applies the overhead formula only to electricity and delivery commission", () => {
    const analysis = analyzeSampleCafe(PENDING_REVIEWS);

    expect(analysis.overheadLeaks).toBe(696);
    expect(analysis.breakdown.electricityLeak).toBe(56);
    expect(analysis.breakdown.deliveryCommissionLeak).toBe(640);
    expect(analysis.breakdown.rentPayrollLoanChanges).toBe(5_600);
    expect(analysis.breakdown.rentChange).toBe(600);
    expect(analysis.breakdown.payrollChange).toBe(5_000);
    expect(analysis.breakdown.loanChange).toBe(0);

    for (const leak of analysis.leaks) {
      expect(["supplier", "electricity", "deliveryCommission"]).toContain(
        leak.category,
      );
    }
    expect(analysis.leaks.some((leak) => /rent|payroll|loan/i.test(leak.title))).toBe(
      false,
    );
  });
});

describe("sample cafe leak analysis", () => {
  const analysis = analyzeSampleCafe(PENDING_REVIEWS);

  it("finds the exact supplier price leaks and decreases", () => {
    const supplierLeaks = analysis.leaks.filter(
      (leak) => leak.kind === "supplierPrice",
    );
    const byTitle = Object.fromEntries(
      supplierLeaks.map((leak) => [leak.title, leak.amount]),
    );

    expect(supplierLeaks).toHaveLength(7);
    expect(byTitle).toEqual({
      "House blend beans price rise": 120,
      "Fresh milk price rise": 392,
      "Oat milk price rise": 67.2,
      "Takeaway cups price rise": 112,
      "Cup sleeves price rise": 8,
      "Butter croissants price rise": 44.8,
      "Vanilla syrup price rise": 108,
    });
    expect(analysis.supplierPriceIncreases).toBe(852);
    expect(analysis.breakdown.supplierPriceDecreases).toBe(-28);
  });

  it("shows exact overhead leaks and in-line growth", () => {
    expect(analysis.breakdown.electricityLeak).toBe(56);
    expect(analysis.breakdown.deliveryCommissionLeak).toBe(640);
    expect(analysis.breakdown.electricityGrowthInLine).toBe(234);
    expect(analysis.breakdown.deliveryCommissionGrowthInLine).toBe(480);
    expect(analysis.breakdown.overheadGrowthInLine).toBe(714);
  });

  it("ranks all leaks largest to smallest, shows the top 3 and never double counts", () => {
    const amounts = analysis.leaks.map((leak) => leak.amount);
    expect(amounts).toEqual([...amounts].sort((a, b) => b - a));

    expect(analysis.topLeaks.map((leak) => leak.title)).toEqual([
      "Delivery commission drift",
      "Fresh milk price rise",
      "House blend beans price rise",
    ]);
    expect(analysis.topLeaks.map((leak) => leak.amount)).toEqual([
      640, 392, 120,
    ]);
    expect(analysis.topLeaksTotal).toBe(1_152);
    expect(analysis.allLeaksFound).toBe(1_548);

    expect(analysis.leaks).toHaveLength(9);
    expect(new Set(analysis.leaks.map((leak) => leak.id)).size).toBe(
      analysis.leaks.length,
    );
    expect(
      analysis.leaks.reduce((total, leak) => total + leak.amount, 0),
    ).toBe(analysis.allLeaksFound);
    expect(analysis.supplierPriceIncreases + analysis.overheadLeaks).toBe(
      analysis.allLeaksFound,
    );
  });

  it("produces source lines and calculations when a leak is clicked", () => {
    const beans = analysis.leaks.find((leak) => leak.id === "supplier-price:beans");
    const milk = analysis.leaks.find(
      (leak) => leak.id === "supplier-price:fresh-milk",
    );
    const commission = analysis.leaks.find(
      (leak) => leak.id === "overhead-leak:deliveryCommission",
    );

    expect(beans?.evidence.kind).toBe("supplierPrice");
    if (beans?.evidence.kind === "supplierPrice") {
      expect(beans.evidence.oldLine.invoiceId).toBe("INV-0101");
      expect(beans.evidence.newLine.invoiceId).toBe("INV-0601");
      expect(beans.evidence.formula).toBe(
        "(RM64.00 − RM58.00) × 20 kg = RM120.00",
      );
    }

    expect(milk?.evidence.kind).toBe("supplierPrice");
    if (milk?.evidence.kind === "supplierPrice") {
      expect(milk.evidence.oldLine.id).toBe("m0-milk");
      expect(milk.evidence.newLine.id).toBe("m6-milk");
      expect(milk.evidence.formula).toBe(
        "(RM8.20 − RM7.50) × 560 L = RM392.00",
      );
    }

    expect(commission?.evidence.kind).toBe("overhead");
    if (commission?.evidence.kind === "overhead") {
      expect(commission.evidence.oldOverhead.id).toBe("m0-delivery-commission");
      expect(commission.evidence.newOverhead.id).toBe("m6-delivery-commission");
      expect(commission.evidence.expectedCost).toBe(4_480);
      expect(commission.evidence.formula).toBe(
        "RM5,120.00 − (RM4,000.00 ÷ RM45,000.00 × RM50,400.00) = RM640.00",
      );
    }
  });

  it("shows buying more separately and never counts it as a leak", () => {
    expect(analysis.buyingMore).toBe(1_166);
    expect(analysis.buyingMoreItems).toHaveLength(7);
    expect(
      analysis.buyingMoreItems.find((item) => item.itemKey === "beans")?.amount,
    ).toBe(116);
    expect(
      analysis.buyingMoreItems.find((item) => item.itemKey === "fresh-milk")
        ?.amount,
    ).toBe(450);
    expect(analysis.leaks.some((leak) => leak.kind !== "supplierPrice" && leak.kind !== "overhead")).toBe(
      false,
    );
    expect(
      analysis.buyingMoreItems.find((item) => item.itemKey === "fresh-milk")
        ?.formula,
    ).toBe("(560 − 500) L × RM7.50 = RM450.00");

    const shareOfMonth0InvoiceSpending =
      analysis.buyingMore / analysis.detail.month0.invoiceSubtotal;
    expect(analysis.detail.month0.invoiceSubtotal).toBe(10_050);
    expect(shareOfMonth0InvoiceSpending).toBeCloseTo(0.116, 3);
    expect(shareOfMonth0InvoiceSpending).toBeGreaterThan(0.11);
    expect(shareOfMonth0InvoiceSpending).toBeLessThan(0.13);
  });

  it("reconciles the breakdown to the exact RM9,000 outflow increase", () => {
    const { breakdown } = analysis;

    expect(breakdown.totalIncreaseInOutflow).toBe(9_000);
    expect(breakdown.actualOutflowChange).toBe(9_000);
    expect(breakdown.breakdownTotal).toBe(9_000);
    expect(breakdown.reconciles).toBe(true);
    expect(breakdown.allLeaksFound).toBe(analysis.allLeaksFound);
    expect(
      breakdown.supplierPriceIncreases +
        breakdown.electricityLeak +
        breakdown.deliveryCommissionLeak,
    ).toBe(breakdown.allLeaksFound);
    expect(
      breakdown.allLeaksFound +
        breakdown.buyingMore +
        breakdown.overheadGrowthInLine +
        breakdown.rentPayrollLoanChanges +
        breakdown.costDecreases,
    ).toBe(9_000);
    expect(breakdown.costDecreases).toBe(-28);
    expect(breakdown.summary).toBe(
      "Of the RM9,000.00 increase in monthly outflow, RM1,548.00 was leaks (RM852.00 supplier price increases, RM56.00 electricity and RM640.00 delivery commission), RM1,166.00 came from buying more, RM714.00 was electricity and delivery commission growth in line with sales, RM5,600.00 came from rent, payroll and loan changes (rent +RM600.00, payroll +RM5,000.00, loan unchanged), and supplier price decreases reduced costs by RM28.00.",
    );
    expect(breakdown.summary).not.toMatch(/planned/i);
  });

  it("shows the hero-product margin separately from every leak total", () => {
    expect(analysis.heroProductMargin).toMatchObject({
      name: "Signature iced latte",
      pricePerCup: 12,
      ingredientCostPerCup: 8,
      monthlyCups: 1_000,
      marginPerCup: 4,
      monthlyMargin: 4_000,
      marginPct: 33.3,
    });
    expect(analysis.allLeaksFound).toBe(1_548);
    expect(analysis.topLeaksTotal).toBe(1_152);
    expect(
      analysis.leaks.some((leak) => leak.title.includes("Signature iced latte")),
    ).toBe(false);
  });

  it("shows the biggest cost increase callout from the data without counting it as a leak", () => {
    const callout = analysis.biggestCostIncrease;

    expect(callout).not.toBeNull();
    expect(callout).toMatchObject({
      label: "Payroll",
      category: "payroll",
      oldCost: 18_000,
      newCost: 23_000,
      increase: 5_000,
      expectedAtSalesGrowth: 20_160,
      aboveSalesGrowth: 2_840,
      provisional: false,
    });
    expect(callout?.message).toBe(
      "Payroll rose RM5,000.00. That is RM2,840.00 more than if it had grown in line with sales (+12%). This may be a deliberate choice, such as hiring, so check staffing and overtime.",
    );
    expect(analysis.allLeaksFound).toBe(1_548);
    expect(analysis.topLeaksTotal).toBe(1_152);
    expect(analysis.breakdown.allLeaksFound).toBe(1_548);
    expect(
      analysis.leaks.some((leak) => /payroll/i.test(leak.title)),
    ).toBe(false);
  });

  it("links every review item to a real invoice line or overhead", () => {
    const lineIds = new Set(
      [
        ...analysis.detail.month0.invoiceLines,
        ...analysis.detail.month6.invoiceLines,
      ].map((line) => line.id),
    );
    const overheadIds = new Set(
      [
        ...analysis.detail.month0.overheads,
        ...analysis.detail.month6.overheads,
      ].map((overhead) => overhead.id),
    );

    for (const review of SAMPLE_REVIEW_ITEMS) {
      if (review.target.kind === "invoiceLine") {
        expect(lineIds.has(review.target.lineId)).toBe(true);
      } else {
        expect(overheadIds.has(review.target.overheadId)).toBe(true);
      }
    }

    const byId = new Map<string, ReviewItem>(
      SAMPLE_REVIEW_ITEMS.map((review) => [review.id, review]),
    );

    expect(
      describeReviewTarget(analysis, byId.get("blurry-supplier-invoice")!),
    ).toBe(
      "Month 6 invoice line · INV-0601 · House blend beans · 20 kg × RM64.00",
    );
    expect(describeReviewTarget(analysis, byId.get("utility-bill")!)).toBe(
      "Month 6 overhead · Electricity · RM2,240.00",
    );
    expect(describeReviewTarget(analysis, byId.get("packaging-line")!)).toBe(
      "Month 6 invoice line · INV-0604 · Cup sleeves · 1 ctn × RM68.00",
    );
  });

  it("marks affected results Provisional until reviewed", () => {
    expect(analysis.provisional).toMatchObject({
      month0: false,
      month6: true,
      metrics: true,
      verdict: true,
      topLeaks: true,
      allLeaksFound: true,
      breakdown: true,
    });
    expect(analysis.provisional.pendingReviewTitles).toHaveLength(3);

    const beans = analysis.leaks.find((leak) => leak.id === "supplier-price:beans");
    const electricity = analysis.leaks.find(
      (leak) => leak.id === "overhead-leak:electricity",
    );
    const sleeves = analysis.leaks.find((leak) => leak.id === "supplier-price:cup-sleeves");
    const commission = analysis.leaks.find(
      (leak) => leak.id === "overhead-leak:deliveryCommission",
    );

    expect(beans?.provisional).toBe(true);
    expect(beans?.pendingReviewTitles).toEqual(["Blurry supplier invoice"]);
    expect(electricity?.provisional).toBe(true);
    expect(electricity?.pendingReviewTitles).toEqual(["Utility bill"]);
    expect(sleeves?.provisional).toBe(true);
    expect(sleeves?.pendingReviewTitles).toEqual(["Packaging line"]);
    expect(commission?.provisional).toBe(false);
  });
});

describe("review edits and approvals", () => {
  it("recalculates leaks and every total when the utility bill is edited, and stays Provisional", () => {
    const edited = analyzeSampleCafe(
      withReview("utility-bill", {
        currentValue: "2400.00",
        status: "edited",
      }),
    );

    expect(edited.detail.month6.overheads.find((item) => item.id === "m6-electricity")?.amount).toBe(
      2_400,
    );
    expect(edited.breakdown.electricityLeak).toBe(216);
    expect(edited.allLeaksFound).toBe(1_708);
    expect(edited.topLeaks.map((leak) => leak.title)).toEqual([
      "Delivery commission drift",
      "Fresh milk price rise",
      "Electricity bill drift",
    ]);
    expect(edited.topLeaks.map((leak) => leak.amount)).toEqual([640, 392, 216]);
    expect(edited.topLeaksTotal).toBe(1_248);
    expect(edited.detail.month6.totalCosts).toBe(54_160);
    expect(edited.month6.cashBalance).toBe(29_240);
    expect(edited.breakdown.totalIncreaseInOutflow).toBe(9_160);
    expect(edited.breakdown.breakdownTotal).toBe(9_160);
    expect(edited.breakdown.reconciles).toBe(true);
    expect(edited.breakdown.allLeaksFound).toBe(edited.allLeaksFound);
    expect(edited.breakdown.summary).toContain("Of the RM9,160.00 increase");
    expect(edited.breakdown.summary).toContain("RM1,708.00 was leaks");
    expect(edited.provisional.metrics).toBe(true);
    expect(edited.provisional.breakdown).toBe(true);
    expect(edited.provisional.allLeaksFound).toBe(true);
    // Edited is not approved, so the linked electricity result stays Provisional.
    expect(edited.breakdown.provisional.electricityLeak).toBe(true);
    expect(edited.provisional.month6).toBe(true);

    const byId = new Map<string, ReviewItem>(
      SAMPLE_REVIEW_ITEMS.map((review) => [review.id, review]),
    );
    expect(describeReviewTarget(edited, byId.get("utility-bill")!)).toBe(
      "Month 6 overhead · Electricity · RM2,400.00",
    );
  });

  it("recalculates the beans leak and keeps the breakdown equal to the new outflow change after an edit", () => {
    const edited = analyzeSampleCafe(
      withReview("blurry-supplier-invoice", {
        currentValue: "1350.00",
        status: "edited",
      }),
    );

    const beansLine = edited.detail.month6.invoiceLines.find(
      (line) => line.id === "m6-beans",
    );
    expect(beansLine?.quantity).toBe(20);
    expect(beansLine?.unitPrice).toBe(67.5);
    expect(beansLine?.lineTotal).toBe(1_350);

    const beansLeak = edited.leaks.find(
      (leak) => leak.id === "supplier-price:beans",
    );
    expect(beansLeak?.amount).toBe(190);
    expect(beansLeak?.evidence.formula).toBe(
      "(RM67.50 − RM58.00) × 20 kg = RM190.00",
    );
    expect(edited.allLeaksFound).toBe(1_618);
    expect(edited.topLeaks.map((leak) => leak.amount)).toEqual([640, 392, 190]);
    expect(edited.topLeaksTotal).toBe(1_222);
    expect(edited.buyingMore).toBe(1_166);
    expect(edited.detail.month6.totalCosts).toBe(54_070);
    expect(edited.breakdown.totalIncreaseInOutflow).toBe(9_070);
    expect(edited.breakdown.breakdownTotal).toBe(9_070);
    expect(edited.breakdown.actualOutflowChange).toBe(9_070);
    expect(edited.breakdown.reconciles).toBe(true);
    expect(edited.breakdown.allLeaksFound).toBe(edited.allLeaksFound);
    expect(edited.breakdown.breakdownTotal).toBe(
      edited.detail.month6.totalCosts - edited.detail.month0.totalCosts,
    );
  });

  it("applies a packaging edit to quantity, adds buying more and recalculates totals", () => {
    expect(parseLeadingQuantity("2 ctn")).toBe(2);
    expect(parseLeadingQuantity("2 carton (24 packs)")).toBe(2);
    expect(parseLeadingQuantity("carton")).toBeNull();

    const edited = analyzeSampleCafe(
      withReview("packaging-line", {
        currentValue: "2 ctn",
        status: "edited",
      }),
    );

    const sleevesLine = edited.detail.month6.invoiceLines.find(
      (line) => line.id === "m6-sleeves",
    );
    expect(sleevesLine?.quantity).toBe(2);
    expect(sleevesLine?.unitPrice).toBe(68);
    expect(sleevesLine?.lineTotal).toBe(136);

    expect(
      edited.leaks.find((leak) => leak.id === "supplier-price:cup-sleeves")
        ?.amount,
    ).toBe(16);
    expect(
      edited.buyingMoreItems.find((item) => item.itemKey === "cup-sleeves")
        ?.amount,
    ).toBe(60);
    expect(edited.buyingMore).toBe(1_226);
    expect(edited.allLeaksFound).toBe(1_556);
    expect(edited.detail.month6.totalCosts).toBe(54_068);
    expect(edited.breakdown.totalIncreaseInOutflow).toBe(9_068);
    expect(edited.breakdown.breakdownTotal).toBe(9_068);
    expect(edited.breakdown.reconciles).toBe(true);
    expect(edited.breakdown.allLeaksFound).toBe(edited.allLeaksFound);
  });

  it("turns a price drop into a separate cost decrease and still reconciles", () => {
    const edited = analyzeSampleCafe(
      withReview("blurry-supplier-invoice", {
        currentValue: "1100.00",
        status: "edited",
      }),
    );

    expect(
      edited.leaks.some((leak) => leak.id === "supplier-price:beans"),
    ).toBe(false);
    expect(edited.breakdown.costDecreases).toBe(-88);
    expect(edited.decreases.map((item) => item.amount)).toEqual([-60, -28]);
    expect(edited.allLeaksFound).toBe(1_428);
    expect(edited.topLeaks.map((leak) => leak.amount)).toEqual([640, 392, 112]);
    expect(edited.topLeaksTotal).toBe(1_144);
    expect(edited.detail.month6.totalCosts).toBe(53_820);
    expect(edited.breakdown.totalIncreaseInOutflow).toBe(8_820);
    expect(edited.breakdown.breakdownTotal).toBe(8_820);
    expect(edited.breakdown.reconciles).toBe(true);
    expect(edited.provisional.breakdown).toBe(true);
    expect(edited.breakdown.provisional.costDecreases).toBe(true);
  });

  it("keeps the breakdown equal to the outflow change after each review edit", () => {
    const edits: Array<{ id: string; value: string; expectedChange: number }> = [
      { id: "utility-bill", value: "2400.00", expectedChange: 9_160 },
      { id: "utility-bill", value: "1800.00", expectedChange: 8_560 },
      { id: "blurry-supplier-invoice", value: "1350.00", expectedChange: 9_070 },
      { id: "packaging-line", value: "2 ctn", expectedChange: 9_068 },
    ];

    for (const edit of edits) {
      const analysis = analyzeSampleCafe(
        withReview(edit.id, { currentValue: edit.value, status: "edited" }),
      );

      expect(analysis.breakdown.totalIncreaseInOutflow).toBe(
        edit.expectedChange,
      );
      expect(analysis.breakdown.breakdownTotal).toBe(edit.expectedChange);
      expect(analysis.breakdown.actualOutflowChange).toBe(edit.expectedChange);
      expect(analysis.breakdown.breakdownTotal).toBe(
        analysis.detail.month6.totalCosts -
          analysis.detail.month0.totalCosts,
      );
      expect(analysis.breakdown.reconciles).toBe(true);
      expect(analysis.breakdown.allLeaksFound).toBe(analysis.allLeaksFound);
    }
  });

  it("clears all Provisional labels only once every review is approved", () => {
    const utilityOnlyApproved = analyzeSampleCafe(
      withReview("utility-bill", { status: "approved" }),
    );

    expect(utilityOnlyApproved.provisional.metrics).toBe(true);
    expect(utilityOnlyApproved.provisional.breakdown).toBe(true);
    expect(utilityOnlyApproved.provisional.month6).toBe(true);
    expect(utilityOnlyApproved.breakdown.provisional.electricityLeak).toBe(false);
    expect(utilityOnlyApproved.breakdown.provisional.total).toBe(true);

    const approved = PENDING_REVIEWS.map((review) => ({
      ...review,
      status: "approved" as const,
    }));
    const allApproved = analyzeSampleCafe(approved);

    expect(allApproved.allLeaksFound).toBe(1_548);
    expect(allApproved.topLeaksTotal).toBe(1_152);
    expect(allApproved.breakdown.breakdownTotal).toBe(9_000);
    expect(allApproved.provisional).toMatchObject({
      month0: false,
      month6: false,
      metrics: false,
      verdict: false,
      topLeaks: false,
      allLeaksFound: false,
      breakdown: false,
      pendingReviewTitles: [],
    });
    expect(allApproved.leaks.every((leak) => !leak.provisional)).toBe(true);
    expect(Object.values(allApproved.breakdown.provisional)).not.toContain(
      true,
    );
  });
});

describe("biggest cost increase callout updates", () => {
  it("uses the RM2,840.00 payroll figure from the sample data", () => {
    const analysis = analyzeSampleCafe(PENDING_REVIEWS);
    const callout = analysis.biggestCostIncrease;

    expect(callout?.aboveSalesGrowth).toBe(2_840);
    expect(callout?.message).toContain(
      "Payroll rose RM5,000.00. That is RM2,840.00 more than if it had grown in line with sales (+12%).",
    );
    expect(callout?.message).toContain(
      "This may be a deliberate choice, such as hiring, so check staffing and overtime.",
    );
    expect(formatRM(callout?.aboveSalesGrowth ?? 0)).toBe("RM2,840.00");
  });

  it("updates the callout when a review edit makes another cost the biggest increase", () => {
    const edited = analyzeSampleCafe(
      withReview("utility-bill", {
        currentValue: "7200.00",
        status: "edited",
      }),
    );
    const callout = edited.biggestCostIncrease;

    expect(callout).toMatchObject({
      label: "Electricity",
      category: "electricity",
      oldCost: 1_950,
      newCost: 7_200,
      increase: 5_250,
      expectedAtSalesGrowth: 2_184,
      aboveSalesGrowth: 5_016,
      provisional: true,
    });
    expect(callout?.message).toBe(
      "Electricity rose RM5,250.00. That is RM5,016.00 more than if it had grown in line with sales (+12%). This may be a deliberate choice, so check the contract or invoice behind it.",
    );
    expect(callout?.pendingReviewTitles).toEqual(["Utility bill"]);
    // The callout itself is not added to leak totals.
    expect(edited.allLeaksFound).toBe(6_508);
    expect(edited.breakdown.allLeaksFound).toBe(6_508);
  });

  it("recalculates the callout when the underlying payroll data changes", () => {
    const data = cloneDetailedData({ "m6-payroll": 24_000 });
    const analysis = analyzeCafeCosts(data, []);
    const callout = analysis.biggestCostIncrease;

    expect(callout).toMatchObject({
      label: "Payroll",
      oldCost: 18_000,
      newCost: 24_000,
      increase: 6_000,
      expectedAtSalesGrowth: 20_160,
      aboveSalesGrowth: 3_840,
      provisional: false,
    });
    expect(callout?.message).toBe(
      "Payroll rose RM6,000.00. That is RM3,840.00 more than if it had grown in line with sales (+12%). This may be a deliberate choice, such as hiring, so check staffing and overtime.",
    );
    expect(analysis.detail.month6.totalCosts).toBe(55_000);
    expect(analysis.breakdown.totalIncreaseInOutflow).toBe(10_000);
    expect(analysis.breakdown.breakdownTotal).toBe(10_000);
    expect(analysis.breakdown.reconciles).toBe(true);
  });
});
