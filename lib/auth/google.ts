import { createClient } from "@/lib/supabase/client";

export async function signInWithGoogle(): Promise<string | null> {
  const { error } = await createClient().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  return error?.message ?? null;
}
