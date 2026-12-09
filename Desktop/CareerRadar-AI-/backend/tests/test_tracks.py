from fastapi.testclient import TestClient


def test_list_tracks_and_get_track_detail(client: TestClient) -> None:
    list_res = client.get("/api/v1/tracks")
    assert list_res.status_code == 200
    tracks = list_res.json()
    assert len(tracks) == 3
    assert {item["id"] for item in tracks} == {
        "frontend-eng",
        "fullstack-ai",
        "product-data",
    }

    detail_res = client.get("/api/v1/tracks/frontend-eng")
    assert detail_res.status_code == 200
    detail = detail_res.json()
    assert detail["id"] == "frontend-eng"
    assert detail["label"] == "Frontend Engineering"
    assert detail["description"]


def test_track_not_found_and_validation_errors(client: TestClient) -> None:
    not_found_res = client.get("/api/v1/tracks/unknown-track")
    assert not_found_res.status_code == 404
    assert not_found_res.json()["error"]["code"] == "NOT_FOUND"

    invalid_res = client.get("/api/v1/tracks/INVALID_SLUG!")
    assert invalid_res.status_code == 422
    error = invalid_res.json()["error"]
    assert error["code"] == "VALIDATION_ERROR"
    assert isinstance(error["details"], list)
