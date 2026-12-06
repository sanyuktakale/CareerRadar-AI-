# CareerRadar AI — Project Architecture Documentation

## 1. System Overview

CareerRadar AI is a full-stack student career intelligence platform structured as a two-part monorepo (`frontend/` + `backend/` + `docs/`). It helps students evaluate career track readiness, identify skill gaps, track learning milestones, and manage structured career profiles.

```text
CareerRadar-AI-/
├── AGENTS.md                 # Engineering rules & two-member workflow
├── HANDOFF.md                # Cross-team integration status & handoff log
├── TASK_BOARD.md             # Shared sprint/milestone tracker
├── README.md                 # Quickstart setup & command reference
├── docs/
│   ├── ARCHITECTURE.md       # System architecture & data flow
│   ├── FINAL_QA_REPORT.md    # End-to-end QA & 16-point verification report
│   ├── STUDENT_PROFILE_API_REQUIREMENTS.md
│   └── api-documentation.md  # REST endpoints, schemas, & validation rules
├── frontend/                 # React 19 + Vite + TypeScript SPA
└── backend/                  # FastAPI + SQLAlchemy 2.0 + Pydantic v2 API
```

---

## 2. Frontend Architecture (`frontend/`)

- **Framework & Tooling**: React `19.1`, Vite `6.4`, TypeScript `5.8`, React Router `7.18`, Lucide React, Vitest `5.1`, React Testing Library.
- **Routing (`src/App.tsx`)**:
  - `/` → `LandingPage.tsx`: Value proposition, interactive sample readiness snapshot, feature cards, 3-step workflow, and navigation CTAs.
  - `/dashboard` → `DashboardPage.tsx`: Track switcher, KPI cards (`Track Readiness`, `Top Role Match`, `Strong Skills`, `Roadmap Progress`), `CareerMatchesPanel`, `SkillGapPanel`, interactive `RoadmapPanel`, and `OpportunitiesPanel`.
  - `/profile` → `ProfilePage.tsx`: Full `StudentProfileForm` with real-time completeness tracking, interactive skill/role/location tag chips, and validation summary.
- **Data & Service Boundaries**:
  - `src/data/`: Isolated sample fixtures (`sampleDashboardData.ts`, `sampleStudentProfile.ts`) strictly separated from API logic.
  - `src/services/config.ts`: Reads `VITE_API_BASE_URL` and `VITE_USE_SAMPLE_DATA` safely.
  - `src/services/apiClient.ts`: Reusable `fetch` wrapper with `buildSafeApiUrl` origin/scheme validation, conditional `Content-Type` header logic, `204 No Content` handling, timeout + `AbortSignal` composition, and typed `ApiClientError`.
  - `src/services/dashboardService.ts`: Serves sample data synced with validated `localStorage` drafts (`readLocalProfileDraft`) in Sample/Draft mode, supports `DashboardServiceAdapter`, and fetches live tracks via `GET /api/v1/tracks` when live mode is active.
  - `src/services/profileService.ts`: Enforces strict runtime validation (`parseStoredProfilePayload`) when reading `localStorage`, trims all strings via `sanitizeProfileForSave`, and strips server-owned `id` before calling `ProfileServiceAdapter.saveLiveProfile`.
- **Hooks & Pure Utilities**:
  - `useDashboardData`, `useStudentProfile`, `useCareerTracks`: Manage loading/saving/error states with `AbortController` cancellation and request-ID race-condition guards.
  - `src/utils/readiness.ts`: Deterministic weighted track readiness (`70%` average skill attainment + `30%` roadmap completion).
  - `src/utils/profileValidation.ts`: Client-side schema, strict decimal GPA, enum, URL, email, and max-length validation.

---

## 3. Backend Architecture (`backend/`)

- **Framework & Tooling**: Python `3.14` compatible, FastAPI `0.165`, Uvicorn, SQLAlchemy `2.1`, Pydantic `2.14` + `pydantic-settings`, `psycopg[binary]`, Pytest, HTTPX.
- **Application Lifecycle (`app/main.py`)**:
  - `create_app(settings)` factory configures `lifespan` (creates SQLAlchemy engine/session factory, runs `init_db` when `AUTO_INIT_DB=true`, and calls idempotent `seed_baseline_data` when `SEED_DEMO_DATA=true`).
  - Configures `CORSMiddleware` with explicit origin lists (wildcard `*` rejected when credentials are enabled).
  - Registers unified error handlers (`app/core/exceptions.py`) returning `{"error": {"code", "message", "details?"}}`.
- **Database Layer (`app/db/`)**:
  - `StudentProfileRecord` (`student_profiles`): Core profile summary (`id`, `name`, `academic_standing`, `major`, `target_track_id`, `readiness_score`, `weekly_study_hours_goal`, `completed_weekly_hours`).
  - `StudentProfileDetailsRecord` (`student_profile_details`): Extended profile fields (`email`, `location`, `headline`, `github_url`, `linkedin_url`, `portfolio_url`, `institution`, `degree`, `graduation_year`, `gpa`, `technical_skills`, `preferred_domains`, `preferred_roles`, `opportunity_type`, `work_mode`, `preferred_locations`, `availability_window`), linked via `ForeignKey("student_profiles.id", ondelete="CASCADE")`.
  - `CareerTrackRecord`, `CareerMatchRecord`, `SkillMetricRecord`, `RoadmapMilestoneRecord`, `OpportunityRecord`.
  - Zero-setup SQLite local default (`sqlite:///./careerradar.db`) and automatic `postgresql://` → `postgresql+psycopg://` normalization for PostgreSQL.
- **API & Service Layer (`app/api/`, `app/schemas/`, `app/services/`)**:
  - `CamelModel` converts Python `snake_case` attributes to `camelCase` JSON matching `frontend/src/types/`.
  - `GET /health` & `GET /api/v1/health`: Runs `SELECT 1` and returns `200` (`ok`) or `503` (`degraded`).
  - `GET /api/v1/tracks` & `GET /api/v1/tracks/{track_id}`: Track discovery endpoints.
  - `GET /api/v1/dashboard` & `PATCH /api/v1/dashboard/roadmap/{milestone_id}`: Returns dashboard payload and persists roadmap completion with live readiness recalculation (`app/services/readiness.py`).
  - `GET / POST / PUT / PATCH /api/v1/profile`: Full Student Profile CRUD with `extra="forbid"`, strict validation, track verification, and automatic synchronization of `student_profiles` summary fields for the dashboard.
