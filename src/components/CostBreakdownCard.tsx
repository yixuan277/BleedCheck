import { formatRM, formatSignedRM } from "@/lib/calculations";
import { formatAmount } from "@/lib/format";
import type { CafeAnalysis } from "@/lib/leakAnalysis";
import { PendingNote, ProvisionalPill } from "@/components/ProvisionalPill";

function SignedAmount({
  value,
  tone = "ink",
}: {
  value: number;
  tone?: "ink" | "rust";
}) {
  const colorClass =
    tone === "rust"
      ? "text-rust-deep"
      : value < 0
        ? "text-forest"
        : "text-ink";

  return (
    <span
      className={`whitespace-nowrap font-mono text-[13px] font-semibold ${colorClass}`}
    >
      {formatSignedRM(value)}
    </span>
  );
}

function DetailRow({
  label,
  detail,
  amount,
  provisional = false,
}: {
  label: string;
  detail?: string;
  amount: number;
  provisional?: boolean;
}) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-ink/75">{label}</span>
          {provisional && <ProvisionalPill />}
        </div>
        {detail && (
          <p className="mt-0.5 font-mono text-[10px] leading-4 text-ink/45">
            {detail}
          </p>
        )}
      </div>
      <SignedAmount value={amount} />
    </li>
  );
}

