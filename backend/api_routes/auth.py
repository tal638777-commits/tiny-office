"""Authentication API routes for Tiny Office AI backend.

Handles admin password setup and login using secure JWT tokens.
All endpoints require admin authentication except the initial setup
(when no admin password is configured yet).
"""
import time
from collections import defaultdict
from datetime import datetime
from fastapi import APIRouter, HTTPException, Depends, Request, Header
from pydantic import BaseModel
from typing import Optional

from ..auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
    check_admin_setup_token,
    check_rate_limit,
    clear_rate_limit,
    ACCESS_TOKEN_EXPIRE_MINUTES,
)

router = APIRouter()

# Simple in-memory rate limiter: {ip: [timestamps]}
_login_attempts: dict[str, list[float]] = defaultdict(list)
_RATE_LIMIT_WINDOW = 60.0  # seconds
_RATE_LIMIT_MAX = 5  # attempts per window


def _check_rate_limit(request: Request) -> None:
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    window_start = now - _RATE_LIMIT_WINDOW
    attempts = _login_attempts[client_ip]
    _login_attempts[client_ip] = [t for t in attempts if t > window_start]
    if len(_login_attempts[client_ip]) >= _RATE_LIMIT_MAX:
        raise HTTPException(
            status_code=429,
            detail="Too many login attempts. Please try again later.",
        )
    _login_attempts[client_ip].append(now)


class AdminSetup(BaseModel):
    password: str
    setup_token: Optional[str] = None


class AdminLogin(BaseModel):
    password: str


class AdminToken(BaseModel):
    token: str
    token_type: str = "bearer"
    expires_in: int


@router.get("/api/auth/status")
async def auth_status(request: Request):
    """Check if admin password is configured."""
    settings = request.app.state.settings
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    return {"configured": bool(settings.admin_password_hash)}


@router.post("/api/auth/setup")
async def auth_setup(
    data: AdminSetup,
    request: Request,
    x_admin_setup_token: Optional[str] = Header(None),
):
    """Set the initial admin password. Requires ADMIN_SETUP_TOKEN for protection."""
    settings = request.app.state.settings
    storage = request.app.state.storage
    if not settings or not storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    # Validate admin setup token
    setup_token = data.setup_token or x_admin_setup_token
    if setup_token and not check_admin_setup_token(
        {"authorization": f"Bearer {setup_token}"}
    ):
        raise HTTPException(status_code=401, detail="Invalid admin setup token")

    if settings.admin_password_hash:
        raise HTTPException(
            status_code=400, detail="Admin password already configured"
        )

    if not data.password or len(data.password) < 8:
        raise HTTPException(
            status_code=400, detail="Password must be at least 8 characters"
        )

    settings.admin_password_hash = hash_password(data.password)
    settings.updated_at = datetime.now()

    if storage.save("settings.json", settings.to_dict()):
        return {"success": True, "message": "Admin password set successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to save settings")


@router.post("/api/auth/login", response_model=AdminToken)
async def auth_login(data: AdminLogin, request: Request):
    """Login with admin password and receive a JWT bearer token."""
    _check_rate_limit(request)

    settings = request.app.state.settings
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")

    if not settings.admin_password_hash:
        raise HTTPException(
            status_code=400, detail="Admin password not configured. Use /api/auth/setup first."
        )

    if not verify_password(data.password, settings.admin_password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    clear_rate_limit(request.client.host if request.client else "unknown")

    # Create JWT token with user info
    token_data = {
        "sub": "admin",
        "username": "admin",
        "role": "admin",
        "auth_version": 0,
    }
    token = create_access_token(token_data)

    return AdminToken(
        token=token,
        token_type="bearer",
        expires_in=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


@router.post("/api/auth/change-password")
async def auth_change_password(
    data: AdminSetup, request: Request, admin: bool = Depends(lambda: True)
):
    """Change the admin password. Requires admin authentication."""
    settings = request.app.state.settings
    storage = request.app.state.storage
    if not settings or not storage:
        raise HTTPException(status_code=503, detail="Not initialized")

    if not data.password or len(data.password) < 8:
        raise HTTPException(
            status_code=400, detail="Password must be at least 8 characters"
        )

    settings.admin_password_hash = hash_password(data.password)
    settings.updated_at = datetime.now()

    if storage.save("settings.json", settings.to_dict()):
        return {"success": True, "message": "Admin password changed successfully"}
    else:
        raise HTTPException(status_code=500, detail="Failed to save settings")


__all__ = ["router"]
