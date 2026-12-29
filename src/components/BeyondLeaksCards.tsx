import { formatRM } from "@/lib/calculations";
import { formatQuantity } from "@/lib/format";
import type { CafeAnalysis } from "@/lib/leakAnalysis";
import { ProvisionalPill } from "@/components/ProvisionalPill";

export function BeyondLeaksCards({ analysis }: { analysis: CafeAnalysis }) {
  const { buyingMoreItems, buyingMore, heroProductMargin, detail, breakdown } =
    analysis;
  const month0InvoiceSubtotal = detail.month0.invoiceSubtotal;
  const buyingMoreSharePct =
    month0InvoiceSubtotal > 0
      ? (buyingMore / month0InvoiceSubtotal) * 100
      : 0;

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <article className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-forest/70">
              Buying more
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
              Cost growth from buying more
            </h2>
          </div>
          <span className="shrink-0 rounded-full border border-ink/10 bg-paper/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/60">
            Not a leak
          </span>
        </div>

        <p className="mt-2 text-sm leading-6 text-ink/60">
          {`Extra spend from buying higher quantities at Month 0 prices, as sales grew ${analysis.salesGrowthPct}%. This is shown separately and never added to leak totals.`}
        </p>

        <ul className="mt-4 divide-y divide-ink/10">
          {buyingMoreItems.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 py-2.5 first:pt-0"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[13px] font-semibold text-ink">
                    {item.item}
                  </span>
                  {item.provisional && <ProvisionalPill />}
                </div>
                <p className="mt-0.5 font-mono text-[10px] leading-4 text-ink/45">
                  {item.formula}
                </p>
                <p className="text-[11px] leading-4 text-ink/40">
                  {item.supplier}
                </p>
              </div>
              <span className="whitespace-nowrap font-mono text-[13px] font-semibold text-ink">
                {`+${formatRM(item.amount)}`}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-auto space-y-2 pt-5">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-paper/65 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                Total from buying more
              </p>
              {breakdown.provisional.buyingMore && <ProvisionalPill />}
            </div>
            <p className="whitespace-nowrap font-mono text-sm font-semibold text-ink">
              {`+${formatRM(buyingMore)}`}
              <span className="font-sans text-xs font-normal text-ink/45">
                /mo
              </span>
            </p>
          </div>
          <p className="px-1 text-[11px] leading-5 text-ink/45">
            {`Equals ${buyingMoreSharePct.toFixed(1)}% of Month ${detail.month0.month} invoice spending (${formatRM(month0InvoiceSubtotal)}), roughly ${Math.round(buyingMoreSharePct)}% in line with sales.`}
          </p>
        </div>
      </article>

      <article className="flex flex-col rounded-3xl border border-forest/10 bg-[#ece5d8]/85 p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
              Hero product
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
              Hero-product margin
            </h2>
          </div>
          <span className="shrink-0 rounded-full border border-ink/10 bg-white/65 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-ink/60">
            Separate from leaks
          </span>
        </div>

        <p className="mt-2 text-sm leading-6 text-ink/65">
          {`${heroProductMargin.name} · Month ${heroProductMargin.month}. Kept apart from the leak list and never added to any leak total.`}
        </p>

        <div className="mt-5 rounded-2xl border border-ink/10 bg-white/70 px-4 py-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/50">
            Margin per cup
          </p>
          <p className="mt-1 font-serif text-4xl font-semibold leading-tight tracking-[-0.02em] text-ink">
            {`${formatRM(heroProductMargin.marginPerCup)} `}
            <span className="font-sans text-base font-medium text-ink/55">
              {`(${heroProductMargin.marginPct.toFixed(1)}%)`}
            </span>
          </p>
          <p className="mt-2 font-mono text-[11px] leading-5 text-ink/55">
            {`${formatRM(heroProductMargin.pricePerCup)} price − ${formatRM(heroProductMargin.ingredientCostPerCup)} ingredient cost = ${formatRM(heroProductMargin.marginPerCup)}`}
          </p>
        </div>

        <div className="mt-3 rounded-2xl border border-ink/10 bg-white/70 px-4 py-4">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/50">
            {`Monthly margin · ${formatQuantity(heroProductMargin.monthlyCups)} cups`}
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold leading-tight tracking-[-0.02em] text-forest">
            {formatRM(heroProductMargin.monthlyMargin)}
          </p>
          <p className="mt-2 font-mono text-[11px] leading-5 text-ink/55">
            {`${formatRM(heroProductMargin.marginPerCup)} per cup × ${formatQuantity(heroProductMargin.monthlyCups)} cups = ${formatRM(heroProductMargin.monthlyMargin)}`}
          </p>
        </div>
      </article>
    </div>
  );
}
