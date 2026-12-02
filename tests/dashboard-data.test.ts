import { describe, expect, it } from "vitest";
import { buildPortfolioAnalysis } from "../lib/analytics/composition";
import { buildDashboardData } from "../lib/analytics/dashboard-data";
import { calculateMaxDrawdown, calculateRiskScore, calculateVolatility, type ValueSnapshot } from "../lib/analytics/risk";

const analysis = buildPortfolioAnalysis([
  { holdingId: "a", quantity: 10, unitPrice: 50, assetClass: "equities", sector: "Technology", country: "US" },
  { holdingId: "b", quantity: 5, unitPrice: 100, assetClass: "fixed_income", sector: "Government", country: "US" },
]);

function snapshots(values: number[]): ValueSnapshot[] {
  return values.map((totalValue, index) => ({
    recordedAt: `2025-01-${String(index + 1).padStart(2, "0")}`,
    totalValue,
  }));
}

describe("dashboard data mapping", () => {
  it("maps computed risk metrics to the dashboard contract with renamed fields", () => {
    const values = Array.from({ length: 20 }, (_, index) => 1000 + index * 10);
    const volatility = calculateVolatility(snapshots(values));
    const drawdown = calculateMaxDrawdown(snapshots(values));
    const riskScore = calculateRiskScore(volatility, drawdown, analysis.healthScore.score);

    const data = buildDashboardData({
      analysis,
      holdingsCount: 2,
      volatility,
      drawdown,
      riskScore,
      snapshots: snapshots(values),
    });

    expect(data.volatility).toEqual({ status: "ok", annualizedVolatilityPct: expect.any(Number) });
    expect(data.maxDrawdown).toEqual({ status: "ok", maxDrawdownPct: 0 });
    expect(data.riskScore).toEqual({
      status: "ok",
      riskScore: expect.any(Number),
      rating: expect.stringMatching(/^(Low|Moderate|High)$/),
    });
    expect(data.holdingsCount).toBe(2);
    expect(data.valueHistory).toHaveLength(20);
    expect(data.valueHistory[0]).toEqual({ date: "2025-01-01", totalValue: 1000 });
  });

  it("reports insufficient data with required days instead of zero scores", () => {
    const short = snapshots([1000, 1010, 990]);
    const volatility = calculateVolatility(short);
    const drawdown = calculateMaxDrawdown(short);
    const riskScore = calculateRiskScore(volatility, drawdown, analysis.healthScore.score);

    const data = buildDashboardData({ analysis, holdingsCount: 2, volatility, drawdown, riskScore, snapshots: short });

    expect(data.volatility).toEqual({ status: "insufficient-data", daysCollected: 3, daysRequired: 14 });
    expect(data.maxDrawdown).toEqual({ status: "insufficient-data", daysCollected: 3, daysRequired: 14 });
    expect(data.riskScore).toEqual({ status: "insufficient-data", daysCollected: 3, daysRequired: 14 });
  });
});
