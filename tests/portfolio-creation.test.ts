import { describe, expect, it } from "vitest";
import { buildHoldingDrafts, type CreationLine } from "../lib/portfolio-creation";

const lines: CreationLine[] = [
  { assetId: "a1", input: 60, unitPrice: 10 },
  { assetId: "a2", input: 40, unitPrice: 20 },
];

describe("buildHoldingDrafts percentage mode", () => {
  it("converts weights of a total amount into quantities", () => {
    const result = buildHoldingDrafts("percentage", 1000, lines);
    expect(result).toEqual({
      ok: true,
      totalValue: 1000,
      holdings: [
        { assetId: "a1", quantity: 60, unitPrice: 10 },
        { assetId: "a2", quantity: 20, unitPrice: 20 },
      ],
    });
  });

  it("rejects weights that do not total 100 and a missing total", () => {
    const result = buildHoldingDrafts("percentage", 0, [
      { assetId: "a1", input: 60, unitPrice: 10 },
      { assetId: "a2", input: 30, unitPrice: 20 },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain("Weights must total 100%. Currently 90.00%.");
      expect(result.errors).toContain("Enter a total portfolio amount greater than zero.");
    }
  });

  it("rejects duplicate assets and negative weights", () => {
    const result = buildHoldingDrafts("percentage", 100, [
      { assetId: "a1", input: 150, unitPrice: 1 },
      { assetId: "a1", input: -50, unitPrice: 1 },
    ]);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toContain("Each asset can only appear once.");
      expect(result.errors).toContain("Weights must be zero or more.");
    }
  });
});

describe("buildHoldingDrafts amount mode", () => {
  it("uses the sum of asset values as the total and converts each value to a quantity", () => {
    const result = buildHoldingDrafts("amount", 0, [
      { assetId: "a1", input: 600, unitPrice: 10 },
      { assetId: "a2", input: 400, unitPrice: 20 },
    ]);
    expect(result).toEqual({
      ok: true,
      totalValue: 1000,
      holdings: [
        { assetId: "a1", quantity: 60, unitPrice: 10 },
        { assetId: "a2", quantity: 20, unitPrice: 20 },
      ],
    });
  });

  it("requires at least one asset and a positive unit price", () => {
    const empty = buildHoldingDrafts("amount", 0, []);
    expect(empty.ok).toBe(false);
    if (!empty.ok) expect(empty.errors).toContain("Add at least one asset.");

    const noPrice = buildHoldingDrafts("amount", 0, [{ assetId: "a1", input: 100, unitPrice: 0 }]);
    expect(noPrice.ok).toBe(false);
    if (!noPrice.ok) expect(noPrice.errors).toContain("Every asset needs a unit price greater than zero.");
  });
});
