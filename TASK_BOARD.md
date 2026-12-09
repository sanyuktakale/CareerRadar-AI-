# TASK_BOARD.md — CareerRadar AI Task Board

| ID | Task | Owner | Status | Notes / Branch |
| :--- | :--- | :--- | :--- | :--- |
| T1 | Frontend Setup (React, Vite, Landing Page, Dashboard Foundation, Service Layer) | Sanyukta | Done (Merged PR #1) | `feature/sanyukta-frontend-setup` |
| T2 | Backend Setup (FastAPI, Health, Tracks, Dashboard API, SQLite/Postgres ORM) | Rajvardhan | Done (Merged PR #2) | `feature/rajvardhan-backend-setup` |
| T3 | Backend Integration Review | Sanyukta | Done (Approved) | `review/rajvardhan-backend-setup` |
| T4 | Student Profile Module (Form, Validation, Local Draft Sync, API Spec) | Sanyukta | Done (Merged PR #4) | `feature/sanyukta-student-profile` |
| T5 | Student Profile Second-Level Review Follow-Up Fixes | Sanyukta | Done (Merged PR #5) | `fix/student-profile-review-feedback` |
| T6 | Student Profile Backend API (`GET / POST / PUT / PATCH /api/v1/profile`, DB tables, tests, docs) | Rajvardhan | Done (Merged PR #6) | `feature/rajvardhan-student-profile-api` |
| T7 | Connect Live Frontend Dashboard & Profile Adapters to FastAPI | Sanyukta & Rajvardhan | Planned (Next) | Wire `apiRequest` into `dashboardService.ts`, `profileService.ts`, and `DashboardPage.tsx` milestone persistence |
| T8 | Auth/Registration, Saved Bookmarks & AI Matching | Sanyukta & Rajvardhan | Planned (Phase 2) | Currently out of MVP scope / documented in `docs/FINAL_QA_REPORT.md` |
| T9 | Opportunity Dashboard UI (`/opportunities`, reusable cards, details modal, filters, pagination, API spec) | Sanyukta | Done (Merged PR #7) | `feature/sanyukta-opportunity-dashboard` |
| T10 | Opportunity Search Backend API (`GET /api/v1/opportunities`, `GET /api/v1/opportunities/{id}`, filters, sorting, pagination, deduplication, tests, docs) | Rajvardhan | Done (Merged PR #8) | `feature/rajvardhan-opportunity-search-api` |
| T11 | Advanced Search Filters Module (all 16 backend params, instant top-bar + draft/applied controls, URL sync, live API query fix, mobile panel) | Sanyukta | Ready for Review | `feature/sanyukta-complete-opportunity-filters` (follow-up to PR #9) |
