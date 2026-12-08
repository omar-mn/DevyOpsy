# DevyOpsy Frontend

React + Vite (JavaScript) frontend for DevyOpsy.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: only needed to change service URLs
npm run dev                  # http://localhost:5173
npm run lint
npm run build
```

| Variable | Default | Purpose |
|---|---|---|
| `VITE_USERS_API_URL` | `http://localhost:8001` | Users (Auth) service base URL |
| `VITE_APPLICATION_API_URL` | `http://localhost:3000` | Application service base URL |
| `VITE_DEPLOYMENT_API_URL` | `http://localhost:8003` | Deployment service base URL (artifacts) |
| `VITE_APPLICATION_URL_SCHEME` | *(unset)* | `http` or `https`; scheme used to open deployed applications. Unset = hostnames shown, not linked |

The Users and Application services must allow this app's origin (CORS), otherwise browser
requests fail before reaching the API.

## Routes

| Path | Page |
|---|---|
| `/` | Landing page |
| `/login` | Sign in (signed-out users only) |
| `/register` | Create account (signed-out users only) |
| `/dashboard` | Overview (signed-in users only, inside the workspace layout) |
| anything else | Redirects to `/dashboard` when signed in, otherwise `/` |

Route paths live in `src/routes.js`. `POST_AUTH_PATH` there is where users land after
signing in (`/dashboard`). `applications`, `createApplication` and `accountSettings` paths are
reserved there for later groups.

## Project structure

```
src/
  applications/ Application service client, dashboard data hook, build-status metadata
  auth/         session store, API calls, AuthProvider, route guards, form hook
  components/   Logo, icons, forms/ (fields, button, alert), auth/ (layout)
  config/       environment-driven configuration
  data/         landing page copy
  layouts/      authenticated workspace shell: layout, sidebar, navigation config
  pages/        route-level pages
  sections/     landing page sections (component + CSS each)
  services/     generic HTTP client and API error parsing
  styles/       theme tokens (light/dark) and base styles
  utils/        small pure helpers (relative time)
```

## Authenticated workspace

Private pages render inside `src/layouts/WorkspaceLayout.jsx` (sidebar on desktop, drawer
below 1024px). Routes are nested in `App.jsx`:

```jsx
<Route element={<RequireAuth />}>
  <Route element={<WorkspaceLayout />}>
    <Route path={ROUTES.dashboard} element={<DashboardPage />} />
  </Route>
</Route>
```

**Adding a page:** build it, add its `<Route>` inside `WorkspaceLayout`, then set
`available: true` on its entry in `src/layouts/navigation.js`. Until then the nav item is
rendered disabled ("Soon"), so no link points at a missing page. Call the Application service
through `authedRequest` (see `src/applications/applicationsApi.js`).

**Overview** makes one `GET /applications/?limit=100` request. The total is the API's
`count`; the recent list and build-status breakdown come from the returned applications, and
the breakdown is hidden if there are more than 100 applications. Build status
(`latest_build_status`) is never presented as deployment status.

## Authentication

Implemented against `FRONTEND_ENDPOINTS.md`:
`POST /api/auth/registration/`, `POST /api/auth/login/`, `GET /api/auth/user/`, plus
`POST /api/auth/token/refresh/` and `POST /api/auth/logout/` where a refresh token exists.

**Using it in a page**

```jsx
const { status, user, isAuthenticated, login, register, logout, refreshUser } = useAuth()
```

`status` is `'loading'` (checking a stored session), `'authenticated'` or `'unauthenticated'`.
Wrap future private routes in `<Route element={<RequireAuth />}>`. For calls to any
authenticated endpoint use `authedRequest(url, options)` from `src/auth/authedRequest.js`
instead of calling `fetch` directly.

**Token handling**

- Tokens and the user are stored in `localStorage` (`devyopsy.auth.session`), and only
  `src/auth/session.js` touches it. Any script on this origin can read `localStorage`
  (XSS risk); httpOnly cookies would need backend support.
- **Known backend issue:** `/login/` returns `"refresh": ""`. An empty refresh token is
  stored as "none" and is never sent to `/token/refresh/`. Starting a new session replaces
  all earlier tokens, so a login never inherits an older refresh token.
- Sessions from **login** therefore cannot be renewed: when the access token is rejected
  the session ends and the user signs in again. Sessions from **registration** have a
  refresh token, and a 401 triggers one renewal and a single retry.
- Persistence across reloads therefore lasts only as long as the access token does. The
  stored session is re-checked with `GET /user/` on load.
- `logout()` always clears the local session; the server-side revoke (`/logout/`) needs a
  refresh token, so it is skipped for login sessions. A deliberate logout sends the user to
  `/` (`signedOutByUser` in the auth context); an expired session sends them to `/login`.
