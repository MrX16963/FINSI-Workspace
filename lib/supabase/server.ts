import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabaseEnvironment } from "@/lib/supabase/env";

export async function createClient() {
  const cookieStore = await cookies();
  const environment = requireSupabaseEnvironment();

  return createServerClient(
    environment.url,
    environment.key,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Middleware owns cookie refresh when a Server Component renders.
          }
        },
      },
    },
  );
}
