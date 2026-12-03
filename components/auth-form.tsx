"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type ActionState } from "@/app/actions";
import { AppleIcon, FinsiMark, LockIcon } from "@/components/auth/icons";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { GoogleSignInButton } from "@/components/google-sign-in-button";

type Props = {
  action: (_: ActionState, formData: FormData) => Promise<ActionState>;
  mode: "login" | "signup";
  initialError?: string;
};

const socialButtonClass =
  "glass-button flex w-full items-center justify-center gap-3 rounded-xl px-4 py-3 font-medium text-ink disabled:cursor-not-allowed disabled:opacity-60";

export function AuthForm({ action, mode, initialError }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const isSignup = mode === "signup";
  const errorMessage = state.error ?? initialError;

  return (
    <main className="flex min-h-screen flex-col bg-white md:flex-row">
      <section className="flex w-full flex-col px-6 py-8 sm:px-12 md:w-[46%] md:max-w-xl md:px-14 md:py-10">
        <Link href="/" className="flex items-center gap-2 font-serif text-xl text-ink">
          <FinsiMark />
          Finsi
        </Link>

        <div className="flex flex-1 flex-col justify-center py-10">
          <div className="mx-auto w-full max-w-sm">
            <h1 className="font-serif text-3xl tracking-tight text-ink">
              {isSignup ? "Create your Finsi account" : "Sign in to Finsi"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Access your portfolio risk intelligence and analysis.
            </p>

            <div className="mt-8 space-y-3">
              <button type="button" disabled title="Coming soon" className={socialButtonClass}>
                <AppleIcon />
                Continue with Apple
              </button>
              <GoogleSignInButton label="Continue with Google" className={socialButtonClass} />
            </div>

            <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wide text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              or
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form action={formAction} className="space-y-4">
              <label className="block text-sm font-medium text-ink">
                Your email address
                <input
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-ink placeholder:text-slate-400 focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/30"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="email@address.com"
                  required
                />
              </label>
              <label className="block text-sm font-medium text-ink">
                Password
                <input
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-ink focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/30"
                  name="password"
                  type="password"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  minLength={8}
                  required
                />
              </label>
              {errorMessage && <p className="text-sm text-red-700" role="alert">{errorMessage}</p>}
              {state.success && <p className="text-sm text-emerald-700" role="status">{state.success}</p>}
              <button
                className="glass-cta w-full rounded-xl px-4 py-3 font-semibold disabled:opacity-60"
                disabled={pending}
                type="submit"
              >
                {pending ? "Please wait..." : isSignup ? "Create account" : "Continue with email"}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
              <Link className="font-semibold text-coral hover:underline" href={isSignup ? "/login" : "/signup"}>
                {isSignup ? "Log in" : "Sign up"}
              </Link>
            </p>
            <p className="mt-6 text-center text-xs leading-5 text-slate-500">
              By continuing, you agree to our{" "}
              <span className="font-medium text-coral">Terms of Use</span> and{" "}
              <span className="font-medium text-coral">Privacy Policy</span>.
            </p>
          </div>
        </div>

        <p className="flex items-center justify-center gap-2 text-xs text-slate-500">
          <LockIcon />
          Bank-grade 256-bit encryption &bull; Read-only connection
        </p>
      </section>

      <div className="hidden w-px bg-slate-200 md:block" aria-hidden="true" />
      <AuthShowcase />
    </main>
  );
}
