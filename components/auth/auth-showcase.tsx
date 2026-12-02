import { FinsiMark } from "@/components/auth/icons";

export function AuthShowcase() {
  return (
    <aside className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-[#f7f5f0] px-12 py-16 md:flex">
      <div className="max-w-md">
        <div className="flex gap-1 text-amber" aria-label="Five star rating">
          {Array.from({ length: 5 }).map((_, index) => (
            <span key={index} aria-hidden="true">★</span>
          ))}
        </div>
        <h2 className="mt-6 font-serif text-3xl leading-snug text-ink">Built for calm, transparent portfolio risk analysis.</h2>
        <blockquote className="mt-6 text-base leading-7 text-slate-600">
          &ldquo;Finsi cut through the noise, giving me instant clarity on my risk exposure.&rdquo;
        </blockquote>
        <p className="mt-3 text-sm font-medium text-slate-700">&mdash; Arthur K.</p>
      </div>

      <div className="relative mt-12 h-80">
        <div className="absolute left-0 top-0 w-[85%] rounded-2xl border border-white/60 bg-white p-5 shadow-[0_8px_32px_rgba(0,0,0,0.08)]">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Portfolio overview</p>
          <div className="mt-4 grid grid-cols-3 gap-3">
            {["Allocation", "Risk", "Exposure"].map((label) => (
              <div key={label} className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">{label}</p>
                <div className="mt-2 h-10 rounded bg-gradient-to-t from-teal/30 to-teal/5" />
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] font-medium text-slate-400">Sample data</p>
        </div>

        <div className="absolute bottom-0 right-6 w-40 rounded-[28px] border-[6px] border-ink bg-white p-3 shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
          <div className="flex items-center gap-2">
            <FinsiMark width={18} height={18} />
            <span className="font-serif text-sm text-ink">Finsi</span>
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-2 w-4/5 rounded bg-slate-200" />
            <div className="h-2 w-3/5 rounded bg-slate-200" />
            <div className="h-16 rounded-lg bg-gradient-to-t from-coral/25 to-coral/5" />
          </div>
          <p className="mt-2 text-[10px] font-medium text-slate-400">Sample data</p>
        </div>
      </div>
    </aside>
  );
}
