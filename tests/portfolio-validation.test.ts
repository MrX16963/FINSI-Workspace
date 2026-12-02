import { describe, expect, it } from "vitest";
import { holdingSchema, portfolioNameSchema, profileSchema } from "../lib/validations/portfolio";

describe("portfolio validation", () => {
  it("trims and accepts a portfolio name", () => {
    expect(portfolioNameSchema.parse({ name: "  Long term  " }).name).toBe("Long term");
  });

  it("rejects empty portfolio names", () => {
    expect(portfolioNameSchema.safeParse({ name: "   " }).success).toBe(false);
  });

  it("requires a positive quantity and optional positive price", () => {
    expect(holdingSchema.safeParse({
      assetId: "2f9af8a4-aad1-4f82-b142-0d5f865998e5",
      quantity: "1.25",
      currentPriceOverride: "",
    }).data).toMatchObject({ quantity: 1.25, currentPriceOverride: null });
    expect(holdingSchema.safeParse({
      assetId: "2f9af8a4-aad1-4f82-b142-0d5f865998e5",
      quantity: "0",
      currentPriceOverride: "",
    }).success).toBe(false);
  });

  it("only accepts supported experience levels", () => {
    expect(profileSchema.safeParse({ experienceLevel: "beginner" }).success).toBe(true);
    expect(profileSchema.safeParse({ experienceLevel: "advanced" }).success).toBe(false);
  });
});
