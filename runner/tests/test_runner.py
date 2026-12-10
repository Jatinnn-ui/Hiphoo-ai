from pathlib import Path

from fastapi.testclient import TestClient

from app.main import LANGUAGES, app, docker_command
from app.lesson_harnesses import HARNESS


client = TestClient(app)


def test_all_five_languages_have_isolated_commands():
    assert set(LANGUAGES) == {"python", "javascript", "java", "c", "cpp"}
    assert set(HARNESS) == set(LANGUAGES)
    for language in LANGUAGES:
        command = docker_command(language, Path("/tmp/hiphoo-test"), "sample", "add-up-list")
        joined = " ".join(command)
        assert "--runtime=runsc" in joined
        assert "--network=none" in joined
        assert "--read-only" in joined
        assert "--cap-drop=ALL" in joined
        assert "--memory=256m" in joined
        assert "--pull=never" in joined


def test_runner_rejects_unauthenticated_requests():
    response = client.post("/execute", json={"language": "python", "code": "print(1)"})
    assert response.status_code == 401
