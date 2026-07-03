# Kiasi Architecture & Design Decisions

## Overview

Kiasi is a **behavior-first** finance tracker that combines three pillars:
1. **Automatic Tracking** - M-Pesa CSV import (Phase 1) + SMS parsing (Phase 4)
2. **Simulation & Consequences** - What-if engine for financial decisions (Phase 2)
3. **Behavior Shaping** - Friction and gamification for discipline (Phase 3)

---

## Architecture

### Frontend (Next.js + Tailwind)

**Why Next.js?**
- PWA support for offline access
- Fast development with TypeScript
- Built-in API routes (future use)
- Good for financial dashboards (performance-critical)

**Component Structure:**
```
pages/
├── page.tsx          → Login page
├── dashboard/page.tsx → Main app

components/
├── dashboard.tsx     → Summary cards + charts
├── quick-log.tsx     → Manual entry
├── identity.tsx      → CSV/TXT upload and preferences

lib/
├── api.ts            → Axios client with JWT
├── auth-context.tsx  → Authentication state
```

### Backend (Django REST + PostgreSQL)

**Why Django?**
- Robust ORM for complex queries
- JWT authentication out-of-box
- Excellent for data-heavy applications
- Easy to add machine learning (NumPy, pandas) later

**App Structure:**
```
transactions/
├── models.py       → Category, Transaction, Budget, Goal
├── serializers.py  → DRF serializers
├── views.py        → ViewSets + CSV upload endpoint
├── mpesa_parser.py → M-Pesa CSV parsing logic
├── urls.py         → URL routing
└── admin.py        → Django admin configuration
```

### Database (PostgreSQL)

**Core Tables:**
- `User` - Django built-in
- `Category` - For organizing expenses
- `Transaction` - Atomic unit of tracking
- `Budget` - Monthly limits per category
- `Goal` - Savings targets

**Design Decisions:**
- `transaction_type` enum (income/expense) allows separate queries
- `source` field tracks import method (manual, mpesa_csv, email, sms)
- `mpesa_reference` prevents duplicate imports
- Indexes on (user, date) for fast historical queries

---

## API Design

### Authentication
- JWT tokens (access + refresh)
- Simple username/password login
- Token stored in browser localStorage (can be improved to HttpOnly)

### REST Endpoints

**Transactions:**
- `GET /transactions/?category=1&date=2026-05-01` - Filterable list
- `POST /transactions/` - Create
- `POST /transactions/upload-mpesa/` - CSV upload
- `GET /transactions/summary/?month=2026-05` - Dashboard data

**Query Pattern:**
```python
# Get spending by category for month
transactions.filter(
    user=user,
    transaction_type='expense',
    date__month=month,
    date__year=year
).values('category__name').annotate(total=Sum('amount'))
```

---

## M-Pesa CSV Parser

### Logic Flow

```
File Upload
    ↓
Validate Format (columns check)
    ↓
Parse Rows
    ├→ Extract Date (DD/MM/YYYY)
    ├→ Extract Amount (Withdrawal or Deposit)
    ├→ Extract Description
    └→ Extract Reference (10-digit number)
    ↓
Auto-Categorize (Regex patterns on description)
    ├→ Pattern match: "SHOP" → Shopping
    ├→ Pattern match: "FOOD" → Food & Dining
    └→ Default: Other
    ↓
Check Duplicates (via mpesa_reference)
    ├→ Exists: Skip
    └→ New: Create
    ↓
Return Summary (created, skipped, errors)
```

### Auto-Categorization Rules

| Pattern | Category |
|---------|----------|
| SHOP, SUPERMARKET, RETAIL | Shopping |
| RESTAURANT, CAFE, FOOD | Food & Dining |
| UBER, TAXI, BUS, FUEL, PETROL | Transport |
| ELECTRICITY, WATER, AIRTIME, INTERNET, MOBILE | Utilities |
| SENT TO, RECEIVED FROM, BANK, TRANSFER | Transfer |
| CINEMA, MOVIE, GAME, MUSIC | Entertainment |
| HOSPITAL, PHARMACY, CLINIC, MEDICAL, DOCTOR | Healthcare |

---

## Roadmap & Phasing

### Phase 1: MVP (Manual + CSV) ✅
**Scope:** Basic tracking + M-Pesa import
- Transaction CRUD
- Category management
- Budget tracking (UI only)
- Dashboard summary
- M-Pesa CSV upload with auto-categorization

