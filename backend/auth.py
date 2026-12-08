"""Authentication module for Tiny Office AI backend.

Provides secure password hashing, JWT token generation/validation,
admin setup token protection, and admin role-based access control.
"""
import os
import time
import logging
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any

from fastapi import HTTPException, Depends, Request
from passlib.context import CryptContext
from jose import JWTError, jwt

logger = logging.getLogger(__name__)

# Password hashing context using bcrypt
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# JWT settings
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "43200"))  # 30 days

# In-memory rate limiter for login attempts: {ip: [timestamps]}
_login_attempts: dict[str, list[float]] = defaultdict(list)
_RATE_LIMIT_WINDOW = 60.0  # seconds
_RATE_LIMIT_MAX = 5  # attempts per window


def hash_password(password: str) -> str:
    """Hash a password using bcrypt."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against a bcrypt hash."""
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    secret_key = os.getenv("APP_SECRET_KEY") or os.getenv("JWT_SECRET") or "dev-secret-change-in-production"
    return jwt.encode(to_encode, secret_key, algorithm=ALGORITHM)


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Decode and validate a JWT access token. Returns payload or None."""
    secret_key = os.getenv("APP_SECRET_KEY") or os.getenv("JWT_SECRET") or "dev-secret-change-in-production"
    try:
        payload = jwt.decode(token, secret_key, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None


def check_admin_setup_token(token: str) -> bool:
    """Validate the admin setup token. Required for initial admin password setup."""
    expected = os.getenv("ADMIN_SETUP_TOKEN")
    if not expected:
        # If no setup token is configured, allow setup (first-run convenience)
        # but log a warning for production
        logger.warning("ADMIN_SETUP_TOKEN not configured — admin setup is unprotected")
        return True
    return token == expected


def require_admin_setup_token(request_headers: Dict[str, str]) -> bool:
    """Check admin setup token from request headers."""
    auth = request_headers.get("authorization", "")
    if auth.startswith("Bearer "):
        token = auth[7:]
        return check_admin_setup_token(token)
    # Also check X-Admin-Setup-Token header
    token = request_headers.get("x-admin-setup-token", "")
    if token:
        return check_admin_setup_token(token)
    return False


def check_rate_limit(client_ip: str) -> bool:
    """Check login rate limit. Returns True if allowed, False if rate limited."""
    now = time.time()
    window_start = now - _RATE_LIMIT_WINDOW
    attempts = _login_attempts[client_ip]
    # Remove old attempts outside the window
    _login_attempts[client_ip] = [t for t in attempts if t > window_start]
    if len(_login_attempts[client_ip]) >= _RATE_LIMIT_MAX:
        return False
    _login_attempts[client_ip].append(now)
    return True


def clear_rate_limit(client_ip: str) -> None:
    """Clear rate limit for a client IP (after successful login)."""
    _login_attempts.pop(client_ip, None)


def get_password_hash(password: str) -> str:
    """Alias for hash_password for compatibility."""
    return hash_password(password)


def verify_password_hash(plain_password: str, hashed_password: str) -> bool:
    """Alias for verify_password for compatibility."""
    return verify_password(plain_password, hashed_password)


async def require_admin(request: Request) -> bool:
    """FastAPI dependency to require admin authentication.

    Validates the JWT bearer token and checks that the user has admin role.
    """
    auth = request.headers.get("authorization", "")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")

    token = auth[7:]
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

    return True


__all__ = [
    "hash_password",
    "verify_password",
    "create_access_token",
    "decode_access_token",
    "check_admin_setup_token",
    "require_admin_setup_token",
    "check_rate_limit",
    "clear_rate_limit",
    "get_password_hash",
    "verify_password_hash",
    "require_admin",
    "ALGORITHM",
    "ACCESS_TOKEN_EXPIRE_MINUTES",
    "pwd_context",
]
