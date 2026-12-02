import { z } from "zod";

const uuid = z.string().uuid();

export const profileSchema = z.object({
  experienceLevel: z.enum(["beginner", "experienced"]),
});

export const portfolioNameSchema = z.object({
  name: z.string().trim().min(1, "Enter a portfolio name.").max(100, "Portfolio names are limited to 100 characters."),
});

export const holdingSchema = z.object({
  assetId: uuid,
  quantity: z.coerce.number().finite().positive("Quantity must be greater than zero."),
  currentPriceOverride: z
    .union([z.literal(""), z.coerce.number().finite().positive("Price must be greater than zero.")])
    .transform((value) => (value === "" ? null : value)),
});

export const portfolioCreationSchema = z.object({
  name: z.string().trim().min(1, "Enter a portfolio name.").max(100, "Portfolio names can be at most 100 characters."),
  mode: z.enum(["percentage", "amount"]),
  total: z.number().finite().min(0),
  lines: z
    .array(
      z.object({
        assetId: z.string().min(1, "Choose an asset."),
        input: z.number().finite(),
        unitPrice: z.number().finite(),
      }),
    )
    .max(50, "A portfolio can hold at most 50 assets."),
});

export function formatValidationError(error: z.ZodError) {
  return error.issues[0]?.message ?? "The submitted data is invalid.";
}
