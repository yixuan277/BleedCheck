export function ProvisionalPill({ label = "Provisional" }: { label?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-amber-900">
      {label}
    </span>
  );
}

export function PendingNote({ titles }: { titles: string[] }) {
  if (titles.length === 0) {
    return null;
  }

  return (
    <p className="rounded-xl border border-amber-300/60 bg-amber-50/80 px-3 py-2 text-[11px] leading-5 text-amber-950">
      <span className="font-semibold">Provisional.</span> Waiting on review:{" "}
      {titles.join(", ")}.
    </p>
  );
}
