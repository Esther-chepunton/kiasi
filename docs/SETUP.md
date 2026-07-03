# Kiasi Finance Tracker - Setup Guide

## Project Overview

**Kiasi** is a personal finance tracking application built to solve the friction of manual entry through automatic tracking (CSV import), simulation/prediction, and behavior shaping.

**Stack:**
- Backend: Django REST Framework + PostgreSQL
- Frontend: Next.js + Tailwind CSS
- Features: M-Pesa CSV upload, transaction tracking, budgets, goals

---

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- PostgreSQL 13+ (optional—SQLite works for development)
- Git

### Backend Setup (Django)

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Create and activate virtual environment:**
   ```bash
   python -m venv venv
   # Windows
   venv\Scripts\activate
   # macOS/Linux
   source venv/bin/activate
   ```

3. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

4. **Create `.env` file from template:**
   ```bash
   copy .env.example .env
   # Edit .env with your settings (use SQLite for quick start)
   ```

5. **Run migrations:**
   ```bash
   python manage.py migrate
   ```

6. **Create superuser:**
   ```bash
   python manage.py createsuperuser
   ```

7. **Start development server:**
   ```bash
   python manage.py runserver
   ```

   Server runs at: `http://localhost:8000`
   Admin panel: `http://localhost:8000/admin`

### Frontend Setup (Next.js)

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env.local` file:**
   ```bash
   NEXT_PUBLIC_API_URL=http://localhost:8000/api
   ```

4. **Start development server:**
   ```bash
   npm run dev
   ```

   App runs at: `http://localhost:3000`

---

## API Endpoints

### Authentication
- `POST /api/token/` - Obtain JWT token (username + password)
- `POST /api/token/refresh/` - Refresh JWT token

### Transactions
- `GET /api/transactions/` - List transactions (filterable by category, type, date)
- `POST /api/transactions/` - Create transaction
- `POST /api/transactions/upload-mpesa/` - Upload M-Pesa CSV
- `GET /api/transactions/summary/` - Get dashboard summary (income, expenses, by category)

### Categories
- `GET /api/categories/` - List categories
- `POST /api/categories/` - Create category

### Budgets
- `GET /api/budgets/` - List budgets
- `POST /api/budgets/` - Create budget

### Goals
- `GET /api/goals/` - List goals
- `POST /api/goals/` - Create goal

---

## M-Pesa CSV Format

Expected columns in CSV:
```
Date,Description,Withdrawal,Deposit,Balance
07/05/2026,SENT TO +254700000000,-500.00,,95000.00
07/05/2026,MPESA PAYMENT TO 254700000000,-1200.00,,96200.00
```

**Auto-categorization rules:**
- "SHOP", "SUPERMARKET" → Shopping
- "RESTAURANT", "CAFE", "FOOD" → Food & Dining
- "UBER", "TAXI", "BUS", "FUEL" → Transport
- "ELECTRICITY", "WATER", "AIRTIME" → Utilities
- "SENT TO", "RECEIVED FROM", "BANK" → Transfer

---

## Database Schema

### User (Django built-in)
- id, username, email, password, etc.

### Category
- id, user_id, name, icon, color, created_at

### Transaction
- id, user_id, category_id, amount, transaction_type (income/expense)
- description, date, time, notes
- source (manual, mpesa_csv, email, sms)
- mpesa_reference (unique per import)
- created_at, updated_at

### Budget
- id, user_id, category_id, amount, month
- created_at, updated_at

### Goal
- id, user_id, name, target_amount, current_amount, target_date
- category_id (optional), description
- created_at, updated_at

---

## Project Structure

