from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import event

from app.core.config import Settings
from app.db.models import CareerTrackRecord, OpportunityDetailsRecord, OpportunityRecord
from app.db.seed import seed_baseline_data
from app.main import create_app
from app.services.opportunity_service import (
    OpportunitySearchCriteria,
    search_opportunities,
)


def test_list_opportunities_matches_frontend_contract_and_sample_distinction(
    client: TestClient,
) -> None:
    res = client.get("/api/v1/opportunities")
    assert res.status_code == 200
    body = res.json()

    assert set(body.keys()) == {"meta", "opportunities", "pagination"}
    assert body["meta"]["source"] == "sample"
    assert "sample" in body["meta"]["label"].lower()
    assert body["meta"]["lastUpdated"].endswith("Z")

    assert body["pagination"] == {
        "page": 1,
        "pageSize": 12,
        "totalItems": 5,
        "totalPages": 1,
    }
    assert len(body["opportunities"]) == 5

    first = body["opportunities"][0]
    expected_keys = {
        "id",
        "trackId",
        "title",
        "companyName",
        "location",
        "workMode",
        "opportunityType",
        "compensation",
        "duration",
        "eligibility",
        "applicationDeadline",
        "sourceName",
        "verificationStatus",
        "applicationUrl",
        "readinessFit",
        "summary",
        "responsibilities",
        "requiredSkills",
        "domain",
        "isPaid",
        "isSample",
        "lastCheckedAt",
    }
    assert set(first.keys()) == expected_keys
    assert all(item["isSample"] is True for item in body["opportunities"])
    assert all(
        item["verificationStatus"] == "Pending Verification"
        for item in body["opportunities"]
    )
    assert all(item["applicationUrl"].startswith("https://") for item in body["opportunities"])
    assert all(item["lastCheckedAt"].endswith("Z") for item in body["opportunities"])


def test_search_filters_cover_domain_role_skill_location_mode_pay_duration_company(
    client: TestClient,
) -> None:
    # 1. Domain filter
    domain_res = client.get("/api/v1/opportunities?domain=EdTech")
    assert domain_res.status_code == 200
    assert [item["id"] for item in domain_res.json()["opportunities"]] == ["opp-4"]

    # 2. Role filter
    role_res = client.get("/api/v1/opportunities?role=UI%20Platform")
    assert role_res.status_code == 200
    assert [item["id"] for item in role_res.json()["opportunities"]] == ["opp-2"]

    # 3. Single and multi-skill filters
    skill_single = client.get("/api/v1/opportunities?skill=FastAPI")
    assert skill_single.status_code == 200
    assert [item["id"] for item in skill_single.json()["opportunities"]] == ["opp-3"]

    skill_multi = client.get("/api/v1/opportunities?skill=React,TypeScript")
    assert skill_multi.status_code == 200
    assert {item["id"] for item in skill_multi.json()["opportunities"]} == {
        "opp-1",
        "opp-2",
        "opp-5",
    }

    # 4. Location filter
    loc_res = client.get("/api/v1/opportunities?location=Boston")
    assert loc_res.status_code == 200
    assert [item["id"] for item in loc_res.json()["opportunities"]] == ["opp-5"]

    # 5. Work mode filters (Remote, Hybrid, On-site)
    remote_res = client.get("/api/v1/opportunities?workMode=Remote")
    assert remote_res.status_code == 200
    assert {item["id"] for item in remote_res.json()["opportunities"]} == {
        "opp-1",
        "opp-4",
    }

    hybrid_res = client.get("/api/v1/opportunities?workMode=Hybrid")
    assert hybrid_res.status_code == 200
    assert {item["id"] for item in hybrid_res.json()["opportunities"]} == {
        "opp-2",
        "opp-3",
    }

    onsite_res = client.get("/api/v1/opportunities?workMode=On-site")
    assert onsite_res.status_code == 200
    assert [item["id"] for item in onsite_res.json()["opportunities"]] == ["opp-5"]

    # 6. Paid vs unpaid preference
    paid_res = client.get("/api/v1/opportunities?compensationType=paid")
    assert paid_res.status_code == 200
    assert {item["id"] for item in paid_res.json()["opportunities"]} == {
        "opp-1",
        "opp-2",
        "opp-3",
        "opp-5",
    }

    unpaid_res = client.get("/api/v1/opportunities?compensationType=unpaid")
    assert unpaid_res.status_code == 200
    assert [item["id"] for item in unpaid_res.json()["opportunities"]] == ["opp-4"]

    # 7. Duration, company, job type, and trackId
    duration_res = client.get("/api/v1/opportunities?duration=6%20months")
    assert duration_res.status_code == 200
    assert [item["id"] for item in duration_res.json()["opportunities"]] == ["opp-3"]

    company_res = client.get("/api/v1/opportunities?company=SignalMesh")
    assert company_res.status_code == 200
    assert [item["id"] for item in company_res.json()["opportunities"]] == ["opp-3"]

    fulltime_res = client.get("/api/v1/opportunities?opportunityType=Full-Time")
    assert fulltime_res.status_code == 200
    assert [item["id"] for item in fulltime_res.json()["opportunities"]] == ["opp-5"]

    track_res = client.get("/api/v1/opportunities?trackId=frontend-eng")
    assert track_res.status_code == 200
    assert {item["id"] for item in track_res.json()["opportunities"]} == {
        "opp-1",
        "opp-2",
        "opp-5",
    }

    # 8. Keyword search + whitespace normalization
    q_res = client.get("/api/v1/opportunities?q=Northstar")
    assert q_res.status_code == 200
    assert [item["id"] for item in q_res.json()["opportunities"]] == ["opp-1"]

    whitespace_res = client.get("/api/v1/opportunities?q=%20%20%20&company=%20%20")
    assert whitespace_res.status_code == 200
    assert whitespace_res.json()["pagination"]["totalItems"] == 5


