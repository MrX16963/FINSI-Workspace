"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type ActionState } from "@/app/actions";
import { GoogleSignInButton } from "@/components/google-sign-in-button";

type Props = {
  action: (_: ActionState, formData: FormData) => Promise<ActionState>;
  mode: "login" | "signup";
};

export function AuthForm({ action, mode }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const isSignup = mode === "signup";

  return (
    <div className="card w-full max-w-md space-y-5 sm:p-8">
      <div>
        <p className="page-eyebrow">FINSI portfolio workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {isSignup ? "Start with a clear, private record of your portfolios." : "Access your portfolio records and deterministic analysis."}
        </p>
      </div>
      <GoogleSignInButton
        label={isSignup ? "Sign up with Google" : "Sign in with Google"}
        className="flex w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
      />
      <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        or with email
        <span className="h-px flex-1 bg-slate-200" />
      </div>
      <form action={formAction} className="space-y-5">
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
      </form>
      <p className="text-center text-sm text-slate-600">
        {isSignup ? "Already have an account?" : "Need an account?"}{" "}
        <Link className="font-medium text-brand-700 hover:underline" href={isSignup ? "/login" : "/signup"}>
          {isSignup ? "Log in" : "Sign up"}
        </Link>
      </p>
    </div>
  );
}
