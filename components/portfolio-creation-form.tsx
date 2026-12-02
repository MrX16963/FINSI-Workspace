"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { createPortfolioWithHoldings } from "@/app/actions";
import { buildHoldingDrafts, type CreationMode } from "@/lib/portfolio-creation";

type AssetOption = { id: string; symbol: string; name: string };

type DraftRow = {
  key: number;
  asset: AssetOption | null;
  input: string;
  unitPrice: string;
};

let rowCounter = 0;

function newRow(): DraftRow {
  rowCounter += 1;
  return { key: rowCounter, asset: null, input: "", unitPrice: "" };
}

function parseNumber(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function AssetPicker({
  asset,
  excludedIds,
  onSelect,
  onClear,
}: {
  asset: AssetOption | null;
  excludedIds: string[];
  onSelect: (asset: AssetOption) => void;
  onClear: () => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AssetOption[]>([]);

  useEffect(() => {
    if (asset) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/assets?q=${encodeURIComponent(query)}`, { signal: controller.signal });
        if (!response.ok) {
          setResults([]);
          return;
        }
        const body = (await response.json()) as { assets: AssetOption[] };
        setResults(body.assets);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, asset]);

  if (asset) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2">
        <span className="text-sm font-semibold text-slate-900">
          {asset.symbol} <span className="font-normal text-slate-500">{asset.name}</span>
        </span>
        <button className="text-xs font-semibold text-brand-700 hover:underline" onClick={onClear} type="button">
          Change
        </button>
      </div>
    );
  }

  const visible = results.filter((result) => !excludedIds.includes(result.id));
  return (
    <div className="space-y-2">
      <input
        aria-label="Search assets"
        className="field"
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by symbol or name"
        value={query}
      />
      <ul className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white text-sm">
        {visible.length === 0 && <li className="px-3 py-2 text-slate-500">No matching assets.</li>}
        {visible.map((result) => (
          <li key={result.id}>
            <button
              className="flex w-full justify-between gap-2 px-3 py-2 text-left hover:bg-slate-50"
              onClick={() => onSelect(result)}
              type="button"
            >
              <span className="font-semibold text-slate-900">{result.symbol}</span>
              <span className="truncate text-slate-500">{result.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PortfolioCreationForm() {
  const [name, setName] = useState("");
  const [mode, setMode] = useState<CreationMode>("percentage");
  const [total, setTotal] = useState("");
  const [rows, setRows] = useState<DraftRow[]>(() => [newRow()]);
  const [touched, setTouched] = useState(false);
  const [state, formAction, pending] = useActionState(createPortfolioWithHoldings, {});

  const { errors, payload } = useMemo(() => {
    const problems: string[] = [];
    if (!name.trim()) problems.push("Enter a portfolio name.");
    if (rows.some((row) => !row.asset)) problems.push("Choose an asset for every row, or remove empty rows.");

    const lines = rows.flatMap((row) =>
      row.asset
        ? [{ assetId: row.asset.id, input: parseNumber(row.input), unitPrice: parseNumber(row.unitPrice) }]
        : [],
    );
    const result = buildHoldingDrafts(mode, parseNumber(total), lines);
    if (!result.ok) problems.push(...result.errors);

    const serialised =
      problems.length === 0
        ? JSON.stringify({
            name: name.trim(),
            mode,
            total: mode === "percentage" ? parseNumber(total) : 0,
            lines,
          })
        : "";
    return { errors: problems, payload: serialised };
  }, [name, mode, total, rows]);

  const sum = rows.reduce((acc, row) => acc + (Number.isFinite(parseNumber(row.input)) ? parseNumber(row.input) : 0), 0);

  function updateRow(key: number, patch: Partial<DraftRow>) {
    setTouched(true);
    setRows((previous) => previous.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  const selectedIds = rows.flatMap((row) => (row.asset ? [row.asset.id] : []));
  const canSubmit = errors.length === 0 && !pending;

  return (
    <form action={formAction} className="card mt-8 max-w-3xl space-y-6">
      <input name="payload" type="hidden" value={payload} />
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600">New workspace</p>
        <h2 className="mt-1 text-lg font-bold text-slate-950">Create a portfolio</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">
          Pick assets from the catalogue and enter how they are weighted. Analysis starts once the portfolio is saved.
        </p>
      </div>

      <label className="label">
        Name
        <input
          className="field"
          maxLength={100}
          onChange={(event) => {
            setTouched(true);
            setName(event.target.value);
          }}
          placeholder="Long-term investments"
          value={name}
        />
      </label>

      <fieldset className="space-y-2">
        <legend className="label">Input mode</legend>
        <div className="flex gap-2">
          <button
            aria-pressed={mode === "percentage"}
            className={mode === "percentage" ? "button" : "button-secondary"}
            onClick={() => {
              setTouched(true);
              setMode("percentage");
            }}
            type="button"
          >
            Percentage weights
          </button>
          <button
            aria-pressed={mode === "amount"}
            className={mode === "amount" ? "button" : "button-secondary"}
            onClick={() => {
              setTouched(true);
              setMode("amount");
            }}
            type="button"
          >
            Amount per asset
          </button>
        </div>
        <p className="text-xs text-slate-500">
          {mode === "percentage"
            ? "Weights must total 100%. The total amount converts each weight into a value."
            : "The portfolio total is the sum of the asset values you enter."}
        </p>
      </fieldset>

      {mode === "percentage" && (
        <label className="label">
          Total portfolio amount
          <input
            className="field"
            inputMode="decimal"
            onChange={(event) => {
              setTouched(true);
              setTotal(event.target.value);
            }}
            placeholder="100000"
            value={total}
          />
        </label>
      )}

      <div className="space-y-3">
        {rows.map((row) => (
          <div className="grid gap-3 rounded-xl border border-slate-200 p-4 md:grid-cols-[1.6fr_1fr_1fr_auto]" key={row.key}>
            <AssetPicker
              asset={row.asset}
              excludedIds={selectedIds.filter((id) => id !== row.asset?.id)}
              onClear={() => updateRow(row.key, { asset: null })}
              onSelect={(asset) => updateRow(row.key, { asset })}
            />
            <label className="label">
              {mode === "percentage" ? "Weight (%)" : "Value"}
              <input
                className="field"
                inputMode="decimal"
                onChange={(event) => updateRow(row.key, { input: event.target.value })}
                value={row.input}
              />
            </label>
            <label className="label">
              Unit price
              <input
                className="field"
                inputMode="decimal"
                onChange={(event) => updateRow(row.key, { unitPrice: event.target.value })}
                value={row.unitPrice}
              />
            </label>
            <div className="flex items-end">
              <button
                className="button-secondary"
                disabled={rows.length === 1}
                onClick={() => {
                  setTouched(true);
                  setRows((previous) => previous.filter((item) => item.key !== row.key));
                }}
                type="button"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
        <button
          className="button-secondary"
          onClick={() => {
            setTouched(true);
            setRows((previous) => [...previous, newRow()]);
          }}
          type="button"
        >
          Add asset
        </button>
        {mode === "percentage" && <p className="text-sm text-slate-600">Weights entered: {sum.toFixed(2)}%</p>}
      </div>

      {touched && errors.length > 0 && (
        <ul className="space-y-1 text-sm text-red-700" role="alert">
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}
      {state.error && <p className="text-sm text-red-700" role="alert">{state.error}</p>}

      <button className="button" disabled={!canSubmit} type="submit">
        {pending ? "Saving..." : "Save portfolio and start analysis"}
      </button>
    </form>
  );
}
