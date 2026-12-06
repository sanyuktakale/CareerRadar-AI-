from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import (
    CareerMatchRecord,
    CareerTrackRecord,
    OpportunityDetailsRecord,
    OpportunityRecord,
    RoadmapMilestoneRecord,
    SkillMetricRecord,
    StudentProfileDetailsRecord,
    StudentProfileRecord,
)


def _build_default_opportunity_details(
    opportunities: list[OpportunityRecord],
) -> list[OpportunityDetailsRecord]:
    checked_at = datetime(2026, 12, 6, 12, 0, 0, tzinfo=timezone.utc)
    catalog: dict[str, dict[str, object]] = {
        "opp-1": {
            "domain": "Developer Tools & SaaS",
            "work_mode": "Remote",
            "opportunity_type": "Internship",
            "is_paid": True,
            "compensation": "$38 / hr",
            "duration": "12 weeks",
            "eligibility": "BS/MS CS or related major, graduating 2026–2028",
            "application_deadline": "2027-02-15",
            "source_name": "Northstar Cloud Sample Catalog",
            "application_url": "https://example.com/jobs/northstar-frontend-intern",
            "summary": "Build accessible React and TypeScript interfaces, reusable design tokens, and component tests.",
            "responsibilities": [
                "Build responsive dashboard views in React and TypeScript.",
                "Write component and integration tests using Vitest.",
            ],
            "required_skills": ["React", "TypeScript", "CSS", "Vitest"],
        },
        "opp-2": {
            "domain": "Frontend & UI Engineering",
            "work_mode": "Hybrid",
            "opportunity_type": "Internship",
            "is_paid": True,
            "compensation": "$34 / hr",
            "duration": "10 weeks",
            "eligibility": "Undergraduate juniors & seniors with React portfolio projects",
            "application_deadline": "2027-02-28",
            "source_name": "CanvasFlow Sample Catalog",
            "application_url": "https://example.com/jobs/canvasflow-ui-intern",
            "summary": "Contribute reusable form primitives, accessible dialogs, and responsive layout utilities.",
            "responsibilities": [
                "Develop and document accessible UI components.",
                "Audit responsive breakpoints across desktop and mobile viewports.",
            ],
            "required_skills": ["React", "TypeScript", "Design Systems", "Accessibility"],
        },
        "opp-3": {
            "domain": "Full-Stack & AI Applications",
            "work_mode": "Hybrid",
            "opportunity_type": "Co-op",
            "is_paid": True,
            "compensation": "$42 / hr",
            "duration": "6 months",
            "eligibility": "Junior/Senior CS students with React + Python experience",
            "application_deadline": "2027-01-31",
            "source_name": "SignalMesh Sample Catalog",
            "application_url": "https://example.com/jobs/signalmesh-fullstack-ai",
            "summary": "Build student workflow tooling combining React interfaces with FastAPI APIs and evaluation checks.",
            "responsibilities": [
                "Create interactive evaluation views in React and TypeScript.",
                "Develop FastAPI endpoints and Pydantic schemas.",
            ],
            "required_skills": ["React", "Python", "FastAPI", "SQL"],
        },
        "opp-4": {
            "domain": "EdTech & Learning Platforms",
            "work_mode": "Remote",
            "opportunity_type": "Internship",
            "is_paid": False,
            "compensation": "Unpaid (Academic Credit)",
            "duration": "8 weeks",
            "eligibility": "Enrolled BS/MS students in CS, Data Science, or Statistics",
            "application_deadline": None,
            "source_name": "BrightPath Sample Catalog",
            "application_url": "https://example.com/jobs/brightpath-product-analytics",
            "summary": "Analyze student activation funnels, cohort retention, and experiment outcomes.",
            "responsibilities": [
                "Query product telemetry tables using SQL.",
                "Build KPI reports and cohort retention summaries.",
            ],
            "required_skills": ["SQL", "Experiment Design", "Python"],
        },
        "opp-5": {
            "domain": "Frontend & UI Engineering",
            "work_mode": "On-site",
            "opportunity_type": "Full-Time",
            "is_paid": True,
            "compensation": "$88,000 – $96,000 / yr",
            "duration": "Full-Time",
            "eligibility": "Graduating Class of 2026 or 2027 (B.S. / B.Tech)",
            "application_deadline": None,
            "source_name": "Veridian Sample Catalog",
            "application_url": "https://example.com/jobs/veridian-web-engineer",
            "summary": "Ship student-facing web applications with clean REST API integration and TypeScript contracts.",
            "responsibilities": [
                "Implement customer workflows in TypeScript and React.",
                "Integrate typed backend APIs with structured error handling.",
            ],
            "required_skills": ["React", "TypeScript", "REST APIs", "Git"],
        },
    }

    records: list[OpportunityDetailsRecord] = []
    for opp in opportunities:
        preset = catalog.get(opp.id)
        if preset is not None:
            url = str(preset["application_url"])
            records.append(
                OpportunityDetailsRecord(
                    opportunity_id=opp.id,
                    domain=str(preset["domain"]),
                    work_mode=str(preset["work_mode"]),
                    opportunity_type=str(preset["opportunity_type"]),
                    is_paid=preset["is_paid"],  # type: ignore[arg-type]
                    compensation=preset["compensation"],  # type: ignore[arg-type]
                    duration=str(preset["duration"]),
                    eligibility=str(preset["eligibility"]),
                    application_deadline=preset["application_deadline"],  # type: ignore[arg-type]
                    source_name=str(preset["source_name"]),
                    source_type="sample",
                    verification_status="Pending Verification",
                    application_url=url,
                    summary=str(preset["summary"]),
                    responsibilities=list(preset["responsibilities"]),  # type: ignore[arg-type]
                    required_skills=list(preset["required_skills"]),  # type: ignore[arg-type]
                    dedupe_key=f"{opp.organization.strip().lower()}::{opp.role.strip().lower()}::{url.lower()}",
                    last_checked_at=checked_at,
                )
            )
        else:
            fallback_url = f"https://example.com/jobs/{opp.id}"
            inferred_mode = "Remote" if "remote" in opp.location.lower() else "Hybrid"
            records.append(
                OpportunityDetailsRecord(
                    opportunity_id=opp.id,
                    domain="Software Engineering",
                    work_mode=inferred_mode,
                    opportunity_type="Internship",
                    is_paid=None,
                    compensation=None,
                    duration="12 weeks",
                    eligibility="Enrolled university students",
                    application_deadline=None,
                    source_name="CareerRadar Sample Catalog",
                    source_type="sample",
                    verification_status="Pending Verification",
                    application_url=fallback_url,
                    summary=f"{opp.role} opportunity at {opp.organization}.",
                    responsibilities=[f"Contribute as {opp.role}."],
                    required_skills=[],
                    dedupe_key=f"{opp.organization.strip().lower()}::{opp.role.strip().lower()}::{fallback_url.lower()}",
                    last_checked_at=checked_at,
                )
            )
    return records


