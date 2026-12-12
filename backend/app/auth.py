from fastapi import HTTPException, Request
import jwt
from jwt import PyJWKClient
from functools import lru_cache

from .config import settings


@lru_cache(maxsize=4)
def signing_keys(url: str) -> PyJWKClient:
    # Retain PyJWT's expiring JWKS cache across authenticated API requests.
    return PyJWKClient(url)


def current_user(request: Request) -> str:
    """Local development accepts loopback only; beta requires Supabase JWTs."""
    if not settings.supabase_jwks_url and not settings.supabase_issuer:
        if settings.local_dev_auth and request.client and request.client.host in {"127.0.0.1", "::1", "testclient"}:
            return "local-developer"
        raise HTTPException(status_code=503, detail="Authentication is not configured")
    if not settings.supabase_jwks_url or not settings.supabase_issuer:
        raise HTTPException(status_code=503, detail="Authentication is incomplete")
    authorization = request.headers.get("authorization", "")
    if not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing access token")
    token = authorization.removeprefix("Bearer ")
    try:
        key = signing_keys(settings.supabase_jwks_url).get_signing_key_from_jwt(token)
        payload = jwt.decode(token, key.key, algorithms=["RS256", "ES256"], audience="authenticated", issuer=settings.supabase_issuer)
        return str(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError) as error:
        raise HTTPException(status_code=401, detail="Invalid access token") from error
