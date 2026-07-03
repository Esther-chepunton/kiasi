# Kiasi - Dependencies & Installation Guide

## Backend Dependencies (Django)

### Python Version
- **Python 3.10+** (recommended 3.11 or 3.12)

### pip Packages (in `requirements.txt`)

```
Django==4.2.11
djangorestframework==3.14.0
django-cors-headers==4.3.1
python-decouple==3.8
psycopg2-binary==2.9.9
djangorestframework-simplejwt==5.3.2
gunicorn==21.2.0
```

### What Each Library Does

| Package | Version | Purpose |
|---------|---------|---------|
| **Django** | 4.2.11 | Web framework, ORM, admin panel |
| **djangorestframework** | 3.14.0 | REST API builder (serializers, viewsets) |
| **django-cors-headers** | 4.3.1 | CORS support (allow frontend to call backend) |
| **python-decouple** | 3.8 | Read .env file for environment variables |
| **psycopg2-binary** | 2.9.9 | PostgreSQL database driver (optional - only if using PostgreSQL) |
| **djangorestframework-simplejwt** | 5.3.2 | JWT authentication (tokens) |
| **Pillow** | 10.1.0 | Installed but unused in current code |
| **pandas** | 2.1.4 | Installed but unused in current code |
| **numpy** | 1.26.3 | Installed but unused in current code |
| **python-dateutil** | 2.8.2 | Installed but unused in current code |
| **gunicorn** | 21.2.0 | Production server (not needed for dev) |

### Key Imports in Backend Code

```python
# In settings.py
from pathlib import Path
from decouple import config

# In models.py
from django.db import models
from django.contrib.auth.models import User
from django.core.validators import MinValueValidator
from decimal import Decimal

# In serializers.py
from rest_framework import serializers
from django.contrib.auth.models import User

# In views.py
from rest_framework import viewsets, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from datetime import datetime
from decimal import Decimal
from django.db import models

# In mpesa_parser.py
import csv
import re
from io import StringIO
from datetime import datetime
from decimal import Decimal
from django.contrib.auth.models import User

# In urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter

# In admin.py
from django.contrib import admin
```

---

## Frontend Dependencies (Next.js)

### Node.js Version
- **Node 18+** (recommended 18.17 or 20+)
- **npm** (comes with Node.js)

### npm Packages (in `package.json`)

#### Dependencies
```json
{
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "next": "^14.0.0",
  "axios": "^1.6.0",
  "date-fns": "^2.30.0",
  "tailwindcss": "^3.3.0"
}
```

#### Dev Dependencies
```json
{
  "typescript": "^5.3.0",
  "@types/node": "^20.0.0",
  "@types/react": "^18.2.0",
  "@types/react-dom": "^18.2.0",
  "autoprefixer": "^10.4.16",
  "postcss": "^8.4.31",
  "eslint": "^8.52.0",
  "eslint-config-next": "^14.0.0"
}
```

### What Each Library Does

| Package | Version | Purpose |
|---------|---------|---------|
| **react** | 18.2.0 | UI library |
| **react-dom** | 18.2.0 | React rendering for web |
| **next** | 14.0.0 | React framework (routing, SSR, etc.) |
| **axios** | 1.6.0 | HTTP client for API calls |
| **date-fns** | 2.30.0 | Date formatting & manipulation |
| **tailwindcss** | 3.3.0 | Utility CSS framework |
| **clsx** | 2.0.0 | Conditional CSS classes |
| **typescript** | 5.3.0 | Type safety (dev only) |
| **@types/react** | 18.2.0 | TypeScript types for React |
| **autoprefixer** | 10.4.16 | CSS vendor prefixes (required by Tailwind) |
| **postcss** | 8.4.31 | CSS processor (required by Tailwind) |

### Key Imports in Frontend Code

```typescript
// In api.ts
import axios, { AxiosInstance } from 'axios';

// In auth-context.tsx
import { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

// In dashboard.tsx
import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { format } from 'date-fns';

// In quick-log.tsx
import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

// In page.tsx
import { useState } from 'react';
import { Dashboard } from '@/components/dashboard';

// In layout.tsx
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';
```

---

## Installation Steps

### Backend Setup

```bash
# 1. Navigate to backend
cd backend

# 2. Create virtual environment
python -m venv venv

# 3. Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# 4. Install all dependencies
pip install -r requirements.txt

# 5. Create .env file from template
copy .env.example .env  # Windows
# cp .env.example .env  # macOS/Linux

# 6. Run migrations (create database tables)
python manage.py migrate

# 7. Create superuser (admin account)
python manage.py createsuperuser
# Enter username, email, password when prompted

# 8. Start development server
python manage.py runserver
# Server runs on http://localhost:8000
```

### Frontend Setup

```bash
# 1. Navigate to frontend
cd frontend

# 2. Install Node.js packages
npm install
# This creates node_modules/ and installs all dependencies

# 3. Create .env.local file
# On Windows:
echo NEXT_PUBLIC_API_URL=http://localhost:8000/api > .env.local
# On macOS/Linux:
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api" > .env.local

# 4. Start development server
npm run dev
# App runs on http://localhost:3000
```

---

## Verify Installation

### Backend
```bash
cd backend
venv\Scripts\activate
python manage.py migrate
python manage.py runserver
# Should see: Starting development server at http://127.0.0.1:8000/
```

### Frontend
```bash
cd frontend
npm run dev
# Should see: ▲ Next.js 14.0.0
# Local: http://localhost:3000
```

---

## Optional Dependencies (for specific features)

### PostgreSQL (instead of SQLite)
```bash
pip install psycopg2-binary
# Already in requirements.txt
```

Update `.env`:
```
DB_ENGINE=django.db.backends.postgresql
DB_NAME=kiasi
DB_USER=postgres
DB_PASSWORD=your_password
DB_HOST=localhost
DB_PORT=5432
```

### Phase 2+ (Predictions)
```bash
# Already installed:
pip install pandas numpy
# Also available:
pip install scikit-learn  # For advanced ML
```

### Production
```bash
# Gunicorn is already in requirements.txt
gunicorn kiasi_backend.wsgi
```

---

## Summary Checklist

### Before Running Backend
- [ ] Python 3.10+ installed
- [ ] `.env` file created from `.env.example`
- [ ] Virtual environment activated
- [ ] `pip install -r requirements.txt` run
- [ ] `python manage.py migrate` run
- [ ] `python manage.py createsuperuser` run

### Before Running Frontend
- [ ] Node.js 18+ installed
- [ ] `.env.local` file created
- [ ] `npm install` completed
- [ ] Backend running on port 8000

---

## Troubleshooting

### "ModuleNotFoundError: No module named 'django'"
```bash
# Activate virtual environment
venv\Scripts\activate  # Windows
source venv/bin/activate  # macOS/Linux

# Install dependencies
pip install -r requirements.txt
```

### "Cannot find module 'react'"
```bash
cd frontend
npm install
```

### "psycopg2: command not found" (PostgreSQL)
```bash
# Use SQLite for development (default)
# Or install PostgreSQL:
pip install psycopg2-binary
```

### CORS errors
Ensure backend has:
```python
CORS_ALLOWED_ORIGINS = [
    'http://localhost:3000',
    'http://127.0.0.1:3000'
]
```

---

**All dependencies are pre-configured. Just follow the installation steps above!** ✅