def _build_default_profile_details(profile_id: str) -> StudentProfileDetailsRecord:
    return StudentProfileDetailsRecord(
        profile_id=profile_id,
        email="aarav.mehta@university.edu",
        location="San Jose, CA",
        headline="CS Junior building accessible React interfaces and practical AI student tools.",
        github_url="https://github.com/aarav-mehta-demo",
        linkedin_url="https://linkedin.com/in/aarav-mehta-demo",
        portfolio_url="https://aaravmehta.example.dev",
        institution="State University of Engineering",
        degree="B.S.",
        graduation_year=2027,
        gpa="3.78",
        technical_skills=[
            "React",
            "TypeScript",
            "HTML & CSS",
            "Git & GitHub",
            "Python",
        ],
        preferred_domains=[
            "Frontend & UI Engineering",
            "Developer Tools & SaaS",
            "EdTech & Learning Platforms",
        ],
        preferred_roles=[
            "Frontend Software Engineer Intern",
            "UI / Design Systems Intern",
        ],
        opportunity_type="Internship",
        work_mode="Hybrid",
        preferred_locations=["Remote", "San Francisco Bay Area", "New York, NY"],
        availability_window="Summer 2027 (May – August)",
    )


def seed_baseline_data(db: Session) -> None:
    """Populate baseline CareerRadar records idempotently when the database is empty."""
    existing_track = db.scalar(select(CareerTrackRecord.id).limit(1))
    if existing_track is not None:
        # Backfill extended profile & opportunity details if upgrading an existing seeded database.
        changed = False
        existing_profile = db.scalar(select(StudentProfileRecord).limit(1))
        if existing_profile is not None:
            existing_details = db.get(StudentProfileDetailsRecord, existing_profile.id)
            if existing_details is None:
                db.add(_build_default_profile_details(existing_profile.id))
                changed = True

        existing_opps = db.scalars(select(OpportunityRecord)).all()
        missing_opps = [
            opp
            for opp in existing_opps
            if db.get(OpportunityDetailsRecord, opp.id) is None
        ]
        if missing_opps:
            db.add_all(_build_default_opportunity_details(missing_opps))
            changed = True

        if changed:
            db.commit()
        return

    tracks = [
        CareerTrackRecord(
            id="frontend-eng",
            label="Frontend Engineering",
            description="UI architecture, TypeScript contracts, testing, and web accessibility.",
        ),
        CareerTrackRecord(
            id="fullstack-ai",
            label="Full-Stack AI Apps",
            description="End-to-end React + Python API services with structured data contracts.",
        ),
        CareerTrackRecord(
            id="product-data",
            label="Product & Data Analytics",
            description="SQL funnel metrics, cohort retention, and experiment analysis.",
        ),
    ]

    profile = StudentProfileRecord(
        id="student-demo-01",
        name="Aarav Mehta",
        academic_standing="Junior (3rd Year)",
        major="Computer Science",
        target_track_id="frontend-eng",
        readiness_score=68,
        weekly_study_hours_goal=10,
        completed_weekly_hours=7,
    )
    profile_details = _build_default_profile_details(profile.id)

    career_matches = [
        CareerMatchRecord(
            id="match-fe-intern",
            track_id="frontend-eng",
            role_title="Frontend Software Engineer Intern",
            company_type="Product & SaaS Teams",
            match_percentage=84,
            demand_level="High Demand",
            matched_skills=["React", "TypeScript", "Responsive CSS", "Git Workflow"],
            missing_skills=["Unit Testing (Vitest)", "Web Accessibility Audits"],
            summary="Strong component architecture skills; adding automated UI tests brings you past 90% readiness.",
        ),
        CareerMatchRecord(
            id="match-ui-eng",
            track_id="frontend-eng",
            role_title="UI / Design Systems Intern",
            company_type="Design-First Startups",
            match_percentage=78,
            demand_level="Growing",
            matched_skills=["CSS Design Tokens", "Component Libraries", "Figma Handoff"],
            missing_skills=["ARIA Keyboard Patterns"],
            summary="Great match for reusable UI component work and responsive layouts across Mac and mobile.",
        ),
        CareerMatchRecord(
            id="match-fs-ai",
            track_id="fullstack-ai",
            role_title="Full-Stack AI Engineering Intern",
            company_type="AI Tooling Companies",
            match_percentage=74,
            demand_level="High Demand",
            matched_skills=["React", "REST Integration", "Python Basics"],
            missing_skills=["FastAPI Contracts", "Prompt Evaluation"],
            summary="Solid frontend integration foundation; focus on structured API error handling and Python services.",
        ),
        CareerMatchRecord(
            id="match-prod-eng",
            track_id="fullstack-ai",
            role_title="Junior Product Software Engineer",
            company_type="Early-Stage Venture Teams",
            match_percentage=71,
            demand_level="Growing",
            matched_skills=["TypeScript", "User Flows", "State Management"],
            missing_skills=["Database Modeling"],
            summary="Well suited for shipping end-to-end student-facing features quickly.",
        ),
        CareerMatchRecord(
            id="match-pa",
            track_id="product-data",
            role_title="Product Analytics Intern",
            company_type="Consumer Tech Platforms",
            match_percentage=79,
            demand_level="High Demand",
            matched_skills=["SQL Queries", "Experiment Metrics", "Data Storytelling"],
            missing_skills=["Cohort Retention Modeling"],
            summary="Strong quantitative clarity; build one funnel & retention case study to stand out.",
        ),
        CareerMatchRecord(
            id="match-da",
            track_id="product-data",
            role_title="Associate Business Intelligence Analyst",
            company_type="EdTech & FinTech",
            match_percentage=72,
            demand_level="Steady",
            matched_skills=["Spreadsheets", "Dashboard Design", "KPI Definition"],
            missing_skills=["Python Pandas Pipelines"],
            summary="Good foundation in KPI tracking; automate weekly reporting with Python notebooks.",
        ),
    ]

    skills = [
        SkillMetricRecord(
            id="skill-react",
            track_id="frontend-eng",
            name="React & Component Architecture",
            category="Core Technical",
            current_level=85,
            target_level=85,
            status="Strong",
        ),
        SkillMetricRecord(
            id="skill-ts",
            track_id="frontend-eng",
            name="TypeScript & API Contracts",
            category="Core Technical",
            current_level=74,
            target_level=80,
            status="On Track",
        ),
        SkillMetricRecord(
            id="skill-testing",
            track_id="frontend-eng",
            name="Frontend Testing (Vitest / RTL)",
            category="Tools & Workflow",
            current_level=52,
            target_level=75,
            status="Focus Needed",
        ),
        SkillMetricRecord(
            id="skill-a11y",
            track_id="frontend-eng",
            name="Responsive Design & Accessibility",
            category="Product & Soft Skills",
            current_level=68,
            target_level=80,
            status="On Track",
        ),
        SkillMetricRecord(
            id="skill-api-int",
            track_id="fullstack-ai",
            name="Async API Integration & State",
            category="Core Technical",
            current_level=78,
            target_level=85,
            status="On Track",
        ),
        SkillMetricRecord(
            id="skill-py-api",
            track_id="fullstack-ai",
            name="Backend API Contracts (Python)",
            category="Core Technical",
            current_level=55,
            target_level=80,
            status="Focus Needed",
        ),
        SkillMetricRecord(
            id="skill-llm-eval",
            track_id="fullstack-ai",
            name="AI Output Guardrails & UX",
            category="Product & Soft Skills",
            current_level=72,
            target_level=75,
            status="Strong",
        ),
        SkillMetricRecord(
            id="skill-sql",
            track_id="product-data",
            name="SQL & Funnel Analysis",
            category="Core Technical",
            current_level=82,
            target_level=85,
            status="Strong",
        ),
        SkillMetricRecord(
            id="skill-cohort",
            track_id="product-data",
            name="Cohort & A/B Experiment Design",
            category="Tools & Workflow",
            current_level=58,
            target_level=80,
            status="Focus Needed",
        ),
        SkillMetricRecord(
            id="skill-story",
            track_id="product-data",
            name="Executive Metric Storytelling",
            category="Product & Soft Skills",
            current_level=75,
            target_level=80,
            status="On Track",
        ),
    ]

    roadmap = [
        RoadmapMilestoneRecord(
            id="road-fe-1",
            track_id="frontend-eng",
            title="Build reusable accessible UI component primitives",
            phase="Phase 1: Foundations",
            estimated_hours=4,
            priority="High",
            completed=True,
            outcome="Reusable Button, Card, Badge, and ProgressBar components verified on mobile & Mac.",
        ),
        RoadmapMilestoneRecord(
            id="road-fe-2",
            track_id="frontend-eng",
            title="Write unit & rendering tests with Vitest + Testing Library",
            phase="Phase 2: Portfolio",
            estimated_hours=5,
            priority="High",
            completed=False,
            outcome="Catch regressions early and raise testing readiness above 75%.",
        ),
        RoadmapMilestoneRecord(
            id="road-fe-3",
            track_id="frontend-eng",
            title="Complete keyboard navigation & WCAG contrast audit",
            phase="Phase 2: Portfolio",
            estimated_hours=3,
            priority="Medium",
            completed=False,
            outcome="Ensure every interactive dashboard control supports keyboard focus.",
        ),
        RoadmapMilestoneRecord(
            id="road-fe-4",
            track_id="frontend-eng",
            title="Practice 3 frontend system design & state-flow prompts",
            phase="Phase 3: Interview Prep",
            estimated_hours=6,
            priority="Medium",
            completed=False,
            outcome="Prepare clear explanations of service layers and async UI states.",
        ),
        RoadmapMilestoneRecord(
            id="road-fs-1",
            track_id="fullstack-ai",
            title="Separate frontend API client from local sample fixtures",
            phase="Phase 1: Foundations",
            estimated_hours=3,
            priority="High",
            completed=True,
            outcome="Clean service layer ready to connect to future backend endpoints.",
        ),
        RoadmapMilestoneRecord(
            id="road-fs-2",
            track_id="fullstack-ai",
            title="Design typed request/response schemas with error states",
            phase="Phase 2: Portfolio",
            estimated_hours=5,
            priority="High",
            completed=False,
            outcome="Handle network timeouts, empty states, and loading skeletons cleanly.",
        ),
        RoadmapMilestoneRecord(
            id="road-pd-1",
            track_id="product-data",
            title="Document 5 core student activation & retention KPIs",
            phase="Phase 1: Foundations",
            estimated_hours=3,
            priority="High",
            completed=True,
            outcome="Clear metric tree connecting weekly study habits to readiness.",
        ),
        RoadmapMilestoneRecord(
            id="road-pd-2",
            track_id="product-data",
            title="Build a cohort retention case study in SQL + charts",
            phase="Phase 2: Portfolio",
            estimated_hours=6,
            priority="High",
            completed=False,
            outcome="Demonstrate actionable product recommendations from sample cohorts.",
        ),
    ]

    opportunities = [
        OpportunityRecord(
            id="opp-1",
            track_id="frontend-eng",
            role="Frontend Engineering Intern (Summer)",
            organization="Northstar Cloud",
            location="Remote / Hybrid",
            readiness_fit=86,
            status="Ready to Apply",
            deadline_label="Opens in 5 days",
        ),
        OpportunityRecord(
            id="opp-2",
            track_id="frontend-eng",
            role="UI Platform Intern",
            organization="CanvasFlow Labs",
            location="San Francisco, CA",
            readiness_fit=79,
            status="Skill Gap Remaining",
            deadline_label="Closes in 2 weeks",
        ),
        OpportunityRecord(
            id="opp-3",
            track_id="fullstack-ai",
            role="AI Product Engineering Intern",
            organization="SignalMesh AI",
            location="New York, NY",
            readiness_fit=74,
            status="Skill Gap Remaining",
            deadline_label="Rolling review",
        ),
        OpportunityRecord(
            id="opp-4",
            track_id="product-data",
            role="Product Analytics Intern",
            organization="BrightPath Learning",
            location="Remote",
            readiness_fit=81,
            status="Ready to Apply",
            deadline_label="Closes in 10 days",
        ),
        OpportunityRecord(
            id="opp-5",
            track_id="frontend-eng",
            role="Web Experience Intern",
            organization="Veridian Studio",
            location="Boston, MA",
            readiness_fit=83,
            status="Saved",
            deadline_label="Closes in 3 weeks",
        ),
    ]

    opportunity_details = _build_default_opportunity_details(opportunities)

    db.add_all(tracks)
    db.add(profile)
    db.add(profile_details)
    db.add_all(career_matches)
    db.add_all(skills)
    db.add_all(roadmap)
    db.add_all(opportunities)
    db.add_all(opportunity_details)
    db.commit()
