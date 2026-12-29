"use client";

import { formatLedgerTime } from "@/lib/format";
import { useDemo, type LedgerAction } from "@/state/DemoProvider";

const ACTION_STYLES: Record<LedgerAction, string> = {
  Approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  Edited: "border-sky-200 bg-sky-50 text-sky-800",
};

export function TrustLedger() {
  const { ledger } = useDemo();

  return (
    <section
      aria-labelledby="trust-ledger-heading"
      className="rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-forest">
            Audit trail
          </p>
          <h2
            id="trust-ledger-heading"
            className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink"
          >
            Trust Ledger
          </h2>
        </div>
        <span className="rounded-full border border-ink/10 bg-paper/70 px-3 py-1 font-mono text-[11px] text-ink/60">
          {ledger.length} {ledger.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/60">
        Every approval and edit is recorded here with the item, old value, new
        value, action and time.
      </p>

      {ledger.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink/15 bg-paper/35 px-5 py-8 text-center">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-paper-deep text-ink/50">
            <svg
              viewBox="0 0 20 20"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 3.5h8.2L15 5.3V16.5H5V3.5Z" />
              <path d="M7.5 8h5M7.5 11h5M7.5 14h3" />
            </svg>
          </span>
          <p className="mt-3 text-sm font-medium text-ink/70">
            No approvals or edits yet.
          </p>
          <p className="mt-1 max-w-sm text-sm leading-6 text-ink/50">
            Approve or edit an item in the Review queue and the record will
            appear here.
          </p>
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-ink/10">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-paper/55 font-mono text-[10px] uppercase tracking-[0.16em] text-ink/50">
                <th scope="col" className="px-4 py-3 font-medium">
                  Item
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Old value
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  New value
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Action
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8">
              {ledger.map((entry) => (
                <tr key={entry.id} className="bg-white/60 align-middle">
                  <td className="px-4 py-3.5 font-medium text-ink">
                    {entry.itemTitle}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[13px] text-ink/55">
                    {entry.oldValue}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-[13px] font-semibold text-ink">
                    {entry.newValue}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] ${ACTION_STYLES[entry.action]}`}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 font-mono text-[12px] text-ink/55">
                    <time dateTime={entry.time}>
                      {formatLedgerTime(entry.time)}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
