"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type ActionState } from "@/app/actions";

type Props = {
  action: (_: ActionState, formData: FormData) => Promise<ActionState>;
  mode: "login" | "signup";
};

export function AuthForm({ action, mode }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const isSignup = mode === "signup";

  return (
    <form action={formAction} className="card w-full max-w-md space-y-5 sm:p-8">
      <div>
        <p className="page-eyebrow">FINSI portfolio workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {isSignup ? "Start with a clear, private record of your portfolios." : "Access your portfolio records and deterministic analysis."}
        </p>
      </div>
      <label className="label">
        Email
        <input className="field" name="email" type="email" autoComplete="email" required />
      </label>
      <label className="label">
        Password
        <input className="field" name="password" type="password" autoComplete={isSignup ? "new-password" : "current-password"} minLength={8} required />
      </label>
      {state.error && <p className="text-sm text-red-700" role="alert">{state.error}</p>}
      {state.success && <p className="text-sm text-emerald-700" role="status">{state.success}</p>}
      <button className="button w-full" disabled={pending} type="submit">
        {pending ? "Please wait..." : isSignup ? "Create account" : "Log in"}
      </button>
      {isSignup && <p className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-500">You will confirm your email before accessing your workspace.</p>}
      <p className="text-center text-sm text-slate-600">
        {isSignup ? "Already have an account?" : "Need an account?"}{" "}
        <Link className="font-medium text-brand-700 hover:underline" href={isSignup ? "/login" : "/signup"}>
          {isSignup ? "Log in" : "Sign up"}
        </Link>
      </p>
    </form>
  );
}
