from fastapi.testclient import TestClient


def test_dashboard_payload_matches_frontend_contract(client: TestClient) -> None:
    res = client.get("/api/v1/dashboard")
    assert res.status_code == 200
    body = res.json()

    assert set(body.keys()) == {
        "meta",
        "profile",
        "tracks",
        "careerMatches",
        "skills",
        "roadmap",
        "opportunities",
    }
    assert body["meta"]["source"] == "api"
    assert body["profile"]["targetTrackId"] == "frontend-eng"
    assert body["profile"]["readinessScore"] == 68
    assert len(body["tracks"]) == 3
    assert len(body["careerMatches"]) == 6
    assert len(body["skills"]) == 10
    assert len(body["roadmap"]) == 8
    assert len(body["opportunities"]) == 5


def test_dashboard_filters_by_track_id_and_handles_invalid_track(
    client: TestClient,
) -> None:
    res = client.get("/api/v1/dashboard?track_id=product-data")
    assert res.status_code == 200
    body = res.json()

    assert body["profile"]["targetTrackId"] == "product-data"
    assert body["profile"]["readinessScore"] == 77
    assert all(item["trackId"] == "product-data" for item in body["careerMatches"])
    assert all(item["trackId"] == "product-data" for item in body["skills"])
    assert all(item["trackId"] == "product-data" for item in body["roadmap"])
    assert all(item["trackId"] == "product-data" for item in body["opportunities"])

    missing_res = client.get("/api/v1/dashboard?track_id=nonexistent-track")
    assert missing_res.status_code == 404
    assert missing_res.json()["error"]["code"] == "NOT_FOUND"


def test_toggle_milestone_persists_to_database_and_validates_payload(
    client: TestClient,
) -> None:
    patch_res = client.patch(
        "/api/v1/dashboard/roadmap/road-pd-2",
        json={"completed": True},
    )
    assert patch_res.status_code == 200
    patch_body = patch_res.json()
    assert patch_body["milestone"]["id"] == "road-pd-2"
    assert patch_body["milestone"]["completed"] is True
    assert patch_body["readiness"]["score"] == 92
    assert patch_body["readiness"]["roadmapScore"] == 100

    # Verify change persisted across subsequent GET requests
    verify_res = client.get("/api/v1/dashboard?track_id=product-data")
    assert verify_res.status_code == 200
    assert verify_res.json()["profile"]["readinessScore"] == 92

    # Extra unknown fields must be rejected cleanly with 422
    bad_body_res = client.patch(
        "/api/v1/dashboard/roadmap/road-pd-2",
        json={"completed": False, "unexpected": "value"},
    )
    assert bad_body_res.status_code == 422
    assert bad_body_res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_cors_headers_allow_configured_frontend_origin_and_block_others(
    client: TestClient,
) -> None:
    allowed_res = client.options(
        "/api/v1/dashboard",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed_res.status_code == 200
    assert allowed_res.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked_res = client.options(
        "/api/v1/dashboard",
        headers={
            "Origin": "https://untrusted-site.example",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert "access-control-allow-origin" not in blocked_res.headers
