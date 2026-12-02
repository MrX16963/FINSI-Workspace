import Link from "next/link";
import { notFound } from "next/navigation";
import { AddHoldingForm, HoldingActions } from "@/components/holding-form";
import { createClient } from "@/lib/supabase/server";

export default async function PortfolioDetailPage({ params }: { params: Promise<{ portfolioId: string }> }) {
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
  const assetIds = holdings.map((holding) => holding.asset_id);
  const { data: assets, error: assetsError } = assetIds.length
    ? await supabase.from("assets").select("id, symbol, name, asset_type, asset_class").in("id", assetIds)
    : { data: [], error: null };
  if (assetsError) throw new Error(assetsError.message);
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));

  return (
    <div>
      <Link className="text-sm font-medium text-brand-700 hover:underline" href="/portfolios">← Portfolios</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="page-eyebrow">Portfolio workspace</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{portfolio.name}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">Manage your holdings, record price overrides, and review deterministic portfolio analysis.</p>
        </div>
        <Link className="button" href={`/portfolios/${portfolioId}/analysis`}>Analyze portfolio</Link>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="section-title">Holdings</h2>
            <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">{holdings.length} total</span>
          </div>
          <div className="mt-4 space-y-4">
            {holdings.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm leading-6 text-slate-600">No holdings recorded yet. Use the form to add an asset and begin building this portfolio.</p>}
            {holdings.map((holding) => {
              const asset = assetsById.get(holding.asset_id);
              if (!asset) return null;
              return (
                <article className="card" key={holding.id}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="font-semibold">{asset.symbol}</h3>
                      <p className="text-sm text-slate-600">{asset.name}</p>
                    </div>
                    <span className="rounded bg-slate-100 px-2 py-1 text-xs uppercase text-slate-600">{asset.asset_type}</span>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div><dt className="text-slate-500">Quantity</dt><dd className="font-medium">{holding.quantity}</dd></div>
                    <div><dt className="text-slate-500">Price override</dt><dd className="font-medium">{holding.current_price_override ?? "—"}</dd></div>
                  </dl>
                  <HoldingActions
                    asset={asset}
                    currentPriceOverride={holding.current_price_override}
                    holdingId={holding.id}
                    portfolioId={portfolioId}
                    quantity={holding.quantity}
                  />
                </article>
              );
            })}
          </div>
        </section>
        <aside><AddHoldingForm portfolioId={portfolioId} /></aside>
      </div>
    </div>
  );
}
