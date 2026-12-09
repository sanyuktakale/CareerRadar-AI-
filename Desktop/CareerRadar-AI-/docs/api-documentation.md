# CareerRadar AI — Backend API Documentation

Base URL (local development): `http://127.0.0.1:8000`
API v1 Prefix: `/api/v1`
Content Type: `application/json` (`camelCase` JSON payloads)

---

## Error Response Envelope

All error responses return a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "loc": ["body", "email"],
        "msg": "Value error, Enter a valid email address.",
        "type": "value_error"
      }
    ]
  }
}
```

Common error codes:
- `404 NOT_FOUND` — Missing profile, track, or milestone resource
- `409 CONFLICT` — Attempting `POST /api/v1/profile` when a student profile already exists
- `422 VALIDATION_ERROR` — Invalid field types, bounds, enum values, or unexpected extra fields (`extra="forbid"`)
- `500 DATABASE_ERROR` / `INTERNAL_SERVER_ERROR` — Unexpected server or database failures
- `503` (Health endpoint) — Database connectivity degraded

---

## Health & Service Discovery

### `GET /`
Returns service metadata and discovery links (`service`, `version`, `environment`, `health`, `apiHealth`, `docs`).

### `GET /health` & `GET /api/v1/health`
Returns API and database connectivity status (`200 OK` when connected, `503 Service Unavailable` when degraded).

---

## Career Tracks

### `GET /api/v1/tracks`
Returns all available career tracks for dropdowns and filtering (`list[CareerTrackOptionSchema]`):

```json
[
  { "id": "frontend-eng", "label": "Frontend Engineering" },
  { "id": "fullstack-ai", "label": "Full-Stack AI Apps" },
  { "id": "product-data", "label": "Product & Data Analytics" }
]
```

### `GET /api/v1/tracks/{track_id}`
Returns `CareerTrackDetailSchema` (`id`, `label`, `description`) or `404 NOT_FOUND`.

---

## Student Dashboard

### `GET /api/v1/dashboard`
Optional query parameter: `?track_id=<slug>` (pattern `^[a-z0-9-]+$`).
Returns `DashboardDataPayload` (`meta`, `profile`, `tracks`, `careerMatches`, `skills`, `roadmap`, `opportunities`).

The `profile` summary in `GET /api/v1/dashboard` stays synchronized with changes saved via `/api/v1/profile` (`name`, `academicStanding`, `major`, `targetTrackId`, `weeklyStudyHoursGoal`, and recalculated `readinessScore`).

### `PATCH /api/v1/dashboard/roadmap/{milestone_id}`
Request body (`extra="forbid"`):
```json
{ "completed": true }
```
Returns `200 OK` with `{ "milestone": ..., "readiness": ... }`, or `404 NOT_FOUND`.

---

## Student Profile

Persisted across `student_profiles` (core summary synced with Dashboard) and `student_profile_details` (extended student, education, skills, and preference fields). All contracts match `frontend/src/types/profile.ts`.

### `GET /api/v1/profile`
Retrieves the persisted student profile.

- **Response (`200 OK`)** — `StudentProfilePayload`:
```json
{
  "meta": {
    "source": "api",
    "label": "FastAPI Backend",
    "note": "Loaded student profile from database.",
    "lastUpdated": "2026-12-06 15:18 UTC"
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
    "preferredDomains": [
      "Frontend & UI Engineering",
      "Developer Tools & SaaS",
      "EdTech & Learning Platforms"
    ],
    "preferredRoles": [
      "Frontend Software Engineer Intern",
      "UI / Design Systems Intern"
    ],
    "opportunityType": "Internship",
    "workMode": "Hybrid",
    "preferredLocations": ["Remote", "San Francisco Bay Area", "New York, NY"],
    "availabilityWindow": "Summer 2027 (May – August)",
    "weeklyStudyHoursGoal": 10
  }
}
```
- **Error Responses**:
  - `404 NOT_FOUND` if no student profile exists in the database.

---

### `POST /api/v1/profile`
Creates the student profile when none exists in the database (e.g., when started with `SEED_DEMO_DATA=false`).

- **Request Body** (`StudentProfileUpdateRequest`, `extra="forbid"`):
  Matches `StudentProfileUpdateInput` (`Omit<StudentProfileFormData, 'id'>`) — server-owned `id` must be omitted.
- **Response (`201 Created`)**: `StudentProfilePayload`.
- **Error Responses**:
  - `409 CONFLICT` if a student profile already exists (use `PUT` or `PATCH`).
  - `404 NOT_FOUND` if `targetTrackId` does not exist in `career_tracks`.
  - `422 VALIDATION_ERROR` on invalid fields or unknown keys.

---

### `PUT /api/v1/profile`
Replaces all editable student profile fields and syncs dashboard summary fields (`name`, `academicStanding`, `major`, `targetTrackId`, `weeklyStudyHoursGoal`, and `readinessScore`).

- **Request Body** (`StudentProfileUpdateRequest`, `extra="forbid"`):
  Matches `StudentProfileUpdateInput` (`Omit<StudentProfileFormData, 'id'>`). Server-owned `id` must NOT be sent.
- **Response (`200 OK`)**: Updated `StudentProfilePayload`.
- **Error Responses**:
  - `404 NOT_FOUND` if no profile exists yet or `targetTrackId` does not exist in `career_tracks`.
  - `422 VALIDATION_ERROR` on invalid fields or unknown keys.

---

### `PATCH /api/v1/profile`
Partially updates one or more student profile fields while preserving all omitted fields and syncing dashboard summary fields.

- **Request Body** (`StudentProfilePatchRequest`, `extra="forbid"`):
  Any non-empty subset of the 22 editable fields from `StudentProfileUpdateInput` (explicit `null` values and empty `{}` bodies are rejected with `422 VALIDATION_ERROR`).
- **Response (`200 OK`)**: Updated `StudentProfilePayload`.
- **Error Responses**:
  - `404 NOT_FOUND` if no profile exists yet or `targetTrackId` does not exist in `career_tracks`.
  - `422 VALIDATION_ERROR` on invalid values, `null` fields, empty `{}` body, or unknown keys.

---

## Profile Request Validation Rules

All string fields are trimmed before persistence; tag arrays (`technicalSkills`, `preferredDomains`, `preferredRoles`, `preferredLocations`) collapse internal whitespace and deduplicate case-insensitively while preserving first casing.

| Field | Required (POST/PUT) | Rules |
| :--- | :--- | :--- |
| `fullName` | Yes | String, 2–100 chars |
| `email` | Yes | String, max 254 chars, matches `^[^\s@]+@[^\s@]+\.[^\s@]{2,}$` |
| `location` | Yes | String, 2–120 chars |
| `headline` | No (default `""`) | String, max 240 chars |
| `githubUrl` | No (default `""`) | Empty `""` or valid `http://`/`https://` URL, max 500 chars, no whitespace |
| `linkedinUrl` | No (default `""`) | Empty `""` or valid `http://`/`https://` URL, max 500 chars, no whitespace |
| `portfolioUrl` | No (default `""`) | Empty `""` or valid `http://`/`https://` URL, max 500 chars, no whitespace |
| `institution` | Yes | String, 2–140 chars |
| `degree` | Yes | Enum: `B.S.`, `B.A.`, `B.Tech`, `B.E.`, `M.S.`, `M.Tech`, `Associate Degree`, `Certificate / Bootcamp` |
| `major` | Yes | String, 2–120 chars |
| `academicStanding` | Yes | Enum: `Freshman (1st Year)`, `Sophomore (2nd Year)`, `Junior (3rd Year)`, `Senior (4th Year)`, `Graduate Student`, `Recent Graduate` |
| `graduationYear` | Yes | Strict integer (`2020 <= graduationYear <= 2035`) |
| `gpa` | No (default `""`) | Empty `""` or decimal matching `^\d{1,2}(\.\d{1,2})?$` with `0.0 <= gpa <= 10.0` |
| `technicalSkills` | Yes | `list[str]`, 1–30 items, non-blank, each max 40 chars |
| `targetTrackId` | Yes | String, 1–64 chars, must reference existing `career_tracks.id` |
| `preferredDomains` | Yes | `list[str]`, 1–20 items, non-blank, each max 80 chars |
| `preferredRoles` | Yes | `list[str]`, 1–20 items, non-blank, each max 80 chars |
| `opportunityType` | Yes | Enum: `Internship`, `Full-Time / New Grad`, `Co-op`, `Internship & Full-Time` |
| `workMode` | Yes | Enum: `Remote`, `Hybrid`, `On-site`, `Flexible` |
| `preferredLocations` | Yes | `list[str]`, 1–20 items, non-blank, each max 80 chars |
| `availabilityWindow` | Yes | String, 2–120 chars |
| `weeklyStudyHoursGoal` | Yes | Strict integer (`1 <= weeklyStudyHoursGoal <= 60`) |

