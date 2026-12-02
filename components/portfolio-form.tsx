"use client";

import { useActionState } from "react";
import {
  createPortfolio,
  deletePortfolio,
  renamePortfolio,
  type ActionState,
} from "@/app/actions";

function Feedback({ state }: { state: ActionState }) {
  if (state.error) return <p className="text-sm text-red-700" role="alert">{state.error}</p>;
  if (state.success) return <p className="text-sm text-emerald-700" role="status">{state.success}</p>;
  return null;
}

export function CreatePortfolioForm() {
  const [state, formAction, pending] = useActionState(createPortfolio, {});
  return (
    <form action={formAction} className="card mt-8 max-w-xl space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600">New workspace</p>
        <h2 className="mt-1 text-lg font-bold text-slate-950">Create a portfolio</h2>
        <p className="mt-1 text-sm leading-6 text-slate-600">Use a clear name, such as a goal, account, or investment strategy.</p>
      </div>
      <label className="label">
        Name
        <input className="field" maxLength={100} name="name" placeholder="Long-term investments" required />
      </label>
      <Feedback state={state} />
      <button className="button" disabled={pending} type="submit">{pending ? "Creating..." : "Create portfolio"}</button>
    </form>
  );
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
