# BleedCheck AI — front-end skeleton

A three-screen Next.js demo that helps independent cafe owners in Malaysia see why their cash is shrinking. It uses synthetic data only: no login, database, backend, chat or real AI.

## Run it

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Screens

- `/` — Upload placeholders for invoices/bills and a sales CSV, plus **Try Sample Cafe**.
- `/dashboard` — Leak X-Ray: verdict, Cash Buffer Days, Runway, Top 3 profit leaks, Review queue and Trust Ledger.
- `/simulator` — Recovery Simulator: one-drink price test with estimated monthly profit change and break-even volume drop.

Approvals and edits are saved in the browser's `localStorage` so they survive navigation and reloads. **Reset demo** in the header clears them and restores the sample data.

## Useful commands

```bash
npm test        # calculation unit tests (Vitest)
npm run lint    # ESLint
npm run build   # production build
npm start       # serve the production build
```

## Where things live

| Path | What it does |
| --- | --- |
| `src/data/sampleData.ts` | Sample cafe months, profit leaks, review items and simulator defaults |
| `src/lib/calculations.ts` | Cash projection, buffer days, runway, verdict and simulator formulas |
| `src/lib/format.ts` | Ringgit, review value and timestamp formatting |
| `src/state/DemoProvider.tsx` | Shared review, Trust Ledger and simulator state, with `localStorage` persistence |
| `src/app/` | Next.js App Router pages: `/`, `/dashboard`, `/simulator` |
| `src/screens/` | The three screen layouts |
| `src/components/` | Header, footer, Review queue and Trust Ledger |
| `tests/calculations.test.ts` | Unit tests for the calculation rules |

Demo using synthetic data. Not certified financial or accounting advice.
