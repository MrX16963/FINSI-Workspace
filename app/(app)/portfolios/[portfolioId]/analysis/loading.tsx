export default function PortfolioAnalysisLoading() {
  return (
    <div className="animate-pulse space-y-8">
      <div className="h-5 w-32 rounded bg-slate-200" />
      <div className="space-y-3">
        <div className="h-9 w-72 rounded bg-slate-200" />
        <div className="h-5 w-96 max-w-full rounded bg-slate-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((item) => <div className="h-40 rounded-xl bg-slate-200" key={item} />)}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-80 rounded-xl bg-slate-200" />
        <div className="h-80 rounded-xl bg-slate-200" />
      </div>
    </div>
  );
}