def test_pagination_sorting_and_empty_results(client: TestClient) -> None:
    # Paginate sorted by readinessFit descending, pageSize=2
    page1 = client.get("/api/v1/opportunities?sortBy=readinessFit&sortOrder=desc&page=1&pageSize=2")
    assert page1.status_code == 200
    b1 = page1.json()
    assert b1["pagination"] == {
        "page": 1,
        "pageSize": 2,
        "totalItems": 5,
        "totalPages": 3,
    }
    assert [item["id"] for item in b1["opportunities"]] == ["opp-1", "opp-5"]

    page2 = client.get("/api/v1/opportunities?sortBy=readinessFit&sortOrder=desc&page=2&pageSize=2")
    assert page2.status_code == 200
    assert [item["id"] for item in page2.json()["opportunities"]] == ["opp-4", "opp-2"]

    page3 = client.get("/api/v1/opportunities?sortBy=readinessFit&sortOrder=desc&page=3&pageSize=2")
    assert page3.status_code == 200
    assert [item["id"] for item in page3.json()["opportunities"]] == ["opp-3"]

    # Out-of-range page returns empty slice with accurate pagination metadata
    page4 = client.get("/api/v1/opportunities?sortBy=readinessFit&sortOrder=desc&page=4&pageSize=2")
    assert page4.status_code == 200
    assert page4.json()["opportunities"] == []
    assert page4.json()["pagination"]["totalPages"] == 3

    # Deadline sorting puts dated deadlines first (asc) and rolling (null) deadlines last
    deadline_asc = client.get("/api/v1/opportunities?sortBy=deadline&sortOrder=asc")
    assert deadline_asc.status_code == 200
    assert [item["id"] for item in deadline_asc.json()["opportunities"]] == [
        "opp-3",
        "opp-1",
        "opp-2",
        "opp-4",
        "opp-5",
    ]

    # Empty result set for non-matching search
    empty_res = client.get("/api/v1/opportunities?q=QuantumCompilerIntern")
    assert empty_res.status_code == 200
    assert empty_res.json()["opportunities"] == []
    assert empty_res.json()["pagination"] == {
        "page": 1,
        "pageSize": 12,
        "totalItems": 0,
        "totalPages": 1,
    }


