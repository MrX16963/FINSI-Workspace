export type PortfolioPosition = {
  holdingId: string;
  quantity: number;
  unitPrice: number;
  assetClass: "equities" | "fixed_income" | "cash" | "crypto" | "alternative" | "real_estate";
  sector?: string | null;
  country?: string | null;
};

export type HoldingWeight = {
  holdingId: string;
  value: number;
  weight: number;
};

export type AssetClassAllocation = {
  assetClass: PortfolioPosition["assetClass"];
  value: number;
  weight: number;
};

export type Exposure = {
  label: string;
  value: number;
  weight: number;
};

export type PortfolioHealthRating =
  | "needs-attention"
  | "developing"
  | "solid"
  | "strong";

export type PortfolioHealthScore = {
  score: number;
  rating: PortfolioHealthRating;
  diversificationComponent: number;
  concentrationComponent: number;
  sectorExposureComponent: number;
  countryExposureComponent: number;
};

export type Insight = {
  id:
    | "no-valued-holdings"
    | "high-holding-concentration"
    | "moderate-holding-concentration"
    | "high-sector-concentration"
    | "high-country-concentration"
    | "low-diversification"
    | "balanced-distribution";
  severity: "info" | "warning";
  message: string;
};

export type PortfolioAnalysis = {
  totalValue: number;
  holdingWeights: HoldingWeight[];
  assetClassAllocation: AssetClassAllocation[];
  sectorExposure: Exposure[];
  countryExposure: Exposure[];
  diversificationScore: number;
  concentrationScore: number;
  healthScore: PortfolioHealthScore;
  insights: Insight[];
};

type BasicPosition = {
  holdingId: string;
  quantity: number;
  unitPrice: number;
  assetClass?: PortfolioPosition["assetClass"];
  sector?: string | null;
  country?: string | null;
};

const UNCATEGORIZED = "Uncategorized";

function assertValidPositions(positions: readonly BasicPosition[]) {
  for (const position of positions) {
    if (!position.holdingId) throw new Error("Every position requires a holding ID.");
    if (!Number.isFinite(position.quantity) || position.quantity <= 0) {
      throw new Error(`Holding ${position.holdingId} must have a positive finite quantity.`);
    }
    if (!Number.isFinite(position.unitPrice) || position.unitPrice < 0) {
      throw new Error(`Holding ${position.holdingId} must have a non-negative finite unit price.`);
    }
  }
}

function normalizedLabel(value: string | null | undefined) {
  return value?.trim() || UNCATEGORIZED;
}

function clampScore(score: number) {
  return Math.min(100, Math.max(0, score));
}

export function calculateTotalPortfolioValue(positions: readonly BasicPosition[]): number {
  assertValidPositions(positions);
  return positions.reduce((total, position) => total + position.quantity * position.unitPrice, 0);
}

export function calculateHoldingWeights(positions: readonly BasicPosition[]): HoldingWeight[] {
  const totalValue = calculateTotalPortfolioValue(positions);
  return positions.map((position) => {
    const value = position.quantity * position.unitPrice;
    return {
      holdingId: position.holdingId,
      value,
      weight: totalValue === 0 ? 0 : value / totalValue,
    };
  });
}

export function calculateAssetClassAllocation(
  positions: readonly PortfolioPosition[],
): AssetClassAllocation[] {
  const totalValue = calculateTotalPortfolioValue(positions);
  const grouped = new Map<PortfolioPosition["assetClass"], number>();

  for (const position of positions) {
    const value = position.quantity * position.unitPrice;
    grouped.set(position.assetClass, (grouped.get(position.assetClass) ?? 0) + value);
  }

  return Array.from(grouped, ([assetClass, value]) => ({
    assetClass,
    value,
    weight: totalValue === 0 ? 0 : value / totalValue,
  })).sort((left, right) => right.value - left.value);
}

function calculateExposure(
  positions: readonly BasicPosition[],
  selector: (position: BasicPosition) => string | null | undefined,
): Exposure[] {
  const totalValue = calculateTotalPortfolioValue(positions);
  const grouped = new Map<string, number>();

  for (const position of positions) {
    const label = normalizedLabel(selector(position));
    const value = position.quantity * position.unitPrice;
    grouped.set(label, (grouped.get(label) ?? 0) + value);
  }

  return Array.from(grouped, ([label, value]) => ({
    label,
    value,
    weight: totalValue === 0 ? 0 : value / totalValue,
  })).sort((left, right) => right.value - left.value || left.label.localeCompare(right.label));
}

export function calculateSectorExposure(positions: readonly BasicPosition[]): Exposure[] {
  return calculateExposure(positions, (position) => position.sector);
}

export function calculateCountryExposure(positions: readonly BasicPosition[]): Exposure[] {
  return calculateExposure(positions, (position) => position.country);
}

export function calculateConcentrationScore(positions: readonly BasicPosition[]): number {
  return calculateHoldingWeights(positions).reduce((score, holding) => score + holding.weight ** 2, 0) * 100;
}

