import { redirect } from "next/navigation";
import { Hero } from "@/components/landing/hero";
import { buildSampleFigures } from "@/lib/analytics/sample-portfolio";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) redirect("/dashboard");

  return <Hero figures={buildSampleFigures()} />;
}