---

## Frontend Integration Guide (`frontend/src/services/profileService.ts`)

`ProfileServiceAdapter` already matches these exact contracts:

```ts
import { apiRequest } from './apiClient';
import type { StudentProfilePayload, StudentProfileUpdateInput } from '../types/profile';

export const liveProfileAdapter = {
  loadLiveProfile: (signal?: AbortSignal) =>
    apiRequest<StudentProfilePayload>('/api/v1/profile', { signal }),

  saveLiveProfile: (profileUpdate: StudentProfileUpdateInput, signal?: AbortSignal) =>
    apiRequest<StudentProfilePayload>('/api/v1/profile', {
      method: 'PUT',
      body: JSON.stringify(profileUpdate),
      signal,
    }),
};
```

Notes for wiring live mode:
1. `saveStudentProfile` already strips `id` before calling `saveLiveProfile(profileUpdate, signal)`, matching `PUT /api/v1/profile` (`extra="forbid"`).
2. `useCareerTracks` already queries `GET /api/v1/tracks` automatically when `VITE_USE_SAMPLE_DATA=false` and `VITE_API_BASE_URL=http://127.0.0.1:8000`.
3. `GET /api/v1/dashboard` reflects saved profile updates (`name`, `major`, `academicStanding`, `targetTrackId`, `weeklyStudyHoursGoal`, `readinessScore`) immediately after `PUT` or `PATCH /api/v1/profile`.

