"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import {
  DEMO_CAFE_NAME,
  SIMULATOR_LIMITS,
} from "@/data/sampleData";
import {
  formatRM,
  formatSignedRM,
  roundTo,
  simulateDrinkChange,
} from "@/lib/calculations";
import { useDemo } from "@/state/DemoProvider";

type NumberFieldProps = {
  id: string;
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint: string;
  prefix?: string;
  suffix?: string;
  step?: number;
};

function rangeProgressStyle(value: number, max: number): CSSProperties {
  const percentage =
    max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return { "--range-progress": `${percentage}%` } as CSSProperties;
}

function NumberField({
  id,
  label,
  value,
  onChange,
  hint,
  prefix,
  suffix,
  step = 1,
}: NumberFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-ink/80">
        {label}
      </label>
      <div className="relative mt-1.5">
        {prefix && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-ink/40">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={0}
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(event) => {
            const parsed = Number(event.target.value);
            onChange(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
          }}
          className={`w-full rounded-xl border border-ink/15 bg-paper/45 py-3 text-base font-semibold text-ink outline-none transition focus:border-forest focus:bg-white focus:ring-2 focus:ring-forest/15 ${
            prefix ? "pl-11" : "pl-3.5"
          } ${suffix ? "pr-14" : "pr-3.5"}`}
        />
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-ink/40">
            {suffix}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-xs leading-5 text-ink/50">{hint}</p>
    </div>
  );
}

