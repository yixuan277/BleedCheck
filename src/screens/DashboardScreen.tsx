import Link from "next/link";
import { ReviewQueue } from "@/components/ReviewQueue";
import { TrustLedger } from "@/components/TrustLedger";
import {
  DEMO_CAFE_NAME,
  SAMPLE_MONTH_INPUTS,
  SAMPLE_PROFIT_LEAKS,
  SAMPLE_STARTING_CASH,
} from "@/data/sampleData";
import {
  buildCashProjection,
  buildVerdict,
  calculateCashBufferDays,
  calculateRunwayMonths,
  formatRM,
  formatRunwayMonths,
  roundTo,
} from "@/lib/calculations";

const projection = buildCashProjection(
  SAMPLE_MONTH_INPUTS,
  SAMPLE_STARTING_CASH,
);
const month0 = projection[0];
const month6 = projection[projection.length - 1];

const verdict = buildVerdict(projection);

const bufferMonth0 = calculateCashBufferDays(
  month0.cashBalance,
  month0.outflow,
);
const bufferMonth6 = calculateCashBufferDays(
  month6.cashBalance,
  month6.outflow,
);
const bufferMonth0Days = Math.round(bufferMonth0);
const bufferMonth6Days = Math.round(bufferMonth6);

const runwayMonth0 = calculateRunwayMonths(
  month0.cashBalance,
  month0.sales,
  month0.outflow,
);
const runwayMonth6 = calculateRunwayMonths(
  month6.cashBalance,
  month6.sales,
  month6.outflow,
);

const totalMonthlyLeaks = SAMPLE_PROFIT_LEAKS.reduce(
  (total, leak) => total + leak.monthlyAmount,
  0,
);

const month6Net = month6.outflow - month6.sales;

