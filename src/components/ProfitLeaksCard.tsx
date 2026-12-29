"use client";

import { useState } from "react";
import { formatRM } from "@/lib/calculations";
import {
  formatQuantity,
  formatUnitPrice,
} from "@/lib/format";
import type {
  AdjustedInvoiceLine,
  AdjustedOverhead,
  CafeAnalysis,
  Leak,
} from "@/lib/leakAnalysis";
import { PendingNote, ProvisionalPill } from "@/components/ProvisionalPill";

function InvoiceSourceCard({
  heading,
  line,
}: {
  heading: string;
  line: AdjustedInvoiceLine;
}) {
  return (
    <div className="rounded-xl border border-ink/10 bg-white/85 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-ink/45">
          {heading}
        </span>
        <div className="flex items-center gap-1.5">
          {line.provisional && <ProvisionalPill />}
          <span className="font-mono text-[10px] font-semibold text-forest">
            {line.invoiceId}
          </span>
        </div>
      </div>
      <p className="mt-1 text-xs font-semibold text-ink/80">
        {line.supplier} · {line.item}
      </p>
      <p className="mt-0.5 font-mono text-[11px] leading-5 text-ink/55">
        {`${formatQuantity(line.quantity)} ${line.unit} × ${formatUnitPrice(line.unitPrice)} = ${formatRM(line.lineTotal)}`}
      </p>
    </div>
  );
}

function OverheadSourceCard({
  heading,
  overhead,
}: {
  heading: string;
  overhead: AdjustedOverhead;
}) {
  return (
    <div className="rounded-xl border border-ink/10 bg-white/85 px-3 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-ink/45">
          {heading}
        </span>
        {overhead.provisional && <ProvisionalPill />}
      </div>
      <p className="mt-1 text-xs font-semibold text-ink/80">{overhead.label}</p>
      <p className="mt-0.5 font-mono text-[11px] leading-5 text-ink/55">
        {formatRM(overhead.amount)}
      </p>
    </div>
  );
}

function LeakEvidencePanel({
  leak,
  panelId,
}: {
  leak: Leak;
  panelId: string;
}) {
  const { evidence } = leak;

  return (
    <div
      id={panelId}
      className="mt-2 space-y-3 rounded-2xl border border-ink/10 bg-paper/65 p-3.5 sm:ml-10"
    >
      {evidence.kind === "supplierPrice" ? (
        <div className="space-y-2">
          <InvoiceSourceCard
            heading={`Month ${evidence.oldLine.month} source line`}
            line={evidence.oldLine}
          />
          <InvoiceSourceCard
            heading={`Month ${evidence.newLine.month} source line`}
            line={evidence.newLine}
          />
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid gap-2 sm:grid-cols-2">
            <OverheadSourceCard
              heading={`Month ${evidence.oldOverhead.month} overhead`}
              overhead={evidence.oldOverhead}
            />
            <OverheadSourceCard
              heading={`Month ${evidence.newOverhead.month} overhead`}
              overhead={evidence.newOverhead}
            />
          </div>
          <p className="px-1 font-mono text-[10px] leading-4 text-ink/45">
            {`Month ${evidence.oldOverhead.month} cost scaled to Month ${evidence.newOverhead.month} sales = ${formatRM(evidence.expectedCost)}`}
          </p>
        </div>
      )}

      <div className="rounded-xl bg-forest px-3.5 py-3 text-cream">
        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-sun">
          Calculation
        </p>
        <p className="mt-1 break-words font-mono text-[11px] leading-5">
          {evidence.formula}
        </p>
      </div>

      <PendingNote titles={leak.pendingReviewTitles} />
    </div>
  );
}

export function ProfitLeaksCard({ analysis }: { analysis: CafeAnalysis }) {
  const [selectedLeakId, setSelectedLeakId] = useState<string | null>(null);
  const {
    topLeaks,
    topLeaksTotal,
    allLeaksFound,
    leaks,
    provisional,
  } = analysis;

  return (
    <article className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6 lg:col-span-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
            Where money leaks
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
            Top 3 leaks
          </h2>
        </div>
        <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-800">
          Sample data
        </span>
      </div>

      <p className="mt-2 text-sm leading-6 text-ink/60">
        {`${leaks.length} positive leaks found and ranked largest to smallest. Click a leak to see its source lines and calculation.`}
      </p>

      <ol className="mt-4 divide-y divide-ink/10">
        {topLeaks.map((leak, index) => {
          const isOpen = selectedLeakId === leak.id;
          const panelId = `leak-evidence-${index}`;

          return (
            <li key={leak.id} className="py-3 first:pt-1">
              <button
                type="button"
                onClick={() =>
                  setSelectedLeakId((current) =>
                    current === leak.id ? null : leak.id,
                  )
                }
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="group flex w-full items-start gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
              >
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink/10 bg-paper/70 font-mono text-[10px] text-ink/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="text-[15px] font-semibold text-ink">
                      {leak.title}
                    </span>
                    <span className="whitespace-nowrap font-mono text-[13px] font-semibold text-rust">
                      {`+${formatRM(leak.amount)}`}
                      <span className="font-normal text-ink/45">/mo</span>
                    </span>
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs leading-5 text-ink/50">
                    <span>{leak.subtitle}</span>
                    {leak.provisional && <ProvisionalPill />}
                  </span>
                  <span className="mt-1.5 inline-flex items-center gap-1 font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-forest/70">
                    {isOpen ? "Hide evidence" : "Show evidence"}
                    <svg
                      viewBox="0 0 12 12"
                      className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
                    </svg>
                  </span>
                </span>
              </button>

              {isOpen && <LeakEvidencePanel leak={leak} panelId={panelId} />}
            </li>
          );
        })}
      </ol>

      <div className="mt-auto space-y-2 pt-5">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper/65 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
              Top 3 leaks
            </p>
            {provisional.topLeaks && <ProvisionalPill />}
          </div>
          <p className="whitespace-nowrap font-mono text-sm font-semibold text-ink">
            {`+${formatRM(topLeaksTotal)}`}
            <span className="font-sans text-xs font-normal text-ink/45">/mo</span>
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rust/15 bg-rust/[0.06] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-rust/85">
              All leaks found
            </p>
            {provisional.allLeaksFound && <ProvisionalPill />}
          </div>
          <p className="whitespace-nowrap font-mono text-base font-semibold text-rust-deep">
            {`+${formatRM(allLeaksFound)}`}
            <span className="font-sans text-xs font-normal text-ink/45">/mo</span>
          </p>
        </div>

        <p className="px-1 text-[11px] leading-5 text-ink/45">
          Cost growth from buying more and hero-product margin are shown
          separately and never added to either leak total.
        </p>
      </div>
    </article>
  );
}
