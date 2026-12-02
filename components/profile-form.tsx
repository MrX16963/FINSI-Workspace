"use client";

import { useActionState } from "react";
import { saveProfile } from "@/app/actions";

export function ProfileForm({
  onboarding = false,
  experienceLevel,
}: {
  onboarding?: boolean;
  experienceLevel?: "beginner" | "experienced" | null;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, {});
  return (
    <form action={formAction} className="card w-full space-y-6 sm:p-8">
      <div>
        {onboarding && <p className="page-eyebrow">Step 1 of 1 · Personalize your workspace</p>}
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{onboarding ? "Choose your investing experience" : "Profile preferences"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">This only changes the language used in future product guidance. It does not change calculations or investment outcomes.</p>
      </div>
      <fieldset>
        <legend className="label">Investment experience</legend>
        <div className="mt-3 space-y-3">
          <label className="block cursor-pointer">
            <input className="peer sr-only" defaultChecked={experienceLevel === "beginner"} name="experience_level" type="radio" value="beginner" required />
            <span className="block rounded-xl border border-slate-200 p-4 transition peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600">
              <strong className="block text-sm text-slate-950">Getting started</strong>
              <span className="mt-1 block text-sm leading-5 text-slate-600">I am learning the core ideas behind investing and portfolio construction.</span>
            </span>
          </label>
          <label className="block cursor-pointer">
            <input className="peer sr-only" defaultChecked={experienceLevel === "experienced"} name="experience_level" type="radio" value="experienced" required />
            <span className="block rounded-xl border border-slate-200 p-4 transition peer-checked:border-brand-600 peer-checked:bg-brand-50 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-600">
              <strong className="block text-sm text-slate-950">Experienced</strong>
              <span className="mt-1 block text-sm leading-5 text-slate-600">I am comfortable with portfolio terms, allocation, and investment concepts.</span>
            </span>
          </label>
        </div>
      </fieldset>
      {state.error && <p className="text-sm text-red-700" role="alert">{state.error}</p>}
      <button className="button w-full sm:w-auto" disabled={pending} type="submit">{pending ? "Saving..." : onboarding ? "Continue to workspace" : "Save preference"}</button>
    </form>
  );
}
