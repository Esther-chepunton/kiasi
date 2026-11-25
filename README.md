# Kiasi

Personal finance for M-Pesa users. Import an M-Pesa statement (PDF, Excel or CSV, including
password-protected files) and Kiasi turns it into a clear picture of where your money goes:
spending by category, weekly and monthly trends, projections and what-if scenarios.

**Live demo: [kiasi-nine.vercel.app](https://kiasi-nine.vercel.app)**. Click **Explore the demo account**
for three months of made-up M-Pesa activity, or create an account and import the sample statement
(the "download a made-up sample" link in the import dialog). The free API server sleeps when idle,
so the first request can take up to a minute.

| Overview | Pulse |
|----------|-------|
| ![Overview: today's spending, month totals, recent moves](docs/screenshots/overview.jpg) | ![Pulse: weekly donut and category breakdown](docs/screenshots/pulse.jpg) |
| **Forecast** | **Log in** |
| ![Forecast: baseline, projections and what-if](docs/screenshots/forecast.jpg) | ![Log-in screen with demo account](docs/screenshots/login.jpg) |

## Features

- **Statement import pipeline.** Detects the file type from its bytes, decrypts password-protected
  PDFs and Office files in memory, reads every page of multi-page PDF statements, normalises rows,
  rejects duplicate uploads and reconciles each row against existing transactions.
- **Review queue.** Imported rows arrive uncategorised; a review sheet files each one into a category
  (or asks for the direction when a row is ambiguous).
- **Overview, Pulse, Forecast, Profile.** Today's spending, month-to-date totals and net, category
  breakdowns, observations, projections, "what if" scenarios, streaks and milestones.
- **Demo account and sample statement.** Generated on request with dates up to today, loaded through
  the same import pipeline as a real upload, and rebuilt automatically when cleared or stale.
- **Responsive UI.** Sidebar on desktop, bottom navigation on phones, motion that respects
  `prefers-reduced-motion`, keyboard focus states and labelled form fields.

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 14, React 18, TypeScript, Tailwind, Framer Motion, Lucide icons |
| API | Django 4.2, Django REST Framework, SimpleJWT |
| Import | pdfplumber, pikepdf, msoffcrypto-tool, pandas, openpyxl |
| Data | Postgres on Neon (production), SQLite (local) |
| Hosting | Vercel (frontend), Render free web service (API), both free tiers |

## Run locally

```bash
# API (http://localhost:8000/api)
cd backend
python -m venv venv
venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

```bash
# Frontend (http://localhost:3000)
cd frontend
npm install
npm run dev
```

Set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` if the API runs somewhere other than
`http://localhost:8000/api`.

## Tests

```bash
cd backend && python manage.py test transactions     # 56 tests: import pipeline, reconciliation, demo account
cd frontend && npx tsc --noEmit && npm run build
```

## Deployment

- **API:** `render.yaml` (Render Blueprint). Set `DATABASE_URL` to a Neon connection string;
  without it the API falls back to SQLite, which is wiped on every restart.
- **Frontend:** Vercel project rooted at `frontend/`; `frontend/vercel.json` points it at the API.

More detail: [docs/SETUP.md](docs/SETUP.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/API_REFERENCE.md](docs/API_REFERENCE.md).
