# LifeHub Admin

The personal LifeHub client remains the primary product and is built for the Capacitor Android app. The admin console is a separate web entry point that shares the existing backend API.

## Local development

Start the backend using the existing server instructions, then from `client/` run:

```powershell
npm.cmd run dev:admin
```

Open `http://localhost:5173/admin.html`. The Vite development server proxies `/api` to `http://127.0.0.1:5000`.

Sign in with an account whose backend role is `admin`. The console checks the role after login and stores its token under `lifehub_admin_token`, separate from the personal app session.

## Build and deployment

```powershell
npm.cmd run build:admin
```

This creates `client/dist-admin/`, a standalone static admin site. Configure `VITE_API_BASE_URL` at build time to the backend origin when the site and API use different hosts. The backend must allow the admin site's origin through CORS. The personal app build remains `npm.cmd run build` and outputs to `client/dist/`; the Android build continues to use that personal app output.

## Console features

- Admin-only login using the existing JWT login and `/auth/me` endpoints.
- System overview and recent account/audit activity.
- Account search and role/status filters, with confirmation before role or lock changes.
- Feedback inbox with email reply links.
- Read-only audit log view.

All protected reads and mutations are still authorized by the backend's `requireAdmin` middleware. The admin interface does not grant permissions on its own.
