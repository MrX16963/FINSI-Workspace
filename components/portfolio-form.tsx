"use client";

import { useActionState } from "react";
import {
  deletePortfolio,
  renamePortfolio,
  type ActionState,
} from "@/app/actions";

function Feedback({ state }: { state: ActionState }) {
  if (state.error) return <p className="text-sm text-red-700" role="alert">{state.error}</p>;
  if (state.success) return <p className="text-sm text-emerald-700" role="status">{state.success}</p>;
  return null;
}

export function PortfolioActions({ portfolioId, name }: { portfolioId: string; name: string }) {
  const [renameState, renameAction, renaming] = useActionState(renamePortfolio.bind(null, portfolioId), {});
  const [deleteState, deleteAction, deleting] = useActionState(deletePortfolio.bind(null, portfolioId), {});

  return (
    <div className="space-y-3">
      <form action={renameAction} className="flex flex-wrap gap-2">
        <input className="field min-w-48 flex-1" defaultValue={name} maxLength={100} name="name" required />
        <button className="button-secondary" disabled={renaming} type="submit">{renaming ? "Saving..." : "Rename"}</button>
      </form>
      <Feedback state={renameState} />
      <form action={deleteAction} className="border-t border-slate-100 pt-3">
        <button className="button-danger" disabled={deleting} type="submit">{deleting ? "Deleting..." : "Delete portfolio"}</button>
      </form>
      <Feedback state={deleteState} />
    </div>
  );
}