def test_invalid_inputs_and_not_found_errors(client: TestClient) -> None:
    # Unknown trackId returns 404 NOT_FOUND
    missing_track = client.get("/api/v1/opportunities?trackId=unknown-track")
    assert missing_track.status_code == 404
    assert missing_track.json()["error"]["code"] == "NOT_FOUND"

    # Invalid query params return 422 VALIDATION_ERROR
    invalid_queries = [
        "/api/v1/opportunities?page=0",
        "/api/v1/opportunities?page=-2",
        "/api/v1/opportunities?pageSize=0",
        "/api/v1/opportunities?pageSize=51",
        "/api/v1/opportunities?workMode=Freelance",
        "/api/v1/opportunities?opportunityType=Contract",
        "/api/v1/opportunities?compensationType=volunteer",
        "/api/v1/opportunities?verificationStatus=Trusted",
        "/api/v1/opportunities?sortBy=salary",
        "/api/v1/opportunities?sortOrder=random",
        "/api/v1/opportunities?trackId=Invalid%20Track!",
    ]
    for url in invalid_queries:
        res = client.get(url)
        assert res.status_code == 422, f"Expected 422 for {url}"
        assert res.json()["error"]["code"] == "VALIDATION_ERROR"

    # Single opportunity lookup + 404 + 422
    detail_ok = client.get("/api/v1/opportunities/opp-1")
    assert detail_ok.status_code == 200
    assert detail_ok.json()["id"] == "opp-1"

    detail_missing = client.get("/api/v1/opportunities/opp-999")
    assert detail_missing.status_code == 404
    assert detail_missing.json()["error"]["code"] == "NOT_FOUND"

    detail_invalid = client.get("/api/v1/opportunities/Bad_Id!")
    assert detail_invalid.status_code == 422
    assert detail_invalid.json()["error"]["code"] == "VALIDATION_ERROR"


def test_deduplication_and_live_vs_sample_source_handling(tmp_path: Path) -> None:
    db_file = tmp_path / "opp_dedupe.db"
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{db_file}",
        auto_init_db=True,
        seed_demo_data=False,
    )
    application = create_app(settings)

    with TestClient(application) as custom_client:
        now = datetime.now(timezone.utc)
        earlier = now - timedelta(hours=3)

        with application.state.session_factory() as db:
            db.add(
                CareerTrackRecord(
                    id="frontend-eng",
                    label="Frontend Engineering",
                    description="Frontend",
                )
            )
            # Insert two records representing the same job (different dedupe_key strings, same org+role+url)
            db.add_all(
                [
                    OpportunityRecord(
                        id="opp-dup-old",
                        track_id="frontend-eng",
                        role="Frontend Intern",
                        organization="Acme Corp",
                        location="Remote",
                        readiness_fit=70,
                        status="Ready to Apply",
                        deadline_label="Open",
                    ),
                    OpportunityRecord(
                        id="opp-dup-new",
                        track_id="frontend-eng",
                        role="Frontend Intern",
                        organization="Acme Corp",
                        location="Remote",
                        readiness_fit=85,
                        status="Ready to Apply",
                        deadline_label="Open",
                    ),
                ]
            )
            db.add_all(
                [
                    OpportunityDetailsRecord(
                        opportunity_id="opp-dup-old",
                        domain="Developer Tools & SaaS",
                        work_mode="Remote",
                        opportunity_type="Internship",
                        is_paid=True,
                        compensation="$35/hr",
                        duration="12 weeks",
                        eligibility="CS Undergrads",
                        application_deadline="2027-02-01",
                        source_name="Acme Careers",
                        source_type="api",
                        verification_status="Official Source",
                        application_url="https://acme.example/jobs/fe-intern",
                        summary="Older synced entry.",
                        responsibilities=["Build UI"],
                        required_skills=["React"],
                        dedupe_key="key-1",
                        last_checked_at=earlier,
                    ),
                    OpportunityDetailsRecord(
                        opportunity_id="opp-dup-new",
                        domain="Developer Tools & SaaS",
                        work_mode="Remote",
                        opportunity_type="Internship",
                        is_paid=True,
                        compensation="$35/hr",
                        duration="12 weeks",
                        eligibility="CS Undergrads",
                        application_deadline="2027-02-01",
                        source_name="Acme Careers",
                        source_type="api",
                        verification_status="Official Source",
                        application_url="https://acme.example/jobs/fe-intern",
                        summary="Newer synced entry.",
                        responsibilities=["Build UI"],
                        required_skills=["React"],
                        dedupe_key="key-2",
                        last_checked_at=now,
                    ),
                ]
            )
            db.commit()

        res = custom_client.get("/api/v1/opportunities?sortBy=recent&sortOrder=desc")
        assert res.status_code == 200
        body = res.json()
        assert body["meta"]["source"] == "api"
        assert body["pagination"]["totalItems"] == 1
        assert len(body["opportunities"]) == 1
        assert body["opportunities"][0]["id"] == "opp-dup-new"
        assert body["opportunities"][0]["isSample"] is False
        assert body["opportunities"][0]["verificationStatus"] == "Official Source"


