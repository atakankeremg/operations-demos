# Operations Demos

Ten interactive operations applications built with React 19 and TypeScript. Each one models a
complete business workflow end to end — not a static mock-up — with state, validation, audit
trails and role-specific screens. The interface is bilingual (Turkish / English) and switchable
inside every demo.

> **All data is fictional.** Every company, person, project, figure and record in this repository
> is invented for demonstration purposes. Any resemblance to real organisations or people is
> coincidental.

## Demos

| # | Demo | Domain | What the workflow covers |
|---|------|--------|--------------------------|
| 01 | **Kapsam** | Construction estimating & procurement | Project portfolio, estimate revisions, field progress and purchase decisions in one controlled chain |
| 02 | **Mihenk** | Calibration & measurement assurance | Device registry, measurement results, tolerance decisions and verified certificates |
| 03 | **Denge** | ERP integration control | Finds system mismatches, assigns them, reconciles and safely reprocesses only valid records |
| 04 | **UptimeOS** | Equipment reliability & maintenance | Links a critical equipment signal to a failure report, work order, spare parts and close-out |
| 05 | **Vade** | Receivables & collections | Aging-based prioritisation, promise-to-pay tracking and disputed invoice handling |
| 06 | **Raf** | Warehouse cycle counts & variances | Recounts out-of-tolerance items, separates pending movements and posts only real losses |
| 07 | **Marj** | Quote pricing & margin approval | Calculates quote margins, flags lines below floor price and routes approval to the right level |
| 08 | **Yelkovan** | Wind farm asset control | Traces a production drop to a single turbine, logs the loss, plans maintenance and recommissions it |
| 09 | **Debi** | Water network loss control | Narrows non-revenue water down to a pipeline, isolates it, dispatches a crew and closes the repair |
| 10 | **Kalkış** | Aircraft turnaround control | Flight and turnaround records, service tasks and coded delays with a live departure estimate |

## How it works

- **Self-contained:** every demo runs entirely in the browser. There is no backend; state is kept in
  `localStorage`, and each demo has a reset action that restores the seed data.
- **Lazy-loaded:** the landing page loads nothing but itself. A demo's code (and its UI library) is
  fetched only when that demo is opened.
- **Always current:** seed records are written against a fixed scenario date and shifted to today on
  load (`src/demo-kit/clock.ts`), so due dates, overdue counts and timelines stay meaningful.
- **Shared kit:** `src/demo-kit` holds the common pieces — motion primitives, sortable tables,
  persisted user preferences and shared UI styles.
- **UI libraries:** demos intentionally use different design systems — Ant Design, IBM Carbon and
  Fluent UI — alongside hand-written CSS.

## Tech stack

React 19 · TypeScript · Vite 7 · Ant Design 6 · IBM Carbon · Fluent UI 9 · Sass · Day.js · jsPDF

## Getting started

Requires Node.js 20 or newer.

```bash
npm ci
npm run dev        # development server
npm run build      # production build into dist/
npm run preview    # serve the production build
npm run typecheck  # TypeScript check
```

Routes use the hash: `#/demo/<demo-id>/<view>`, for example `#/demo/uptimeos/overview`.

## Project structure

```
src/
  main.ts          landing page and demo router
  demo-kit/        shared utilities and styles
  kapsam/ mihenk/ denge/ uptimeos/ vade/ raf/ marj/ yelkovan/ debi/ kalkis/
public/
  assets/ uptimeos/  demo imagery and map
  fonts/             self-hosted Manrope and DM Mono
```

## Licences

- Source code: [MIT](LICENSE).
- Fonts: Manrope and DM Mono, SIL Open Font License 1.1.
- Map of Türkiye's provinces (`public/assets/maps/turkey-provinces.svg`): Wikimedia Commons,
  "Turkey provinces blank.svg", CC BY-SA 3.0.
