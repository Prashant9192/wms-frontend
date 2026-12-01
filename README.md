# Warehouse Management System — Frontend (`wms-frontend`)

React + TypeScript (Vite) frontend for the 5×5 automated Warehouse Management System (WMS) take-home assessment, paired with a Django REST Framework backend (`wms-backend`).

## Repositories & Hosted Services

- **Frontend Repository:** `<YOUR_FRONTEND_GITHUB_REPO_URL>`
- **Backend Repository (`wms-backend`):** `<YOUR_BACKEND_GITHUB_REPO_URL>` (see backend `README.md` for Python/Django setup)
- **Hosted UI URL:** `<YOUR_HOSTED_UI_URL>`
- **Hosted API URL:** `<YOUR_HOSTED_API_URL>`
- **Browser Login URL:** `<YOUR_HOSTED_UI_URL>/login`

## Documentation

- [DESIGN.md](./DESIGN.md) — Architecture, role permissions, validation, 7-day history chart semantics, and trade-offs.
- [AI_USAGE.md](./AI_USAGE.md) — Summary of AI tools used, verification steps, and known limitations.

## Supported Runtime

- **Node.js:** `>= 20.0.0` (verified on `v24.19.0` / npm `11.17.0`)

## Local Setup & Commands

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment (optional for local defaults):**
   Copy `.env.example` to `.env` if you want to override defaults.

3. **Start the development server:**
   Honors `HOST` (default `127.0.0.1`) and `PORT` (default `5173`):
   ```bash
   npm start
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

5. **Run Playwright E2E tests (Chromium):**
   Ensure both `wms-backend` (migrated + seeded via `python manage.py seed_demo`) and `wms-frontend` are running, then run:
   ```bash
   npm test
   ```

## Environment Variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `VITE_API_BASE_URL` / `REACT_APP_API_BASE_URL` / `API_BASE_URL` | Backend API base URL | `http://127.0.0.1:8000` |
| `HOST` | Vite dev server bind host | `127.0.0.1` |
| `PORT` | Vite dev server bind port | `5173` |
| `UI_BASE_URL` / `BASE_URL` | Playwright target UI base URL | `http://127.0.0.1:5173` |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Path for full Playwright JSON report | *(unset: list reporter only)* |
| `START_WEBSERVER` | Set to `1` to let Playwright start `npm start` | *(unset)* |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | Admin credentials for E2E suite | `demo_admin` / local fallback |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | Auditor credentials for E2E suite | `demo_auditor` / local fallback |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | Technician credentials for E2E suite | `demo_technician` / local fallback |

## Demo Accounts

Demo usernames seeded by `wms-backend`:
- **Admin:** `demo_admin`
- **Auditor:** `demo_auditor`
- **Technician:** `demo_technician`

*(Hosted passwords are submitted separately and never stored in this repository.)*

## Playwright E2E Test Results

Executed locally against a freshly migrated and seeded (`python manage.py seed_demo`) SQLite `wms-backend` instance on `http://127.0.0.1:8000` and `wms-frontend` (`npm start`) on `http://127.0.0.1:5173`:

```bash
PLAYWRIGHT_JSON_OUTPUT_FILE=test-results/playwright-report.json npm test
```

- **Result:** **4 passed (12.0s)** on Chromium (`playwright test`)
  1. `enforces role-based login, navigation, and route restrictions` — **passed** (2.2s)
  2. `loads pallet, syncs across second active session within 5s, and unloads pallet` — **passed** (6.6s)
  3. `renders shuttle status and auditor 7-day dashboard` — **passed** (1.2s)
  4. `allows admin to create a user, update role, and delete the test user` — **passed** (1.3s)
- Full JSON report written to `test-results/playwright-report.json` (ignored by Git).

## Known Limitations

- Cross-session real-time sync uses 2.5-second HTTP polling rather than WebSockets; updates appear within ~2.5–3 seconds while the map tab is active.
- Shuttle status is read-only and database-backed; hardware telemetry and battery simulation are out of scope.
- Free-tier hosted deployments may experience cold starts after periods of inactivity.
