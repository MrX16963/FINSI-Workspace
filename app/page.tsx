import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl items-center px-6 py-16">
      <div className="max-w-2xl">
        <p className="page-eyebrow">FINSI portfolio workspace</p>
        <h1 className="mt-4 text-5xl font-bold tracking-tight text-slate-950 sm:text-6xl">Invest with a clearer view of your allocation.</h1>
        <p className="mt-6 text-lg leading-8 text-slate-600">
          A focused workspace for recording holdings and reviewing transparent, deterministic portfolio analytics.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link className="button" href="/signup">Create an account</Link>
          <Link className="button-secondary" href="/login">Log in</Link>
        </div>
        <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
          <span>Deterministic analysis</span>
          <span>•</span>
          <span>Rule-based insights</span>
          <span>•</span>
          <span>Your recorded price overrides</span>
        </div>
      </div>
    </main>
  );
}
