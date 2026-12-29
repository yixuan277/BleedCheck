import { describe, expect, it } from "vitest";
import {
  DEFAULT_SIMULATOR_INPUTS,
  SAMPLE_MONTH_INPUTS,
  SAMPLE_STARTING_CASH,
} from "../src/data/sampleData";
import {
  buildCashProjection,
  buildVerdict,
  calculateBreakEvenVolumeDropPct,
  calculateCashBufferDays,
  calculateRunwayMonths,
  formatRM,
  formatRunwayMonths,
  formatSignedRM,
  roundTo,
  simulateDrinkChange,
} from "../src/lib/calculations";

const months = buildCashProjection(
  SAMPLE_MONTH_INPUTS,
  SAMPLE_STARTING_CASH,
);
const month0 = months[0];
const month6 = months[6];

describe("sample cafe cash projection", () => {
  it("covers Month 0 through Month 6", () => {
    expect(months.map((month) => month.month)).toEqual([
      0, 1, 2, 3, 4, 5, 6,
    ]);
  });

  it("adds sales and subtracts outflow for every month after Month 0", () => {
    for (let index = 1; index < months.length; index += 1) {
      const previous = months[index - 1];
      const current = months[index];

      expect(current.cashBalance).toBeCloseTo(
        previous.cashBalance + current.sales - current.outflow,
        6,
      );
    }
  });

  it("projects the Month 6 cash balance as RM29,400", () => {
    expect(month6.cashBalance).toBe(29_400);
    expect(formatRM(month6.cashBalance, 0)).toBe("RM29,400");
  });
});

describe("cash buffer days", () => {
  it("is 28 days at Month 0", () => {
    const days = calculateCashBufferDays(
      month0.cashBalance,
      month0.outflow,
    );

    expect(days).toBe(28);
  });

  it("is about 16 days at Month 6", () => {
    const days = calculateCashBufferDays(
      month6.cashBalance,
      month6.outflow,
    );

    expect(days).toBeCloseTo(16.333, 3);
    expect(Math.round(days)).toBe(16);
  });
});

describe("runway", () => {
  it("shows 'Not currently losing cash' at Month 0", () => {
    const runway = calculateRunwayMonths(
      month0.cashBalance,
      month0.sales,
      month0.outflow,
    );

    expect(runway).toBeNull();
    expect(formatRunwayMonths(runway)).toBe("Not currently losing cash");
  });

  it("is about 8.2 months at Month 6", () => {
    const runway = calculateRunwayMonths(
      month6.cashBalance,
      month6.sales,
      month6.outflow,
    );

    expect(runway).not.toBeNull();
    expect(runway as number).toBeCloseTo(8.1667, 4);
    expect(roundTo(runway as number, 1)).toBe(8.2);
    expect(formatRunwayMonths(runway)).toBe("8.2 months");
  });
});

describe("verdict sentence", () => {
  it("compares Month 0 with Month 6 using the projected figures", () => {
    expect(buildVerdict(months)).toBe(
      "Sales rose +12%, but your cash buffer fell from 28 to 16 days.",
    );
  });

  it("changes when the underlying months change", () => {
    const healthierMonths = buildCashProjection(
      SAMPLE_MONTH_INPUTS.map((month) => ({
        ...month,
        outflow: month.outflow - 1_500,
      })),
      42_000,
    );

    expect(buildVerdict(healthierMonths)).not.toBe(buildVerdict(months));
    expect(buildVerdict(healthierMonths)).toContain("Sales rose +12%");
  });
});

describe("recovery simulator", () => {
  it("gives a 20% break-even volume drop for RM12 price, RM8 cost and a RM1 increase", () => {
    expect(calculateBreakEvenVolumeDropPct(12, 8, 1)).toBeCloseTo(20, 6);

    const result = simulateDrinkChange({
      price: 12,
      ingredientCost: 8,
      monthlyCups: 1_000,
      priceIncrease: 1,
      expectedVolumeDropPct: 10,
    });

    expect(result.breakEvenVolumeDropPct).toBeCloseTo(20, 6);
    expect(result.currentMonthlyProfit).toBe(4_000);
    expect(result.newMonthlyProfit).toBe(4_500);
    expect(result.monthlyProfitChange).toBe(500);
    expect(formatSignedRM(result.monthlyProfitChange)).toBe("+RM500.00");
  });

  it("uses the RM12 price, RM8 cost and RM1 increase as its default case", () => {
    const result = simulateDrinkChange(DEFAULT_SIMULATOR_INPUTS);

    expect(DEFAULT_SIMULATOR_INPUTS).toMatchObject({
      price: 12,
      ingredientCost: 8,
      priceIncrease: 1,
    });
    expect(result.breakEvenVolumeDropPct).toBeCloseTo(20, 6);
  });

  it("estimates a loss when the expected drop is above break-even", () => {
    const result = simulateDrinkChange({
      price: 12,
      ingredientCost: 8,
      monthlyCups: 1_000,
      priceIncrease: 1,
      expectedVolumeDropPct: 25,
    });

    expect(result.monthlyProfitChange).toBeCloseTo(-250, 6);
    expect(formatSignedRM(result.monthlyProfitChange)).toBe("-RM250.00");
  });

  it("returns no break-even drop when the drink has no positive margin", () => {
    expect(calculateBreakEvenVolumeDropPct(8, 8, 1)).toBeNull();
    expect(formatSignedRM(0)).toBe("RM0.00");
  });
});
