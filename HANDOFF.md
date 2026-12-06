# HANDOFF.md — CareerRadar AI Cross-Team Handoff Log

## Latest Handoff: Frontend Student Profile Follow-Up → Backend (Sanyukta → Rajvardhan)

- **Branch**: `fix/student-profile-review-feedback`
- **API Specification**: [docs/STUDENT_PROFILE_API_REQUIREMENTS.md](docs/STUDENT_PROFILE_API_REQUIREMENTS.md)
- **What is Ready on Frontend**:
  - `/profile` route (`ProfilePage.tsx`) and `StudentProfileForm.tsx` with pure state updates, strict field/enum/length validation, case-insensitive role deduplication, ARIA error wiring, interactive skill/role/location tags, completeness tracking, and responsive Mac/desktop/mobile layout.
  - `profileService.ts` with `ProfileServiceAdapter` (`loadLiveProfile`, `saveLiveProfile` omitting server-owned `id` per API spec), strict `localStorage` draft schema validation, and string trimming on save.
  - `ProfilePage.tsx` loads tracks dynamically via `useCareerTracks` (`GET /api/v1/tracks` in live mode; sample tracks in sample mode).
  - `DashboardPage.tsx` synchronizes saved local profile fields (`fullName`, `major`, `academicStanding`, `targetTrackId`, `weeklyStudyHoursGoal`) in Sample/Draft mode.
- **What Backend Needs to Implement Next**:
  1. Extend `StudentProfileRecord` (or add a linked details table) to persist contact/links, degree, graduation year, GPA, technical skills, preferred domains, preferred roles, opportunity type, work mode, preferred locations, and availability window.
  2. Expose `GET /api/v1/profile` and `PUT /api/v1/profile` (`extra="forbid"`, excluding server-owned `id` in request body).
  3. Keep `GET /api/v1/dashboard` synced with updated `name`, `major`, `academicStanding`, `targetTrackId`, and `weeklyStudyHoursGoal`.

---

## Previous Handoff: Backend Foundation → Frontend (Rajvardhan → Sanyukta)

- **Status**: Merged to `main` (PR #2) and verified ready (`11/11` pytest tests + live `uvicorn` smoke test).
- **Available Endpoints**:
  - `GET /health` and `GET /api/v1/health`
  - `GET /api/v1/tracks` and `GET /api/v1/tracks/{track_id}`
  - `GET /api/v1/dashboard` (`?track_id=...`)
  - `PATCH /api/v1/dashboard/roadmap/{milestone_id}`
- **Integration Reminder**: Run `uvicorn app.main:app --reload --host 127.0.0.1 --port 8000` from inside `backend/`, and configure `VITE_API_BASE_URL=http://127.0.0.1:8000` and `VITE_USE_SAMPLE_DATA=false` in `frontend/.env.local` when switching to live mode.
