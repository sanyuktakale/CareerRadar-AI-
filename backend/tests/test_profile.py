from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import Settings
from app.db.models import CareerTrackRecord, StudentProfileDetailsRecord, StudentProfileRecord
from app.db.seed import seed_baseline_data
from app.main import create_app


def _valid_profile_payload(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "fullName": "Sanyukta Kale",
        "email": "sanyukta.kale@university.edu",
        "location": "San Francisco, CA",
        "headline": "Building accessible TypeScript UIs and Python API integrations.",
        "githubUrl": "https://github.com/sanyukta-kale",
        "linkedinUrl": "https://linkedin.com/in/sanyukta-kale",
        "portfolioUrl": "https://sanyukta.dev",
        "institution": "State University of Engineering",
        "degree": "B.S.",
        "major": "Data Science",
        "academicStanding": "Senior (4th Year)",
        "graduationYear": 2026,
        "gpa": "3.92",
        "technicalSkills": ["React", "TypeScript", "FastAPI", "SQL"],
        "targetTrackId": "product-data",
        "preferredDomains": ["Data & Product Analytics", "EdTech & Learning Platforms"],
        "preferredRoles": ["Product Analytics Intern", "Software Engineer (New Grad)"],
        "opportunityType": "Internship & Full-Time",
        "workMode": "Remote",
        "preferredLocations": ["Remote", "San Francisco Bay Area"],
        "availabilityWindow": "Fall 2026 (September – December)",
        "weeklyStudyHoursGoal": 15,
    }
    base.update(overrides)
    return base


def test_get_student_profile_matches_frontend_contract(client: TestClient) -> None:
    res = client.get("/api/v1/profile")
    assert res.status_code == 200
    body = res.json()

    assert set(body.keys()) == {"meta", "profile"}
    assert body["meta"]["source"] == "api"
    assert body["meta"]["label"] == "FastAPI Backend"

    profile = body["profile"]
    assert set(profile.keys()) == {
        "id",
        "fullName",
        "email",
        "location",
        "headline",
        "githubUrl",
        "linkedinUrl",
        "portfolioUrl",
        "institution",
        "degree",
        "major",
        "academicStanding",
        "graduationYear",
        "gpa",
        "technicalSkills",
        "targetTrackId",
        "preferredDomains",
        "preferredRoles",
        "opportunityType",
        "workMode",
        "preferredLocations",
        "availabilityWindow",
        "weeklyStudyHoursGoal",
    }
    assert profile["id"] == "student-demo-01"
    assert profile["fullName"] == "Aarav Mehta"
    assert profile["degree"] == "B.S."
    assert profile["major"] == "Computer Science"
    assert profile["targetTrackId"] == "frontend-eng"
    assert profile["graduationYear"] == 2027
    assert profile["weeklyStudyHoursGoal"] == 10


def test_put_student_profile_persists_sanitizes_and_syncs_dashboard(
    client: TestClient,
) -> None:
    payload = _valid_profile_payload(
        fullName="  Sanyukta Kale  ",
        email="  sanyukta.kale@university.edu  ",
        headline="  ",
        githubUrl="",
        gpa="  3.95 ",
        technicalSkills=[" React ", "react", "  FastAPI  ", "SQL"],
    )

    put_res = client.put("/api/v1/profile", json=payload)
    assert put_res.status_code == 200
    updated = put_res.json()["profile"]

    assert updated["id"] == "student-demo-01"
    assert updated["fullName"] == "Sanyukta Kale"
    assert updated["email"] == "sanyukta.kale@university.edu"
    assert updated["headline"] == ""
    assert updated["githubUrl"] == ""
    assert updated["gpa"] == "3.95"
    assert updated["technicalSkills"] == ["React", "FastAPI", "SQL"]
    assert updated["targetTrackId"] == "product-data"

    # Verify persistence across GET /api/v1/profile
    get_res = client.get("/api/v1/profile")
    assert get_res.status_code == 200
    assert get_res.json()["profile"] == updated

    # Verify GET /api/v1/dashboard immediately reflects synced profile fields
    dash_res = client.get("/api/v1/dashboard")
    assert dash_res.status_code == 200
    dash_profile = dash_res.json()["profile"]
    assert dash_profile["name"] == "Sanyukta Kale"
    assert dash_profile["major"] == "Data Science"
    assert dash_profile["academicStanding"] == "Senior (4th Year)"
    assert dash_profile["targetTrackId"] == "product-data"
    assert dash_profile["weeklyStudyHoursGoal"] == 15
    assert dash_profile["readinessScore"] == 77


