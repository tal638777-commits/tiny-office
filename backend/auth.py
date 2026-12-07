"""Simple admin authentication for Tiny Office"""
import hashlib
import secrets
from typing import Optional
from fastapi import Header, HTTPException, Request


def hash_password(password: str, salt: Optional[str] = None) -> str:
    """Hash a password with salt"""
    if salt is None:
        salt = secrets.token_hex(16)
    return hashlib.pbkdf2_hmac('sha256', password.encode(), salt.encode(), 100000).hex() + ':' + salt


def verify_password(password: str, hashed: str) -> bool:
    """Verify a password against its hash"""
    if not hashed or ':' not in hashed:
        return False
    hash_part, salt = hashed.split(':', 1)
    return hash_password(password, salt) == hashed


async def require_admin(request: Request, authorization: Optional[str] = Header(None)) -> bool:
    """Require admin authentication for sensitive endpoints"""
    # Import app_state from the main module to avoid circular imports
    import sys
    main_module = sys.modules.get('backend.main')
    if main_module and hasattr(main_module, 'app_state'):
        app_state = main_module.app_state
    else:
        # Fallback: try to get from request.app.state
        app_state = getattr(request.app, 'state', {}).get('app_state', {})
    
    settings = app_state.get("settings") if app_state else None
    
    if not settings or not settings.admin_password_hash:
        # No admin password set - deny access to sensitive endpoints
        raise HTTPException(status_code=403, detail="Admin access not configured")
    
    if not authorization:
        raise HTTPException(status_code=401, detail="Authorization required")
    
    # Support both Bearer token and Basic auth
    if authorization.startswith("Bearer "):
        token = authorization[7:]
        if verify_password(token, settings.admin_password_hash):
            return True
    elif authorization.startswith("Basic "):
        import base64
        try:
            decoded = base64.b64decode(authorization[6:]).decode()
            if ':' in decoded:
                _, password = decoded.split(':', 1)
                if verify_password(password, settings.admin_password_hash):
                    return True
        except Exception:
            pass
    
    raise HTTPException(status_code=403, detail="Invalid admin credentials")


def generate_admin_token(password: str) -> str:
    """Generate a secure admin token from password"""
    return hash_password(password)
