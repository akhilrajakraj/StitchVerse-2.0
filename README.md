# StitchVerse 2.0

Marketplace connecting customers with tailors: custom stitch requests, a ready-made design shop,
escrow-style payments, reviews, notifications and an admin console.

- **Backend:** Django 5 + DRF + JWT (`backend/`)
- **Frontend:** React + Vite + Tailwind + Remix Icon (`frontend/`)

## Run locally

```powershell
# backend
cd backend
python -m venv venv; venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env        # then set SECRET_KEY
python manage.py migrate
python manage.py runserver     # http://localhost:8000

# frontend (second terminal)
cd frontend
copy .env.example .env
npm install
npm run dev                    # http://localhost:5173
```

Tests: `python manage.py test` (backend) · `npm run lint && npm run build` (frontend).

## Layout

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Adding a feature: [docs/ADDING_A_FEATURE.md](docs/ADDING_A_FEATURE.md).
AI features: [docs/AI.md](docs/AI.md). Original project overview: [docs/OVERVIEW.md](docs/OVERVIEW.md).
