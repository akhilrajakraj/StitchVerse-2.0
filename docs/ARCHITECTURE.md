# Architecture

```
backend/
  config/            settings (base / development / production), root urls, wsgi/asgi
  core/              cross-app constants & helpers
  apps/<domain>/     one Django app per business domain
    models.py        data
    selectors.py     read queries (no side effects)
    services.py      business rules & workflows (the only place state changes)
    serializers.py   validation / shaping
    views.py         thin APIViews: permissions -> serializer -> service -> Response
    urls.py          mounted under /api/v1/<domain>/
    tests.py
  requirements/      base.txt, dev.txt, prod.txt (lock.txt = full freeze for reference)
frontend/src/
  routes/            AppRoutes.jsx (all routes + role guards)
  context/           AuthContext
  shared/            components, layouts, hooks, utils, services/apiClient.js (JWT axios)
  features/<domain>/ pages, components, hooks, services (API calls) — mirrors backend domains
docs/
```

## Domains
accounts · tailors · designs · orders (stitch requests + shop) · payments · reviews · notifications ·
support · staff (admin console + CSV reports) · analytics · delivery · **ai** · common

## Rules that keep it scalable
1. Views never hold business logic; services do. Cross-app calls go through the other app's `services`/`selectors`.
2. A frontend feature only imports from `shared/` and its own folder; API URLs come from `shared/services/apiClient` (`VITE_API_URL`).
3. Every config difference between machines is an env var (`backend/.env.example`, `frontend/.env.example`).
4. New state machines get an explicit `ALLOWED` transition table (see `orders.services.StitchWorkflowServices`).
5. Every user-visible event goes through `NotificationService.notify` (in-app + email).
