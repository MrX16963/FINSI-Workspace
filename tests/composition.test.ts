import { describe, expect, it } from "vitest";
import {
  buildPortfolioAnalysis,
  calculateAssetClassAllocation,
  calculateConcentrationScore,
  calculateCountryExposure,
  calculateDiversificationScore,
  calculateHoldingWeights,
  calculatePortfolioHealthScore,
  calculateSectorExposure,
  calculateTotalPortfolioValue,
  generateRuleBasedInsights,
  type PortfolioPosition,
} from "../lib/analytics/composition";

const positions: PortfolioPosition[] = [
  {
    holdingId: "apple",
    quantity: 2,
    unitPrice: 100,
    assetClass: "equities",
    sector: "Technology",
    country: "US",
  },
  {
    holdingId: "bond",
    quantity: 1,
    unitPrice: 50,
    assetClass: "fixed_income",
    sector: "Technology",
    country: "US",
  },
  {
    holdingId: "cash",
    quantity: 1,
    unitPrice: 50,
    assetClass: "cash",
    sector: null,
    country: null,
  },
];

describe("deterministic portfolio composition", () => {
  it("builds the complete portfolio analysis from individual functions", () => {
    const analysis = buildPortfolioAnalysis(positions);

    expect(analysis).toEqual({
      totalValue: calculateTotalPortfolioValue(positions),
      holdingWeights: calculateHoldingWeights(positions),
      assetClassAllocation: calculateAssetClassAllocation(positions),
      sectorExposure: calculateSectorExposure(positions),
      countryExposure: calculateCountryExposure(positions),
      diversificationScore: calculateDiversificationScore(positions),
      concentrationScore: calculateConcentrationScore(positions),
      healthScore: calculatePortfolioHealthScore(positions),
      insights: generateRuleBasedInsights({
        totalValue: calculateTotalPortfolioValue(positions),
        holdingWeights: calculateHoldingWeights(positions),
        sectorExposure: calculateSectorExposure(positions),
        countryExposure: calculateCountryExposure(positions),
        diversificationScore: calculateDiversificationScore(positions),
      }),
    });
  });

  it("calculates the hand-counted happy path", () => {
    // 2 * 100 + 1 * 50 + 1 * 50 = 300; weights are 200/300, 50/300, 50/300.
    expect(calculateTotalPortfolioValue(positions)).toBe(300);
    expect(calculateHoldingWeights(positions)).toEqual([
      { holdingId: "apple", value: 200, weight: 2 / 3 },
      { holdingId: "bond", value: 50, weight: 1 / 6 },
      { holdingId: "cash", value: 50, weight: 1 / 6 },
    ]);
  });

  it("handles empty input", () => {
    expect(calculateTotalPortfolioValue([])).toBe(0);
    expect(calculateHoldingWeights([])).toEqual([]);
    expect(calculateAssetClassAllocation([])).toEqual([]);
    expect(calculateSectorExposure([])).toEqual([]);
  });

  it("handles a single holding", () => {
    const one: PortfolioPosition[] = [{
      holdingId: "one",
      quantity: 1,
      unitPrice: 100,
      assetClass: "equities",
      sector: "Technology",
      country: "US",
    }];

    expect(calculateHoldingWeights(one)).toEqual([
      { holdingId: "one", value: 100, weight: 1 },
    ]);
    expect(calculateConcentrationScore(one)).toBe(100);
    expect(calculateDiversificationScore(one)).toBe(0);
  });

  it("returns zero weights and health for a zero total value", () => {
    const zero: PortfolioPosition[] = [{
      holdingId: "zero",
      quantity: 1,
      unitPrice: 0,
      assetClass: "cash",
    }];

    expect(calculateHoldingWeights(zero)).toEqual([
      { holdingId: "zero", value: 0, weight: 0 },
    ]);
    expect(calculatePortfolioHealthScore(zero)).toMatchObject({
      score: 0,
      rating: "needs-attention",
    });
  });

  it("groups asset classes and sorts by descending value", () => {
    expect(calculateAssetClassAllocation(positions)).toEqual([
      { assetClass: "equities", value: 200, weight: 2 / 3 },
      { assetClass: "fixed_income", value: 50, weight: 1 / 6 },
      { assetClass: "cash", value: 50, weight: 1 / 6 },
    ]);
  });

  it("labels missing sector and country as Uncategorized", () => {
    expect(calculateSectorExposure(positions)).toEqual([
      { label: "Technology", value: 250, weight: 5 / 6 },
      { label: "Uncategorized", value: 50, weight: 1 / 6 },
    ]);
    expect(calculateCountryExposure(positions)).toEqual([
      { label: "US", value: 250, weight: 5 / 6 },
      { label: "Uncategorized", value: 50, weight: 1 / 6 },
    ]);
  });

  it("calculates concentration and diversification", () => {
    const equal: PortfolioPosition[] = ["A", "B"].map((holdingId) => ({
      holdingId,
      quantity: 1,
      unitPrice: 100,
      assetClass: "equities",
    }));

    expect(calculateConcentrationScore(equal)).toBe(50);
    expect(calculateDiversificationScore(equal)).toBe(0);
  });

  it("clamps and rates portfolio health thresholds", () => {
    const health = calculatePortfolioHealthScore([
      {
        holdingId: "one",
        quantity: 1,
        unitPrice: 100,
        assetClass: "equities",
        sector: "Technology",
        country: "US",
      },
      {
        holdingId: "two",
        quantity: 1,
        unitPrice: 100,
        assetClass: "fixed_income",
        sector: "Fixed income",
        country: "Canada",
      },
    ]);

    // 0 diversification + 50 concentration + 50 sector spread + 50 country spread = 150 / 4.
    expect(health.score).toBe(37.5);
    expect(health.rating).toBe("needs-attention");
  });

  it("generates deterministic threshold insights", () => {
    const holdingWeights = [
      { holdingId: "one", value: 200, weight: 2 / 3 },
      { holdingId: "two", value: 100, weight: 1 / 3 },
    ];
    const sectorExposure = [{ label: "Technology", value: 300, weight: 1 }];
    const countryExposure = [{ label: "US", value: 300, weight: 1 }];

    expect(generateRuleBasedInsights({
      totalValue: 300,
      holdingWeights,
      sectorExposure,
      countryExposure,
      diversificationScore: 50,
    }).map((insight) => insight.id)).toEqual([
      "high-holding-concentration",
      "high-sector-concentration",
      "high-country-concentration",
    ]);
  });

  it("generates low-diversification insight with exactly 2 valued holdings", () => {
    const holdingWeights = [
      { holdingId: "one", value: 90, weight: 0.9 },
      { holdingId: "two", value: 10, weight: 0.1 },
    ];

    expect(generateRuleBasedInsights({
      totalValue: 100,
      holdingWeights,
      sectorExposure: [{ label: "Technology", value: 100, weight: 1 }],
      countryExposure: [{ label: "US", value: 100, weight: 1 }],
      diversificationScore: 21.95,
    }).map((insight) => insight.id)).toContain("low-diversification");
  });

  it("generates balanced-distribution insight for 5 or more valued holdings", () => {
    const holdingWeights = ["A", "B", "C", "D", "E"].map((holdingId) => ({
      holdingId,
      value: 20,
      weight: 0.2,
    }));

    expect(generateRuleBasedInsights({
      totalValue: 100,
      holdingWeights,
      sectorExposure: [{ label: "Technology", value: 100, weight: 1 }],
      countryExposure: [{ label: "US", value: 100, weight: 1 }],
      diversificationScore: 75,
    }).map((insight) => insight.id)).toContain("balanced-distribution");
  });

  it("returns the no-value insight for zero total value", () => {
    expect(generateRuleBasedInsights({
      totalValue: 0,
      holdingWeights: [{ holdingId: "zero", value: 0, weight: 0 }],
      sectorExposure: [],
      countryExposure: [],
      diversificationScore: 0,
    })).toEqual([{
      id: "no-valued-holdings",
      severity: "info",
      message: "Add a positive unit price to at least one holding to generate exposure insights.",
    }]);
  });
});
