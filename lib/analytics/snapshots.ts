import type { SupabaseClient } from "@supabase/supabase-js";

export async function recordDailySnapshot(
  supabase: SupabaseClient,
  portfolioId: string,
  totalValue: number,
  healthScore: number,
  diversificationScore: number,
  concentrationScore: number,
): Promise<void> {
  try {
    const recordedAt = new Date().toISOString().slice(0, 10);
    const { error } = await supabase
      .from("portfolio_value_snapshots")
      .upsert(
        {
          portfolio_id: portfolioId,
          recorded_at: recordedAt,
          total_value: totalValue,
          health_score: healthScore,
          diversification_score: diversificationScore,
          concentration_score: concentrationScore,
        },
        { onConflict: "portfolio_id,recorded_at" },
      );

    if (error) throw new Error(error.message);
  } catch (error) {
    console.error("Failed to record daily snapshot:", error);
  }
}
