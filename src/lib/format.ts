import type { ReviewValueType } from "@/data/sampleData";
import { formatRM } from "@/lib/calculations";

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
