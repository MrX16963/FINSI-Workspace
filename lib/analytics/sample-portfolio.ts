import { buildPortfolioAnalysis, type PortfolioPosition } from "./composition";
import { calculateMaxDrawdown, calculateRiskScore, calculateVolatility, type ValueSnapshot } from "./risk";

/** Fixed illustrative holdings for the public landing hero. Not user data. */
export const SAMPLE_POSITIONS: readonly PortfolioPosition[] = [
  { holdingId: "sample-equity-1", quantity: 120, unitPrice: 180, assetClass: "equities", sector: "Technology", country: "US" },
  { holdingId: "sample-equity-2", quantity: 90, unitPrice: 95, assetClass: "equities", sector: "Healthcare", country: "US" },
  { holdingId: "sample-bond-1", quantity: 150, unitPrice: 100, assetClass: "fixed_income", sector: "Government", country: "US" },
  { holdingId: "sample-cash-1", quantity: 1, unitPrice: 4000, assetClass: "cash", sector: null, country: "US" },
];

/** Fixed daily total values used to derive sample volatility and drawdown. */
const SAMPLE_VALUES: readonly number[] = [
  20000, 20150, 20080, 20300, 20220, 20410, 20340, 20180, 19950, 19720,
  19600, 19810, 19690, 19500, 19280, 19120, 19330, 19460, 19290, 19510,
  19700, 19640, 19820, 20010, 19980, 20160, 20090, 20280, 20240, 20390,
];

export type SampleFigures = {
  riskScore: number;
  riskRating: "Low" | "Moderate" | "High";
  maxDrawdownPct: number;
};

function sampleSnapshots(): ValueSnapshot[] {
  return SAMPLE_VALUES.map((totalValue, index) => ({
    recordedAt: `2025-01-${String(index + 1).padStart(2, "0")}`,
    totalValue,
  }));
}

/** Runs the same engine pipeline as the analysis page over fixed sample input. */
export function buildSampleFigures(): SampleFigures {
  const analysis = buildPortfolioAnalysis([...SAMPLE_POSITIONS]);
  const snapshots = sampleSnapshots();
  const volatility = calculateVolatility(snapshots);
  const drawdown = calculateMaxDrawdown(snapshots);
  const risk = calculateRiskScore(volatility, drawdown, analysis.healthScore.score);

  if (risk.status !== "ok" || drawdown.status !== "ok") {
    throw new Error("Sample portfolio must produce a complete risk assessment");
  }

  return {
    riskScore: risk.score,
    riskRating: risk.rating,
    maxDrawdownPct: drawdown.maxDrawdown,
  };
}
