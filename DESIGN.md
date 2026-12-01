# Design & Architecture (`DESIGN.md`)

## 1. Interpretation of the Brief

The application models an automated 5×5 warehouse floor (`A1`–`E5`, 25 total cells) operated by a single shuttle:
- **`A1` (Transfer Point):** Transient entry/exit bay where pallets enter on Load and exit on Unload. `A1` never holds stock and cannot be selected as a storage destination.
- **`A2`–`E5` (24 Storage Locations):** Each storage cell holds at most one pallet.
- **Immediate Operations:** Load and Unload complete atomically in the backend database and immediately reflect in the UI.

## 2. Frontend & Backend Architecture

- **Frontend (`wms-frontend`):** React 19 + TypeScript + Vite + Tailwind CSS + Lucide icons + Recharts.
  - `src/config/env.ts` resolves `VITE_API_BASE_URL || REACT_APP_API_BASE_URL || API_BASE_URL` (default `http://127.0.0.1:8000`) via Vite's `envPrefix` and `define`.
  - `src/api/client.ts` wraps `fetch` with JWT Bearer authentication, automatic refresh-token retry (`POST /api/auth/refresh/`) on `401`, and automatic logout/redirect when refresh fails.
  - `src/context/AuthContext.tsx` persists session tokens in `localStorage` and validates the active session on boot via `GET /api/auth/me/`.
- **Backend (`wms-backend`):** Django REST Framework + SimpleJWT + SQLite (local) / PostgreSQL (hosted).
  - `/api/auth/login/`, `/api/auth/refresh/`, `/api/auth/me/`
  - `/api/warehouse/map/`, `/api/warehouse/load/`, `/api/warehouse/unload/`, `/api/warehouse/shuttle/`, `/api/warehouse/pallets/`, `/api/warehouse/auditor/dashboard/`, `/api/warehouse/movements/`
  - `/api/users/`, `/api/users/<id>/`, `/api/users/<id>/reset-password/`

## 3. Role Permissions (UI & DRF)

| Capability | `ADMIN` | `AUDITOR` | `TECHNICIAN` |
| --- | --- | --- | --- |
| Warehouse Map & Pallet Details | Yes | Yes (read-only) | Yes |
| Load & Unload Pallets | Yes | No (hidden in UI, `403` in API) | Yes |
| Shuttle Status | Yes | Yes | Yes |
| Auditor Dashboard & Movements | Yes | Yes | No (redirected in UI, `403` in API) |
| User Management | Yes | No (redirected in UI, `403` in API) | No (redirected in UI, `403` in API) |

## 4. Validation, Edge Cases & Safeguards

- **A1 Transfer Point Protection:** `A1` is visually distinct (amber dashed border + `TRANSFER POINT` badge) and excluded from the Load destination dropdown (`freeLocations` only includes `status === 'FREE'`). The backend also rejects `A1` on both load and unload.
- **1-Pallet-Per-Cell & Uniqueness:** Occupied cells show red + `OCCUPIED` badge + pallet preview; free cells show green + `FREE` badge so color is never the sole indicator. Backend enforces unique `location`, `pallet_number`, and `barcode` inside `transaction.atomic()`.
- **Cross-Session Sync (`<= 5s`):** `WarehouseMapPage` polls `GET /api/warehouse/map/` every `2500ms` and cleans up the interval on unmount, ensuring changes made in another browser session appear within 5 seconds.
- **Admin Self-Lockout Protection:** Backend `UserUpdateSerializer` and `UserViewSet.perform_destroy` block an Admin from deactivating themselves, removing their own `ADMIN` role, or deleting their own account; the UI surfaces these validation messages clearly.

## 5. 7-Day Historical Occupancy Chart

The Auditor Dashboard renders a stacked bar chart (`occupied_count` + `free_count = 24`) over the last 7 days using `DailyOccupancySnapshot` records from `GET /api/warehouse/auditor/dashboard/`:
- **Days `today - 6` through `today - 1`:** Seeded reproducibly by `seed_demo` (`is_synthetic: true`) with deterministic occupied counts (`[4, 5, 7, 6, 8, 6]`) and `free_count = 24 - occupied_count`.
- **Today (`is_synthetic: false`):** Synchronized live from the current `Pallet` table (`sync_today_occupancy_snapshot()`) on every Load, Unload, and Dashboard fetch so the chart's latest bar always matches live warehouse occupancy.

## 6. Trade-offs & Deferred Work

- **Polling vs. WebSockets:** Chose 2.5-second polling for simplicity and zero extra broker/ASGI dependencies in free-tier hosting. WebSockets (Django Channels) would reduce latency further if needed.
- **Client-Side Pagination/Filtering:** Current pallet and movement tables display up to 50–100 recent records directly; server-side pagination and search filters are deferred for larger inventories.
