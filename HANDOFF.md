# HANDOFF.md — CareerRadar AI Cross-Team Handoff Log

## Latest State (`feature/sanyukta-search-filters` → Rajvardhan)

- **Branch**: `feature/sanyukta-search-filters` (branched from `main` at `9e23cb7`, post-PR #8)
- **What is Implemented on Frontend**:
  - **Advanced Search Filters Panel** (`SearchFiltersPanel.tsx`) & URL-synchronized filter workbench on `/opportunities`:
    - Supports Opportunity Type (`Internship`, `Full-Time`, `Co-op`, `Apprenticeship`), Domain (`AI/ML`, `GenAI`, `Data Science`, `Software Development`, etc.), Job Role, Location, Work Mode (`Remote`, `Hybrid`, `On-site`), Compensation (`Paid`, `Unpaid`, `Not disclosed`), Internship Duration, Company, Skills (comma-separated API `skill` multi-token tags + quick suggestions), Verification Status (`Verified`, `Official Source`, `Pending Verification`), Career Track, Keyword Search (`q`), and Sorting (`relevance`, `readinessFit`, `deadline`, `recent`).
    - Supports `Apply Filters`, `Clear All`, removable individual selected-filter chips, mobile drawer toggle + responsive layout, result count display, empty/loading states, and `URLSearchParams` synchronization.
  - **Live API Adapter Ready**: `opportunityService.ts` now queries `GET /api/v1/opportunities${buildOpportunityQueryString(params)}` when `VITE_USE_SAMPLE_DATA=false` and `VITE_API_BASE_URL` is configured, while preserving backend `meta.source` (`"sample"` vs. `"api"`) faithfully.
- **API Alignment Notes**:
  - **`compensation: "not-disclosed"`**: `GET /api/v1/opportunities` currently accepts `compensationType=paid|unpaid` only (`422` otherwise). When `Not disclosed` is selected, the frontend intentionally avoids sending an unsupported query param and refines results client-side (`isPaid == null && !compensation`).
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