def test_seed_backfills_opportunity_details_for_legacy_db(tmp_path: Path) -> None:
    db_file = tmp_path / "opp_legacy.db"
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{db_file}",
        auto_init_db=True,
        seed_demo_data=False,
    )
    application = create_app(settings)

    with TestClient(application) as legacy_client:
        with application.state.session_factory() as db:
            db.add(
                CareerTrackRecord(
                    id="frontend-eng",
                    label="Frontend Engineering",
                    description="Frontend",
                )
            )
            db.add(
                OpportunityRecord(
                    id="opp-1",
                    track_id="frontend-eng",
                    role="Frontend Engineering Intern (Summer)",
                    organization="Northstar Cloud",
                    location="Remote / Hybrid",
                    readiness_fit=86,
                    status="Ready to Apply",
                    deadline_label="Opens in 5 days",
                )
            )
            db.commit()

            assert db.get(OpportunityDetailsRecord, "opp-1") is None
            seed_baseline_data(db)
            assert db.get(OpportunityDetailsRecord, "opp-1") is not None

        res = legacy_client.get("/api/v1/opportunities")
        assert res.status_code == 200
        assert res.json()["pagination"]["totalItems"] == 1
        assert res.json()["opportunities"][0]["sourceName"] == "Northstar Cloud Sample Catalog"


def test_combined_filters_all_16_params_and_sorting_modes(client: TestClient) -> None:
    # Combined query exercising all 16 supported query parameters together (AND semantics)
    all_16_res = client.get(
        "/api/v1/opportunities"
        "?q=React"
        "&trackId=frontend-eng"
        "&domain=Developer%20Tools"
        "&role=Frontend"
        "&skill=React,Vitest"
        "&location=Remote"
        "&workMode=Remote"
        "&opportunityType=Internship"
        "&compensationType=paid"
        "&duration=12%20weeks"
        "&company=Northstar"
        "&verificationStatus=Pending%20Verification"
        "&sortBy=relevance"
        "&sortOrder=desc"
        "&page=1"
        "&pageSize=12"
    )
    assert all_16_res.status_code == 200
    all_16_body = all_16_res.json()
    assert [item["id"] for item in all_16_body["opportunities"]] == ["opp-1"]
    assert all_16_body["pagination"] == {
        "page": 1,
        "pageSize": 12,
        "totalItems": 1,
        "totalPages": 1,
    }

    # Contradictory combined filters return empty opportunities with totalItems=0, totalPages=1
    empty_combo = client.get(
        "/api/v1/opportunities?trackId=frontend-eng&workMode=Remote&compensationType=unpaid"
    )
    assert empty_combo.status_code == 200
    assert empty_combo.json()["opportunities"] == []
    assert empty_combo.json()["pagination"] == {
        "page": 1,
        "pageSize": 12,
        "totalItems": 0,
        "totalPages": 1,
    }

    # Sorting modes in both asc and desc (including null deadlines remaining last)
    readiness_asc = client.get("/api/v1/opportunities?sortBy=readinessFit&sortOrder=asc")
    assert readiness_asc.status_code == 200
    assert [item["id"] for item in readiness_asc.json()["opportunities"]] == [
        "opp-3",
        "opp-2",
        "opp-4",
        "opp-5",
        "opp-1",
    ]

    deadline_desc = client.get("/api/v1/opportunities?sortBy=deadline&sortOrder=desc")
    assert deadline_desc.status_code == 200
    assert [item["id"] for item in deadline_desc.json()["opportunities"]] == [
        "opp-2",
        "opp-1",
        "opp-3",
        "opp-4",
        "opp-5",
    ]

    recent_asc = client.get("/api/v1/opportunities?sortBy=recent&sortOrder=asc")
    assert recent_asc.status_code == 200
    assert len(recent_asc.json()["opportunities"]) == 5

    relevance_q = client.get("/api/v1/opportunities?q=FastAPI&sortBy=relevance&sortOrder=desc")
    assert relevance_q.status_code == 200
    assert [item["id"] for item in relevance_q.json()["opportunities"]] == ["opp-3"]


