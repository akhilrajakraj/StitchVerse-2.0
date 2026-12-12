# Adding a feature

1. `cd backend; python manage.py startapp <name> apps/<name>` (create the folder first); set `name = 'apps.<name>'` in its `apps.py`.
2. Add it to `INSTALLED_APPS` and `config/urls.py` (`path('api/v1/<name>/', include('apps.<name>.urls'))`).
3. Write `models.py` -> `makemigrations` -> `selectors.py` / `services.py` -> serializers -> thin views -> `tests.py`.
4. Frontend: create `frontend/src/features/<name>/{pages,components,hooks,services}`; call the API through
   `shared/services/apiClient`; register routes in `routes/AppRoutes.jsx` with `ProtectedRoute allowedRoles`.
5. Notify people with `NotificationService.notify(...)`.
6. Before merging: `python manage.py test`, `npm run lint`, `npm run build`.
