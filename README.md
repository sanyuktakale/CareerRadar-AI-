# CareerRadar AI

CareerRadar AI is a student-focused career intelligence platform that helps learners uncover skill gaps, explore matched roles, and follow structured learning roadmaps.

## Repository Structure

```text
CareerRadar-AI-/
├── backend/                # Python + FastAPI + SQLAlchemy backend API
│   ├── app/
│   │   ├── api/            # Versioned /api/v1 routers (health, tracks, dashboard)
│   │   ├── core/           # Pydantic settings and structured error handlers
│   │   ├── db/             # SQLAlchemy models, session management, and seed data
│   │   ├── schemas/        # CamelCase Pydantic v2 contracts matching frontend types
│   │   └── services/       # Database-backed dashboard & readiness services
│   ├── tests/              # Pytest API, config, DB, and CORS tests
│   ├── .env.example        # Backend environment template (SQLite default / PostgreSQL-ready)
│   ├── README.md           # Backend setup, endpoints, and DB documentation
│   └── requirements.txt
├── docs/                   # Cross-team API contracts & integration specs
│   └── STUDENT_PROFILE_API_REQUIREMENTS.md
├── frontend/               # React + Vite + TypeScript web application
│   ├── src/
│   │   ├── components/     # Reusable UI, layout, and dashboard components
│   │   ├── data/           # Isolated sample data (strictly separated from API calls)
│   │   ├── hooks/          # React hooks for dashboard state & data loading
│   │   ├── pages/          # LandingPage (/), Dashboard (/dashboard), and Profile (/profile)
│   │   ├── services/       # Runtime config, HTTP client, and service boundaries
│   │   ├── styles/         # CSS design tokens and responsive global styles
│   │   ├── test/           # Vitest + React Testing Library automated tests
│   │   ├── types/          # Shared TypeScript domain contracts
│   │   └── utils/          # Pure calculation helpers (e.g., track readiness)
│   ├── .env.example        # Environment variable template (no hardcoded backend endpoints)
│   └── package.json
├── AGENTS.md               # Engineering guidelines & two-member workflow
├── HANDOFF.md              # Cross-team frontend/backend handoff notes
├── LICENSE
├── README.md
└── TASK_BOARD.md           # Shared task tracking board
```

## Frontend Setup & Commands

From the repository root:

```bash
cd frontend
npm install
npm run dev
```

Other helpful scripts inside `frontend/`:

- `npm run test` — Run unit and component tests with Vitest
- `npm run typecheck` — Verify TypeScript types without emitting files
- `npm run build` — Build the production bundle into `frontend/dist/`
- `npm run preview` — Preview the production build locally

## Sample Data vs. Future Backend Integration

Right now, the frontend runs in **Sample Data Mode** using realistic local fixtures in `frontend/src/data/sampleDashboardData.ts`.
When connecting to the FastAPI backend (`backend/`):

1. Start the backend server from `backend/` (`uvicorn app.main:app --reload --port 8000` — see `backend/README.md`).
2. Copy `frontend/.env.example` to `frontend/.env.local`.
3. Set `VITE_API_BASE_URL=http://127.0.0.1:8000` and `VITE_USE_SAMPLE_DATA=false`.
4. Plug `apiRequest<DashboardDataPayload>('/api/v1/dashboard', { signal })` from `frontend/src/services/apiClient.ts` into `frontend/src/services/dashboardService.ts`.
5. For the Student Profile module (`/profile`), local browser drafts are used until the backend endpoints documented in `docs/STUDENT_PROFILE_API_REQUIREMENTS.md` are implemented.

## Backend Setup & Commands

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Run backend tests:

```bash
cd backend
.venv/bin/pytest -v
```
