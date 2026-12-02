"use client";

import { useEffect, useState } from "react";

export type AssetOption = {
  id: string;
  symbol: string;
  name: string;
  asset_type: "stock" | "etf";
};

export function AssetSelector({ initialAsset }: { initialAsset?: AssetOption }) {
  const [query, setQuery] = useState(initialAsset ? `${initialAsset.symbol} — ${initialAsset.name}` : "");
  const [assets, setAssets] = useState<AssetOption[]>(initialAsset ? [initialAsset] : []);
  const [selected, setSelected] = useState<AssetOption | undefined>(initialAsset);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/assets?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        const body = await response.json() as { assets?: AssetOption[]; error?: string };
        if (!response.ok) throw new Error(body.error ?? "Could not load assets.");
        setAssets(body.assets ?? []);
        setError("");
      } catch (caught) {
        if ((caught as Error).name !== "AbortError") setError((caught as Error).message);
      }
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  function choose(asset: AssetOption) {
    setSelected(asset);
    setQuery(`${asset.symbol} — ${asset.name}`);
    setAssets([]);
  }

  return (
    <div className="relative">
      <label className="label" htmlFor="asset-search">Asset</label>
      <input name="asset_id" type="hidden" value={selected?.id ?? ""} />
      <input
        aria-describedby="asset-help"
        autoComplete="off"
        className="field"
        id="asset-search"
        onChange={(event) => {
          setQuery(event.target.value);
          setSelected(undefined);
        }}
        placeholder="Search symbols or names"
        value={query}
      />
      <p className="mt-1.5 text-xs text-slate-500" id="asset-help">Search by ticker or asset name, then select a result.</p>
      {assets.length > 0 && !selected && (
        <ul className="absolute z-10 mt-2 max-h-56 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
          {assets.map((asset) => (
            <li key={asset.id}>
              <button className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm hover:bg-slate-50" onClick={() => choose(asset)} type="button">
                <span><strong>{asset.symbol}</strong> <span className="text-slate-600">{asset.name}</span></span>
                <span className="uppercase text-slate-500">{asset.asset_type}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-1 text-sm text-red-700" role="alert">{error}</p>}
    </div>
  );
}
