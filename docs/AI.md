# AI features

Everything AI lives behind `backend/apps/ai`:

- `providers/base.py` — `AIProvider` interface (`complete(prompt, system, max_tokens) -> AIResult`).
- `providers/__init__.py` — registry: `register('name', ProviderClass)`; selected by `AI_PROVIDER`.
- `services.py` — the only API domain apps use: `complete()`, `is_enabled()`, `status()`.
- `GET /api/v1/ai/status/` — lets the frontend hide/show AI UI.

Off by default (`AI_ENABLED=False`). To turn on: write a provider class (e.g. wrapping the Anthropic SDK, key from
`AI_API_KEY`), `register()` it in `apps/ai/providers/__init__.py`, set `AI_ENABLED=True`, `AI_PROVIDER=<name>`.

Natural first features, each as a service function in the owning domain that calls `apps.ai.services.complete`:
design recommendations (designs), quote suggestions for tailors (orders), review moderation (reviews),
support auto-replies (support), measurement-from-photo (accounts). Run slow calls in a background worker
(Celery/Redis are already pinned in `requirements/lock.txt`) and notify via `NotificationService` when done.
