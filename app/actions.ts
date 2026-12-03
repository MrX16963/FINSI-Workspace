"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SupabaseConfigurationError } from "@/lib/supabase/env";
import { buildHoldingDrafts } from "@/lib/portfolio-creation";
import {
  formatValidationError,
  holdingSchema,
  portfolioCreationSchema,
  portfolioNameSchema,
  profileSchema,
} from "@/lib/validations/portfolio";

export type ActionState = { error?: string; success?: string };

async function getUserOrThrow() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("You must be signed in to complete this action.");
  return { supabase, user };
}

export async function signIn(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email address and password." };

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return { error: "Authentication is temporarily unavailable." };
    }
    throw error;
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  redirect("/dashboard");
}

export async function signUp(_: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || password.length < 8) return { error: "Use an email address and a password of at least 8 characters." };

  let supabase;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof SupabaseConfigurationError) {
      return { error: "Authentication is temporarily unavailable." };
    }
    throw error;
  }
  const origin = (await headers()).get("origin");
  if (!origin) return { error: "Unable to determine the confirmation redirect URL." };
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) return { error: error.message };
  return { success: "Check your email to confirm your account, then log in." };
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
  redirect("/login");
}

export async function saveProfile(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = profileSchema.safeParse({ experienceLevel: formData.get("experience_level") });
  if (!parsed.success) return { error: formatValidationError(parsed.error) };

  const { supabase, user } = await getUserOrThrow();
  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, experience_level: parsed.data.experienceLevel });
  if (error) return { error: `Could not save your preference: ${error.message}` };

  revalidatePath("/profile");
  redirect("/dashboard");
}

export async function createPortfolio(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = portfolioNameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: formatValidationError(parsed.error) };

  const { supabase, user } = await getUserOrThrow();
  const { error } = await supabase.from("portfolios").insert({ user_id: user.id, name: parsed.data.name });
  if (error) return { error: error.message };
  revalidatePath("/portfolios");
  return { success: "Portfolio created." };
}

export async function createPortfolioWithHoldings(_: ActionState, formData: FormData): Promise<ActionState> {
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "The portfolio draft could not be read. Try again." };
  }

  const parsed = portfolioCreationSchema.safeParse(raw);
  if (!parsed.success) return { error: formatValidationError(parsed.error) };

  const { mode, total, lines } = parsed.data;
  const result = buildHoldingDrafts(mode, total, lines.map((line) => ({ assetId: line.assetId, input: line.input, unitPrice: line.unitPrice })));
  if (!result.ok) return { error: result.errors.join(" ") };

  const { supabase, user } = await getUserOrThrow();
  const { data: portfolio, error: portfolioError } = await supabase
    .from("portfolios")
    .insert({ user_id: user.id, name: parsed.data.name })
    .select("id")
    .single();
  if (portfolioError || !portfolio) return { error: portfolioError?.message ?? "Could not create the portfolio." };

  const { error: holdingsError } = await supabase.from("holdings").insert(
    result.holdings.map((holding) => ({
      portfolio_id: portfolio.id,
      asset_id: holding.assetId,
      quantity: holding.quantity,
      current_price_override: holding.unitPrice,
    })),
  );
  if (holdingsError) {
    await supabase.from("portfolios").delete().eq("id", portfolio.id).eq("user_id", user.id);
    return { error: `Could not save the holdings, so the portfolio was not created: ${holdingsError.message}` };
  }

  revalidatePath("/portfolios");
  revalidatePath("/dashboard");
  redirect(`/portfolios/${portfolio.id}/analysis`);
}

export async function renamePortfolio(portfolioId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = portfolioNameSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: formatValidationError(parsed.error) };

  const { supabase, user } = await getUserOrThrow();
  const { error } = await supabase
    .from("portfolios")
    .update({ name: parsed.data.name })
    .eq("id", portfolioId)
    .eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/portfolios");
  revalidatePath(`/portfolios/${portfolioId}`);
  return { success: "Portfolio renamed." };
}

export async function deletePortfolio(portfolioId: string, state: ActionState, formData: FormData): Promise<ActionState> {
  void state;
  void formData;
  const { supabase, user } = await getUserOrThrow();
  const { error } = await supabase.from("portfolios").delete().eq("id", portfolioId).eq("user_id", user.id);
  if (error) return { error: error.message };
  revalidatePath("/portfolios");
  redirect("/portfolios");
}

async function verifiedPortfolio(portfolioId: string) {
  const { supabase, user } = await getUserOrThrow();
  const { data, error } = await supabase
    .from("portfolios")
    .select("id")
    .eq("id", portfolioId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Portfolio not found.");
  return supabase;
}

export async function createHolding(portfolioId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = holdingSchema.safeParse({
    assetId: formData.get("asset_id"),
    quantity: formData.get("quantity"),
    currentPriceOverride: formData.get("current_price_override"),
  });
  if (!parsed.success) return { error: formatValidationError(parsed.error) };

  const supabase = await verifiedPortfolio(portfolioId);
  const { error } = await supabase.from("holdings").insert({
    portfolio_id: portfolioId,
    asset_id: parsed.data.assetId,
    quantity: parsed.data.quantity,
    current_price_override: parsed.data.currentPriceOverride,
  });
  if (error) return { error: error.code === "23505" ? "This asset is already in the portfolio." : error.message };
  revalidatePath(`/portfolios/${portfolioId}`);
  return { success: "Holding added." };
}

export async function updateHolding(holdingId: string, portfolioId: string, _: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = holdingSchema.safeParse({
    assetId: formData.get("asset_id"),
    quantity: formData.get("quantity"),
    currentPriceOverride: formData.get("current_price_override"),
  });
  if (!parsed.success) return { error: formatValidationError(parsed.error) };

  const supabase = await verifiedPortfolio(portfolioId);
  const { error } = await supabase
    .from("holdings")
    .update({
      asset_id: parsed.data.assetId,
      quantity: parsed.data.quantity,
      current_price_override: parsed.data.currentPriceOverride,
    })
    .eq("id", holdingId)
    .eq("portfolio_id", portfolioId);
  if (error) return { error: error.code === "23505" ? "This asset is already in the portfolio." : error.message };
  revalidatePath(`/portfolios/${portfolioId}`);
  return { success: "Holding updated." };
}

export async function deleteHolding(
  holdingId: string,
  portfolioId: string,
  state: ActionState,
  formData: FormData,
): Promise<ActionState> {
  void state;
  void formData;
  const supabase = await verifiedPortfolio(portfolioId);
  const { error } = await supabase.from("holdings").delete().eq("id", holdingId).eq("portfolio_id", portfolioId);
  if (error) return { error: error.message };
  revalidatePath(`/portfolios/${portfolioId}`);
  return { success: "Holding deleted." };
}
