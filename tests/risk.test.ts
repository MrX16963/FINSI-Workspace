import { describe, expect, it } from "vitest";
import {
  calculateDailyReturns,
  calculateMaxDrawdown,
  calculateRiskScore,
  calculateVolatility,
  MIN_SNAPSHOTS_FOR_RISK_METRICS,
  TRADING_DAYS_PER_YEAR,
  RISK_DRAWDOWN_CEILING_PCT,
  RISK_VOLATILITY_CEILING_PCT,
  type ValueSnapshot,
} from "../lib/analytics/risk";

function snapshots(values: readonly number[]): ValueSnapshot[] {
  return values.map((totalValue, index) => ({
    recordedAt: `2026-01-${String(index + 1).padStart(2, "0")}`,
    totalValue,
  }));
}

describe("deterministic portfolio risk", () => {
  it("exports the MVP calibration constants", () => {
    expect(MIN_SNAPSHOTS_FOR_RISK_METRICS).toBe(14);
    expect(TRADING_DAYS_PER_YEAR).toBe(252);
    expect(RISK_VOLATILITY_CEILING_PCT).toBe(30);
    expect(RISK_DRAWDOWN_CEILING_PCT).toBe(50);
  });

  it("calculates daily returns and skips zero previous values", () => {
    expect(calculateDailyReturns(snapshots([100, 110, 0, 50]))).toEqual([0.1, -1]);
  });

  it("reports insufficient volatility and drawdown with 13 snapshots", () => {
    const thirteen = snapshots(Array.from({ length: 13 }, () => 100));
    expect(calculateVolatility(thirteen)).toEqual({
      status: "insufficient-data",
      daysCollected: 13,
      daysRequired: 14,
    });
    expect(calculateMaxDrawdown(thirteen).status).toBe("insufficient-data");
  });

  it("accepts 14 snapshots for risk calculations", () => {
    const fourteen = snapshots(Array.from({ length: 14 }, () => 100));
    expect(calculateVolatility(fourteen)).toEqual({
      status: "ok",
      annualizedVolatility: 0,
    });
    expect(calculateMaxDrawdown(fourteen)).toEqual({
      status: "ok",
      maxDrawdown: 0,
    });
  });

  it("returns zero volatility for a flat series", () => {
    expect(calculateVolatility(snapshots(Array.from({ length: 14 }, () => 125)))).toEqual({
      status: "ok",
      annualizedVolatility: 0,
    });
  });

  it("calculates a clear drawdown and recovery without losing the recovered value", () => {
    const series = snapshots([100, 100, 80, 80, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100]);
    // Running peak is 100; the trough 80 produces (100 - 80) / 100 * 100 = 20%.
    expect(calculateMaxDrawdown(series)).toEqual({
      status: "ok",
      maxDrawdown: 20,
    });
  });

  it("guards zero running peaks", () => {
    expect(calculateMaxDrawdown(snapshots(Array.from({ length: 14 }, () => 0)))).toEqual({
      status: "ok",
      maxDrawdown: 0,
    });
  });

  it("hand-calculates a happy-path risk score", () => {
    const volatility = { status: "ok" as const, annualizedVolatility: 15 };
    const drawdown = { status: "ok" as const, maxDrawdown: 25 };
    // 15/30*100=50 volatility risk; 25/50*100=50 drawdown risk; health risk=40 for health 60.
    expect(calculateRiskScore(volatility, drawdown, 60)).toEqual({
      status: "ok",
      score: 47,
      rating: "Moderate",
    });
  });

  it("uses Low and High rating thresholds", () => {
    expect(calculateRiskScore(
      { status: "ok", annualizedVolatility: 0 },
      { status: "ok", maxDrawdown: 0 },
      100,
    )).toMatchObject({ rating: "Low" });

    expect(calculateRiskScore(
      { status: "ok", annualizedVolatility: 30 },
      { status: "ok", maxDrawdown: 50 },
      0,
    )).toMatchObject({ rating: "High" });
  });

  it("returns insufficient risk score when any metric is insufficient", () => {
    expect(calculateRiskScore(
      { status: "insufficient-data", daysCollected: 13, daysRequired: 14 },
      { status: "ok", maxDrawdown: 0 },
      100,
    ).status).toBe("insufficient-data");
  });
});
