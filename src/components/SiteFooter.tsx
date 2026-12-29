export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-ink/10 bg-white/25">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-6 text-sm text-ink/60 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>Demo using synthetic data. Not certified financial or accounting advice.</p>
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/40">
          BleedCheck AI · Sample Cafe
        </p>
      </div>
    </footer>
  );
}
