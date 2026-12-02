import type { DashboardData } from "@/lib/analytics/dashboard-data";

const NAV_ITEMS = ["Overview", "Risk Profile", "Assets", "Analytics", "Settings"] as const;

const RATING_LABELS: Record<DashboardData["healthScore"]["rating"], string> = {
  "needs-attention": "Needs attention",
  developing: "Developing",
  solid: "Solid",
  strong: "Strong",
};

const RISK_PILL: Record<"Low" | "Moderate" | "High", string> = {
  Low: "bg-teal/15 text-teal",
  Moderate: "bg-amber/15 text-amber",
  High: "bg-rust/15 text-rust",
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

function formatPercent(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`;
}

function collecting(daysCollected: number, daysRequired: number) {
  return `Collecting data — ${daysCollected}/${daysRequired} days`;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_rgba(15,23,42,0.05)] sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

function CardTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}

function Ring({ value, label, tone = "stroke-brand-600" }: { value: number; label: string; tone?: string }) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex items-center gap-4">
      <svg aria-hidden="true" className="h-24 w-24 shrink-0 -rotate-90" viewBox="0 0 96 96">
        <circle cx="48" cy="48" fill="none" r={radius} className="stroke-slate-100" strokeWidth="8" />
        <circle
          cx="48"
          cy="48"
          fill="none"
          r={radius}
          className={tone}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          strokeLinecap="round"
          strokeWidth="8"
        />
      </svg>
      <div>
        <p className="text-2xl font-semibold tabular-nums text-ink">{value.toFixed(0)}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}

function RiskGauge({ data }: { data: DashboardData["riskScore"] }) {
  if (data.status !== "ok") {
    return (
      <div className="flex flex-col items-center justify-center py-4">
        <svg aria-hidden="true" className="h-28 w-48" viewBox="0 0 200 110">
          <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" className="stroke-slate-200" strokeLinecap="round" strokeWidth="14" />
        </svg>
        <p className="mt-2 text-center text-sm text-slate-500">{collecting(data.daysCollected, data.daysRequired)}</p>
      </div>
    );
  }
  const clamped = Math.max(0, Math.min(100, data.riskScore));
  const arcLength = Math.PI * 80;
  return (
    <div className="flex flex-col items-center py-2">
      <svg aria-hidden="true" className="h-28 w-48" viewBox="0 0 200 110">
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" className="stroke-slate-100" strokeLinecap="round" strokeWidth="14" />
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          className="stroke-coral"
          strokeDasharray={arcLength}
          strokeDashoffset={arcLength * (1 - clamped / 100)}
          strokeLinecap="round"
          strokeWidth="14"
        />
      </svg>
      <p className="-mt-6 text-3xl font-semibold tabular-nums text-ink">{data.riskScore.toFixed(0)}</p>
      <span className={`mt-2 rounded-full px-3 py-1 text-xs font-semibold ${RISK_PILL[data.rating]}`}>{data.rating}</span>
    </div>
  );
}

function MetricTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-xl font-semibold tabular-nums text-ink">{value}</p>
      {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function ValueChart({ history }: { history: DashboardData["valueHistory"] }) {
  if (history.length < 2) {
    return <p className="py-12 text-center text-sm text-slate-500">Collecting data — at least two daily snapshots are needed to chart value over time.</p>;
  }
  const width = 600;
  const height = 180;
  const values = history.map((point) => point.totalValue);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = history.map((point, index) => {
    const x = (index / (history.length - 1)) * width;
    const y = height - ((point.totalValue - min) / span) * (height - 16) - 8;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M ${points.join(" L ")}`;
  return (
    <svg aria-label="Portfolio value over time" className="h-48 w-full" preserveAspectRatio="none" role="img" viewBox={`0 0 ${width} ${height}`}>
      <path d={`${line} L ${width},${height} L 0,${height} Z`} className="fill-coral/10" />
      <path d={line} fill="none" className="stroke-coral" strokeLinejoin="round" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function BarList({ items }: { items: Array<{ label: string; value: number; weight: number }> }) {
  if (items.length === 0) return <p className="text-sm text-slate-500">No priced holdings yet.</p>;
  return (
    <ul className="space-y-4">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-ink">{item.label}</span>
            <span className="tabular-nums text-slate-600">{formatPercent(item.weight * 100)}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-coral" style={{ width: `${Math.min(100, item.weight * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function InsightRow({ insight }: { insight: DashboardData["insights"][number] }) {
  const warning = insight.severity === "warning";
  const tone = warning ? "border-amber/30 bg-amber/10 text-ink" : "border-teal/30 bg-teal/10 text-ink";
  return (
    <div className={`flex gap-3 rounded-xl border p-4 text-sm leading-6 ${tone}`}>
      <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${warning ? "bg-amber" : "bg-teal"}`}>
        {warning ? "!" : "i"}
      </span>
      <p>{insight.message}</p>
    </div>
  );
}

export function AnalysisDashboard({ data }: { data: DashboardData }) {
  const { healthScore, riskScore, volatility, maxDrawdown } = data;

  return (
    <div className="flex min-h-screen flex-col bg-cream md:flex-row">
      <aside className="border-b border-slate-200/80 bg-white md:w-56 md:shrink-0 md:border-b-0 md:border-r md:px-4 md:py-6">
        <div className="flex items-center gap-2 px-4 py-4 md:px-2 md:pt-0">
          <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-lg bg-coral text-sm font-bold text-white">F</span>
          <span className="text-base font-semibold text-ink">FINSI</span>
        </div>
        <nav aria-label="Dashboard sections" className="flex gap-1 overflow-x-auto px-4 pb-3 md:mt-6 md:flex-col md:overflow-visible md:px-0 md:pb-0">
          {NAV_ITEMS.map((item, index) => (
            <span
              aria-current={index === 0 ? "page" : undefined}
              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-medium ${index === 0 ? "bg-coral/10 text-coral" : "text-slate-600"}`}
              key={item}
            >
              {item}
            </span>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-coral">Portfolio analysis</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink sm:text-3xl">Overview</h1>
        </header>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricTile label="Total value" value={formatCurrency(data.totalValue)} sub={`${data.holdingsCount} ${data.holdingsCount === 1 ? "holding" : "holdings"}`} />
          <MetricTile label="Health rating" value={RATING_LABELS[healthScore.rating]} sub={`Score ${healthScore.score.toFixed(0)} / 100`} />
          <MetricTile label="Max drawdown" value={maxDrawdown.status === "ok" ? formatPercent(maxDrawdown.maxDrawdownPct) : collecting(maxDrawdown.daysCollected, maxDrawdown.daysRequired)} />
          <MetricTile label="Volatility (annualized)" value={volatility.status === "ok" ? formatPercent(volatility.annualizedVolatilityPct) : collecting(volatility.daysCollected, volatility.daysRequired)} />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardTitle title="Portfolio value" subtitle="Recorded daily snapshots" />
            <div className="mt-6"><ValueChart history={data.valueHistory} /></div>
          </Card>
          <Card>
            <CardTitle title="Risk score" subtitle="Blended from health, volatility and drawdown" />
            <div className="mt-4">
              <RiskGauge data={riskScore} />
            </div>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
          <Card>
            <CardTitle title="Health components" subtitle="Scores out of 100" />
            <div className="mt-6 flex flex-col gap-6">
              <Ring label="Diversification" value={data.diversificationScore} />
              <Ring label="Concentration" value={data.concentrationScore} tone="stroke-teal" />
            </div>
          </Card>
          <Card>
            <CardTitle title="Asset class allocation" subtitle="Share of total value" />
            <div className="mt-6"><BarList items={data.assetClassAllocation.map((item) => ({ label: item.assetClass, value: item.value, weight: item.weight }))} /></div>
          </Card>
          <Card>
            <CardTitle title="Sector exposure" subtitle="Share of total value" />
            <div className="mt-6"><BarList items={data.sectorExposure} /></div>
          </Card>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Card>
            <CardTitle title="Insights" subtitle="Rule-based observations" />
            <div className="mt-5 space-y-3">
              {data.insights.length === 0 ? (
                <p className="text-sm text-slate-500">No insights for this portfolio.</p>
              ) : (
                data.insights.map((insight) => <InsightRow insight={insight} key={insight.id} />)
              )}
            </div>
          </Card>
          <Card className="overflow-hidden p-0">
            <div className="border-b border-slate-200/80 p-5 sm:p-6">
              <CardTitle title="Asset holdings" subtitle="Value and weight by asset class" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[360px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-medium sm:px-6">Asset class</th>
                    <th className="px-5 py-3 text-right font-medium sm:px-6">Value</th>
                    <th className="px-5 py-3 text-right font-medium sm:px-6">Weight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.assetClassAllocation.map((item) => (
                    <tr className="text-slate-700" key={item.assetClass}>
                      <td className="px-5 py-4 font-medium text-ink sm:px-6">{item.assetClass}</td>
                      <td className="px-5 py-4 text-right tabular-nums sm:px-6">{formatCurrency(item.value)}</td>
                      <td className="px-5 py-4 text-right tabular-nums sm:px-6">{formatPercent(item.weight * 100)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <footer className="mt-8 text-center text-xs text-slate-500">
          Educational statistical analysis — not investment advice.
        </footer>
      </main>
    </div>
  );
}
