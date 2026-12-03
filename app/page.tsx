import { redirect } from "next/navigation";
import { Hero } from "@/components/landing/hero";
import { buildSampleFigures } from "@/lib/analytics/sample-portfolio";
import { createClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/env";

export default async function HomePage() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) redirect("/dashboard");
  } catch (error) {
    if (!(error instanceof SupabaseConfigurationError)) throw error;
  }

  return <Hero figures={buildSampleFigures()} />;
}
