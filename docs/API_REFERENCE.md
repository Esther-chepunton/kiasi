# Kiasi - API Reference

## Base URL
```
http://localhost:8000/api
```

---

## Authentication

### Obtain Token
```http
POST /token/
Content-Type: application/json

{
  "username": "john",
  "password": "password123"
}
```

**Response (201):**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

### Refresh Token
```http
POST /token/refresh/
Content-Type: application/json

{
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Response (200):**
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc..."
}
```

**Include token in all requests:**
```http
Authorization: Bearer <access_token>
```

---

## Transactions

### List Transactions
```http
GET /transactions/
Authorization: Bearer <token>
```

**Query Parameters:**
- `category` - Filter by category ID
- `transaction_type` - "income" or "expense"
- `date` - Exact date (YYYY-MM-DD)
- `ordering` - Sort by field: -date, -created_at, amount
- `page` - Pagination (default: 1)

**Example:**
```http
GET /transactions/?category=1&transaction_type=expense&ordering=-date&page=1
```

**Response (200):**
```json
{
  "count": 45,
  "next": "http://localhost:8000/api/transactions/?page=2",
  "previous": null,
  "results": [
    {
      "id": 1,
      "category": 2,
      "category_name": "Food & Dining",
      "amount": "500.00",
      "transaction_type": "expense",
      "description": "Lunch at restaurant",
      "date": "2026-05-07",
      "time": null,
      "notes": "Great food",
      "source": "manual",
      "mpesa_reference": null,
      "created_at": "2026-05-07T10:30:00Z",
      "updated_at": "2026-05-07T10:30:00Z"
    }
  ]
}
```

### Create Transaction
```http
POST /transactions/
Content-Type: application/json
Authorization: Bearer <token>

{
  "description": "Dinner at cafe",
  "amount": 750.50,
  "transaction_type": "expense",
  "category": 2,
  "date": "2026-05-07",
  "time": "19:30",
  "notes": "With friends"
}
```

**Response (201):**
```json
{
  "id": 2,
  "category": 2,
  "category_name": "Food & Dining",
  "amount": "750.50",
  "transaction_type": "expense",
  "description": "Dinner at cafe",
  "date": "2026-05-07",
  "time": "19:30",
  "notes": "With friends",
  "source": "manual",
  "mpesa_reference": null,
  "created_at": "2026-05-07T10:35:00Z",
  "updated_at": "2026-05-07T10:35:00Z"
}
```

### Upload M-Pesa CSV
```http
POST /transactions/upload-statement/
POST /transactions/upload-mpesa/  (deprecated alias)
Authorization: Bearer <token>
Content-Type: multipart/form-data

[file: kiasi_statement.csv]
```

**CSV Format:**
```csv
Date,Description,Withdrawal,Deposit,Balance
07/05/2026,SENT TO +254700000000,-500.00,,95000.00
07/05/2026,MPESA PAYMENT,-1200.00,,96200.00
07/05/2026,RECEIVED FROM +254700000000,,2000.00,98200.00
```

**Response (201):**
```json
{
  "success": true,
  "message": "Successfully imported 3 transactions",
  "created": 3,
  "skipped": 0,
  "errors": []
}
```

**Response (400) - Invalid Format:**
```json
{
  "error": "Invalid CSV format. Expected columns: Date, Description, Withdrawal, Deposit, Balance"
}
```

### Get Dashboard Summary
```http
GET /transactions/summary/
Authorization: Bearer <token>
```

**Query Parameters:**
- `month` - YYYY-MM format (default: current month)

**Example:**
```http
GET /transactions/summary/?month=2026-05
```

**Response (200):**
```json
{
  "month": "2026-05",
  "income": 5000.00,
  "expenses": 3500.00,
  "balance": 1500.00,
  "by_category": [
    {
      "category": "Food & Dining",
      "amount": 1250.50,
      "percentage": 35.73
    },
    {
      "category": "Transport",
      "amount": 1000.00,
      "percentage": 28.57
    },
    {
      "category": "Shopping",
      "amount": 750.00,
      "percentage": 21.43
    }
  ],
  "transaction_count": 15
}
```

---

## Categories

