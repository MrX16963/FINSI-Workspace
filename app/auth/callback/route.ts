import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/env";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(new URL("/dashboard", requestUrl.origin));
    } catch (error) {
      if (!(error instanceof SupabaseConfigurationError)) throw error;
    }
  }
  return NextResponse.redirect(new URL("/login?error=confirmation_failed", requestUrl.origin));
}
