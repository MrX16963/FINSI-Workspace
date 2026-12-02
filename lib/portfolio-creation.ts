export type CreationMode = "percentage" | "amount";

export type CreationLine = {
  assetId: string;
  /** Percentage mode: weight in percent (0–100). Amount mode: value in portfolio currency. */
  input: number;
  /** Price per unit. Required so the value can be converted to a holding quantity. */
  unitPrice: number;
};

export type HoldingDraft = {
  assetId: string;
  quantity: number;
  unitPrice: number;
};

export type CreationResult =
  | { ok: true; holdings: HoldingDraft[]; totalValue: number }
  | { ok: false; errors: string[] };

export const WEIGHT_TOLERANCE = 0.01;

function isPositiveFinite(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/**
 * Validates a portfolio draft in either mode and converts each line to a holding quantity.
 * Percentage mode: `total` is required, weights must sum to 100 within WEIGHT_TOLERANCE.
 * Amount mode: the total is the sum of asset values, so `total` is ignored.
 */
export function buildHoldingDrafts(mode: CreationMode, total: number, lines: readonly CreationLine[]): CreationResult {
  const errors: string[] = [];

  if (lines.length === 0) {
    errors.push("Add at least one asset.");
  }

  const seen = new Set<string>();
  for (const line of lines) {
    if (seen.has(line.assetId)) {
      errors.push("Each asset can only appear once.");
      break;
    }
    seen.add(line.assetId);
  }

  for (const line of lines) {
    if (!Number.isFinite(line.input) || line.input < 0) {
      errors.push(mode === "percentage" ? "Weights must be zero or more." : "Asset values must be zero or more.");
      break;
    }
  }

  for (const line of lines) {
    if (!isPositiveFinite(line.unitPrice)) {
      errors.push("Every asset needs a unit price greater than zero.");
      break;
    }
  }

  if (mode === "percentage") {
    if (!isPositiveFinite(total)) {
      errors.push("Enter a total portfolio amount greater than zero.");
    }
    if (lines.some((line) => !isPositiveFinite(line.input))) {
      errors.push("Every asset needs a weight greater than zero.");
    }
    const weightSum = lines.reduce((sum, line) => sum + (Number.isFinite(line.input) ? line.input : 0), 0);
    if (Math.abs(weightSum - 100) > WEIGHT_TOLERANCE) {
      errors.push(`Weights must total 100%. Currently ${weightSum.toFixed(2)}%.`);
    }
  } else if (lines.some((line) => !isPositiveFinite(line.input))) {
    errors.push("Every asset needs a value greater than zero.");
  }

  if (errors.length > 0) {
    return { ok: false, errors: [...new Set(errors)] };
  }

  const values = lines.map((line) => (mode === "percentage" ? (total * line.input) / 100 : line.input));
  const totalValue = values.reduce((sum, value) => sum + value, 0);

  const holdings: HoldingDraft[] = lines.map((line, index) => ({
    assetId: line.assetId,
    quantity: values[index] / line.unitPrice,
    unitPrice: line.unitPrice,
  }));

  return { ok: true, holdings, totalValue };
}
