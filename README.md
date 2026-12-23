# NEXUS FINANCE — Credit Card Transaction & Customer Intelligence

A client-side fintech analytics and historical fraud-label intelligence dashboard built with React, Vite, TypeScript, Tailwind CSS, Three.js / React Three Fiber, Framer Motion, Recharts, `d3-geo` (`us-atlas`), and PapaParse.

All CSV parsing, PII masking, statistical outlier calculations, charts, and exports run locally in the browser with no external backend.

## Features

- **3D Metallic Credit Card Hero** (`Three.js` / `@react-three/fiber` / `@react-three/drei`) with procedural HTML5 Canvas PBR textures (brushed titanium grain, guilloché pattern, raised palladium-gold EMV chip, studio softbox lighting, orbital rings, reduced-motion support). Zero AI-generated images.
- **Executive Overview**: 6 animated KPI cards with sparklines and dynamic period deltas, Daily/Monthly trend toggle, Category Distribution (Bars/Donut), Fraud vs Legitimate split, Top Merchants, and Hourly Activity.
- **Customer Analytics**: Age distribution, gender-wise spending, average ticket by age group, transaction frequency histogram, dynamic percentile spending segmentation, Top 10 customers, and Top cities.
- **Transaction Analytics**: Monthly/daily/hourly trends, amount distribution histogram, merchant & category spend, interactive US Census choropleth map (`us-atlas` + `d3-geo`) with state cross-filtering, and sortable/searchable transaction ledger with portaled row detail modal and CSV export.
- **Fraud Intelligence**: Retrospective analysis clearly distinguishing confirmed dataset labels (`is_fraud = 1`) from exploratory category-normalized statistical outliers (z-score), with zero claims of live bank alerting.
- **Reports & Insights**: Dynamically computed executive observations, printable report styling (`@media print`), and 4 CSV export options.
- **Dataset Management**: Drag-and-drop PapaParse uploader supporting `final_dataset.csv`, `customer_summary.csv`, and raw Sparkov `fraudTrain.csv` / `fraudTest.csv` (with automatic PII stripping, `•••• XXXX` card masking, and 120,000-row streaming cap), missing-value audit reports, and restore defaults.
- **Settings**: Dark/Light theme, 3D ambient backdrop toggle, reduced motion override, synthetic `fraud_` merchant prefix cleaning toggle, currency precision, and z-score outlier threshold control.

## Included Anonymized Dataset

Located in `public/data/` (zero personal identifiers or card numbers):
- `final_dataset.csv`: `11,705` transactions (`2019-01-01` to `2019-01-07`), `19` columns, `0` nulls, `$804,897.62` gross spend, `48` labelled fraud (`0.410%`).
- `customer_summary.csv`: `906` customer profiles, `10` columns, `0` nulls.

## Getting Started

```bash
npm install
npm run dev      # Start local dev server
npm run build    # TypeScript check + production build
npm run preview  # Serve dist/ locally
```

## Privacy & Disclosure

- All analytics and CSV exports run locally in your browser.
- Raw card numbers, names, addresses, and DOB fields are masked or excluded immediately during ingest.
- Fraud indicators reflect static historical CSV labels (`is_fraud`) and exploratory statistical z-scores — not real-time payment authorization or bank alerts.
