# AutoWorth AI — Bug Tracker

Severity levels: `P0` (Critical), `P1` (High/Core Failure), `P2` (Important Feature), `P3` (Minor), `P4` (Cosmetic).

| ID | Severity | Phase | Component | Description | Root Cause | Fix & Regression Test | Status |
|----|----------|-------|-----------|-------------|------------|-----------------------|--------|
| BUG-001 | P1 | Phase 6 | `image_service.py` | Live Wikimedia Commons API returned `403` and `cirrussearch-too-busy-error`. | `User-Agent` lacked contact URL and heavy CirrusSearch queries hit throttling. | Updated `User-Agent` with repo URL; switched primary lookup to Wikipedia PageImages + direct Commons `imageinfo`. Verified 6/6 live Indian brands. | FIXED |
| BUG-002 | P0 | Phase 11 | `frontend` CSS build | Tailwind v4 utility classes were missing from compiled CSS (only 15 KB chunk emitted), breaking layout styling in real browser screenshot. | `postcss.config.mjs` was absent in scaffolded Next.js 16 project, so `@import "tailwindcss"` was not transformed into utility classes. | Installed `@tailwindcss/postcss` and added `frontend/postcss.config.mjs`. Rebuilt (46 KB CSS) and verified visually across all 6 Playwright screenshots. | FIXED |
| BUG-003 | P1 | Phase 11 | `frontend/src/app/predict/page.tsx` | Clicking "Predict Selling Price" with default `42000` km did not submit `POST /api/predict`. | HTML5 `<input type="number" min={100} step={500}>` caused silent step mismatch (`(42000-100)%500=400`). | Changed `km_driven` step to `1` and float spec inputs to `step="any"`. Verified via Playwright E2E prediction (`₹5.74 L`). | FIXED |
| BUG-004 | P2 | Phase 11 | `ml/preprocess.py` & React lint | Duplicate `ISUZU`/`Isuzu` brand casing in dropdown; React 19 `set-state-in-effect` ESLint errors. | Raw CSV casing mismatch and synchronous `setState` inside `useEffect`. | Normalized `ISUZU` → `Isuzu`, re-ran ML pipeline, refactored components to derived keyed/async state. `npm run lint` passed with 0 errors. | FIXED |
