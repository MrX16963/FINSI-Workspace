import { describe, expect, it } from "vitest";
import { buildSampleFigures, mapHoldingsToPositions } from "../lib/analytics";

describe("mapHoldingsToPositions", () => {
  it("converts numeric strings, treats a null price as zero, and skips holdings without an asset", () => {
    const positions = mapHoldingsToPositions(
      [
        { id: "h1", asset_id: "a1", quantity: "2.5", current_price_override: "10" },
        { id: "h2", asset_id: "a2", quantity: 3, current_price_override: null },
        { id: "h3", asset_id: "missing", quantity: 1, current_price_override: 5 },
      ],
      [
        { id: "a1", asset_class: "equities", sector: "Tech", country: "US" },
        { id: "a2", asset_class: "fixed_income", sector: null, country: null },
      ],
    );

    expect(positions).toEqual([
      { holdingId: "h1", quantity: 2.5, unitPrice: 10, assetClass: "equities", sector: "Tech", country: "US" },
      { holdingId: "h2", quantity: 3, unitPrice: 0, assetClass: "fixed_income", sector: null, country: null },
    ]);
  });

  it("throws on an asset class outside the supported set", () => {
    expect(() =>
      mapHoldingsToPositions(
        [{ id: "h1", asset_id: "a1", quantity: 1, current_price_override: 1 }],
        [{ id: "a1", asset_class: "bond", sector: null, country: null }],
      ),
    ).toThrow(/Unsupported asset class/);
  });
});

describe("buildSampleFigures", () => {
  it("derives a deterministic risk score and drawdown from the fixed sample input", () => {
    const first = buildSampleFigures();
    const second = buildSampleFigures();

    expect(first).toEqual(second);
    expect(first.riskScore).toBeGreaterThanOrEqual(0);
    expect(first.riskScore).toBeLessThanOrEqual(100);
    expect(["Low", "Moderate", "High"]).toContain(first.riskRating);
    expect(first.maxDrawdownPct).toBeGreaterThan(0);
  });
});
