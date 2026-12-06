# HANDOFF.md — CareerRadar AI Cross-Team Handoff Log

## Latest State on `main` (Post-PR #6 QA Verification)

- **Branch**: `main` (commit `345b129`, PR #1, #2, #4, #5, #6 merged)
- **What is Merged & Verified**:
  - **Backend (`backend/`)**: Full FastAPI + SQLAlchemy 2.0 API with `/health`, `/api/v1/health`, `/api/v1/tracks`, `/api/v1/tracks/{track_id}`, `/api/v1/dashboard`, `PATCH /api/v1/dashboard/roadmap/{milestone_id}`, and `GET/POST/PUT/PATCH /api/v1/profile` (`17/17` pytest tests passing + live `uvicorn` verified).
  - **Frontend (`frontend/`)**: Landing page (`/`), Student Dashboard (`/dashboard`), and Student Profile (`/profile`) with client validation, strict `localStorage` draft schema checks, track readiness calculator, ARIA accessibility, and `useCareerTracks` live `/api/v1/tracks` support (`11/11` test files, `33/33` tests passing, production build passing).
  - **API Documentation**: [docs/api-documentation.md](docs/api-documentation.md) and [docs/STUDENT_PROFILE_API_REQUIREMENTS.md](docs/STUDENT_PROFILE_API_REQUIREMENTS.md).
  - **Architecture & QA Sign-Off**: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/FINAL_QA_REPORT.md](docs/FINAL_QA_REPORT.md).

---

## Remaining Integration & Phase 2 Handoff Items

1. **Wire Live Frontend Adapters (`T7`)**:
   - `fetchCareerTracks()` in `frontend/src/services/dashboardService.ts` already queries `GET /api/v1/tracks` when `VITE_USE_SAMPLE_DATA=false`.
   - `fetchStudentDashboardData()` (`dashboardService.ts`) and `fetchStudentProfile()` / `saveStudentProfile()` (`profileService.ts`) currently expose `DashboardServiceAdapter` / `ProfileServiceAdapter` hooks and throw `NOT_CONFIGURED` when live mode is enabled without an adapter. Wire default `apiRequest` calls to `/api/v1/dashboard`, `/api/v1/dashboard/roadmap/{id}`, and `/api/v1/profile` (`GET` & `PUT`) when ready to switch from Sample/Draft mode to live backend mode by default.
2. **Phase 2 Feature Scope (`T8`)**:
   - Student registration & authentication (multi-user accounts + session/JWT guards).
   - Opportunity keyword search, work-mode/location/status filters, and interactive saved-opportunity bookmarks.
   - Live AI matching models & external opportunity feeds.
3. **Opportunity Dashboard Backend Integration (`T9`)**:
   - Frontend `/opportunities` dashboard is implemented on `feature/sanyukta-opportunity-dashboard` using isolated sample data (`frontend/src/data/sampleOpportunities.ts`) and `OpportunityServiceAdapter` (`frontend/src/services/opportunityService.ts`).
   - Existing `GET /api/v1/dashboard` (`OpportunityItem`) lacks required fields (`workMode`, `opportunityType`, `compensation`, `duration`, `eligibility`, `applicationDeadline`, `sourceName`, `verificationStatus`, `applicationUrl`, `summary`, `responsibilities`, `requiredSkills`) and saved-opportunity endpoints.
   - **Action for Rajvardhan**: Implement `GET /api/v1/opportunities` (search, filters, pagination, full `OpportunityDetailItem` schema) and optional `POST/DELETE /api/v1/opportunities/{opportunity_id}/save` endpoints per [docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md](docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md). The UI intentionally omits a Save button until backend persistence exists.