def test_total_items_smaller_than_page_size_regression_and_null_fields(
    client: TestClient,
) -> None:
    # Regression: totalItems=5 with pageSize=12 must return valid results & metadata
    res = client.get("/api/v1/opportunities?page=1&pageSize=12&sortBy=readinessFit&sortOrder=desc")
    assert res.status_code == 200
    body = res.json()

    assert body["pagination"] == {
        "page": 1,
        "pageSize": 12,
        "totalItems": 5,
        "totalPages": 1,
    }
    assert len(body["opportunities"]) == 5

    by_id = {item["id"]: item for item in body["opportunities"]}
    assert by_id["opp-4"]["isPaid"] is False
    assert by_id["opp-4"]["applicationDeadline"] is None
    assert by_id["opp-5"]["isPaid"] is True
    assert by_id["opp-5"]["applicationDeadline"] is None
    assert by_id["opp-1"]["domain"] == "Developer Tools & SaaS"
    assert by_id["opp-1"]["compensation"] == "$38 / hr"

    # Filtered subset with totalItems < pageSize still preserves accurate totalItems
    filtered = client.get("/api/v1/opportunities?workMode=Hybrid&page=1&pageSize=12")
    assert filtered.status_code == 200
    filtered_body = filtered.json()
    assert filtered_body["pagination"] == {
        "page": 1,
        "pageSize": 12,
        "totalItems": 2,
        "totalPages": 1,
    }
    assert {item["id"] for item in filtered_body["opportunities"]} == {"opp-2", "opp-3"}


def test_sql_level_filtering_wildcard_escaping_and_sort_allowlist(
    test_settings: Settings,
) -> None:
    application = create_app(test_settings)
    executed_sql: list[str] = []

    with TestClient(application) as custom_client:
        engine = application.state.engine

        def _capture_sql(_conn, _cursor, statement, _parameters, _context, _executemany):
            executed_sql.append(statement)

        event.listen(engine, "before_cursor_execute", _capture_sql)
        try:
            # 1. Filtered query must push predicates to SQL WHERE and ORDER BY clauses
            res = custom_client.get(
                "/api/v1/opportunities?trackId=frontend-eng&workMode=Remote&compensationType=paid&domain=Developer&sortBy=readinessFit&sortOrder=desc"
            )
            assert res.status_code == 200
            assert [item["id"] for item in res.json()["opportunities"]] == ["opp-1"]
            opp_queries = [sql for sql in executed_sql if "FROM opportunities" in sql]
            assert opp_queries, "Expected SQL query against opportunities table"
            assert "WHERE" in opp_queries[-1]
            assert "ORDER BY" in opp_queries[-1]

            # 2. Literal '%' and '_' characters must not match unrelated rows
            wildcard_res = custom_client.get("/api/v1/opportunities?q=100%25_test")
            assert wildcard_res.status_code == 200
            assert wildcard_res.json()["opportunities"] == []
            assert wildcard_res.json()["pagination"]["totalItems"] == 0

            # 3. Empty string filters normalize cleanly without failing
            empty_str_res = custom_client.get(
                "/api/v1/opportunities?q=&domain=&role=&skill=&location=&duration=&company="
            )
            assert empty_str_res.status_code == 200
            assert empty_str_res.json()["pagination"]["totalItems"] == 5

            # 4. Verification status and Co-op opportunity type filters
            coop_res = custom_client.get(
                "/api/v1/opportunities?opportunityType=Co-op&verificationStatus=Pending%20Verification"
            )
            assert coop_res.status_code == 200
            assert [item["id"] for item in coop_res.json()["opportunities"]] == ["opp-3"]
        finally:
            event.remove(engine, "before_cursor_execute", _capture_sql)

        # 5. Service-layer sort allowlist rejects unsupported sortBy/sortOrder directly
        with application.state.session_factory() as db:
            with pytest.raises(Exception) as exc_info:
                search_opportunities(
                    db,
                    OpportunitySearchCriteria(sort_by="salary"),  # type: ignore[arg-type]
                )
            assert getattr(exc_info.value, "status_code", None) == 422


