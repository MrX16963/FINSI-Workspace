import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const query = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const safeQuery = query.replace(/[^a-zA-Z0-9 .-]/g, "").slice(0, 50);
  let assetQuery = supabase.from("assets").select("id, symbol, name, asset_type, asset_class").order("symbol").limit(10);
  if (safeQuery) {
    assetQuery = assetQuery.or(`symbol.ilike.%${safeQuery}%,name.ilike.%${safeQuery}%`);
  }

  const { data, error } = await assetQuery;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ assets: data });
}
