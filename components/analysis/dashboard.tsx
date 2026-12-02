import type {
  DrawdownResult,
  PortfolioAnalysis,
  RiskScoreResult,
  VolatilityResult,
} from "@/lib/analytics";
import { AllocationChart, ExposureChart } from "@/components/analysis/charts";

type HoldingRow = {
  id: string;
  symbol: string;
  name: string;
  quantity: number;
  price: number | null;
  value: number;
  weight: number;
};

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
}

function scoreLabel(score: number, labels: { low: string; medium: string; high: string }) {
  if (score < 40) return labels.low;
  if (score < 75) return labels.medium;
  return labels.high;
}

function MetricCard({
  description,
  label,
  value,
}: {
  description: string;
  label: string;
  value: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.05)]">
      <p className="text-sm font-semibold text-slate-600">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{value}</p>
      <p className="mt-2 text-sm leading-5 text-slate-500">{description}</p>
    </article>
  );
}

export function AnalysisDashboard({
  analysis,
  risk,
  holdings,
  portfolioName,
  unpricedHoldingCount,
}: {
  analysis: PortfolioAnalysis;
  risk: {
    volatility: VolatilityResult;
    drawdown: DrawdownResult;
    riskScore: RiskScoreResult;
  };
  holdings: HoldingRow[];
  portfolioName: string;
  unpricedHoldingCount: number;
}) {
  const allocation = holdings.map((holding) => ({
    label: holding.symbol,
    value: holding.value,
    weight: holding.weight,
  }));
  const health = analysis.healthScore;
  const collectingText = (daysCollected: number) =>
    `Collecting data — ${daysCollected}/14 days`;
  const insufficientDays = risk.riskScore.status === "insufficient-data"
    ? risk.riskScore.daysCollected
    : risk.volatility.status === "insufficient-data"
      ? risk.volatility.daysCollected
      : risk.drawdown.status === "insufficient-data"
        ? risk.drawdown.daysCollected
        : 14;
  const volatilityValue = risk.volatility.status === "ok"
    ? `${risk.volatility.annualizedVolatility.toFixed(1)}%`
    : collectingText(risk.volatility.daysCollected);
  const drawdownValue = risk.drawdown.status === "ok"
    ? `${risk.drawdown.maxDrawdown.toFixed(1)}%`
    : collectingText(risk.drawdown.daysCollected);
  const riskScoreValue = risk.riskScore.status === "ok"
    ? `${risk.riskScore.score} / 100`
    : collectingText(insufficientDays);

  return (
    <div className="space-y-8">
      <section>
        <p className="page-eyebrow">Portfolio analysis</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{portfolioName}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">A deterministic view of allocation, exposure, and portfolio composition.</p>
          </div>
          <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">Deterministic analysis</span>
        </div>
      </section>

      <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <span><strong className="font-semibold text-slate-800">Data source:</strong> saved holdings and your recorded price overrides.</span>
        <span className="text-xs font-medium text-slate-500">No live market feed · No AI-generated output</span>
      </div>

      {unpricedHoldingCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          {unpricedHoldingCount} {unpricedHoldingCount === 1 ? "holding does" : "holdings do"} not have a price override. Those holdings remain visible but contribute zero value and weight until priced.
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          description="Based on the price overrides recorded for your holdings."
          label="Portfolio value"
          value={formatAmount(analysis.totalValue)}
        />
        <MetricCard
          description={`Health rating: ${health.rating.replace("-", " ")}.`}
          label="Portfolio health"
          value={`${health.score.toFixed(0)} / 100`}
        />
        <MetricCard
          description={scoreLabel(analysis.diversificationScore, {
            low: "Unevenly distributed across holdings.",
            medium: "Some distribution across holdings.",
            high: "Evenly distributed across holdings.",
          })}
          label="Diversification"
          value={`${analysis.diversificationScore.toFixed(0)} / 100`}
        />
        <MetricCard
          description={scoreLabel(100 - analysis.concentrationScore, {
            low: "A few holdings dominate value.",
            medium: "Some holding concentration remains.",
            high: "No single holding dominates value.",
          })}
          label="Concentration"
          value={`${analysis.concentrationScore.toFixed(0)} / 100`}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          description={risk.riskScore.status === "ok"
            ? `Rating: ${risk.riskScore.rating}.`
            : "Risk metrics are computed after enough daily snapshots."}
          label="Risk Score"
          value={riskScoreValue}
        />
        <MetricCard
          description="Annualized population volatility of daily returns."
          label="Volatility"
          value={volatilityValue}
        />
        <MetricCard
          description="Largest peak-to-trough decline in recorded portfolio value."
          label="Max Drawdown"
          value={drawdownValue}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="card">
          <h2 className="section-title">Portfolio allocation</h2>
          <p className="mt-1 text-sm text-slate-500">Value-weighted distribution of priced holdings.</p>
          <div className="mt-6"><AllocationChart items={allocation} title="Allocation" /></div>
        </article>
        <article className="card">
          <h2 className="section-title">Health score breakdown</h2>
          <p className="mt-1 text-sm text-slate-500">Four equally weighted components determine your score.</p>
          <dl className="mt-6 space-y-5">
            {[
              ["Diversification", health.diversificationComponent],
              ["Concentration", health.concentrationComponent],
              ["Sector spread", health.sectorExposureComponent],
              ["Country spread", health.countryExposureComponent],
            ].map(([label, score]) => (
              <div key={label as string}>
                <div className="flex items-center justify-between text-sm">
                  <dt className="font-medium text-slate-700">{label}</dt>
                  <dd className="tabular-nums text-slate-600">{(score as number).toFixed(0)} / 100</dd>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand-600" style={{ width: `${score}%` }} />
                </div>
              </div>
            ))}
          </dl>
        </article>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <article className="card">
          <h2 className="section-title">Sector exposure</h2>
          <p className="mt-1 text-sm text-slate-500">Value allocation by asset sector.</p>
          <div className="mt-6"><ExposureChart items={analysis.sectorExposure} title="Sector exposure" /></div>
        </article>
        <article className="card">
          <h2 className="section-title">Country exposure</h2>
          <p className="mt-1 text-sm text-slate-500">Value allocation by asset country.</p>
          <div className="mt-6"><ExposureChart items={analysis.countryExposure} title="Country exposure" /></div>
        </article>
      </section>

      <section className="card">
        <h2 className="section-title">Insights</h2>
        <p className="mt-1 text-sm text-slate-500">Rule-based observations from the deterministic analysis engine.</p>
        <div className="mt-5 space-y-3">
          {analysis.insights.length === 0 && (
            <div className="flex gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">✓</span>
              <p><span className="font-semibold">Positive:</span> No current rule-based concentration flags were found.</p>
            </div>
          )}
          {analysis.insights.map((insight) => {
            const positive = insight.id === "balanced-distribution";
            const tone = positive
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : insight.severity === "warning"
                ? "border-amber-200 bg-amber-50 text-amber-900"
                : "border-blue-200 bg-blue-50 text-blue-900";
            const icon = positive ? "✓" : insight.severity === "warning" ? "!" : "i";
            const label = positive ? "Positive" : insight.severity === "warning" ? "Warning" : "Info";
            return (
              <div className={`flex gap-3 rounded-lg border p-4 text-sm ${tone}`} key={insight.id}>
                <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">{icon}</span>
                <p><span className="font-semibold">{label}:</span> {insight.message}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card overflow-hidden p-0">
        <div className="border-b border-slate-200 p-6">
          <h2 className="section-title">Holdings</h2>
          <p className="mt-1 text-sm text-slate-500">Values are calculated solely from the saved price overrides.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[760px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-3 font-medium">Symbol</th>
                <th className="px-6 py-3 font-medium">Asset name</th>
                <th className="px-6 py-3 text-right font-medium">Quantity</th>
                <th className="px-6 py-3 text-right font-medium">Price</th>
                <th className="px-6 py-3 text-right font-medium">Value</th>
                <th className="px-6 py-3 text-right font-medium">Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {holdings.map((holding) => (
                <tr className="text-slate-700" key={holding.id}>
                  <td className="px-6 py-4 font-semibold text-slate-950">{holding.symbol}</td>
                  <td className="px-6 py-4">{holding.name}</td>
                  <td className="px-6 py-4 text-right tabular-nums">{formatAmount(holding.quantity)}</td>
                  <td className="px-6 py-4 text-right tabular-nums">{holding.price === null ? "Not set" : formatAmount(holding.price)}</td>
                  <td className="px-6 py-4 text-right tabular-nums">{formatAmount(holding.value)}</td>
                  <td className="px-6 py-4 text-right tabular-nums">{(holding.weight * 100).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
