import pytest
from fastapi.testclient import TestClient
from app import main


@pytest.mark.parametrize('payload', [
    {'language': 'ruby', 'code': 'puts 1'},
    {'language': 'python', 'code': 'print(1)', 'exercise_id': 'unknown'},
])
def test_runner_rejects_unknown_execution_inputs(monkeypatch, payload):
    monkeypatch.setattr(main, 'SECRET', 'test-secret')
    with TestClient(main.app) as client:
        assert client.post('/execute', headers={'X-Hiphoo-Runner-Secret': 'test-secret'}, json=payload).status_code == 422


def test_runner_requires_isolated_runtime(monkeypatch):
    monkeypatch.setattr(main, 'SECRET', 'test-secret')
    monkeypatch.setattr(main, 'RUNTIME', 'runc')
    with TestClient(main.app) as client:
        response = client.post('/execute', headers={'X-Hiphoo-Runner-Secret': 'test-secret'}, json={'language': 'python', 'code': 'print(1)'})
    assert response.status_code == 503
    assert 'Isolated Linux runtime required' in response.json()['detail']
