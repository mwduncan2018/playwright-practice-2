"""Sign-in: every API call carries a Keycloak access token (from oauth2-proxy or Bearer), checked here."""

from dataclasses import dataclass
from typing import Annotated

import jwt
from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .config import settings

_bearer = HTTPBearer(auto_error=False)
_signing_keys = jwt.PyJWKClient(settings.jwks_url, cache_keys=True, lifespan=300)
APP_ROLES = ("admin", "standard")


@dataclass(frozen=True)
class User:
    username: str
    name: str
    email: str
    roles: frozenset[str]

    @property
    def is_admin(self) -> bool:
        return "admin" in self.roles


def _unauthorized(message: str) -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, message, headers={"WWW-Authenticate": "Bearer"})


def current_token(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
    forwarded_access_token: Annotated[str | None, Header(alias="X-Forwarded-Access-Token")] = None,
) -> str:
    """The raw Keycloak access token, preferring the refreshed token forwarded by oauth2-proxy."""
    token = (forwarded_access_token or "").strip()
    if not token and credentials is not None:
        token = credentials.credentials
    if not token:
        raise _unauthorized("Sign in to use the API.")
    return token


def current_user(token: Annotated[str, Depends(current_token)]) -> User:
    """The signed-in user, from a valid token that Keycloak issued to this app."""
    try:
        key = _signing_keys.get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            key.key,
            algorithms=["RS256"],
            issuer=settings.issuer,
            leeway=30,
            options={"verify_aud": False, "require": ["exp", "iat", "iss"]},
        )
    except jwt.PyJWTError as error:
        raise _unauthorized(f"The access token isn't valid: {error}") from error
    if claims.get("azp") != settings.client_id:
        raise _unauthorized("The access token was issued to another application.")
    roles = frozenset(role for role in claims.get("realm_access", {}).get("roles", []) if role in APP_ROLES)
    username = claims.get("preferred_username", "")
    return User(username=username, name=claims.get("name") or username, email=claims.get("email", ""), roles=roles)


def require_admin(user: Annotated[User, Depends(current_user)]) -> User:
    if not user.is_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only admins can do this.")
    return user


CurrentToken = Annotated[str, Depends(current_token)]
CurrentUser = Annotated[User, Depends(current_user)]
AdminUser = Annotated[User, Depends(require_admin)]
