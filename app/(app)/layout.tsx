import Link from "next/link";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/env";

export default async function ApplicationLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) redirect("/login");
    throw error;
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("experience_level")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!profile?.experience_level) redirect("/onboarding");

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-800 bg-slate-950 text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3 sm:px-6">
          <Link className="flex shrink-0 items-center gap-2 font-bold tracking-tight" href="/dashboard">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-600 text-xs text-white">F</span>
            <span>FINSI</span>
          </Link>
          <nav aria-label="Primary navigation" className="flex min-w-0 flex-1 items-center justify-end gap-1 overflow-x-auto text-sm font-medium text-slate-300">
            <Link className="glass-nav shrink-0 rounded-md px-3 py-2 transition" href="/dashboard">Overview</Link>
            <Link className="glass-nav shrink-0 rounded-md px-3 py-2 transition" href="/portfolios">Portfolios</Link>
            <Link className="glass-nav shrink-0 rounded-md px-3 py-2 transition" href="/profile">Profile</Link>
            <form action={signOut}>
              <button className="glass-nav shrink-0 rounded-md px-3 py-2 transition" type="submit">Log out</button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
