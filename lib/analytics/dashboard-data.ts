import type { PortfolioAnalysis, PortfolioHealthRating } from "./composition";
import type { DrawdownResult, RiskScoreResult, ValueSnapshot, VolatilityResult } from "./risk";

export type DashboardInsufficientData = {
  status: "insufficient-data";
  daysCollected: number;
  daysRequired: number;
};

export type DashboardData = {
  totalValue: number;
  holdingsCount: number;
  healthScore: { score: number; rating: PortfolioHealthRating };
  diversificationScore: number;
  concentrationScore: number;
  assetClassAllocation: Array<{ assetClass: string; value: number; weight: number }>;
  sectorExposure: Array<{ label: string; value: number; weight: number }>;
  insights: Array<{ id: string; severity: "info" | "warning"; message: string }>;
  volatility:
    | { status: "ok"; annualizedVolatilityPct: number }
    | DashboardInsufficientData;
  maxDrawdown: { status: "ok"; maxDrawdownPct: number } | DashboardInsufficientData;
  riskScore:
    | { status: "ok"; riskScore: number; rating: "Low" | "Moderate" | "High" }
    | DashboardInsufficientData;
  valueHistory: Array<{ date: string; totalValue: number }>;
};

export type DashboardSourceData = {
  analysis: PortfolioAnalysis;
  holdingsCount: number;
  volatility: VolatilityResult;
  drawdown: DrawdownResult;
  riskScore: RiskScoreResult;
  snapshots: readonly ValueSnapshot[];
};

function mapInsufficient(result: { status: "insufficient-data"; daysCollected: number; daysRequired: number }): DashboardInsufficientData {
  return { status: "insufficient-data", daysCollected: result.daysCollected, daysRequired: result.daysRequired };
}

export function buildDashboardData(source: DashboardSourceData): DashboardData {
  const { analysis, volatility, drawdown, riskScore } = source;

  return {
    totalValue: analysis.totalValue,
    holdingsCount: source.holdingsCount,
    healthScore: { score: analysis.healthScore.score, rating: analysis.healthScore.rating },
    diversificationScore: analysis.diversificationScore,
    concentrationScore: analysis.concentrationScore,
    assetClassAllocation: analysis.assetClassAllocation.map((item) => ({
      assetClass: item.assetClass,
      value: item.value,
      weight: item.weight,
    })),
    sectorExposure: analysis.sectorExposure.map((item) => ({
      label: item.label,
      value: item.value,
      weight: item.weight,
    })),
    insights: analysis.insights.map((insight) => ({
      id: insight.id,
      severity: insight.severity,
      message: insight.message,
    })),
    volatility: volatility.status === "ok"
      ? { status: "ok", annualizedVolatilityPct: volatility.annualizedVolatility }
      : mapInsufficient(volatility),
    maxDrawdown: drawdown.status === "ok"
      ? { status: "ok", maxDrawdownPct: drawdown.maxDrawdown }
      : mapInsufficient(drawdown),
    riskScore: riskScore.status === "ok"
      ? { status: "ok", riskScore: riskScore.score, rating: riskScore.rating }
      : mapInsufficient(riskScore),
    valueHistory: source.snapshots.map((snapshot) => ({
      date: snapshot.recordedAt,
      totalValue: snapshot.totalValue,
    })),
  };
}
