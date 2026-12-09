# Opportunity Dashboard API Requirements (`docs/OPPORTUNITY_DASHBOARD_API_REQUIREMENTS.md`)

**Prepared by:** Sanyukta (Frontend Owner)  
**Target Owner:** Rajvardhan (Backend Owner)  
**Frontend Module:** Opportunity Dashboard (`/opportunities`)  
**Related Frontend Types:** `frontend/src/types/opportunity.ts` (`OpportunityFeedPayload`, `OpportunityPagination`, `OpportunityQueryParams`), `frontend/src/services/opportunityService.ts` (`OpportunityServiceAdapter`, `buildOpportunityQueryString`)

---

## 1. Current Backend Gap Analysis

As verified against `docs/api-documentation.md` and `backend/app/schemas/career.py`:
- `GET /api/v1/dashboard` currently returns lightweight `OpportunityItem[]` objects containing only:
  - `id`, `trackId`, `role`, `organization`, `location`, `readinessFit`, `status`, `deadlineLabel`
- Missing fields required by the Opportunity Dashboard UI:
  - `title` (or standardized role title), `companyName`
  - `workMode` (`"Remote" | "Hybrid" | "On-site"`)
  - `opportunityType` (`"Internship" | "Full-Time" | "Co-op" | "Apprenticeship"`)
  - `compensation` (optional stipend or salary string, omitted or `null` when undisclosed)
  - `duration` (e.g., `"12 weeks"`, `"6 months"`, `"Full-time"`)
  - `eligibility` (e.g., `"BS/MS CS students graduating 2026–2027"`)
  - `applicationDeadline` (optional ISO date or formatted window, omitted or `null` when rolling)
  - `sourceName` (e.g., `"Greenhouse"`, `"University Career Fair"`, `"Company Careers"`)
  - `verificationStatus` (`"Verified" | "Official Source" | "Pending Verification"`)
  - `applicationUrl` (`https://...` / `http://...` validated apply target)
  - `summary`, `responsibilities[]`, `requiredSkills[]`
- Missing endpoints:
  - Dedicated Opportunity feed/search/filter/pagination endpoint (`GET /api/v1/opportunities`)
  - Optional Saved/Bookmarked Opportunities persistence (`GET /api/v1/opportunities/saved`, `POST /api/v1/opportunities/{opportunity_id}/save`, `DELETE /api/v1/opportunities/{opportunity_id}/save`)

Until these endpoints exist, the frontend displays isolated sample data from `frontend/src/data/sampleOpportunities.ts` in Sample/Draft mode and does **not** render a fake Save Opportunity button.

---

## 2. Required Endpoint: List & Filter Opportunities

### `GET /api/v1/opportunities`

Supports server-side filtering, search, and pagination while returning `camelCase` JSON matching `CamelModel`.

#### Query Parameters (all optional — 16 parameters aligned with `backend/app/api/routes/opportunities.py` & `docs/api-documentation.md`)
- `q` (`string`, max 120): Case-insensitive keyword match across `title`, `companyName`, `location`, `domain`, `eligibility`, `summary`, `sourceName`, and `requiredSkills`
- `trackId` (`string`, `^[a-z0-9-]+$`, 1–64): Filter by career track slug
- `domain` (`string`, max 80): Case-insensitive match on `domain`
- `role` (`string`, max 120): Case-insensitive match on `title` and `summary`
- `skill` (`string`, max 120): Single or comma-separated skills matched against `requiredSkills`
- `location` (`string`, max 120): Case-insensitive match on `location`
- `workMode` (`"Remote" | "Hybrid" | "On-site"`)
- `opportunityType` (`"Internship" | "Full-Time" | "Co-op" | "Apprenticeship"`)
- `compensationType` (`"paid" | "unpaid"`)
- `duration` (`string`, max 80): Case-insensitive match on `duration`
- `company` (`string`, max 120): Case-insensitive match on `companyName`
- `verificationStatus` (`"Verified" | "Official Source" | "Pending Verification"`)
- `page` (`integer`, default `1`, `1 <= page <= 1000`)
- `pageSize` (`integer`, default `12`, `1 <= pageSize <= 50`)
- `sortBy` (`"relevance" | "readinessFit" | "deadline" | "recent"`, default `"relevance"`)
- `sortOrder` (`"asc" | "desc"`, default `"desc"`)

#### Response Body (`200 OK`)

```json
{
  "meta": {
    "source": "api",
    "label": "Live FastAPI Opportunity Feed",
    "lastUpdated": "2026-12-06T12:00:00Z",
    "note": "Synced from PostgreSQL/SQLite career catalog."
  },
  "opportunities": [
    {
      "id": "opp-stripe-fe-intern",
      "trackId": "frontend-eng",
      "title": "Frontend Engineering Intern",
      "companyName": "Stripe",
      "location": "San Francisco, CA",
      "workMode": "Hybrid",
      "opportunityType": "Internship",
      "compensation": "$52/hr + housing stipend",
      "duration": "12 weeks (Summer)",
      "eligibility": "Undergraduate CS/SE juniors graduating 2027",
      "applicationDeadline": "2026-12-20",
      "sourceName": "Stripe University Careers",
      "verificationStatus": "Official Source",
      "applicationUrl": "https://stripe.com/jobs/university",
      "readinessFit": 84,
      "summary": "Build accessible payment checkout flows and React component libraries.",
      "responsibilities": [
        "Implement responsive React + TypeScript components with strict accessibility coverage.",
        "Collaborate with product designers and backend engineers during weekly sprints."
      ],
      "requiredSkills": ["React", "TypeScript", "CSS Architecture", "Testing"]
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

> **Note:** Optional `compensation` and `applicationDeadline` may be omitted (`null` / `undefined`) when not provided by the source employer. `applicationUrl` must be validated on the backend as an `http://` or `https://` URL before persistence.

---

## 3. Optional Future Enhancement: Save Opportunity Persistence

If Saved Opportunities support is added to the backend later, the frontend will enable a `Save Opportunity` action once these endpoints are available:

- `GET /api/v1/opportunities/saved` -> returns `{ "savedIds": string[] }` (or saved items for the active student)
- `POST /api/v1/opportunities/{opportunity_id}/save` -> returns `200 OK` / `201 Created` with `{ "opportunityId": string, "saved": true }`
- `DELETE /api/v1/opportunities/{opportunity_id}/save` -> returns `204 No Content` (handled safely by `apiClient.ts`)

All validation and missing-resource responses must follow the standard structured error envelope:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Opportunity not found."
  }
}
```
