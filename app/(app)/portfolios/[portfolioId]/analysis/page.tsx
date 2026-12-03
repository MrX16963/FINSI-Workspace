import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalysisDashboard } from "@/components/analysis/dashboard";
import {
  buildDashboardData,
  buildPortfolioAnalysis,
  calculateMaxDrawdown,
  calculateRiskScore,
  calculateVolatility,
  mapHoldingsToPositions,
  type ValueSnapshot,
} from "@/lib/analytics";
import { recordDailySnapshot } from "@/lib/analytics/snapshots";
import { createClient } from "@/lib/supabase/server";

export default async function PortfolioAnalysisPage({ params }: { params: Promise<{ portfolioId: string }> }) {
  const { portfolioId } = await params;
  const supabase = await createClient();
  const { data: portfolio, error: portfolioError } = await supabase
    .from("portfolios")
    .select("id, name")
    .eq("id", portfolioId)
    .maybeSingle();
  if (portfolioError) throw new Error(portfolioError.message);
  if (!portfolio) notFound();

  const { data: holdings, error: holdingsError } = await supabase
    .from("holdings")
    .select("id, asset_id, quantity, current_price_override")
    .eq("portfolio_id", portfolioId)
    .order("updated_at", { ascending: false });
  if (holdingsError) throw new Error(holdingsError.message);

  if (holdings.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link className="text-sm font-medium text-brand-700 hover:underline" href={`/portfolios/${portfolioId}`}>← Back to portfolio</Link>
        <div className="card mt-6 text-center">
          <h1 className="text-2xl font-bold">Add holdings before analyzing</h1>
          <p className="mx-auto mt-3 max-w-md text-slate-600">This portfolio does not contain any holdings yet. Add assets and quantities to generate a deterministic analysis.</p>
          <Link className="button mt-6" href={`/portfolios/${portfolioId}`}>Manage holdings</Link>
        </div>
      </div>
    );
  }

  const assetIds = holdings.map((holding) => holding.asset_id);
  const { data: assets, error: assetsError } = await supabase
    .from("assets")
    .select("id, symbol, name, asset_type, asset_class, sector, country")
    .in("id", assetIds);
  if (assetsError) throw new Error(assetsError.message);

  const positions = mapHoldingsToPositions(holdings, assets);
  const skippedCount = holdings.length - positions.length;

  if (positions.length === 0 && holdings.length > 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link className="text-sm font-medium text-brand-700 hover:underline" href={`/portfolios/${portfolioId}`}>← Back to portfolio</Link>
        <div className="card mt-6 text-center">
          <h1 className="text-2xl font-bold">No prices recorded yet</h1>
          <p className="mx-auto mt-3 max-w-md text-slate-600">
            Add a price override to at least one holding to generate portfolio analysis.
          </p>
          <Link className="button mt-6" href={`/portfolios/${portfolioId}`}>Manage holdings</Link>
        </div>
      </div>
    );
  }

  const analysis = buildPortfolioAnalysis(positions);
  try {
    await recordDailySnapshot(
      supabase,
      portfolioId,
      analysis.totalValue,
      analysis.healthScore.score,
      analysis.diversificationScore,
      analysis.concentrationScore,
    );
  } catch (error) {
    console.error("Failed to record daily snapshot:", error);
  }

  const { data: snapshotRows, error: snapshotError } = await supabase
    .from("portfolio_value_snapshots")
    .select("recorded_at, total_value")
    .eq("portfolio_id", portfolioId)
    .order("recorded_at", { ascending: true });
  if (snapshotError) throw new Error(snapshotError.message);

  const snapshots: ValueSnapshot[] = (snapshotRows ?? []).map((snapshot) => ({
    recordedAt: snapshot.recorded_at,
    totalValue: Number(snapshot.total_value),
  }));
  const volatility = calculateVolatility(snapshots);
  const drawdown = calculateMaxDrawdown(snapshots);
  const riskScore = calculateRiskScore(volatility, drawdown, analysis.healthScore.score);
  const data = buildDashboardData({
    analysis,
    holdingsCount: positions.length,
    volatility,
    drawdown,
    riskScore,
    snapshots,
  });

  return (
    <div>
      {skippedCount > 0 && (
        <div className="mx-4 mb-4 rounded-xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900 md:mx-0" role="alert">
          <p>{skippedCount} holding(s) have no price recorded and are excluded from this analysis.</p>
        </div>
      )}
      <Link className="m-4 inline-block text-sm font-medium text-brand-700 hover:underline md:m-0" href={`/portfolios/${portfolioId}`}>← Back to portfolio</Link>
      <AnalysisDashboard data={data} />
    </div>
  );
}
