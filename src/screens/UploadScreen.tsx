import Link from "next/link";

type UploadZoneProps = {
  title: string;
  description: string;
  formats: string;
  tone: "rust" | "forest";
  icon: "documents" | "table";
};

function UploadZone({ title, description, formats, tone, icon }: UploadZoneProps) {
  const toneClasses =
    tone === "rust"
      ? "bg-rust/10 text-rust"
      : "bg-forest/10 text-forest";

  return (
    <div
      role="group"
      aria-label={`${title} upload placeholder`}
      className="flex min-h-[232px] flex-col items-center justify-center rounded-2xl border border-dashed border-ink/20 bg-paper/45 px-5 py-7 text-center"
    >
      <span
        className={`grid h-12 w-12 place-items-center rounded-2xl ${toneClasses}`}
      >
        {icon === "documents" ? (
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 3.5h7l4 4V20.5H7V3.5Z" />
            <path d="M14 3.5v4h4" />
            <path d="M9.5 12h6M9.5 15h6M9.5 18h3.5" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
            <path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15" />
          </svg>
        )}
      </span>
      <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-[15rem] text-sm leading-6 text-ink/55">
        {description}
      </p>
      <span className="mt-4 rounded-full border border-ink/10 bg-white/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-ink/50">
        {formats} · Placeholder
      </span>
    </div>
  );
}

const SAMPLE_HIGHLIGHTS = [
  "A six-month cash verdict",
  "Three uncertain invoice items to review",
  "A one-drink pricing simulator",
];

export function UploadScreen() {
  return (
    <div className="mx-auto max-w-6xl px-5 pb-4 pt-10 sm:px-8 sm:pt-16">
      <div className="max-w-3xl">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-forest/70">
          <span className="h-1.5 w-1.5 rounded-full bg-sun" aria-hidden="true" />
          Cash leak diagnostic for cafes in Malaysia
        </p>
        <h1 className="mt-5 font-serif text-[2.75rem] font-semibold leading-[0.98] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.35rem]">
          Your sales are up.
          <br />
          <span className="font-normal italic text-forest">
            So why is cash down?
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-7 text-ink/65 sm:text-lg sm:leading-8">
          BleedCheck AI turns messy cafe paperwork into a clear cash verdict.
          Add your invoices, bills and sales — or explore the Sample Cafe first.
        </p>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        <section
          aria-labelledby="upload-heading"
          className="rounded-3xl border border-ink/10 bg-white/80 p-4 shadow-[0_28px_70px_-55px_rgba(29,41,35,0.6)] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-rust">
                Add documents
              </p>
              <h2
                id="upload-heading"
                className="mt-1 font-serif text-2xl font-semibold tracking-[-0.01em] text-ink"
              >
                Start with your paperwork
              </h2>
            </div>
            <span className="rounded-full border border-ink/10 bg-paper/70 px-3 py-1 font-mono text-[11px] text-ink/55">
              Upload placeholders
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <UploadZone
              title="Invoices & bills"
              description="Supplier invoices, utility bills and receipts."
              formats="PDF, JPG or PNG"
              tone="rust"
              icon="documents"
            />
            <UploadZone
              title="Sales CSV"
              description="Your monthly sales export with items and cups sold."
              formats="CSV"
              tone="forest"
              icon="table"
            />
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/85 px-4 py-3.5">
            <svg
              viewBox="0 0 20 20"
              className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10 2.5 16.5 5v4.7c0 3.5-2.6 6.5-6.5 7.8-3.9-1.3-6.5-4.3-6.5-7.8V5L10 2.5Z" />
              <path d="M10 7.2v3.4M10 13.2h.01" />
            </svg>
            <div>
              <p className="text-sm font-semibold text-amber-950">
                Test with synthetic or anonymised documents only
              </p>
              <p className="mt-0.5 text-xs leading-5 text-amber-900/70">
                File uploads are switched off in this skeleton; nothing is sent
                anywhere.
              </p>
            </div>
          </div>
        </section>

        <aside className="relative flex flex-col overflow-hidden rounded-3xl bg-forest p-6 text-cream shadow-[0_30px_70px_-45px_rgba(15,45,38,0.95)] sm:p-7">
          <span
            aria-hidden="true"
            className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-cream/10 bg-cream/[0.04]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-6 -top-8 h-36 w-36 rounded-full bg-sun/10"
          />

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-sun/30 bg-sun/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-sun">
              Sample Cafe
            </span>
            <h2 className="mt-5 font-serif text-[2rem] font-semibold leading-[1.05] tracking-[-0.02em]">
              See the whole story in one demo.
            </h2>
            <p className="mt-3 text-sm leading-6 text-cream/65">
              Follow a fictional cafe through six months of synthetic numbers —
              no upload or sign-up needed.
            </p>

            <ul className="mt-6 space-y-3">
              {SAMPLE_HIGHLIGHTS.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-start gap-2.5 text-sm leading-6 text-cream/80"
                >
                  <svg
                    viewBox="0 0 16 16"
                    className="mt-1 h-3.5 w-3.5 shrink-0 text-sun"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m3 8.4 3.1 3.1L13 4.6" />
                  </svg>
                  {highlight}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mt-8 lg:mt-auto lg:pt-9">
            <Link
              href="/dashboard"
              className="group flex w-full items-center justify-between rounded-2xl bg-sun px-5 py-4 text-sm font-semibold text-forest-dark shadow-[0_16px_30px_-20px_rgba(0,0,0,0.8)] transition hover:bg-[#f2c65d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cream"
            >
              Try Sample Cafe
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
            <p className="mt-3 text-center font-mono text-[10px] uppercase tracking-[0.16em] text-cream/40">
              100% synthetic data
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
