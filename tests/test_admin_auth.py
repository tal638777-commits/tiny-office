import sys
sys.path.insert(0, '.')

from backend.main import app
from backend.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
    check_admin_setup_token,
    require_admin,
    ALGORITHM,
    ACCESS_TOKEN_EXPIRE_MINUTES,
)

print("Testing Tiny Office AI backend...")

# Test app import and routes
assert app.title == "Tiny Office"
assert app.version == "2.0.0"
routes = [r.path for r in app.routes if hasattr(r, "path")]
print(f"App imported successfully with {len(routes)} routes")

# Verify key routes exist
expected_routes = [
    "/api/health",
    "/api/agents",
    "/api/tasks",
    "/api/projects",
    "/api/settings",
    "/api/auth/status",
    "/api/auth/setup",
    "/api/auth/login",
    "/api/auth/change-password",
]
for route in expected_routes:
    assert route in routes, f"Missing route: {route}"
print("All key routes present")

# Test auth functions
os_password = "TestPassword123!"
hashed = hash_password(os_password)
assert verify_password(os_password, hashed) is True
assert verify_password("wrong", hashed) is False
print("Password hashing/verification works")

# Test JWT token
token = create_access_token({"sub": "admin", "role": "admin"})
payload = decode_access_token(token)
assert payload is not None
assert payload["sub"] == "admin"
assert payload["role"] == "admin"
print("JWT token creation/decoding works")

# Test admin setup token
import os
os.environ["ADMIN_SETUP_TOKEN"] = "test-setup-token-123"
assert check_admin_setup_token("test-setup-token-123") is True
assert check_admin_setup_token("wrong-token") is False
print("Admin setup token validation works")

# Test constants
assert ALGORITHM == "HS256"
assert ACCESS_TOKEN_EXPIRE_MINUTES == 43200
print("Auth constants correct")

print("\nAll backend tests passed!")
