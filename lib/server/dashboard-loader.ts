import {
  buildDashboardData,
  buildPortfolioAnalysis,
  calculateMaxDrawdown,
  calculateRiskScore,
  calculateVolatility,
  mapHoldingsToPositions,
  type AssetRow,
  type DashboardData,
  type HoldingRow,
  type ValueSnapshot,
} from "@/lib/analytics";
import type { createClient } from "@/lib/supabase/server";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Builds the dashboard across all of the signed-in user's holdings. RLS limits rows to the
 * user's own portfolios. Returns null when there are no holdings. Snapshots are not recorded
 * or read, so volatility and drawdown report insufficient data.
 */
export async function loadUserDashboard(supabase: ServerSupabase): Promise<DashboardData | null> {
  const { data: holdings, error: holdingsError } = await supabase
    .from("holdings")
    .select("id, asset_id, quantity, current_price_override");
  if (holdingsError) throw new Error(holdingsError.message);
  if (!holdings || holdings.length === 0) return null;

  const assetIds = [...new Set(holdings.map((holding) => holding.asset_id))];
  const { data: assets, error: assetsError } = await supabase
    .from("assets")
    .select("id, asset_class, sector, country")
    .in("id", assetIds);
  if (assetsError) throw new Error(assetsError.message);

  const positions = mapHoldingsToPositions(holdings as HoldingRow[], (assets ?? []) as AssetRow[]);
  if (positions.length === 0) return null;

  const analysis = buildPortfolioAnalysis(positions);
  const snapshots: ValueSnapshot[] = [];
  const volatility = calculateVolatility(snapshots);
  const drawdown = calculateMaxDrawdown(snapshots);
  const riskScore = calculateRiskScore(volatility, drawdown, analysis.healthScore.score);

  return buildDashboardData({
    analysis,
    holdingsCount: positions.length,
    volatility,
    drawdown,
    riskScore,
    snapshots,
  });
}