def test_null_compensation_and_nullable_optional_fields(tmp_path: Path) -> None:
    db_file = tmp_path / "opp_nullable.db"
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{db_file}",
        auto_init_db=True,
        seed_demo_data=False,
    )
    application = create_app(settings)

    with TestClient(application) as custom_client:
        with application.state.session_factory() as db:
            db.add(
                CareerTrackRecord(
                    id="frontend-eng",
                    label="Frontend Engineering",
                    description="Frontend",
                )
            )
            db.add(
                OpportunityRecord(
                    id="opp-undisclosed",
                    track_id="frontend-eng",
                    role="Frontend Engineering Intern",
                    organization="Example Studio",
                    location="Pune, India",
                    readiness_fit=80,
                    status="Ready to Apply",
                    deadline_label="Rolling",
                )
            )
            db.add(
                OpportunityDetailsRecord(
                    opportunity_id="opp-undisclosed",
                    domain="AI/ML",
                    work_mode="Hybrid",
                    opportunity_type="Internship",
                    is_paid=None,
                    compensation=None,
                    duration="3-6 months",
                    eligibility="CS Undergraduates",
                    application_deadline=None,
                    source_name="Example Careers",
                    source_type="api",
                    verification_status="Verified",
                    application_url="https://example.com/jobs/pune-intern",
                    summary="Work on applied UI and ML workflows.",
                    responsibilities=["Build interfaces"],
                    required_skills=["Python", "React"],
                    dedupe_key="example studio::frontend engineering intern::https://example.com/jobs/pune-intern",
                    last_checked_at=datetime(2026, 12, 8, 10, 0, 0, tzinfo=timezone.utc),
                )
            )
            db.commit()

        res = custom_client.get("/api/v1/opportunities?location=Pune&duration=3-6%20months")
        assert res.status_code == 200
        body = res.json()
        assert body["pagination"]["totalItems"] == 1
        item = body["opportunities"][0]
        assert item["compensation"] is None
        assert item["applicationDeadline"] is None
        assert item["isPaid"] is None
        assert item["domain"] == "AI/ML"
        assert item["isSample"] is False
        assert item["lastCheckedAt"] == "2026-12-08T10:00:00Z"

        # Undisclosed isPaid=None rows must not falsely match paid or unpaid filters,
        # and must match compensationType=undisclosed
        paid_res = custom_client.get("/api/v1/opportunities?compensationType=paid")
        assert paid_res.status_code == 200
        assert paid_res.json()["pagination"]["totalItems"] == 0

        unpaid_res = custom_client.get("/api/v1/opportunities?compensationType=unpaid")
        assert unpaid_res.status_code == 200
        assert unpaid_res.json()["pagination"]["totalItems"] == 0

        undisclosed_res = custom_client.get("/api/v1/opportunities?compensationType=undisclosed")
        assert undisclosed_res.status_code == 200
        assert [item["id"] for item in undisclosed_res.json()["opportunities"]] == [
            "opp-undisclosed"
        ]

        # Also verify nullable domain and nullable lastCheckedAt serialize safely
        with application.state.session_factory() as db:
            db.add(
                OpportunityRecord(
                    id="opp-minimal",
                    track_id="frontend-eng",
                    role="Software Intern",
                    organization="Minimal Org",
                    location="Remote",
                    readiness_fit=70,
                    status="Ready to Apply",
                    deadline_label="Rolling",
                )
            )
            db.add(
                OpportunityDetailsRecord(
                    opportunity_id="opp-minimal",
                    domain=None,
                    work_mode="Remote",
                    opportunity_type="Internship",
                    is_paid=None,
                    compensation=None,
                    duration="10 weeks",
                    eligibility="All students",
                    application_deadline=None,
                    source_name="Minimal Sample",
                    source_type="sample",
                    verification_status="Pending Verification",
                    application_url="https://example.com/jobs/minimal",
                    summary="Minimal nullable fields test.",
                    responsibilities=[],
                    required_skills=[],
                    dedupe_key="minimal org::software intern::https://example.com/jobs/minimal",
                    last_checked_at=None,
                )
            )
            db.commit()

        recent_res = custom_client.get("/api/v1/opportunities?sortBy=recent&sortOrder=desc")
        assert recent_res.status_code == 200
        recent_items = recent_res.json()["opportunities"]
        assert [item["id"] for item in recent_items] == ["opp-undisclosed", "opp-minimal"]
        minimal = recent_items[1]
        assert minimal["domain"] is None
        assert minimal["compensation"] is None
        assert minimal["applicationDeadline"] is None
        assert minimal["isPaid"] is None
        assert minimal["isSample"] is True
        assert minimal["lastCheckedAt"] is None

        domain_filtered = custom_client.get("/api/v1/opportunities?domain=AI/ML")
        assert domain_filtered.status_code == 200
        assert [item["id"] for item in domain_filtered.json()["opportunities"]] == [
            "opp-undisclosed"
        ]
