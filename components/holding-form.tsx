"use client";

import { useActionState } from "react";
import { AssetSelector, type AssetOption } from "@/components/asset-selector";
import {
  createHolding,
  deleteHolding,
  updateHolding,
  type ActionState,
} from "@/app/actions";

function Feedback({ state }: { state: ActionState }) {
  if (state.error) return <p className="text-sm text-red-700" role="alert">{state.error}</p>;
  if (state.success) return <p className="text-sm text-emerald-700" role="status">{state.success}</p>;
  return null;
}

export function AddHoldingForm({ portfolioId }: { portfolioId: string }) {
  const [state, formAction, pending] = useActionState(createHolding.bind(null, portfolioId), {});
  return (
    <form action={formAction} className="card space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Portfolio data</p>
        <h2 className="mt-1 text-lg font-bold text-slate-950">Add holding</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">Choose a catalog asset and record the quantity you hold.</p>
      </div>
      <AssetSelector />
      <label className="label">
        Quantity
        <input className="field" min="0.00000001" name="quantity" placeholder="0" required step="any" type="number" />
      </label>
      <label className="label">
        Current price override <span className="font-normal text-slate-500">(optional)</span>
        <input className="field" min="0.0001" name="current_price_override" placeholder="0.00" step="any" type="number" />
      </label>
      <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">Price overrides are used only for your deterministic portfolio analysis. FINSI does not retrieve live market prices.</p>
      <Feedback state={state} />
      <button className="button" disabled={pending} type="submit">{pending ? "Adding..." : "Add holding"}</button>
    </form>
  );
}

export function HoldingActions({
  asset,
  holdingId,
  portfolioId,
  quantity,
  currentPriceOverride,
}: {
  asset: AssetOption;
  holdingId: string;
  portfolioId: string;
  quantity: number | string;
  currentPriceOverride: number | string | null;
}) {
  const [updateState, updateAction, updating] = useActionState(
    updateHolding.bind(null, holdingId, portfolioId),
    {},
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteHolding.bind(null, holdingId, portfolioId),
    {},
  );

  return (
    <details className="mt-3">
      <summary className="cursor-pointer text-sm font-medium text-brand-700">Edit holding</summary>
      <form action={updateAction} className="mt-3 grid gap-3">
        <AssetSelector initialAsset={asset} />
        <label className="label">Quantity<input className="field" defaultValue={quantity} min="0.00000001" name="quantity" required step="any" type="number" /></label>
        <label className="label">Current price override<input className="field" defaultValue={currentPriceOverride ?? ""} min="0.0001" name="current_price_override" step="any" type="number" /></label>
        <Feedback state={updateState} />
        <button className="button-secondary w-fit" disabled={updating} type="submit">{updating ? "Saving..." : "Save changes"}</button>
      </form>
      <form action={deleteAction} className="mt-3">
        <button className="button-danger" disabled={deleting} type="submit">{deleting ? "Deleting..." : "Delete holding"}</button>
        <Feedback state={deleteState} />
      </form>
    </details>
  );
}
