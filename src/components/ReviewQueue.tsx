"use client";

import { useState, type FormEvent } from "react";
import {
  formatReviewValue,
  isSameReviewValue,
  parseLeadingQuantity,
} from "@/lib/format";
import { describeReviewTarget, type CafeAnalysis } from "@/lib/leakAnalysis";
import {
  useDemo,
  type ReviewState,
  type ReviewStatus,
} from "@/state/DemoProvider";

const SEVERITY_STYLES = {
  red: {
    dot: "bg-red-500",
    badge: "border-red-200 bg-red-50 text-red-700",
    bar: "bg-red-500",
    label: "Red flag",
  },
  yellow: {
    dot: "bg-amber-500",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    bar: "bg-amber-400",
    label: "Yellow flag",
  },
} as const;

const STATUS_STYLES: Record<ReviewStatus, string> = {
  pending: "",
  edited: "border-sky-200 bg-sky-50 text-sky-800",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
};

function ReviewRow({
  review,
  analysis,
}: {
  review: ReviewState;
  analysis: CafeAnalysis;
}) {
  const { approveItem, editItem } = useDemo();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(review.currentValue);
  const [error, setError] = useState<string | null>(null);

  const severity = SEVERITY_STYLES[review.severity];
  const isMoney = review.valueType === "money";
  const isApproved = review.status === "approved";
  const inputId = `edit-${review.id}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const shownValue = formatReviewValue(
    review.valueType,
    review.currentValue,
  );
  const isDraftEmpty = draft.trim().length === 0;
  const isDraftMoneyValid =
    !isMoney || (Number.isFinite(Number(draft)) && Number(draft) >= 0);
  const isDraftTextValid =
    isMoney || parseLeadingQuantity(draft) !== null;
  const isDraftValid = isDraftMoneyValid && isDraftTextValid;
  const isUnchanged =
    isDraftEmpty || !isDraftValid
      ? false
      : isSameReviewValue(review.valueType, draft, review.currentValue);
  const canSave = !isDraftEmpty && isDraftValid && !isUnchanged;

  function startEditing() {
    setDraft(review.currentValue);
    setError(null);
    setIsEditing(true);
  }

  function cancelEditing() {
    setDraft(review.currentValue);
    setError(null);
    setIsEditing(false);
  }

  function handleApprove() {
    approveItem(review.id);
    setIsEditing(false);
    setError(null);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isDraftEmpty) {
      setError(
        isMoney
          ? "Enter an amount before saving."
          : "Enter a value before saving.",
      );
      return;
    }

    if (!isDraftMoneyValid) {
      setError("Enter a valid amount in ringgit (0 or more).");
      return;
    }

    if (!isDraftTextValid) {
      setError("Enter a quantity starting with a number, e.g. “2 ctn”.");
      return;
    }

    if (isUnchanged) {
      setError("Enter a different value to save an edit.");
      return;
    }

    editItem(review.id, draft);
    setIsEditing(false);
    setError(null);
  }

  return (
    <li className="relative overflow-hidden rounded-2xl border border-ink/10 bg-paper/45 p-4 pl-5 sm:p-5 sm:pl-6">
      <span
        aria-hidden="true"
        className={`absolute inset-y-4 left-0 w-1 rounded-r-full ${severity.bar}`}
      />

      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${severity.dot}`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <h3 className="text-[15px] font-semibold text-ink">
              {review.title}
            </h3>
            <span
              title={`${severity.label}: ${review.issue}`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${severity.badge}`}
            >
              <span className="sr-only">{severity.label}: </span>
              {review.issue}
            </span>
            {review.status !== "pending" && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${STATUS_STYLES[review.status]}`}
              >
                {review.status === "approved" ? "Approved" : "Edited"}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm leading-6 text-ink/60">
            {review.detail}
          </p>
          <p className="mt-2 inline-flex max-w-full rounded-lg border border-ink/10 bg-white/70 px-2.5 py-1 font-mono text-[10px] leading-4 text-ink/55">
            <span className="break-words">
              {`Linked source: ${describeReviewTarget(analysis, review)}`}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-ink/8 bg-white/80 px-3.5 py-3 sm:px-4">
        {isEditing ? (
          <form
            onSubmit={handleSave}
            noValidate
            className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0 flex-1">
              <label
                htmlFor={inputId}
                className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-ink/45"
              >
                New value
              </label>
              <div className="relative mt-1.5">
                {isMoney && (
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-ink/45">
                    RM
                  </span>
                )}
                <input
                  id={inputId}
                  autoFocus
                  type={isMoney ? "number" : "text"}
                  inputMode={isMoney ? "decimal" : "text"}
                  step={isMoney ? "0.01" : undefined}
                  min={isMoney ? "0" : undefined}
                  value={draft}
                  onChange={(event) => {
                    setDraft(event.target.value);
                    if (error) {
                      setError(null);
                    }
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={`${hintId}${error ? ` ${errorId}` : ""}`}
                  className={`w-full rounded-xl border bg-white py-2 text-sm font-medium text-ink outline-none transition focus:border-forest focus:ring-2 focus:ring-forest/15 ${
                    isMoney ? "pl-9 pr-3" : "px-3"
                  } ${error ? "border-red-300" : "border-ink/15"}`}
                />
              </div>
              <p id={hintId} className="mt-1.5 text-xs leading-5 text-ink/50">
                {isMoney
                  ? "Enter the corrected ringgit amount."
                  : "Enter the carton count you can verify, e.g. “2 ctn”."}
              </p>
              {error && (
                <p
                  id={errorId}
                  role="alert"
                  className="mt-1 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:pt-[22px]">
              <button
                type="submit"
                disabled={!canSave}
                className="rounded-full bg-forest px-4 py-2 text-[13px] font-semibold text-cream transition hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:cursor-not-allowed disabled:opacity-40"
              >
                Save
              </button>
              <button
                type="button"
                onClick={cancelEditing}
                className="rounded-full border border-ink/15 bg-white px-4 py-2 text-[13px] font-semibold text-ink/70 transition hover:border-ink/30 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-ink/45">
                {isApproved
                  ? "Approved value"
                  : review.status === "edited"
                    ? "Edited value"
                    : "AI value"}
              </p>
              <p className="mt-0.5 font-mono text-[15px] font-semibold text-ink">
                {shownValue}
              </p>
            </div>

            {!isApproved && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleApprove}
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-[13px] font-semibold text-cream transition hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m3 8.4 3.1 3.1L13 4.6" />
                  </svg>
                  Approve
                </button>
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2.5 text-[13px] font-semibold text-ink/70 transition hover:border-ink/30 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M11.3 2.7a1.4 1.4 0 0 1 2 2L6 12l-2.8.8L4 10l7.3-7.3Z" />
                  </svg>
                  Edit
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}

export function ReviewQueue({ analysis }: { analysis: CafeAnalysis }) {
  const { reviews, resetVersion } = useDemo();
  const openCount = reviews.filter((review) => review.status !== "approved").length;

  return (
    <section
      aria-labelledby="review-queue-heading"
      className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
            Human check
          </p>
          <h2
            id="review-queue-heading"
            className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink"
          >
            Review queue
          </h2>
        </div>
        <span className="rounded-full border border-ink/10 bg-paper/70 px-3 py-1 font-mono text-[11px] text-ink/60">
          {reviews.length} items · {openCount} open
        </span>
      </div>

      <p className="mt-2 text-sm leading-6 text-ink/60">
        Confirm or correct each AI-read value. Every approval and edit is logged
        in the Trust Ledger below.
      </p>

      <ul className="mt-5 space-y-3">
        {reviews.map((review) => (
          <ReviewRow
            key={`${review.id}-${resetVersion}`}
            review={review}
            analysis={analysis}
          />
        ))}
      </ul>
    </section>
  );
}
