from fastapi.testclient import TestClient
import pytest

from app.auth import current_user
from app.main import app


client = TestClient(app)


@pytest.fixture(autouse=True)
def test_user():
    app.dependency_overrides[current_user] = lambda: "test-user"
    yield
    app.dependency_overrides.clear()


def test_health():
    assert client.get("/health").json() == {"ok": True}


def test_run_requires_isolated_runner():
    response = client.post("/v1/runs", json={"language": "python", "code": "print(1)"})
    assert response.status_code == 503
    assert "runner" in response.json()["detail"].lower()


def test_rejects_unsupported_language():
    response = client.post("/v1/runs", json={"language": "ruby", "code": "puts 1"})
    assert response.status_code == 422


def test_lesson_submission_requires_runner():
    response = client.post("/v1/lessons/add-up-list/submit", json={"language": "cpp", "code": "int total(){return 1;}"})
    assert response.status_code == 503


def test_mentor_requires_provider():
    response = client.post("/v1/mentor/turns", json={
        "mode": "hint", "message": "Why is this wrong?", "hint_level": 1,
        "context": {"language": "python", "file_name": "main.py", "code": "print(1)"},
    })
    assert response.status_code == 503


def test_draft_round_trip():
    app.dependency_overrides[current_user] = lambda: "test-draft-user"
    try:
        with TestClient(app) as client:
            saved = client.put("/v1/drafts/python", json={"code": "print(247)"})
            assert saved.status_code == 200
            loaded = client.get("/v1/drafts/python")
            assert loaded.json() == {"code": "print(247)"}
    finally:
        app.dependency_overrides.clear()
