from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app
from tests.conftest import CATCHING_FIRE, HUNGER_GAMES


def test_health_ok(client):
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["books"] == 9274


def test_recommend_response_shape(client):
    r = client.post("/recommend", json={"ratings": [{"book_id": HUNGER_GAMES, "rating": 5}], "top_n": 5})
    assert r.status_code == 200
    body = r.json()
    assert body["strategy"] == "history" and len(body["recommendations"]) == 5
    first = body["recommendations"][0]
    assert set(first) == {"book_id", "title", "authors", "score", "components", "reason"}
    assert set(first["components"]) == {"content", "embedding", "popularity", "penalty"}
    assert abs(sum(body["weights"].values()) - 1) < 1e-9


def test_recommend_cold_start_endpoint(client):
    r = client.post("/recommend", json={})
    assert r.status_code == 200 and r.json()["strategy"] == "cold_start"


def test_invalid_rating_gives_422(client):
    r = client.post("/recommend", json={"ratings": [{"book_id": 1, "rating": 9}]})
    assert r.status_code == 422


def test_top_n_bounds(client):
    assert client.post("/recommend", json={"top_n": 0}).status_code == 422
    assert client.post("/recommend", json={"top_n": 51}).status_code == 422


def test_similar_endpoint_and_404(client):
    ok = client.get(f"/similar/{HUNGER_GAMES}?top_n=5")
    assert ok.status_code == 200 and CATCHING_FIRE in [b["book_id"] for b in ok.json()]
    assert client.get("/similar/123456789").status_code == 404


def test_reload_catalog_makes_new_book_known(settings, artifacts):
    with TestClient(create_app(settings)) as c:
        r = c.post("/reload-catalog", json={"books": [
            {"book_id": 777, "title": "Livre importe", "genres": ["fantasy"], "description": "magic kingdom"}]})
        assert r.status_code == 200 and r.json()["added"] == 1
        assert c.get("/similar/777").status_code == 200


def test_reload_catalog_validates_input(client):
    assert client.post("/reload-catalog", json={"books": [{"book_id": 1, "title": ""}]}).status_code == 422


def test_reload_catalog_requires_token_when_configured(settings):
    s = Settings(internal_token="abc")
    with TestClient(create_app(s)) as c:
        body = {"books": [{"book_id": 5, "title": "X"}]}
        assert c.post("/reload-catalog", json=body).status_code == 403
        assert c.post("/reload-catalog", json=body, headers={"X-Internal-Token": "abc"}).status_code == 200


def test_missing_artifacts_gives_503_with_message(tmp_path):
    with TestClient(create_app(Settings(data_dir=tmp_path, models_dir=tmp_path))) as c:
        h = c.get("/health")
        assert h.status_code == 503 and "Fichiers manquants" in h.json()["detail"]
        r = c.post("/recommend", json={})
        assert r.status_code == 503 and "Fichiers manquants" in r.json()["detail"]