export function CostBreakdownCard({ analysis }: { analysis: CafeAnalysis }) {
  const { breakdown, detail, provisional, biggestCostIncrease } = analysis;
  const total = breakdown.totalIncreaseInOutflow;
  const title =
    total >= 0
      ? `Where did the extra ${formatAmount(total)} go?`
      : `Why did monthly outflow fall by ${formatAmount(Math.abs(total))}?`;
  const growthText =
    analysis.salesGrowthPct >= 0
      ? `+${analysis.salesGrowthPct}%`
      : `${analysis.salesGrowthPct}%`;

  const month0Electricity =
    detail.month0.overheads.find(
      (overhead) => overhead.category === "electricity",
    )?.amount ?? 0;
  const month0Commission =
    detail.month0.overheads.find(
      (overhead) => overhead.category === "deliveryCommission",
    )?.amount ?? 0;

  return (
    <article className="mt-5 rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
            Cost breakdown
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
            {title}
          </h2>
        </div>
        {provisional.breakdown && <ProvisionalPill />}
      </div>

      <p className="mt-3 max-w-4xl text-sm leading-6 text-ink/65">
        {breakdown.summary}
      </p>

      <div className="mt-5 overflow-hidden rounded-2xl border border-ink/10 bg-paper/45">
        <div className="divide-y divide-ink/10">
          <div className="px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">
                  Cost increases that are leaks
                </span>
                {breakdown.provisional.allLeaksFound && <ProvisionalPill />}
              </div>
              <SignedAmount value={breakdown.allLeaksFound} tone="rust" />
            </div>
            <ul className="mt-2.5 space-y-2 border-l border-rust/15 pl-3.5">
              <DetailRow
                label="Supplier price increases"
                amount={breakdown.supplierPriceIncreases}
                provisional={breakdown.provisional.supplierPriceIncreases}
              />
              <DetailRow
                label="Electricity above sales growth"
                amount={breakdown.electricityLeak}
                provisional={breakdown.provisional.electricityLeak}
              />
              <DetailRow
                label="Delivery commission above sales growth"
                amount={breakdown.deliveryCommissionLeak}
                provisional={breakdown.provisional.deliveryCommissionLeak}
              />
            </ul>
            <p className="mt-2.5 text-[11px] leading-5 text-ink/45">
              {
                "This line equals “All leaks found” in the leak list. Each cost is counted once."
              }
            </p>
          </div>

          <div className="px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">
                  Buying more
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/45">
                  Not a leak
                </span>
                {breakdown.provisional.buyingMore && <ProvisionalPill />}
              </div>
              <SignedAmount value={breakdown.buyingMore} />
            </div>
          </div>

          <div className="px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">
                  Electricity and delivery commission growth in line with sales
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/45">
                  Not a leak
                </span>
                {breakdown.provisional.overheadGrowthInLine && (
                  <ProvisionalPill />
                )}
              </div>
              <SignedAmount value={breakdown.overheadGrowthInLine} />
            </div>
            <ul className="mt-2.5 space-y-2 border-l border-ink/15 pl-3.5">
              <DetailRow
                label="Electricity in line with sales"
                detail={`Month 0 ${formatRM(month0Electricity)} × ${growthText} sales growth`}
                amount={breakdown.electricityGrowthInLine}
                provisional={breakdown.provisional.electricityGrowthInLine}
              />
              <DetailRow
                label="Delivery commission in line with sales"
                detail={`Month 0 ${formatRM(month0Commission)} × ${growthText} sales growth`}
                amount={breakdown.deliveryCommissionGrowthInLine}
                provisional={
                  breakdown.provisional.deliveryCommissionGrowthInLine
                }
              />
            </ul>
          </div>

          <div className="px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">
                  Rent, payroll and loan changes
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink/45">
                  Not leaks
                </span>
                {breakdown.provisional.rentPayrollLoanChanges && (
                  <ProvisionalPill />
                )}
              </div>
              <SignedAmount value={breakdown.rentPayrollLoanChanges} />
            </div>
            <ul className="mt-2.5 space-y-2 border-l border-ink/15 pl-3.5">
              {breakdown.overheadChanges.map((item) => (
                <DetailRow
                  key={item.category}
                  label={item.label}
                  detail={`${formatRM(item.oldAmount)} → ${formatRM(item.newAmount)}`}
                  amount={item.change}
                  provisional={item.provisional}
                />
              ))}
            </ul>
          </div>

          <div className="px-4 py-4 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-ink">
                  Cost decreases
                </span>
                {breakdown.provisional.costDecreases && <ProvisionalPill />}
              </div>
              <SignedAmount value={breakdown.costDecreases} />
            </div>
            {breakdown.decreaseItems.length > 0 ? (
              <ul className="mt-2.5 space-y-2 border-l border-forest/20 pl-3.5">
                {breakdown.decreaseItems.map((item) => (
                  <DetailRow
                    key={item.id}
                    label={item.label}
                    detail={item.formula}
                    amount={item.amount}
                    provisional={item.provisional}
                  />
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-ink/45">No cost decreases found.</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-t border-ink/15 bg-white/70 px-4 py-3.5 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink/70">
              Total change in monthly outflow
            </span>
            {breakdown.provisional.total && <ProvisionalPill />}
          </div>
          <span className="whitespace-nowrap font-mono text-base font-semibold text-ink">
            {formatSignedRM(breakdown.totalIncreaseInOutflow)}
          </span>
        </div>
      </div>

      {biggestCostIncrease && (
        <section
          aria-label="Biggest cost increase"
          className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-900/80">
              Biggest cost increase
            </p>
            <span className="rounded-full border border-ink/15 bg-white/70 px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-ink/60">
              Not a leak
            </span>
            {biggestCostIncrease.provisional && <ProvisionalPill />}
          </div>
          <p className="mt-2 text-sm leading-6 text-ink/80">
            {biggestCostIncrease.message}
          </p>
          <p className="mt-2 text-[11px] leading-5 text-ink/50">
            {`Month 0 ${formatRM(biggestCostIncrease.oldCost)} → Month 6 ${formatRM(biggestCostIncrease.newCost)}. At ${growthText} growth it would be ${formatRM(biggestCostIncrease.expectedAtSalesGrowth)}. This is not added to Top 3 leaks or All leaks found.`}
          </p>
          <div className="mt-2 empty:hidden">
            <PendingNote titles={biggestCostIncrease.pendingReviewTitles} />
          </div>
        </section>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <div className="rounded-2xl border border-ink/10 bg-paper/65 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/55">
              {`Month ${detail.month0.month} detailed costs`}
            </p>
            {detail.month0.provisionalTotal && <ProvisionalPill />}
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-ink">
            {formatRM(detail.month0.totalCosts)}
          </p>
          <p className="mt-0.5 text-[11px] text-ink/50">
            {`Invoices ${formatRM(detail.month0.invoiceSubtotal)} + overheads ${formatRM(detail.month0.overheadSubtotal)}`}
          </p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-paper/65 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/55">
              {`Month ${detail.month6.month} detailed costs`}
            </p>
            {detail.month6.provisionalTotal && <ProvisionalPill />}
          </div>
          <p className="mt-1 font-mono text-sm font-semibold text-ink">
            {formatRM(detail.month6.totalCosts)}
          </p>
          <p className="mt-0.5 text-[11px] text-ink/50">
            {`Invoices ${formatRM(detail.month6.invoiceSubtotal)} + overheads ${formatRM(detail.month6.overheadSubtotal)}`}
          </p>
        </div>
      </div>

      <p className="mt-2 px-1 text-[11px] leading-5 text-ink/45">
        {breakdown.reconciles
          ? "The breakdown adds up to the change in detailed costs."
          : "The breakdown does not currently match the change in detailed costs."}
      </p>
    </article>
  );
}