export function calculateDiversificationScore(positions: readonly BasicPosition[]): number {
  const weights = calculateHoldingWeights(positions).filter((holding) => holding.weight > 0);
  const valuedHoldings = weights.length;
  if (valuedHoldings < 2) return 0;

  const effectiveHoldingCount = 1 / weights.reduce((sum, holding) => sum + holding.weight ** 2, 0);
  return 100 * (effectiveHoldingCount - 1) / (valuedHoldings - 1);
}

export function getPortfolioHealthRating(score: number): PortfolioHealthRating {
  if (score < 40) return "needs-attention";
  if (score < 60) return "developing";
  if (score < 80) return "solid";
  return "strong";
}

export function calculatePortfolioHealthScore(
  positions: readonly BasicPosition[],
): PortfolioHealthScore {
  const totalValue = calculateTotalPortfolioValue(positions);
  if (totalValue === 0) {
    return {
      score: 0,
      rating: "needs-attention",
      diversificationComponent: 0,
      concentrationComponent: 0,
      sectorExposureComponent: 0,
      countryExposureComponent: 0,
    };
  }

  const diversificationScore = calculateDiversificationScore(positions);
  const concentrationScore = calculateConcentrationScore(positions);
  const sectorExposure = calculateSectorExposure(positions);
  const countryExposure = calculateCountryExposure(positions);
  const diversificationComponent = clampScore(diversificationScore);
  const concentrationComponent = clampScore(100 - concentrationScore);
  const sectorExposureComponent = clampScore(100 * (1 - (sectorExposure[0]?.weight ?? 1)));
  const countryExposureComponent = clampScore(100 * (1 - (countryExposure[0]?.weight ?? 1)));
  const score = (
    diversificationComponent
    + concentrationComponent
    + sectorExposureComponent
    + countryExposureComponent
  ) / 4;

  return {
    score,
    rating: getPortfolioHealthRating(score),
    diversificationComponent,
    concentrationComponent,
    sectorExposureComponent,
    countryExposureComponent,
  };
}

export function generateRuleBasedInsights(
  analysis: Pick<
    PortfolioAnalysis,
    "totalValue" | "holdingWeights" | "sectorExposure" | "countryExposure" | "diversificationScore"
  >,
): Insight[] {
  if (analysis.totalValue === 0) {
    return [{
      id: "no-valued-holdings",
      severity: "info",
      message: "Add a positive unit price to at least one holding to generate exposure insights.",
    }];
  }

  const insights: Insight[] = [];
  const topHolding = [...analysis.holdingWeights].sort((left, right) => right.weight - left.weight)[0];
  const topSector = analysis.sectorExposure[0];
  const topCountry = analysis.countryExposure[0];
  const valuedHoldingCount = analysis.holdingWeights.filter((holding) => holding.weight > 0).length;

  if (topHolding && topHolding.weight >= 0.5) {
    insights.push({
      id: "high-holding-concentration",
      severity: "warning",
      message: `One holding represents ${(topHolding.weight * 100).toFixed(1)}% of portfolio value.`,
    });
  } else if (topHolding && topHolding.weight >= 0.3) {
    insights.push({
      id: "moderate-holding-concentration",
      severity: "info",
      message: `The largest holding represents ${(topHolding.weight * 100).toFixed(1)}% of portfolio value.`,
    });
  }

  if (topSector && topSector.weight >= 0.6) {
    insights.push({
      id: "high-sector-concentration",
      severity: "warning",
      message: `${topSector.label} represents ${(topSector.weight * 100).toFixed(1)}% of portfolio value.`,
    });
  }

  if (topCountry && topCountry.weight >= 0.6) {
    insights.push({
      id: "high-country-concentration",
      severity: "warning",
      message: `${topCountry.label} represents ${(topCountry.weight * 100).toFixed(1)}% of portfolio value.`,
    });
  }

  if (valuedHoldingCount > 1 && analysis.diversificationScore < 40) {
    insights.push({
      id: "low-diversification",
      severity: "warning",
      message: "Value is unevenly distributed across the recorded holdings.",
    });
  } else if (valuedHoldingCount >= 5 && analysis.diversificationScore >= 75) {
    insights.push({
      id: "balanced-distribution",
      severity: "info",
      message: "Value is broadly distributed across the recorded holdings.",
    });
  }

  return insights;
}

export function buildPortfolioAnalysis(
  positions: readonly PortfolioPosition[],
): PortfolioAnalysis {
  const totalValue = calculateTotalPortfolioValue(positions);
  const holdingWeights = calculateHoldingWeights(positions);
  const assetClassAllocation = calculateAssetClassAllocation(positions);
  const sectorExposure = calculateSectorExposure(positions);
  const countryExposure = calculateCountryExposure(positions);
  const diversificationScore = calculateDiversificationScore(positions);
  const concentrationScore = calculateConcentrationScore(positions);
  const healthScore = calculatePortfolioHealthScore(positions);
  const insights = generateRuleBasedInsights({
    totalValue,
    holdingWeights,
    sectorExposure,
    countryExposure,
    diversificationScore,
  });

  return {
    totalValue,
    holdingWeights,
    assetClassAllocation,
    sectorExposure,
    countryExposure,
    diversificationScore,
    concentrationScore,
    healthScore,
    insights,
  };
}
