from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import (
    CareerMatchRecord,
    CareerTrackRecord,
    OpportunityRecord,
    RoadmapMilestoneRecord,
    SkillMetricRecord,
    StudentProfileDetailsRecord,
    StudentProfileRecord,
)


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
        # Backfill extended profile details if upgrading an existing seeded database.
        existing_profile = db.scalar(select(StudentProfileRecord).limit(1))
        if existing_profile is not None:
            existing_details = db.get(StudentProfileDetailsRecord, existing_profile.id)
            if existing_details is None:
                db.add(_build_default_profile_details(existing_profile.id))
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

    db.add_all(tracks)
    db.add(profile)
    db.add(profile_details)
    db.add_all(career_matches)
    db.add_all(skills)
    db.add_all(roadmap)
    db.add_all(opportunities)
    db.commit()
