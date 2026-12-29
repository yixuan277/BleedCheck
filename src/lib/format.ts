import type { ReviewValueType } from "@/data/sampleData";
import { formatRM, roundTo } from "@/lib/calculations";

/** Turns a stored review value into the text shown to the user. */
export function formatReviewValue(
  valueType: ReviewValueType,
  rawValue: string,
): string {
  if (valueType === "money") {
    const amount = Number(rawValue);
    return Number.isFinite(amount) ? formatRM(amount) : rawValue;
  }

  return rawValue;
}

/** Cleans up user input before it is saved to demo state. */
export function normalizeReviewValue(
  valueType: ReviewValueType,
  rawValue: string,
): string {
  const trimmed = rawValue.trim();

  if (valueType === "money") {
    const amount = Number(trimmed);
    return Number.isFinite(amount) ? amount.toFixed(2) : trimmed;
  }

  return trimmed;
}

export function isSameReviewValue(
  valueType: ReviewValueType,
  first: string,
  second: string,
): boolean {
  return (
    formatReviewValue(valueType, normalizeReviewValue(valueType, first)) ===
    formatReviewValue(valueType, normalizeReviewValue(valueType, second))
  );
}

/**
 * Parses a packaging edit such as “2 ctn” or “2 carton (24 packs)”.
 * Only the leading quantity is used; it must be a positive number.
 */
export function parseLeadingQuantity(rawValue: string): number | null {
  const match = rawValue.trim().match(/^(\d+(?:\.\d+)?)/);

  if (!match) {
    return null;
  }

  const quantity = Number(match[1]);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null;
}

/** Unit prices normally use 2 decimals; edited totals may need up to 4. */
export function formatUnitPrice(value: number): string {
  const rounded = roundTo(value, 4);
  const needsFourDecimals = Math.abs(rounded - roundTo(rounded, 2)) > 1e-9;
  return formatRM(
    needsFourDecimals ? rounded : roundTo(rounded, 2),
    needsFourDecimals ? 4 : 2,
  );
}

export function formatQuantity(value: number): string {
  return roundTo(value, 2).toLocaleString("en-MY", {
    maximumFractionDigits: 2,
  });
}

/** Uses whole ringgit when possible, otherwise shows cents. */
export function formatAmount(value: number): string {
  const rounded = roundTo(value, 2);
  return formatRM(rounded, Number.isInteger(rounded) ? 0 : 2);
}

const ledgerTimeFormatter = new Intl.DateTimeFormat("en-MY", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

/** Formats a stored ISO timestamp in the viewer's local time. */
export function formatLedgerTime(isoTime: string): string {
  const date = new Date(isoTime);

  if (Number.isNaN(date.getTime())) {
    return isoTime;
  }

  return ledgerTimeFormatter.format(date);
}
