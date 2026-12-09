# HANDOFF.md — CareerRadar AI Cross-Team Handoff Log

## Latest State (`feature/rajvardhan-backend-validation` → Sanyukta)

- **Scope**: Backend Opportunity Search API validation & SQL-level query filtering (`GET /api/v1/opportunities`, `GET /api/v1/opportunities/{opportunity_id}`).
- **What is Ready on Backend**:
  - `GET /api/v1/opportunities` with all 16 supported query parameters (`q`, `trackId`, `domain`, `role`, `skill`, `location`, `workMode`, `opportunityType`, `compensationType` including `paid`/`unpaid`/`undisclosed`, `duration`, `company`, `verificationStatus`, `page`, `pageSize`, `sortBy`, `sortOrder`), SQL-level `WHERE` filtering and wildcard-escaped `ILIKE` matching, explicit sort allowlists (`relevance`, `readinessFit`, `deadline`, `recent` × `asc`, `desc`), sorting before pagination, nullable optional fields (`compensation`, `applicationDeadline`, `domain`, `isPaid`, `lastCheckedAt`), deduplication, source/last-checked timestamps, `applicationUrl` safety checks, `sample` vs. `api` origin metadata, and full `totalItems <= pageSize` support (including `totalItems = 5, pageSize = 12`).
  - `GET /api/v1/opportunities/{opportunity_id}` for single-record detail retrieval.
  - `OpportunityDetailsRecord` (`opportunity_details`) linked 1:1 with `OpportunityRecord` (`opportunities`) with idempotent starter seeding and legacy DB backfill.
  - Full documentation in [docs/api-documentation.md](docs/api-documentation.md).
- **Important Data Integrity Note**:
  - No external job-board credentials exist yet, so seeded database listings carry `isSample: true`, `meta.source: "sample"`, and `verificationStatus: "Pending Verification"`.
- **Remaining Frontend Dependencies (`OpportunitiesPage.tsx`, `opportunity.ts`, `opportunityService.ts`)**:
  - Add the 9 advanced filter/sort params (`domain`, `role`, `skill`, `location`, `compensationType`, `duration`, `company`, `sortBy`, `sortOrder`) to `OpportunityQueryParams`, `buildOpportunityQueryString`, and `OpportunitiesPage` UI controls with `Apply Filters`, `Clear All`, removable filter chips, and `useSearchParams` URL sync.
  - Ensure `OpportunitiesPage` triggers live `GET /api/v1/opportunities?...` requests when filters/sorting change even when `totalItems <= pageSize` (e.g., `totalItems = 5, pageSize = 12`).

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
