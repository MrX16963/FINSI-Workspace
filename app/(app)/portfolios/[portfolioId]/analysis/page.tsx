import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalysisDashboard } from "@/components/analysis/dashboard";
import {
  buildPortfolioAnalysis,
  calculateMaxDrawdown,
  calculateRiskScore,
  calculateVolatility,
  type PortfolioPosition,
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
    .select("id, symbol, name, asset_class, sector, country")
    .in("id", assetIds);
  if (assetsError) throw new Error(assetsError.message);
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));

  const positions: PortfolioPosition[] = [];
  const holdingRows = [];
  let unpricedHoldingCount = 0;

  for (const holding of holdings) {
    const asset = assetsById.get(holding.asset_id);
    if (!asset) continue;
    const price = holding.current_price_override === null ? null : Number(holding.current_price_override);
    if (price === null) unpricedHoldingCount += 1;
    const quantity = Number(holding.quantity);
    const unitPrice = price ?? 0;
    positions.push({
      holdingId: holding.id,
      quantity,
      unitPrice,
      assetClass: asset.asset_class as PortfolioPosition["assetClass"],
      sector: asset.sector,
      country: asset.country,
    });
    holdingRows.push({
      id: holding.id,
      symbol: asset.symbol,
      name: asset.name,
      quantity,
      price,
      value: quantity * unitPrice,
    });
  }

  const analysis = buildPortfolioAnalysis(positions);
  await recordDailySnapshot(
    supabase,
    portfolioId,
    analysis.totalValue,
    analysis.healthScore.score,
    analysis.diversificationScore,
    analysis.concentrationScore,
  );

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
  const weightsByHoldingId = new Map(analysis.holdingWeights.map((holding) => [holding.holdingId, holding.weight]));
  const dashboardHoldings = holdingRows
    .map((holding) => ({ ...holding, weight: weightsByHoldingId.get(holding.id) ?? 0 }))
    .sort((left, right) => right.value - left.value || left.symbol.localeCompare(right.symbol));

  return (
    <div>
      <Link className="text-sm font-medium text-brand-700 hover:underline" href={`/portfolios/${portfolioId}`}>← Back to portfolio</Link>
      <div className="mt-4">
        <AnalysisDashboard
          analysis={analysis}
          risk={{
            volatility,
            drawdown,
            riskScore,
          }}
          holdings={dashboardHoldings}
          portfolioName={portfolio.name}
          unpricedHoldingCount={unpricedHoldingCount}
        />
      </div>
    </div>
  );
}