### List Categories
```http
GET /categories/
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Shopping",
    "icon": "🛍️",
    "color": "#4CAF50",
    "created_at": "2026-05-01T10:00:00Z"
  },
  {
    "id": 2,
    "name": "Food & Dining",
    "icon": "🍽️",
    "color": "#FF9800",
    "created_at": "2026-05-01T10:00:00Z"
  }
]
```

### Create Category
```http
POST /categories/
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Entertainment",
  "icon": "🎬",
  "color": "#9C27B0"
}
```

**Response (201):**
```json
{
  "id": 10,
  "name": "Entertainment",
  "icon": "🎬",
  "color": "#9C27B0",
  "created_at": "2026-05-07T10:00:00Z"
}
```

---

## Budgets

### List Budgets
```http
GET /budgets/
Authorization: Bearer <token>
```

**Query Parameters:**
- `category` - Filter by category ID
- `month` - YYYY-MM format

**Example:**
```http
GET /budgets/?month=2026-05&category=2
```

**Response (200):**
```json
[
  {
    "id": 1,
    "category": 2,
    "category_name": "Food & Dining",
    "amount": "2000.00",
    "month": "2026-05-01",
    "created_at": "2026-05-01T10:00:00Z",
    "updated_at": "2026-05-01T10:00:00Z"
  }
]
```

### Create Budget
```http
POST /budgets/
Content-Type: application/json
Authorization: Bearer <token>

{
  "category": 2,
  "amount": 2000.00,
  "month": "2026-05-01"
}
```

**Response (201):**
```json
{
  "id": 2,
  "category": 2,
  "category_name": "Food & Dining",
  "amount": "2000.00",
  "month": "2026-05-01",
  "created_at": "2026-05-07T10:00:00Z",
  "updated_at": "2026-05-07T10:00:00Z"
}
```

---

## Goals

### List Goals
```http
GET /goals/
Authorization: Bearer <token>
```

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Motorcycle Fund",
    "target_amount": "500000.00",
    "current_amount": "125000.00",
    "target_date": "2026-12-31",
    "category": null,
    "category_name": null,
    "description": "Save for motorcycle down payment",
    "progress_percentage": 25.0,
    "created_at": "2026-05-01T10:00:00Z",
    "updated_at": "2026-05-07T10:00:00Z"
  }
]
```

### Create Goal
```http
POST /goals/
Content-Type: application/json
Authorization: Bearer <token>

{
  "name": "Emergency Fund",
  "target_amount": 50000.00,
  "current_amount": 15000.00,
  "target_date": "2026-12-31",
  "category": null,
  "description": "3 months of expenses"
}
```

**Response (201):**
```json
{
  "id": 2,
  "name": "Emergency Fund",
  "target_amount": "50000.00",
  "current_amount": "15000.00",
  "target_date": "2026-12-31",
  "category": null,
  "category_name": null,
  "description": "3 months of expenses",
  "progress_percentage": 30.0,
  "created_at": "2026-05-07T10:00:00Z",
  "updated_at": "2026-05-07T10:00:00Z"
}
```

---

## Error Handling

### Common Status Codes
| Code | Meaning |
|------|---------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 500 | Server Error |

### Error Response
```json
{
  "error": "Invalid CSV format"
}
```

or

```json
{
  "detail": "Invalid credentials"
}
```

---

## Rate Limiting

Currently **no rate limiting** (add in Phase 2+).

Recommended limits:
- Login: 5 attempts per 15 minutes
- CSV upload: 10 per hour
- General API: 100 requests per minute

---

## Pagination

Default page size: **100 transactions**

```http
GET /transactions/?page=1

{
  "count": 250,
  "next": "http://localhost:8000/api/transactions/?page=2",
  "previous": null,
  "results": [...]
}
```

---

## Examples

### Track a day
```bash
# Login
curl -X POST http://localhost:8000/api/token/ \
  -H "Content-Type: application/json" \
  -d '{"username": "john", "password": "pass"}'

# Response: {"access": "...", "refresh": "..."}
TOKEN="<access_token>"

# Add transaction
curl -X POST http://localhost:8000/api/transactions/ \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Lunch",
    "amount": 500,
    "category": 2,
    "date": "2026-05-07",
    "transaction_type": "expense"
  }'

# Get summary
curl -X GET "http://localhost:8000/api/transactions/summary/?month=2026-05" \
  -H "Authorization: Bearer $TOKEN"
```

---

**API Reference Complete! 🎉**