**Why First:**
- Smallest scope = fastest validation
- Core problem: manual tracking friction
- Solves 80% of problem with CSV + auto-categorization

**Success Metric:** Can you track your spending for a week with < 5min daily effort?

---

### Phase 2: Simulation Engine
**Scope:** What-if analysis + predictions
- Opportunity cost calculator (compound interest)
- Runway prediction (days until money runs out)
- Goal impact simulation
- Toast notifications on expense entry

**Example:** *"This 500 KES could be 1,200 KES in 3 years"*

**Implementation:**
```python
# Opportunity cost
future_value = amount * (1 + rate) ** years

# Runway
daily_average = total_expenses / days
runway_days = current_balance / daily_average
```

---

### Phase 3: Behavior Shaping
**Scope:** Friction + gamification
- 24-hour cooling-off for large transactions
- Justification requirement for over-budget
- No-spend streaks
- Weekly digest emails

**Implementation:**
- Add `cooling_off_until` timestamp to Transaction
- Add `over_budget_count` to Budget
- Add `streak` to Goal

---

### Phase 4: SMS Auto-Tracking
**Scope:** Zero-friction automation
- **Option A (Easy):** Email forwarding → Django parser
  - User forwards transaction alerts to kiasi@app.com
  - Django job parses via `imaplib`
  - ~80% of benefit, ~30% effort

- **Option B (Better):** React Native SMS listener
  - Android app captures SMS directly
  - Bridge to Django backend
  - More automatic, requires app store

---

## Technical Decisions

### Frontend Stack
| Choice | Alternative | Why |
|--------|-------------|-----|
| Next.js | React + Vite | Better PWA support + built-in API routes |
| Tailwind CSS | Bootstrap | Utility-first + smaller bundle |
| Axios | Fetch API | Better error handling + interceptors |

### Backend Stack
| Choice | Alternative | Why |
|--------|-------------|-----|
| Django | FastAPI | Mature ORM + excellent admin panel |
| DRF | GraphQL | Simpler for CRUD-heavy APIs |
| PostgreSQL | MongoDB | Better for financial calculations |
| JWT | Session-based | Stateless, good for PWA |

### Database Indexing
```python
# Fast lookups by user + date
indexes = [
    models.Index(fields=['user', '-date']),
    models.Index(fields=['user', 'category', '-date']),
]
```

---

## Security Considerations (MVP)

⚠️ **Phase 1 Security (Development Only)**
- JWT tokens stored in localStorage (vulnerable to XSS)
- No rate limiting
- No input sanitization on CSV

✅ **Phase 2+ Improvements**
- HttpOnly cookies for tokens
- Rate limiting on login/CSV upload
- CSRF protection
- Input validation + sanitization
- Encryption for sensitive data

---

## Performance Optimizations

### Frontend
- Lazy load charts (Recharts is lightweight)
- Debounce month selector
- Cache API responses locally

### Backend
- Database indexes on (user, date)
- Pagination for large transaction lists (100 per page)
- Bulk create for CSV imports
- Select related for category joins

**Example Bulk Import:**
```python
transactions = [
    Transaction(user=user, ...) for row in csv_rows
]
Transaction.objects.bulk_create(transactions)
```

---

## Extensibility

### Adding New Features

1. **New Auto-Categorization Rule**
   - Edit `CATEGORY_PATTERNS` in `mpesa_parser.py`
   - Add regex pattern + category name

2. **New Transaction Source (e.g., Stripe)**
   - Create `stripe_parser.py` (similar to `mpesa_parser.py`)
   - Add source choice: `('stripe', 'Stripe')`
   - Create endpoint: `POST /transactions/upload-stripe/`

3. **New Dashboard Widget**
   - Create component in `src/components/`
   - Fetch data from `GET /transactions/summary/`
   - Add to dashboard page

---

## Monitoring & Debugging

**Django Debug Toolbar** (development):
```python
# In settings.py (dev only)
if DEBUG:
    INSTALLED_APPS += ['debug_toolbar']
    MIDDLEWARE += ['debug_toolbar.middleware.DebugToolbarMiddleware']
```

**Frontend DevTools:**
- Network tab to inspect API calls
- React DevTools for component state
- Console for errors

---

**Design Complete. Ready to build! 🚀**
