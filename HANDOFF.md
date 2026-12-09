# HANDOFF.md — CareerRadar AI Cross-Team Handoff Log

## Latest State (`feature/sanyukta-complete-opportunity-filters` → Rajvardhan)

- **Branch**: `feature/sanyukta-complete-opportunity-filters` (branched from `main` at `6c536cc`, post-PR #9)
- **What is Implemented & Fixed on Frontend**:
  - **All 16 Backend Query Parameters Aligned** (`opportunity.ts`, `opportunityService.ts`, `SearchFiltersPanel.tsx`):
    - Existing 7 (`q`, `trackId`, `workMode`, `opportunityType`, `verificationStatus`, `page`, `pageSize`) + 9 advanced filter/sort params (`domain`, `role`, `skill`, `location`, `compensationType`, `duration`, `company`, `sortBy`, `sortOrder`).
    - Top-bar controls (`q`, `trackId`, `workMode`, `opportunityType`, `verificationStatus`) apply instantly; advanced controls (`domain`, `role`, `skill`, `location`, `compensationType`, `duration`, `company`, `sortBy`, `sortOrder`) remain draft + **Apply Filters**.
    - Fixed 120-character `skill` parameter truncation in `opportunityService.ts` so trailing commas are never emitted.
  - **URL Synchronization & History Restoration (`OpportunitiesPage.tsx`, `opportunityFilters.ts`)**:
    - Preserves unrelated query parameters (`utm_source`, `tab`, etc.), cleans empty/stale managed params (including stale `compensationType` and `page<=1`) via `replace` on initial cleanup, pushes history entries on user filter/pagination changes, and restores `appliedFilters`, `draftFilters`, and `currentPage` on browser Back/Forward navigation and page reload without loops or duplicate requests.
  - **Live API Server-Query Fix (`OpportunitiesPage.tsx`)**:
    - Live mode detection now uses runtime transport/config mode (`VITE_USE_SAMPLE_DATA=false` + `VITE_API_BASE_URL`) in addition to `meta.source === 'api'` or server pagination slices, ensuring live `GET /api/v1/opportunities?...` queries dispatch on filter and sorting-only changes even when `meta.source === 'sample'`, `totalItems = 5`, and `pageSize = 12`.
    - Moved `serverPageSize` updates out of render into `useEffect`, fixed `summaryStats` dependencies, and prevented duplicate requests when **Apply Filters** or **Clear All** is triggered with unchanged normalized filters on Page 1.
  - **Responsive Mobile Filter Panel (`SearchFiltersPanel.tsx`, `global.css`)**:
    - Added mobile-only `Open Filters` / `Close Filters` toggle (`<= 768px`) with `aria-expanded`, `aria-controls`, `Escape` dismissal + focus return, **Apply Filters** / **Clear All** (clearing unsubmitted `skillInput`), visible active chips outside the collapsible panel, and `min-width: 0` / `max-width: 100%` horizontal-overflow guards while preserving desktop layout.
  - **Automated Verification (`feature/sanyukta-complete-opportunity-filters`)**:
    - Expanded `opportunityService.test.ts`, `opportunityFilters.test.ts`, and `OpportunitiesPage.test.tsx` to cover all 16 parameters, 120-char skill boundary, sorting across all 4 fields (`asc`/`desc`), unrelated URL param preservation, stale/empty param cleanup, Back/Forward + reload restoration, mobile panel + `Escape` focus return, `totalItems = 5` & `pageSize = 12` live API dispatch (with `meta.source = 'sample'`), sorting-only queries, empty/loading/error+Retry states, duplicate prevention, and stale-response protection.
    - Executed results: `15/15` frontend test files (`67/67` tests) passed, `tsc --noEmit` passed, `vite build` passed.
- **API Alignment Notes**:
  - **`compensation: "not-disclosed"`**: `GET /api/v1/opportunities` currently accepts `compensationType=paid|unpaid` only (`422` otherwise). When `Not disclosed` is selected, the frontend omits `compensationType` and refines loaded results client-side (`isPaid == null && !compensation`).
  - **Application Status vs. Verification Status**: Per-student application status tracking (`Applied` / `Saved`) is not yet part of `GET /api/v1/opportunities` (deferred to Phase 2 `T8`), so listing `verificationStatus` (`Verified`, `Official Source`, `Pending Verification`) is used cleanly without inventing unsupported fields.

---

## Previous State (`feature/rajvardhan-opportunity-search-api` → Merged PR #8)

- **Branch**: `feature/rajvardhan-opportunity-search-api` (branched from `main` at `2401581`, post-PR #7)
- **What is Ready on Backend**:
  - `GET /api/v1/opportunities` with full search, filtering (`q`, `trackId`, `domain`, `role`, `skill`, `location`, `workMode`, `opportunityType`, `compensationType`, `duration`, `company`, `verificationStatus`), sorting (`sortBy`, `sortOrder`), pagination (`page`, `pageSize`), deduplication, source/last-checked timestamps, `applicationUrl` safety checks, and `sample` vs. `api` origin metadata.
  - `GET /api/v1/opportunities/{opportunity_id}` for single-record detail retrieval.
  - `OpportunityDetailsRecord` (`opportunity_details`) linked 1:1 with `OpportunityRecord` (`opportunities`) with idempotent starter seeding and legacy DB backfill.
  - Full documentation in [docs/api-documentation.md](docs/api-documentation.md).
- **Important Data Integrity Note**:
  - No external job-board credentials exist yet, so seeded database listings carry `isSample: true`, `meta.source: "sample"`, and `verificationStatus: "Pending Verification"`.

---

## Previous State on `main` (Post-PR #7)

- **Branch**: `main` (commit `2401581`, PR #1, #2, #4, #5, #6, #7 merged)
- **What is Merged & Verified**:
  - **Backend (`backend/`)**: Full FastAPI + SQLAlchemy 2.0 API with `/health`, `/api/v1/health`, `/api/v1/tracks`, `/api/v1/tracks/{track_id}`, `/api/v1/dashboard`, `PATCH /api/v1/dashboard/roadmap/{milestone_id}`, and `GET/POST/PUT/PATCH /api/v1/profile` (`17/17` pytest tests passing + live `uvicorn` verified).
  - **Frontend (`frontend/`)**: Landing page (`/`), Student Dashboard (`/dashboard`), Opportunity Dashboard (`/opportunities`), and Student Profile (`/profile`) (`14/14` test files, `50/50` tests passing, production build passing).
  - **API Documentation**: [docs/api-documentation.md](docs/api-documentation.md), [docs/STUDENT_PROFILE_API_REQUIREMENTS.md](docs/STUDENT_PROFILE_API_REQUIREMENTS.md), and [docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md](docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md).
  - **Architecture & QA Sign-Off**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/FINAL_QA_REPORT.md](docs/FINAL_QA_REPORT.md).

---

## Remaining Integration & Phase 2 Handoff Items

1. **Wire Live Frontend Adapters (`T7`)**:
   - `fetchCareerTracks()` in `frontend/src/services/dashboardService.ts` already queries `GET /api/v1/tracks` when `VITE_USE_SAMPLE_DATA=false`.
   - Connect `dashboardService.ts` (`/api/v1/dashboard`, `/api/v1/dashboard/roadmap/{id}`), `profileService.ts` (`/api/v1/profile`), and `opportunityService.ts` (`/api/v1/opportunities${buildOpportunityQueryString(params)}`) when switching from Sample/Draft mode to live FastAPI mode.
2. **Phase 2 Feature Scope (`T8`)**:
   - Student registration & authentication (multi-user accounts + session/JWT guards).
   - Saved-opportunity bookmarks (`GET /api/v1/opportunities/saved`, `POST/DELETE /api/v1/opportunities/{opportunity_id}/save`).
   - Live AI matching models & external opportunity provider feeds (once API credentials are configured).
