import { createClient } from "@/lib/supabase/client";
import { SupabaseConfigurationError } from "@/lib/supabase/env";

export async function signInWithGoogle(): Promise<string | null> {
  try {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    return error?.message ?? null;
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return "Authentication is temporarily unavailable.";
    }
    throw error;
  }
}
