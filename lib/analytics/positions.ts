import type { PortfolioPosition } from "./composition";

export const ASSET_CLASSES = ["equities", "fixed_income", "cash", "crypto", "alternative", "real_estate"] as const;

export type HoldingRow = {
  id: string;
  asset_id: string;
  quantity: number | string;
  current_price_override: number | string | null;
};

/** Canonical `assets.asset_type` enum from supabase/migrations/20261101150000_initial_finsi.sql. */
export type AssetRow = {
  id: string;
  asset_type: string;
  sector: string | null;
  country: string | null;
};

const ASSET_TYPE_TO_CLASS: Readonly<Record<string, PortfolioPosition["assetClass"]>> = {
  stock: "equities",
  etf: "equities",
};

/** Maps holding rows to engine positions. Holdings whose asset row is missing are skipped. */
export function mapHoldingsToPositions(holdings: readonly HoldingRow[], assets: readonly AssetRow[]): PortfolioPosition[] {
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  const positions: PortfolioPosition[] = [];

  for (const holding of holdings) {
    const asset = assetsById.get(holding.asset_id);
    if (!asset) continue;
    const assetClass = ASSET_TYPE_TO_CLASS[asset.asset_type];
    if (!assetClass) {
      throw new Error(`Unsupported asset type "${asset.asset_type}" for asset ${asset.id}`);
    }
    positions.push({
      holdingId: holding.id,
      quantity: Number(holding.quantity),
      unitPrice: holding.current_price_override === null ? 0 : Number(holding.current_price_override),
      assetClass,
      sector: asset.sector,
      country: asset.country,
    });
  }

  return positions;
}