---

## Opportunity Search API

Persisted across `opportunities` (`OpportunityRecord`, shared with `GET /api/v1/dashboard`) and `opportunity_details` (`OpportunityDetailsRecord`). Aligned with `frontend/src/types/opportunity.ts` (`OpportunityFeedPayload`) and `docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md`.

> **Sample vs. Live Data Integrity:** Seeded starter listings are marked `isSample: true`, `sourceType: "sample"`, `verificationStatus: "Pending Verification"`, and `meta.source: "sample"` until external provider credentials and live verification jobs are connected.

### `GET /api/v1/opportunities`
Searches, filters, deduplicates, sorts, and paginates persisted job and internship opportunities.

#### Query Parameters (all optional)

| Parameter | Type | Rules / Allowed Values | Description |
| :--- | :--- | :--- | :--- |
| `q` | `string` | max 120 chars | Case-insensitive keyword search across `title`, `companyName`, `location`, `domain`, `eligibility`, `summary`, `sourceName`, and `requiredSkills` |
| `trackId` | `string` | `^[a-z0-9-]+$`, 1–64 chars | Filter by career track slug (`404 NOT_FOUND` if unknown track) |
| `domain` | `string` | max 80 chars | Case-insensitive match on `domain` |
| `role` | `string` | max 120 chars | Case-insensitive match on `title` and `summary` |
| `skill` | `string` | max 120 chars | Single skill or comma-separated skills (e.g. `React,TypeScript`) matched with AND semantics against `requiredSkills` |
| `location` | `string` | max 120 chars | Case-insensitive match on `location` |
| `workMode` | `string` | `Remote` \| `Hybrid` \| `On-site` | Filter by workplace arrangement |
| `opportunityType` | `string` | `Internship` \| `Full-Time` \| `Co-op` \| `Apprenticeship` | Filter by role category |
| `compensationType` | `string` | `paid` \| `unpaid` \| `undisclosed` | Filter by paid (`isPaid === true`), unpaid (`isPaid === false`), or undisclosed (`isPaid === null`) preference |
| `duration` | `string` | max 80 chars | Case-insensitive match on `duration` (e.g. `12 weeks`, `6 months`) |
| `company` | `string` | max 120 chars | Case-insensitive match on `companyName` |
| `verificationStatus` | `string` | `Verified` \| `Official Source` \| `Pending Verification` | Filter by verification status |
| `page` | `integer` | `1 <= page <= 1000` (default `1`) | 1-indexed page number |
| `pageSize` | `integer` | `1 <= pageSize <= 50` (default `12`) | Number of items per page |
| `sortBy` | `string` | `relevance` \| `readinessFit` \| `deadline` \| `recent` (default `relevance`) | Sort criterion applied before pagination (`deadline` and `recent` place `null` values last in both `asc` and `desc`) |
| `sortOrder` | `string` | `asc` \| `desc` (default `desc`) | Sort direction |

All active filter parameters combine using **AND** semantics at the SQL query level (`WHERE` predicates with wildcard-escaped case-insensitive `ILIKE` matching), and empty or whitespace-only string filters are normalized to `None`. Allowed `sortBy` fields (`relevance`, `readinessFit`, `deadline`, `recent`) and `sortOrder` directions (`asc`, `desc`) are validated against explicit allowlists and applied before pagination. Empty result sets return `opportunities: []` with `pagination: { "page": 1, "pageSize": <requested>, "totalItems": 0, "totalPages": 1 }`; when `totalItems <= pageSize`, `totalPages` is `1` and all matching rows are returned on page `1`.

