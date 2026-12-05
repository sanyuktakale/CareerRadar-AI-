# CareerRadar AI

CareerRadar AI is a student-focused career intelligence platform that helps learners uncover skill gaps, explore matched roles, and follow structured learning roadmaps.

## Repository Structure

```text
CareerRadar-AI-/
├── frontend/               # React + Vite + TypeScript web application
│   ├── src/
│   │   ├── components/     # Reusable UI, layout, and dashboard components
│   │   ├── data/           # Isolated sample data (strictly separated from API calls)
│   │   ├── hooks/          # React hooks for dashboard state & data loading
│   │   ├── pages/          # LandingPage (/) and Student Dashboard (/dashboard)
│   │   ├── services/       # Runtime config, HTTP client, and service boundaries
│   │   ├── styles/         # CSS design tokens and responsive global styles
│   │   ├── test/           # Vitest + React Testing Library automated tests
│   │   ├── types/          # Shared TypeScript domain contracts
│   │   └── utils/          # Pure calculation helpers (e.g., track readiness)
│   ├── .env.example        # Environment variable template (no hardcoded backend endpoints)
│   └── package.json
├── LICENSE
└── README.md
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
When backend endpoints are ready:

1. Copy `frontend/.env.example` to `frontend/.env.local`.
2. Set `VITE_API_BASE_URL` and `VITE_USE_SAMPLE_DATA=false`.
3. Plug the backend endpoints into `frontend/src/services/dashboardService.ts` using `apiRequest` from `frontend/src/services/apiClient.ts`.
