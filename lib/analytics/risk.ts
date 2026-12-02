export type ValueSnapshot = {
  recordedAt: string;
  totalValue: number;
};

export type InsufficientRiskResult = {
  status: "insufficient-data";
  daysCollected: number;
  daysRequired: number;
};

export type VolatilityResult =
  | InsufficientRiskResult
  | {
      status: "ok";
      annualizedVolatility: number;
    };

export type DrawdownResult =
  | InsufficientRiskResult
  | {
      status: "ok";
      maxDrawdown: number;
    };

export type RiskScoreResult =
  | InsufficientRiskResult
  | {
      status: "ok";
      score: number;
      rating: "Low" | "Moderate" | "High";
    };

export const MIN_SNAPSHOTS_FOR_RISK_METRICS = 14;
export const TRADING_DAYS_PER_YEAR = 252;
// These are placeholder calibration constants for the MVP phase, chosen to produce a reasonable 0-100 spread with limited historical data. They must be revisited once real market benchmark data is available.
export const RISK_VOLATILITY_CEILING_PCT = 30;
export const RISK_DRAWDOWN_CEILING_PCT = 50;

export function calculateDailyReturns(snapshots: readonly ValueSnapshot[]): number[] {
  const returns: number[] = [];
  for (let index = 1; index < snapshots.length; index += 1) {
    const previous = snapshots[index - 1].totalValue;
    if (previous === 0) continue;
    const current = snapshots[index].totalValue;
    returns.push((current - previous) / previous);
  }
  return returns;
}

function populationStandardDeviation(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function calculateVolatility(snapshots: readonly ValueSnapshot[]): VolatilityResult {
  if (snapshots.length < MIN_SNAPSHOTS_FOR_RISK_METRICS) {
    return {
      status: "insufficient-data",
      daysCollected: snapshots.length,
      daysRequired: MIN_SNAPSHOTS_FOR_RISK_METRICS,
    };
  }

  const dailyReturns = calculateDailyReturns(snapshots);
  const annualizedVolatility =
    populationStandardDeviation(dailyReturns) * Math.sqrt(TRADING_DAYS_PER_YEAR) * 100;
  return { status: "ok", annualizedVolatility };
}

export function calculateMaxDrawdown(snapshots: readonly ValueSnapshot[]): DrawdownResult {
  if (snapshots.length < MIN_SNAPSHOTS_FOR_RISK_METRICS) {
    return {
      status: "insufficient-data",
      daysCollected: snapshots.length,
      daysRequired: MIN_SNAPSHOTS_FOR_RISK_METRICS,
    };
  }

  let runningPeak = snapshots[0].totalValue;
  let maxDrawdown = 0;

  for (const snapshot of snapshots) {
    if (snapshot.totalValue > runningPeak) {
      runningPeak = snapshot.totalValue;
    }
    if (runningPeak !== 0) {
      const drawdown = ((runningPeak - snapshot.totalValue) / runningPeak) * 100;
      maxDrawdown = Math.max(maxDrawdown, drawdown);
    }
  }

  return { status: "ok", maxDrawdown };
}

export function calculateRiskScore(
  volatilityResult: VolatilityResult,
  maxDrawdownResult: DrawdownResult,
  healthScore: number,
): RiskScoreResult {
  if (volatilityResult.status === "insufficient-data") return volatilityResult;
  if (maxDrawdownResult.status === "insufficient-data") return maxDrawdownResult;

  const volatilityRisk = Math.min(
    100,
    volatilityResult.annualizedVolatility / RISK_VOLATILITY_CEILING_PCT * 100,
  );
  const drawdownRisk = Math.min(
    100,
    maxDrawdownResult.maxDrawdown / RISK_DRAWDOWN_CEILING_PCT * 100,
  );
  const healthRisk = 100 - healthScore;
  const score = Math.round(
    0.4 * volatilityRisk
    + 0.3 * drawdownRisk
    + 0.3 * healthRisk,
  );
  const rating = score < 33 ? "Low" : score < 66 ? "Moderate" : "High";

  return { status: "ok", score, rating };
}
