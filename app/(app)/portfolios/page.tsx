import Link from "next/link";
import { PortfolioActions } from "@/components/portfolio-form";
import { PortfolioCreationForm } from "@/components/portfolio-creation-form";
import { createClient } from "@/lib/supabase/server";

export default async function PortfoliosPage() {
  const supabase = await createClient();
  const { data: portfolios, error } = await supabase
    .from("portfolios")
    .select("id, name, updated_at")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);

  return (
    <div>
      <p className="page-eyebrow">Portfolio organization</p>
      <h1 className="page-title">Portfolios</h1>
      <p className="page-description">Separate goals, accounts, or strategies into clear, reviewable portfolios.</p>
      <PortfolioCreationForm />
      <section className="mt-10">
        <div className="flex items-center justify-between gap-4">
          <h2 className="section-title">Saved portfolios</h2>
          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">{portfolios.length} total</span>
        </div>
        <div className="mt-4 space-y-4">
          {portfolios.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-600">You have not created a portfolio yet. Create one above to begin recording holdings.</p>}
          {portfolios.map((portfolio) => (
            <article className="card" key={portfolio.id}>
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <Link className="font-semibold text-brand-700 hover:underline" href={`/portfolios/${portfolio.id}`}>{portfolio.name}</Link>
                  <p className="mt-1 text-sm text-slate-600">Updated {new Date(portfolio.updated_at).toLocaleDateString()}</p>
                </div>
                <PortfolioActions name={portfolio.name} portfolioId={portfolio.id} />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
