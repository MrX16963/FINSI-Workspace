import type { PortfolioPosition } from "./composition";

export const ASSET_CLASSES = ["equities", "fixed_income", "cash", "crypto", "alternative", "real_estate"] as const;

export type HoldingRow = {
  id: string;
  asset_id: string;
  quantity: number | string;
  current_price_override: number | string | null;
};

/** `assets` columns read from the canonical schema plus `asset_class` (migration 20261102100100). */
export type AssetRow = {
  id: string;
  asset_class: string;
  sector: string | null;
  country: string | null;
};

function isAssetClass(value: string): value is PortfolioPosition["assetClass"] {
  return (ASSET_CLASSES as readonly string[]).includes(value);
}

/** Maps holding rows to engine positions. Holdings with no price or no asset row are skipped. */
export function mapHoldingsToPositions(holdings: readonly HoldingRow[], assets: readonly AssetRow[]): PortfolioPosition[] {
  const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
  const positions: PortfolioPosition[] = [];

  for (const holding of holdings) {
    if (holding.current_price_override === null) continue;
    const asset = assetsById.get(holding.asset_id);
    if (!asset) continue;
    if (!isAssetClass(asset.asset_class)) {
      throw new Error(`Unsupported asset class "${asset.asset_class}" for asset ${asset.id}`);
    }
    positions.push({
      holdingId: holding.id,
      quantity: Number(holding.quantity),
      unitPrice: Number(holding.current_price_override),
      assetClass: asset.asset_class,
      sector: asset.sector,
      country: asset.country,
    });
  }

  return positions;
}
