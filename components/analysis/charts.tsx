import type { Exposure } from "@/lib/analytics";

type ChartItem = Exposure & { color?: string };

const chartColors = ["#2563eb", "#0f766e", "#7c3aed", "#ea580c", "#db2777", "#0891b2", "#65a30d", "#64748b"];

function percentage(value: number) {
  return `${(value * 100).toFixed(1)}%`;
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex aspect-square items-center justify-center rounded-full border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
      {label}
    </div>
  );
}

export function AllocationChart({ items, title }: { items: ChartItem[]; title: string }) {
  const visibleItems = items.filter((item) => item.weight > 0);
  if (visibleItems.length === 0) return <EmptyChart label="Add price overrides to visualize allocation." />;

  let currentPercent = 0;
  const segments = visibleItems.map((item, index) => {
    const start = currentPercent;
    currentPercent += item.weight * 100;
    return `${chartColors[index % chartColors.length]} ${start}% ${currentPercent}%`;
  });

  return (
    <div className="grid gap-6 sm:grid-cols-[minmax(0,180px)_1fr] sm:items-center">
      <div
        aria-label={`${title} allocation chart`}
        className="relative mx-auto aspect-square w-full max-w-48 rounded-full"
        role="img"
        style={{ background: `conic-gradient(${segments.join(", ")})` }}
      >
        <div className="absolute inset-[22%] flex items-center justify-center rounded-full bg-white text-center">
          <span className="text-xs font-medium text-slate-500">{title}</span>
        </div>
      </div>
      <ul className="space-y-2">
        {visibleItems.map((item, index) => (
          <li className="flex items-center justify-between gap-3 text-sm" key={item.label}>
            <span className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
              <span className="truncate text-slate-700">{item.label}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums text-slate-950">{percentage(item.weight)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ExposureChart({ items, title }: { items: Exposure[]; title: string }) {
  const visibleItems = items.filter((item) => item.weight > 0);
  if (visibleItems.length === 0) {
    return <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">Add price overrides to calculate {title.toLowerCase()}.</p>;
  }

  return (
    <div className="space-y-4">
      {visibleItems.map((item, index) => (
        <div key={item.label}>
          <div className="mb-1.5 flex items-center justify-between gap-4 text-sm">
            <span className="truncate font-medium text-slate-700">{item.label}</span>
            <span className="shrink-0 tabular-nums text-slate-600">{percentage(item.weight)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              aria-label={`${item.label}: ${percentage(item.weight)}`}
              className="h-full rounded-full"
              role="progressbar"
              style={{ backgroundColor: chartColors[index % chartColors.length], width: percentage(item.weight) }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