def test_patch_student_profile_updates_partial_fields_and_rejects_invalid_patch(
    client: TestClient,
) -> None:
    patch_res = client.patch(
        "/api/v1/profile",
        json={
            "fullName": "  Aarav M.  ",
            "gpa": "",
            "targetTrackId": "fullstack-ai",
            "weeklyStudyHoursGoal": 18,
        },
    )
    assert patch_res.status_code == 200
    patched = patch_res.json()["profile"]
    assert patched["fullName"] == "Aarav M."
    assert patched["gpa"] == ""
    assert patched["targetTrackId"] == "fullstack-ai"
    assert patched["weeklyStudyHoursGoal"] == 18
    # Unchanged fields remain intact
    assert patched["email"] == "aarav.mehta@university.edu"
    assert patched["degree"] == "B.S."

    dash_res = client.get("/api/v1/dashboard")
    assert dash_res.status_code == 200
    assert dash_res.json()["profile"]["name"] == "Aarav M."
    assert dash_res.json()["profile"]["targetTrackId"] == "fullstack-ai"
    assert dash_res.json()["profile"]["weeklyStudyHoursGoal"] == 18

    # Empty patch rejected
    empty_res = client.patch("/api/v1/profile", json={})
    assert empty_res.status_code == 422
    assert empty_res.json()["error"]["code"] == "VALIDATION_ERROR"

    # Explicit null for a field rejected
    null_res = client.patch("/api/v1/profile", json={"fullName": None})
    assert null_res.status_code == 422
    assert null_res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_post_creates_profile_when_missing_and_conflicts_when_present(
    tmp_path: Path,
) -> None:
    db_file = tmp_path / "unseeded_profile.db"
    settings = Settings(
        app_env="test",
        database_url=f"sqlite:///{db_file}",
        auto_init_db=True,
        seed_demo_data=False,
    )
    application = create_app(settings)

    with TestClient(application) as unseeded_client:
        # Insert career tracks without creating any student profile yet
        with application.state.session_factory() as db:
            db.add(
                CareerTrackRecord(
                    id="product-data",
                    label="Product & Data Analytics",
                    description="Analytics track",
                )
            )
            db.commit()

        assert unseeded_client.get("/api/v1/profile").status_code == 404
        assert (
            unseeded_client.put("/api/v1/profile", json=_valid_profile_payload()).status_code
            == 404
        )
        assert (
            unseeded_client.patch("/api/v1/profile", json={"fullName": "New Name"}).status_code
            == 404
        )

        # Create profile via POST
        create_res = unseeded_client.post(
            "/api/v1/profile", json=_valid_profile_payload()
        )
        assert create_res.status_code == 201
        created = create_res.json()["profile"]
        assert created["id"] == "student-demo-01"
        assert created["fullName"] == "Sanyukta Kale"

        # Second POST conflicts cleanly with 409 CONFLICT
        conflict_res = unseeded_client.post(
            "/api/v1/profile", json=_valid_profile_payload()
        )
        assert conflict_res.status_code == 409
        assert conflict_res.json()["error"]["code"] == "CONFLICT"

        # Subsequent GET and dashboard retrieve the created profile
        assert unseeded_client.get("/api/v1/profile").status_code == 200
        dash_res = unseeded_client.get("/api/v1/dashboard")
        assert dash_res.status_code == 200
        assert dash_res.json()["profile"]["name"] == "Sanyukta Kale"


def test_profile_validation_and_not_found_track_errors(client: TestClient) -> None:
    # 1. Server-owned `id` or unknown fields rejected by extra="forbid"
    with_id = _valid_profile_payload(id="custom-id")
    res_id = client.put("/api/v1/profile", json=with_id)
    assert res_id.status_code == 422
    assert res_id.json()["error"]["code"] == "VALIDATION_ERROR"

    # 2. Invalid targetTrackId returns 404 NOT_FOUND
    bad_track = _valid_profile_payload(targetTrackId="nonexistent-track")
    res_track = client.put("/api/v1/profile", json=bad_track)
    assert res_track.status_code == 404
    assert res_track.json()["error"]["code"] == "NOT_FOUND"

    # 3. Invalid field formats & bounds return 422 VALIDATION_ERROR
    invalid_cases = [
        {"fullName": "A"},
        {"email": "bad-email"},
        {"githubUrl": "ftp://github.com/bad"},
        {"linkedinUrl": "javascript:alert(1)"},
        {"portfolioUrl": "https://example.com/has space"},
        {"degree": "PhD"},
        {"academicStanding": "Postdoc"},
        {"opportunityType": "Contract"},
        {"workMode": "Anywhere"},
        {"graduationYear": 2019},
        {"graduationYear": "2027"},
        {"graduationYear": True},
        {"weeklyStudyHoursGoal": 0},
        {"weeklyStudyHoursGoal": 61},
        {"gpa": "10.01"},
        {"gpa": "0x5"},
        {"gpa": "1e1"},
        {"gpa": "+3.5"},
        {"gpa": "3.123"},
        {"technicalSkills": []},
        {"technicalSkills": ["   "]},
        {"technicalSkills": [f"skill-{i}" for i in range(31)]},
        {"technicalSkills": ["x" * 41]},
        {"preferredDomains": []},
        {"preferredRoles": ["r" * 81]},
        {"preferredLocations": [f"loc-{i}" for i in range(21)]},
        {"availabilityWindow": "x" * 121},
        {"headline": "h" * 241},
    ]

    for invalid_override in invalid_cases:
        bad_res = client.put(
            "/api/v1/profile",
            json=_valid_profile_payload(**invalid_override),
        )
        assert bad_res.status_code == 422, f"Expected 422 for {invalid_override}"
        assert bad_res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_seed_backfills_details_for_legacy_profile_record(tmp_path: Path) -> None:
    db_file = tmp_path / "legacy_upgrade.db"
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
                StudentProfileRecord(
                    id="student-demo-01",
                    name="Aarav Mehta",
                    academic_standing="Junior (3rd Year)",
                    major="Computer Science",
                    target_track_id="frontend-eng",
                    readiness_score=68,
                    weekly_study_hours_goal=10,
                    completed_weekly_hours=7,
                )
            )
            db.commit()

            assert db.get(StudentProfileDetailsRecord, "student-demo-01") is None
            seed_baseline_data(db)
            assert db.get(StudentProfileDetailsRecord, "student-demo-01") is not None

        res = legacy_client.get("/api/v1/profile")
        assert res.status_code == 200
        assert res.json()["profile"]["email"] == "aarav.mehta@university.edu"