#### Example Requests

```text
GET /api/v1/opportunities?trackId=frontend-eng&workMode=Remote&compensationType=paid&sortBy=readinessFit&sortOrder=desc&page=1&pageSize=12
```

Combined advanced-filter example:

```text
GET /api/v1/opportunities?q=React&trackId=frontend-eng&domain=Developer%20Tools&role=Frontend&skill=React,Vitest&location=Remote&workMode=Remote&opportunityType=Internship&compensationType=paid&duration=12%20weeks&company=Northstar&verificationStatus=Pending%20Verification&sortBy=relevance&sortOrder=desc&page=1&pageSize=12
```

#### Response Body (`200 OK`) — `OpportunityFeedPayload`

```json
{
  "meta": {
    "source": "sample",
    "label": "Sample Opportunity Catalog",
    "note": "Serving database-backed starter sample listings. Live external job feeds are not connected yet; listings remain Pending Verification until verified.",
    "lastUpdated": "2026-12-06T12:00:00Z"
  },
  "opportunities": [
    {
      "id": "opp-1",
      "trackId": "frontend-eng",
      "title": "Frontend Engineering Intern (Summer)",
      "companyName": "Northstar Cloud",
      "location": "Remote / Hybrid",
      "workMode": "Remote",
      "opportunityType": "Internship",
      "compensation": "$38 / hr",
      "duration": "12 weeks",
      "eligibility": "BS/MS CS or related major, graduating 2026–2028",
      "applicationDeadline": "2027-02-15",
      "sourceName": "Northstar Cloud Sample Catalog",
      "verificationStatus": "Pending Verification",
      "applicationUrl": "https://example.com/jobs/northstar-frontend-intern",
      "readinessFit": 86,
      "summary": "Build accessible React and TypeScript interfaces, reusable design tokens, and component tests.",
      "responsibilities": [
        "Build responsive dashboard views in React and TypeScript.",
        "Write component and integration tests using Vitest."
      ],
      "requiredSkills": ["React", "TypeScript", "CSS", "Vitest"],
      "domain": "Developer Tools & SaaS",
      "isPaid": true,
      "isSample": true,
      "lastCheckedAt": "2026-12-06T12:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 12,
    "totalItems": 1,
    "totalPages": 1
  }
}
```

#### Nullable & Optional Opportunity Fields
- `compensation`: `string | null` (`null` when undisclosed by employer)
- `applicationDeadline`: `string | null` (`null` for rolling deadlines)
- `domain`: `string | null` (`null` when omitted on legacy/minimal records)
- `isPaid`: `boolean | null` (`true`, `false`, or `null` when undisclosed)
- `isSample`: `boolean` (`true` for starter/sample records, `false` for live records)
- `lastCheckedAt`: `string | null` (UTC ISO-8601 timestamp ending in `Z`, or `null` when unchecked)

#### Error Responses
- `404 NOT_FOUND` if `trackId` does not exist in `career_tracks`.
- `422 VALIDATION_ERROR` on invalid query parameter bounds, enum values, or `trackId` format.

---

### `GET /api/v1/opportunities/{opportunity_id}`
Retrieves full details (`OpportunityDetailSchema`) for a single persisted opportunity.

- **Path Parameter**: `opportunity_id` (`^[a-z0-9-]+$`, 1–64 chars)
- **Response (`200 OK`)**: Single `OpportunityDetailSchema` object.
- **Error Responses**:
  - `404 NOT_FOUND` if `opportunity_id` does not exist.
  - `422 VALIDATION_ERROR` if `opportunity_id` fails slug pattern validation.

---

## Frontend Integration Guide (`frontend/src/services/opportunityService.ts`)

`OpportunityServiceAdapter` and `buildOpportunityQueryString` already match `GET /api/v1/opportunities`:

```ts
import { apiRequest } from './apiClient';
import { buildOpportunityQueryString } from './opportunityService';
import type { OpportunityFeedPayload, OpportunityQueryParams } from '../types/opportunity';

export const liveOpportunityAdapter = {
  loadLiveOpportunities: (signal?: AbortSignal, params?: OpportunityQueryParams) =>
    apiRequest<OpportunityFeedPayload>(
      `/api/v1/opportunities${buildOpportunityQueryString(params)}`,
      { signal },
    ),
};
```
