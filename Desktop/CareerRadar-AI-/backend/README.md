# CareerRadar AI — Backend (FastAPI)

Python + FastAPI backend foundation for CareerRadar AI, structured for SQLAlchemy 2.0 persistence (SQLite by default locally, PostgreSQL-ready via `DATABASE_URL`) and typed Pydantic v2 contracts aligned with `frontend/src/types/career.ts`.

## Project Structure

```text
backend/
├── app/
│   ├── api/
│   │   ├── router.py              # Aggregates /api/v1 routers
│   │   └── routes/
│   │       ├── dashboard.py       # GET /api/v1/dashboard, PATCH /api/v1/dashboard/roadmap/{id}
│   │       ├── health.py          # GET /health and GET /api/v1/health
│   │       ├── opportunities.py   # GET /api/v1/opportunities, GET /api/v1/opportunities/{id}
│   │       ├── profile.py         # GET, POST, PUT, PATCH /api/v1/profile
│   │       └── tracks.py          # GET /api/v1/tracks, GET /api/v1/tracks/{track_id}
│   ├── core/
│   │   ├── config.py              # Environment configuration (pydantic-settings)
│   │   └── exceptions.py          # Structured JSON error handlers
│   ├── db/
│   │   ├── base.py                # SQLAlchemy DeclarativeBase
│   │   ├── models.py              # ORM tables (profiles, profile details, tracks, matches, skills, roadmap, opportunities)
│   │   ├── seed.py                # Idempotent starter seed data
│   │   └── session.py             # Engine, session factory, and DB health check
│   ├── schemas/
│   │   ├── career.py              # CamelCase API schemas matching frontend types
│   │   ├── common.py              # Health and error response schemas
│   │   ├── opportunity.py         # Opportunity search/filter/pagination schemas
│   │   └── profile.py             # Student Profile request/response schemas & validation
│   ├── services/
│   │   ├── dashboard_service.py   # Database-backed dashboard & track queries
│   │   ├── opportunity_service.py # Opportunity search, deduplication, sorting, pagination
│   │   ├── profile_service.py     # Student Profile CRUD + dashboard sync
│   │   └── readiness.py           # Weighted track readiness calculation (70% skills, 30% roadmap)
│   └── main.py                    # FastAPI app factory, lifespan, CORS, and router wiring
├── tests/                         # Pytest API, config, DB, and CORS test suite
├── .env.example                   # Safe environment variable template
└── requirements.txt
```

## Setup & Local Execution

From the repository root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Interactive OpenAPI documentation is available at:
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## Database Configuration

- **Local default (SQLite):** `DATABASE_URL=sqlite:///./careerradar.db` requires no external service. Tables are created automatically on startup (`AUTO_INIT_DB=true`) and populated idempotently with starter records (`SEED_DEMO_DATA=true`).
- **PostgreSQL:** Set `DATABASE_URL=postgresql+psycopg://<user>:<password>@<host>:5432/<dbname>` in `backend/.env` (standard `postgresql://` URIs are automatically normalized to `postgresql+psycopg://`).

> **Scope Note:** The backend currently serves database-persisted starter records and readiness calculations over REST endpoints. AI matching models and external opportunity feeds are not connected yet.

## Running Tests

```bash
cd backend
.venv/bin/pytest -v
```

## Available Endpoints

- `GET /` — Service metadata and discovery links
- `GET /health` & `GET /api/v1/health` — Live API + database connectivity check (`200` when connected, `503` when degraded)
- `GET /api/v1/tracks` — List available career tracks
- `GET /api/v1/tracks/{track_id}` — Get details for a specific career track
- `GET /api/v1/dashboard` (optional `?track_id=...`) — Student dashboard payload matching `DashboardDataPayload`
- `PATCH /api/v1/dashboard/roadmap/{milestone_id}` (`{"completed": true|false}`) — Persist milestone completion and return updated readiness metrics
- `GET /api/v1/profile` — Retrieve full student profile payload matching `StudentProfilePayload`
- `POST /api/v1/profile` — Create student profile when none exists (`201 Created`, `409 Conflict` if already present)
- `PUT /api/v1/profile` — Replace editable student profile fields and sync dashboard summary
- `PATCH /api/v1/profile` — Partially update selected student profile fields and sync dashboard summary
- `GET /api/v1/opportunities` — Search, filter, deduplicate, sort, and paginate opportunity listings (`q`, `trackId`, `domain`, `role`, `skill`, `location`, `workMode`, `opportunityType`, `compensationType`, `duration`, `company`, `verificationStatus`, `page`, `pageSize`, `sortBy`, `sortOrder`)
- `GET /api/v1/opportunities/{opportunity_id}` — Retrieve full details for a single opportunity

See `../docs/api-documentation.md` for full schemas, validation rules, and frontend integration details.
