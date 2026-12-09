# Student Profile Backend API Requirements (Handoff for Rajvardhan)

## Why This Document Exists

Currently, the merged FastAPI backend (`backend/`) provides:
- `GET /health` & `GET /api/v1/health`
- `GET /api/v1/tracks` & `GET /api/v1/tracks/{track_id}`
- `GET /api/v1/dashboard`
- `PATCH /api/v1/dashboard/roadmap/{milestone_id}`

The `StudentProfileRecord` table in `backend/app/db/models.py` currently only stores:
`id`, `name`, `academic_standing`, `major`, `target_track_id`, `readiness_score`, `weekly_study_hours_goal`, `completed_weekly_hours`.

To support full persistence for the frontend **Student Profile** module (`frontend/src/types/profile.ts`), the backend needs the schema extensions and endpoints below.

---

## 1. Required Endpoints (Suggested under `/api/v1`)

### A. Fetch Student Profile
- **Method & Path**: `GET /api/v1/profile`
- **Response (`200 OK`)**: `StudentProfilePayload` (`camelCase` JSON via `CamelModel`)
```json
{
  "meta": {
    "source": "api",
    "label": "FastAPI Backend",
    "note": "Loaded student profile from database.",
    "lastUpdated": "2026-12-06 00:50 UTC"
  },
  "profile": {
    "id": "student-demo-01",
    "fullName": "Aarav Mehta",
    "email": "aarav.mehta@university.edu",
    "location": "San Jose, CA",
    "headline": "CS Junior building accessible React interfaces and practical AI student tools.",
    "githubUrl": "https://github.com/aarav-mehta-demo",
    "linkedinUrl": "https://linkedin.com/in/aarav-mehta-demo",
    "portfolioUrl": "https://aaravmehta.example.dev",
    "institution": "State University of Engineering",
    "degree": "B.S.",
    "major": "Computer Science",
    "academicStanding": "Junior (3rd Year)",
    "graduationYear": 2027,
    "gpa": "3.78",
    "technicalSkills": ["React", "TypeScript", "HTML & CSS", "Git & GitHub", "Python"],
    "targetTrackId": "frontend-eng",
    "preferredDomains": ["Frontend & UI Engineering", "Developer Tools & SaaS"],
    "preferredRoles": ["Frontend Software Engineer Intern", "UI / Design Systems Intern"],
    "opportunityType": "Internship",
    "workMode": "Hybrid",
    "preferredLocations": ["Remote", "San Francisco Bay Area"],
    "availabilityWindow": "Summer 2027 (May – August)",
    "weeklyStudyHoursGoal": 10
  }
}
```

### B. Update / Save Student Profile
- **Method & Path**: `PUT /api/v1/profile` (or `PATCH /api/v1/profile` for partial updates)
- **Request Body (`application/json`, `extra="forbid"`)**:
  Same `profile` object fields **excluding server-owned `id`** (`StudentProfileUpdateInput = Omit<StudentProfileFormData, 'id'>`). The frontend `ProfileServiceAdapter.saveLiveProfile` omits `id` from the request payload by default.
- **Response (`200 OK`)**: Updated `StudentProfilePayload` matching `GET /api/v1/profile`.
- **Error Responses**:
  - `422 Unprocessable Content` (`VALIDATION_ERROR`) using existing `{"error": {"code", "message", "details"}}` envelope.
  - `404 Not Found` (`NOT_FOUND`) if `targetTrackId` does not exist in `career_tracks`.

---

## 2. Backend Validation Rules Expected

- `fullName`: required, 2–100 chars
- `email`: required, valid email (`EmailStr` or regex), max 254 chars
- `location`: required, 2–120 chars
- `headline`: optional, max 240 chars
- `githubUrl`, `linkedinUrl`, `portfolioUrl`: optional; if non-empty, valid `http://` or `https://` URL, max 500 chars
- `institution`: required, 2–140 chars
- `degree`: required (`B.S.`, `B.A.`, `B.Tech`, `B.E.`, `M.S.`, `M.Tech`, `Associate Degree`, `Certificate / Bootcamp`)
- `major`: required, 2–120 chars
- `academicStanding`: required (`Freshman (1st Year)`, `Sophomore (2nd Year)`, `Junior (3rd Year)`, `Senior (4th Year)`, `Graduate Student`, `Recent Graduate`)
- `graduationYear`: required integer, `2020 <= graduationYear <= 2035`
- `gpa`: optional decimal string (`^\d{1,2}(\.\d{1,2})?$`, `0.0 <= gpa <= 10.0` when provided)
- `technicalSkills`: non-empty `list[str]` (1–30 items, each max 40 chars)
- `targetTrackId`: required (1–64 chars), must reference an existing `career_tracks.id`
- `preferredDomains`: non-empty `list[str]` (1–20 items, each max 80 chars)
- `preferredRoles`: non-empty `list[str]` (1–20 items, each max 80 chars)
- `opportunityType`: `Internship` | `Full-Time / New Grad` | `Co-op` | `Internship & Full-Time`
- `workMode`: `Remote` | `Hybrid` | `On-site` | `Flexible`
- `preferredLocations`: non-empty `list[str]` (1–20 items, each max 80 chars)
- `availabilityWindow`: required, 2–120 chars
- `weeklyStudyHoursGoal`: integer `1 <= weeklyStudyHoursGoal <= 60`

---

## 3. Database & Dashboard Sync Notes

1. Extend `StudentProfileRecord` (or add a related `student_profile_details` table) to persist the new fields above and seed defaults in `backend/app/db/seed.py`.
2. Sync `name` (`fullName`), `major`, `academic_standing`, `target_track_id`, and `weekly_study_hours_goal` so `GET /api/v1/dashboard` reflects saved profile updates immediately.
3. Once implemented, the frontend can plug `apiRequest<StudentProfilePayload>(...)` into `frontend/src/services/profileService.ts` via `ProfileServiceAdapter` (`loadLiveProfile` and `saveLiveProfile`).