```
kiasi/
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── kiasi_backend/
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── __init__.py
│   └── transactions/
│       ├── models.py           # Category, Transaction, Budget, Goal
│       ├── serializers.py      # DRF serializers
│       ├── views.py            # ViewSets for CRUD
│       ├── urls.py             # URL routing
│       ├── mpesa_parser.py     # CSV parser logic
│       ├── admin.py            # Django admin config
│       └── __init__.py
│
├── frontend/
│   ├── package.json
│   ├── next.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── postcss.config.js
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Login page
│   │   │   ├── dashboard/page.tsx # Main dashboard
│   │   │   ├── layout.tsx
│   │   │   └── globals.css
│   │   ├── components/
│   │   │   ├── dashboard.tsx   # Dashboard summary
│   │   │   ├── quick-log.tsx
│   │   │   └── identity.tsx
│   │   └── lib/
│   │       ├── api.ts          # API client
│   │       └── auth-context.tsx # Auth provider
│   └── .gitignore
│
└── docs/
    └── SETUP.md (this file)
```

---

## Development Workflow

### 1. Make a transaction entry (manual)
- Go to Dashboard
- Fill in transaction form (description, amount, category, date)
- Click "Add Transaction"

### 2. Import M-Pesa statements
- Download M-Pesa statement as CSV
- Upload via "Upload M-Pesa Statement" form
- View import summary (created, skipped, errors)

### 3. View dashboard
- See income, expenses, balance for current month
- View expenses by category
- Change month to see historical data

### 4. Manage budgets and goals
- Create monthly budgets per category (via API or admin panel)
- Create savings goals (via API or admin panel)
- *Phase 2: Add comparison logic to dashboard*

---

## Next Steps (Roadmap)

### Phase 1 ✅ (Done - MVP)
- [x] Manual transaction entry
- [x] M-Pesa CSV upload
- [x] Dashboard summary
- [x] Basic authentication

### Phase 2 (Simulation Engine)
- [ ] Opportunity cost calculator
- [ ] Runway prediction (days until money runs out)
- [ ] Goal impact simulation
- [ ] Add to dashboard toast notifications

### Phase 3 (Behavior Shaping)
- [ ] 24-hour cooling-off for large transactions
- [ ] Friction for over-budget categories
- [ ] No-spend streak tracking
- [ ] Daily/weekly digest emails

### Phase 4 (SMS Auto-Tracking)
- [ ] Email forwarding → auto-parse
- [ ] React Native SMS listener (Android)
- [ ] Auto-create transactions from SMS

---

## Troubleshooting

### Backend won't start
```bash
# Check migrations
python manage.py showmigrations

# Run migrations
python manage.py migrate

# Check dependencies
pip list
```

### Frontend can't reach backend
- Verify CORS is configured: `CORS_ALLOWED_ORIGINS` in `settings.py`
- Ensure backend is running on `http://localhost:8000`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`

### M-Pesa CSV upload fails
- Verify CSV has correct columns: Date, Description, Withdrawal, Deposit, Balance
- Ensure date format is DD/MM/YYYY
- Check for duplicate transactions (skipped silently)

### Database errors
- For SQLite: Delete `db.sqlite3` and run migrations again
- For PostgreSQL: Verify connection string in `.env`

---

## Environment Variables

### Backend (.env)
```
DEBUG=True
SECRET_KEY=your-secret-key-here
ALLOWED_HOSTS=localhost,127.0.0.1
DB_ENGINE=django.db.backends.sqlite3  # or postgresql
DB_NAME=kiasi
CORS_ALLOWED_ORIGINS=http://localhost:3000
```

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

---

## Useful Commands

**Backend:**
```bash
python manage.py shell          # Django shell
python manage.py makemigrations # Create migration
python manage.py migrate        # Apply migrations
python manage.py createsuperuser # Create admin
```

**Frontend:**
```bash
npm run build   # Build for production
npm run lint    # Check code quality
```

---

## Support

For issues or questions:
1. Check the roadmap above
2. Review API documentation in Django admin (`/admin`)
3. Check Django REST Framework browsable API (`http://localhost:8000/api`)

---

**Happy tracking! 💰**
