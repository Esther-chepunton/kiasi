# Kiasi - Quick Reference

## Start Development

### Backend
```bash
cd backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python manage.py runserver
```
→ http://localhost:8000/api

### Frontend
```bash
cd frontend
npm install
npm run dev
```
→ http://localhost:3000

---

## Key Files

**Backend:**
- `transactions/models.py` - Database schema
- `transactions/mpesa_parser.py` - CSV parsing logic
- `transactions/views.py` - API endpoints
- `kiasi_backend/settings.py` - Configuration

**Frontend:**
- `src/app/page.tsx` - App router, onboarding, auth, dashboard
- `src/components/dashboard.tsx` - Main app shell
- `src/components/identity.tsx` - Profile, preferences, CSV/TXT upload
- `src/lib/api.ts` - API client

---

## MVP Features

✅ **Authentication**
- Username/password login
- JWT token management

✅ **Manual Transactions**
- Add income/expense
- Category assignment
- Date/notes

✅ **M-Pesa CSV Upload**
- Upload and parse CSV
- Auto-categorize
- Duplicate detection
- Import summary

✅ **Dashboard**
- Income/expenses/balance
- Expenses by category
- Transaction count
- Monthly navigation

---

## Troubleshooting

**Backend won't run:**
```bash
pip install -r requirements.txt
python manage.py migrate
```

**Frontend can't connect to API:**
- Check backend is running
- Verify `NEXT_PUBLIC_API_URL` in `.env.local`
- Check CORS in `settings.py`

**M-Pesa upload fails:**
- Verify CSV columns: Date, Description, Withdrawal, Deposit, Balance
- Check date format: DD/MM/YYYY
- Ensure amounts are numbers (no currency symbol)

---

## Next Phase: Simulation Engine

Add to dashboard (Week 2):
- "If you spend 500 KES today, it costs you 1,200 KES in 3 years"
- "At current pace, money runs out on May 22nd"
- "This purchase delays your goal by 2 weeks"

**Estimated effort:** 1-2 days

---

**Happy building! 🚀**
