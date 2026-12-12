from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app import auth, main
from app.db import Base


@pytest.fixture
def client(monkeypatch, tmp_path):
    auth.signing_keys.cache_clear()
    engine = create_engine(f'sqlite:///{tmp_path / "test.db"}', connect_args={'check_same_thread': False})
    Base.metadata.create_all(engine)
    monkeypatch.setattr(main, 'Session', sessionmaker(engine, expire_on_commit=False))
    monkeypatch.setattr(auth.settings, 'local_dev_auth', False)
    monkeypatch.setattr(auth.settings, 'supabase_issuer', 'https://test.invalid/auth/v1')
    monkeypatch.setattr(auth.settings, 'supabase_jwks_url', 'https://test.invalid/jwks')
    main.app.dependency_overrides.clear()
    with TestClient(main.app) as instance:
        yield instance
    main.app.dependency_overrides.clear()
    engine.dispose()
    auth.signing_keys.cache_clear()


@pytest.fixture
def token(monkeypatch):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    monkeypatch.setattr(auth, 'PyJWKClient', lambda _url: SimpleNamespace(
        get_signing_key_from_jwt=lambda _token: SimpleNamespace(key=key.public_key())))
    def sign(user='alice', **claims):
        payload = {'sub': user, 'aud': 'authenticated', 'iss': 'https://test.invalid/auth/v1',
                   'exp': datetime.now(timezone.utc) + timedelta(minutes=1)}
        payload.update(claims)
        return {'Authorization': 'Bearer ' + jwt.encode(payload, key, algorithm='RS256')}
    return sign


def test_requires_access_token(client):
    assert client.get('/v1/drafts/python').status_code == 401


@pytest.mark.parametrize('claims', [
    {'aud': 'wrong-audience'}, {'iss': 'https://wrong.invalid'},
    {'exp': datetime.now(timezone.utc) - timedelta(minutes=1)},
])
def test_rejects_invalid_claims(client, token, claims):
    assert client.get('/v1/drafts/python', headers=token(**claims)).status_code == 401


def test_drafts_and_attempts_are_owned_by_authenticated_user(client, token):
    alice, bob = token('alice'), token('bob')
    assert client.put('/v1/drafts/python', headers=alice, json={'code': 'print(1)'}).status_code == 200
    assert client.get('/v1/drafts/python', headers=bob).json() == {'code': None}
    attempt = client.post('/v1/learning/attempts', headers=alice, json={'language': 'python'}).json()['attempt_id']
    assert client.post(f'/v1/learning/attempts/{attempt}/hints', headers=bob).status_code == 404
    assert client.post(f'/v1/learning/attempts/{attempt}/hints', headers=alice).status_code == 200


def test_incomplete_auth_fails_closed(client, monkeypatch):
    monkeypatch.setattr(auth.settings, 'supabase_issuer', '')
    assert client.get('/v1/drafts/python').status_code == 503


def test_payload_limits(client, token):
    response = client.post('/v1/runs', headers=token(), json={'language': 'python', 'code': 'x' * 100001})
    assert response.status_code == 422

def test_signing_key_client_is_reused_without_caching_user_tokens(client, token, monkeypatch):
    factory = auth.PyJWKClient
    created = []
    def tracked(url):
        created.append(url)
        return factory(url)
    monkeypatch.setattr(auth, 'PyJWKClient', tracked)
    assert client.get('/v1/drafts/python', headers=token('alice')).status_code == 200
    assert client.get('/v1/drafts/python', headers=token('bob')).status_code == 200
    assert created == ['https://test.invalid/jwks']
