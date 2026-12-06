# AGENTS.md — CareerRadar AI Engineering & Collaboration Guidelines

## Project Overview

CareerRadar AI is a student-focused career intelligence platform built as a two-part monorepo:
- **`frontend/`**: React 19 + Vite + TypeScript + Vitest + React Testing Library (`Sanyukta` — Frontend Owner)
- **`backend/`**: Python + FastAPI + SQLAlchemy 2.0 + Pydantic v2 + Pytest (`Rajvardhan` — Backend Owner)
- **`docs/`**: Cross-team API contracts and handoff specifications (`STUDENT_PROFILE_API_REQUIREMENTS.md`)

---

## Ownership & Two-Member Collaboration Workflow

1. **Domain Boundaries**
   - **Frontend (`frontend/`)**: UI components, routing (`/`, `/dashboard`, `/profile`), client validation, isolated sample data (`frontend/src/data/`), and typed service adapters (`frontend/src/services/`).
   - **Backend (`backend/`)**: FastAPI routers (`/health`, `/api/v1/health`, `/api/v1/tracks`, `/api/v1/dashboard`, and upcoming `/api/v1/profile`), SQLAlchemy ORM models, database seeding, and Pydantic `CamelModel` contracts matching `frontend/src/types/`.
   - **Cross-boundary changes**: Do not modify the other teammate's files unnecessarily. Document missing backend APIs in `docs/` rather than inventing endpoints in frontend code.

2. **Branching & PR Review Flow**
   - `main` is the shared integration branch.
   - Work on scoped feature branches (`feature/<owner>-<topic>`) or follow-up fix branches (`fix/<topic>`).
   - Every PR is cross-reviewed before merging (Rajvardhan reviews frontend PRs; Sanyukta reviews backend PRs for integration readiness).
   - Never commit `.env`, `.env.local`, `.venv/`, `node_modules/`, `dist/`, or SQLite `*.db` files.

3. **Frontend Architecture Rules**
   - Keep sample/draft data in `frontend/src/data/` strictly separated from live API adapters in `frontend/src/services/`.
   - Validate untrusted `localStorage` data at runtime before hydrating state.
   - Keep React state updaters pure (never call `setErrors` or other setters inside `setForm(prev => ...)`).
   - Maintain WCAG/ARIA keyboard and focus accessibility across navigation drawers and form controls.
   - Always run `npm run typecheck`, `npm run test`, and `npm run build` inside `frontend/` before committing.

4. **Backend Architecture Rules**
   - Return `camelCase` JSON matching `frontend/src/types/` via `CamelModel`.
   - Use structured error envelopes (`{"error": {"code", "message", "details?"}}`).
   - Run `.venv/bin/pytest -v` inside `backend/` before committing.
