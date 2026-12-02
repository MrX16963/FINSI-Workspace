import Link from "next/link";
import { AnalysisDashboard } from "@/components/analysis/dashboard";
import { loadUserDashboard } from "@/lib/server/dashboard-loader";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const [{ data: portfolios, error }, data] = await Promise.all([
    supabase.from("portfolios").select("id, name").order("created_at"),
    loadUserDashboard(supabase),
  ]);
  if (error) throw new Error(error.message);

  return (
    <div>
      {data ? (
        <AnalysisDashboard data={data} />
      ) : (
        <div className="card border-dashed text-center sm:p-10">
          <h1 className="text-2xl font-bold text-slate-950">Add holdings to see your dashboard</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">Your risk score, allocation, and drawdown appear once a portfolio has holdings.</p>
          <Link className="button mt-5" href="/portfolios">Manage portfolios</Link>
        </div>
      )}
      <div className="mt-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="page-eyebrow">Portfolio workspace</p>
          <h2 className="page-title">Your portfolios</h2>
          <p className="page-description">Record your holdings, review deterministic portfolio analytics, and keep your data organized.</p>
        </div>
        <Link className="button shrink-0" href="/portfolios">Create portfolio</Link>
      </div>
      {!portfolios || portfolios.length === 0 ? (
        <div className="card mt-8 border-dashed text-center sm:p-10">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-xl font-bold text-brand-700">+</div>
          <h2 className="mt-4 text-lg font-bold text-slate-950">Build your first portfolio</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">Start with a portfolio name, then add holdings and saved price overrides when you are ready to analyze it.</p>
          <Link className="button mt-5" href="/portfolios">Create portfolio</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {portfolios.map((portfolio) => (
            <Link className="card group relative overflow-hidden transition hover:-translate-y-0.5 hover:border-brand-600 hover:shadow-md" href={`/portfolios/${portfolio.id}`} key={portfolio.id}>
              <span className="absolute right-0 top-0 h-16 w-16 rounded-bl-full bg-brand-50 transition group-hover:bg-brand-100" />
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Portfolio</p>
              <h2 className="mt-3 pr-8 text-lg font-bold text-slate-950">{portfolio.name}</h2>
              <p className="mt-5 text-sm font-semibold text-brand-700">Manage holdings and analyze <span aria-hidden="true">→</span></p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
