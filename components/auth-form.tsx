"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type ActionState } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";

type Props = {
  action: (_: ActionState, formData: FormData) => Promise<ActionState>;
  mode: "login" | "signup";
};

export function AuthForm({ action, mode }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const isSignup = mode === "signup";

  async function signInWithGoogle() {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${location.origin}/auth/callback` },
    });
  }

  return (
    <form action={formAction} className="card w-full max-w-md space-y-5 sm:p-8">
      <div>
        <p className="page-eyebrow">FINSI portfolio workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{isSignup ? "Create your account" : "Welcome back"}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {isSignup ? "Start with a clear, private record of your portfolios." : "Access your portfolio records and deterministic analysis."}
        </p>
      </div>
      {!isSignup && (
        <>
          <button className="button-secondary w-full gap-2" onClick={signInWithGoogle} type="button">
            <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 48 48">
              <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
              <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z" />
              <path fill="#34A853" d="M24 48c6.5 0 11.900-2.100 15.900-5.800l-7.400-5.700c-2.100 1.400-4.800 2.300-8.500 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z" />
            </svg>
            Continue with Google
          </button>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            or
            <span className="h-px flex-1 bg-slate-200" />
          </div>
        </>
      )}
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