export function SimulatorScreen() {
  const { simulator, updateSimulator } = useDemo();

  const result = simulateDrinkChange(simulator);
  const profitChange = result.monthlyProfitChange;
  const isFlat = Math.abs(roundTo(profitChange, 2)) === 0;
  const isPositive = profitChange > 0;

  const breakEven = result.breakEvenVolumeDropPct;
  const breakEvenText =
    breakEven === null ? "—" : `${roundTo(breakEven, 1).toFixed(1)}%`;

  const priceIncreaseLabel =
    simulator.priceIncrease > 0
      ? `+${formatRM(simulator.priceIncrease, 2)}`
      : formatRM(0, 2);

  let breakEvenNote: string;
  if (breakEven === null) {
    breakEvenNote =
      "Set a price above ingredient cost to calculate a break-even volume drop.";
  } else if (Math.abs(simulator.expectedVolumeDropPct - breakEven) < 0.05) {
    breakEvenNote = `Your expected ${simulator.expectedVolumeDropPct}% drop is right at break-even (${breakEvenText}).`;
  } else if (simulator.expectedVolumeDropPct < breakEven) {
    breakEvenNote = `Your expected ${simulator.expectedVolumeDropPct}% drop is below break-even (${breakEvenText}).`;
  } else {
    breakEvenNote = `Your expected ${simulator.expectedVolumeDropPct}% drop is above break-even (${breakEvenText}).`;
  }

  return (
    <div className="mx-auto max-w-6xl px-5 pb-4 pt-8 sm:px-8 sm:pt-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-forest/70">
            Recovery Simulator · {DEMO_CAFE_NAME}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
            Recovery Simulator
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink/60 sm:text-[15px]">
            What if a small price change could protect your cash buffer? Test
            one drink at a time. These results are estimates, not forecasts.
          </p>
        </div>

        <Link
          href="/dashboard"
          className="group inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-ink/15 bg-white/65 px-5 py-3 text-sm font-semibold text-ink/75 transition hover:border-ink/30 hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
        >
          <svg
            viewBox="0 0 20 20"
            className="h-4 w-4 transition-transform group-hover:-translate-x-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M16 10H4M9 5l-5 5 5 5" />
          </svg>
          Back to Leak X-Ray
        </Link>
      </div>

      <div className="mt-7 grid gap-5 lg:grid-cols-[1.06fr_0.94fr] lg:items-start">
        <section
          aria-labelledby="drink-inputs-heading"
          className="rounded-3xl border border-ink/10 bg-white p-5 shadow-[0_24px_60px_-48px_rgba(29,41,35,0.55)] sm:p-7"
        >
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage font-mono text-[11px] font-semibold text-forest">
              01
            </span>
            <div>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-forest/65">
                The drink today
              </p>
              <h2
                id="drink-inputs-heading"
                className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink"
              >
                Your menu item
              </h2>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <NumberField
              id="drink-price"
              label="Price"
              prefix="RM"
              value={simulator.price}
              step={0.1}
              onChange={(price) => updateSimulator({ price })}
              hint="What you charge for one cup."
            />
            <NumberField
              id="ingredient-cost"
              label="Ingredient cost"
              prefix="RM"
              value={simulator.ingredientCost}
              step={0.1}
              onChange={(ingredientCost) =>
                updateSimulator({ ingredientCost })
              }
              hint="Ingredients only, per cup."
            />
            <div className="sm:col-span-2">
              <NumberField
                id="monthly-cups"
                label="Monthly cups sold"
                suffix="cups"
                value={simulator.monthlyCups}
                step={10}
                onChange={(monthlyCups) =>
                  updateSimulator({ monthlyCups })
                }
                hint="Average number of cups sold in a month."
              />
            </div>
          </div>

          <div className="mt-8 border-t border-ink/10 pt-7">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sun/35 font-mono text-[11px] font-semibold text-forest-dark">
                02
              </span>
              <div>
                <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-rust">
                  Try a change
                </p>
                <h2 className="font-serif text-xl font-semibold tracking-[-0.01em] text-ink">
                  Test a price move
                </h2>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="price-increase"
                  className="text-sm font-medium text-ink/80"
                >
                  Price increase
                </label>
                <output
                  htmlFor="price-increase"
                  className="rounded-full bg-forest px-3 py-1 font-mono text-xs font-semibold text-cream"
                >
                  {priceIncreaseLabel}
                </output>
              </div>
              <input
                id="price-increase"
                type="range"
                min={0}
                max={SIMULATOR_LIMITS.priceIncreaseMax}
                step={SIMULATOR_LIMITS.priceIncreaseStep}
                value={simulator.priceIncrease}
                onChange={(event) =>
                  updateSimulator({ priceIncrease: Number(event.target.value) })
                }
                style={rangeProgressStyle(
                  simulator.priceIncrease,
                  SIMULATOR_LIMITS.priceIncreaseMax,
                )}
                className="range-slider mt-3"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-ink/40">
                <span>RM0</span>
                <span>
                  +{formatRM(SIMULATOR_LIMITS.priceIncreaseMax, 2)}
                </span>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between gap-4">
                <label
                  htmlFor="expected-drop"
                  className="text-sm font-medium text-ink/80"
                >
                  Expected drop in cups sold
                </label>
                <output
                  htmlFor="expected-drop"
                  className="rounded-full bg-forest px-3 py-1 font-mono text-xs font-semibold text-cream"
                >
                  {simulator.expectedVolumeDropPct}%
                </output>
              </div>
              <input
                id="expected-drop"
                type="range"
                min={0}
                max={SIMULATOR_LIMITS.expectedVolumeDropMaxPct}
                step={SIMULATOR_LIMITS.expectedVolumeDropStepPct}
                value={simulator.expectedVolumeDropPct}
                onChange={(event) =>
                  updateSimulator({
                    expectedVolumeDropPct: Number(event.target.value),
                  })
                }
                style={rangeProgressStyle(
                  simulator.expectedVolumeDropPct,
                  SIMULATOR_LIMITS.expectedVolumeDropMaxPct,
                )}
                className="range-slider mt-3"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-ink/40">
                <span>0% · same cups</span>
                <span>{SIMULATOR_LIMITS.expectedVolumeDropMaxPct}% fewer</span>
              </div>
            </div>
          </div>
        </section>

        <aside
          aria-labelledby="simulator-results-heading"
          className="relative overflow-hidden rounded-3xl bg-forest p-6 text-cream shadow-[0_34px_70px_-42px_rgba(15,45,38,0.95)] sm:p-8 lg:sticky lg:top-28"
        >
          <span
            aria-hidden="true"
            className="absolute -right-20 -top-24 h-72 w-72 rounded-full border border-cream/10 bg-cream/[0.04]"
          />
          <span
            aria-hidden="true"
            className="absolute -right-4 -top-8 h-40 w-40 rounded-full bg-sun/10"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <p
              id="simulator-results-heading"
              className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-cream/55"
            >
              Your what-if
            </p>
            <span className="rounded-full border border-sun/35 bg-sun/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-sun">
              Estimate
            </span>
          </div>

          <div className="relative mt-7">
            <p className="text-sm font-medium text-cream/70">
              Estimated monthly profit change
            </p>
            <p
              className={`mt-2 font-serif text-5xl font-semibold leading-none tracking-[-0.03em] sm:text-6xl ${
                isFlat
                  ? "text-cream"
                  : isPositive
                    ? "text-[#d8efc5]"
                    : "text-[#ffb8a2]"
              }`}
            >
              {formatSignedRM(profitChange, 2)}
            </p>
            <p className="mt-4 text-sm leading-6 text-cream/70">
              At your expected{" "}
              <strong className="font-semibold text-cream">
                {simulator.expectedVolumeDropPct}%
              </strong>{" "}
              drop in cups sold, monthly profit on this drink is estimated to{" "}
              {isFlat ? (
                "stay about the same."
              ) : (
                <>
                  {isPositive ? "rise" : "fall"} by{" "}
                  <strong className="font-semibold text-cream">
                    {formatRM(Math.abs(profitChange))}
                  </strong>
                  .
                </>
              )}
            </p>
          </div>

          <div className="relative my-7 h-px bg-cream/15" />

          <div className="relative">
            <p className="text-sm font-medium text-cream/70">
              Estimated break-even volume drop
            </p>
            <p className="mt-2 font-serif text-4xl font-semibold leading-none tracking-[-0.02em] text-cream sm:text-5xl">
              {breakEvenText}
            </p>
            <p className="mt-3 text-sm leading-6 text-cream/65">
              The largest drop in cups sold before this price increase stops
              adding profit.
            </p>
            <p className="mt-5 rounded-2xl border border-cream/10 bg-cream/[0.07] px-4 py-3 text-sm leading-6 text-cream/80">
              {breakEvenNote}
            </p>
          </div>

          <p className="relative mt-6 border-t border-cream/15 pt-4 text-xs leading-5 text-cream/50">
            Estimates only. Assumes ingredient cost per cup stays the same and
            no other costs or sales change.
          </p>
        </aside>
      </div>
    </div>
  );
}
