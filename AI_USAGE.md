# AI Usage Declaration (`AI_USAGE.md`)

## Tools Used

- **Antigravity (Gemini):** Used for scaffolding the React + TypeScript + Vite frontend, aligning API client types with `wms-backend` serializers/views, writing the Playwright E2E test suite, and drafting documentation.

## Tasks Supported

1. **Backend Contract Inspection:** Read `wms-backend/accounts/` and `wms-backend/warehouse/` serializers, views, and `seed_demo.py` to match payload keys, status strings, and error formats.
2. **Frontend Implementation:** Generated `src/api/client.ts`, `src/context/AuthContext.tsx`, `src/components/`, and `src/pages/` with responsive Tailwind CSS layouts and Recharts visualization.
3. **Playwright E2E Suite:** Authored `e2e/wms.spec.ts` covering role-based access, Load/Unload with 2-context `< 5s` polling sync, Shuttle status, Auditor dashboard, and Admin user management.
4. **Documentation:** Drafted `README.md`, `DESIGN.md`, `AI_USAGE.md`, and `.env.example`.

## Verification & Corrections

- Verified TypeScript compilation and production bundling with `npm run build` (`tsc -b && vite build`).
- Executed the Playwright Chromium E2E suite (`npm test`) against a live local `wms-backend` SQLite instance (migrated and seeded with `seed_demo`) and `wms-frontend` (`npm start`) to confirm end-to-end behavior.

## Remaining Limitations

- Hosted deployment URLs and final Git commit SHAs must be filled in after pushing to GitHub and deploying to free-tier hosting.
