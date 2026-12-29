"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDemo } from "@/state/DemoProvider";

const NAV_ITEMS = [
  { href: "/", label: "Upload" },
  { href: "/dashboard", label: "Leak X-Ray" },
  { href: "/simulator", label: "Simulator" },
] as const;

function isActiveRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const { resetDemo } = useDemo();

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 sm:px-8">
        <Link
          href="/"
          aria-label="BleedCheck AI home"
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
        >
          <span className="grid h-10 w-10 place-items-center rounded-[14px] bg-forest text-cream shadow-[0_8px_18px_-10px_rgba(23,63,53,0.9)]">
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4.5 8.5h11v5.2a4.3 4.3 0 0 1-4.3 4.3H8.8a4.3 4.3 0 0 1-4.3-4.3V8.5Z" />
              <path d="M15.5 10.2h1.6a2.4 2.4 0 0 1 0 4.8h-1.6" />
              <path d="M8 3.8c.9.9.9 1.8 0 2.7M11.8 3.8c.9.9.9 1.8 0 2.7" />
            </svg>
          </span>
          <span className="leading-none">
            <span className="flex items-baseline gap-1.5">
              <span className="font-serif text-[1.45rem] font-semibold tracking-[-0.02em] text-ink">
                BleedCheck
              </span>
              <span className="rounded-md bg-sun px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-forest-dark">
                AI
              </span>
            </span>
            <span className="mt-1.5 block font-mono text-[9px] uppercase tracking-[0.2em] text-ink/45">
              Cash leak finder
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="order-3 flex w-full items-center rounded-full border border-ink/10 bg-white/65 p-1 sm:order-none sm:ml-auto sm:w-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActiveRoute(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex-1 whitespace-nowrap rounded-full px-3 py-2 text-center text-[13px] font-medium transition-colors sm:flex-none sm:px-4 ${
                  active
                    ? "bg-forest text-cream shadow-sm"
                    : "text-ink/60 hover:bg-white hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={resetDemo}
          title="Clear saved approvals, edits and the Trust Ledger, and restore the sample data"
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white/55 px-3.5 py-2 text-[13px] font-medium text-ink/70 transition hover:border-ink/30 hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:ml-0"
        >
          <svg
            viewBox="0 0 20 20"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4.2 7.2A6.3 6.3 0 1 1 3.8 11" />
            <path d="M4.2 3.6v3.8h3.9" />
          </svg>
          Reset demo
        </button>
      </div>
    </header>
  );
}