export function DashboardScreen() {
  const runwayMonth6IsLoss =
    runwayMonth6 !== null ? `${roundTo(runwayMonth6, 1).toFixed(1)}` : null;
  const runwayMonth0Text =
    runwayMonth0 === null
      ? "Not currently losing cash"
      : formatRunwayMonths(runwayMonth0);

  return (
    <div className="mx-auto max-w-6xl px-5 pb-4 pt-8 sm:px-8 sm:pt-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-forest/70">
            Leak X-Ray · {DEMO_CAFE_NAME}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
            Leak X-Ray
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink/60 sm:text-[15px]">
            Six months of synthetic cash flow, three sample profit leaks, and
            the uncertain numbers that need a human check.
          </p>
        </div>

        <Link
          href="/simulator"
          className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-cream shadow-[0_16px_30px_-20px_rgba(15,45,38,0.95)] transition hover:bg-forest-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          Open Recovery Simulator
          <svg
            viewBox="0 0 20 20"
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 10h12M11 5l5 5-5 5" />
          </svg>
        </Link>
      </div>

      <section
        aria-label="Cash verdict"
        className="relative mt-7 overflow-hidden rounded-3xl bg-forest px-6 py-7 text-cream shadow-[0_34px_70px_-42px_rgba(15,45,38,0.95)] sm:px-8 sm:py-8"
      >
        <span
          aria-hidden="true"
          className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-cream/10 bg-cream/[0.04]"
        />
        <span
          aria-hidden="true"
          className="absolute -right-4 -top-8 h-40 w-40 rounded-full bg-sun/10"
        />

        <div className="relative flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-sun/30 bg-sun/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-sun">
            <span className="h-1.5 w-1.5 rounded-full bg-sun" aria-hidden="true" />
            Verdict
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cream/45">
            {`Month ${month0.month} → Month ${month6.month}`}
          </span>
        </div>

        <p className="relative mt-4 max-w-4xl text-balance font-serif text-[1.85rem] font-medium leading-[1.2] tracking-[-0.015em] text-cream sm:text-[2.3rem]">
          {verdict}
        </p>
      </section>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <article className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-forest/70">
                Cash Buffer Days
              </p>
              <p className="mt-1 text-sm font-medium text-ink/70">
                How long cash lasts if sales stop
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-forest/15 bg-sage/60 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-forest">
              {`Month ${month6.month}`}
            </span>
          </div>

          <p className="mt-7 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span className="font-serif text-6xl font-semibold leading-none tracking-[-0.04em] text-forest sm:text-7xl">
              {bufferMonth6Days}{" "}
              <span className="font-sans text-2xl font-medium tracking-normal text-ink/70">
                days,
              </span>
            </span>
            <span className="text-sm font-medium text-ink/55">
              {`was ${bufferMonth0Days} in Month ${month0.month}`}
            </span>
          </p>

          <div className="mt-auto pt-8">
            <div className="rounded-2xl bg-paper/65 px-4 py-3.5 text-xs leading-5 text-ink/55">
              <span className="font-semibold text-ink/70">
                How it is worked out:
              </span>{" "}
              {`${formatRM(month6.cashBalance, 0)} cash ÷ (${formatRM(month6.outflow, 0)} monthly outflow ÷ 30) = ${bufferMonth6.toFixed(1)} days, rounded to ${bufferMonth6Days}.`}
            </div>
          </div>
        </article>

        <article className="flex flex-col rounded-3xl border border-forest/10 bg-[#ece5d8]/85 p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
                Runway
              </p>
              <p className="mt-1 text-sm font-medium text-ink/70">
                How long cash lasts at the current monthly loss
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
              <span className="rounded-full border border-ink/10 bg-white/60 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60">
                {`Month ${month6.month}`}
              </span>
              <span className="rounded-full border border-rust/20 bg-white/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-rust">
                Estimate
              </span>
            </div>
          </div>

          <p className="mt-7">
            {runwayMonth6IsLoss !== null ? (
              <span className="font-serif text-6xl font-semibold leading-none tracking-[-0.04em] text-ink sm:text-7xl">
                {runwayMonth6IsLoss}{" "}
                <span className="font-sans text-2xl font-medium tracking-normal text-ink/70">
                  months
                </span>
              </span>
            ) : (
              <span className="font-serif text-4xl font-semibold leading-tight tracking-[-0.03em] text-forest">
                Not currently losing cash
              </span>
            )}
          </p>

          <p className="mt-3 text-sm font-medium text-ink/60">
            {`Month ${month0.month}: `}
            <span
              className={
                runwayMonth0 === null
                  ? "font-semibold text-forest"
                  : "font-semibold text-ink"
              }
            >
              {runwayMonth0Text}
            </span>
          </p>

          <div className="mt-6 rounded-2xl border border-ink/10 bg-white/65 px-4 py-3.5">
            <p className="text-sm font-medium leading-6 text-ink/80">
              Estimate. Assumes this month&apos;s loss continues at the same
              rate.
            </p>
            {runwayMonth6 !== null && (
              <p className="mt-1.5 text-xs leading-5 text-ink/50">
                {`${formatRM(month6.cashBalance, 0)} cash ÷ ${formatRM(month6Net, 0)} monthly loss (${formatRM(month6.outflow, 0)} outflow − ${formatRM(month6.sales, 0)} sales) = ${runwayMonth6IsLoss} months.`}
              </p>
            )}
          </div>
        </article>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <article className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
                Where money leaks
              </p>
              <h2 className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink">
                Top 3 profit leaks
              </h2>
            </div>
            <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-amber-800">
              Sample data
            </span>
          </div>

          <p className="mt-2 text-sm leading-6 text-ink/60">
            Illustrative leaks from the Sample Cafe&apos;s synthetic paperwork.
          </p>

          <ol className="mt-4 divide-y divide-ink/10">
            {SAMPLE_PROFIT_LEAKS.map((leak, index) => (
              <li key={leak.id} className="flex gap-3.5 py-4 first:pt-2">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink/10 bg-paper/70 font-mono text-[10px] text-ink/50">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h3 className="text-[15px] font-semibold text-ink">
                      {leak.title}
                    </h3>
                    <span className="whitespace-nowrap font-mono text-[13px] font-semibold text-rust">
                      {`+${formatRM(leak.monthlyAmount, 0)}`}
                      <span className="font-normal text-ink/45">/mo</span>
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-6 text-ink/55">
                    {leak.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-auto pt-5">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-rust/15 bg-rust/[0.06] px-4 py-3.5">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-rust/80">
                  Combined sample leak
                </p>
                <p className="mt-0.5 text-xs text-ink/50">Sample data only</p>
              </div>
              <p className="whitespace-nowrap font-mono text-base font-semibold text-rust-deep">
                {`+${formatRM(totalMonthlyLeaks, 0)}`}
                <span className="font-sans text-xs font-normal text-ink/45">
                  /mo
                </span>
              </p>
            </div>
          </div>
        </article>

        <div className="lg:col-span-7">
          <ReviewQueue />
        </div>
      </div>

      <div className="mt-5">
        <TrustLedger />
      </div>
    </div>
  );
}
