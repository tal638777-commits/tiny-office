import sys
sys.path.insert(0, '.')

import os
os.environ['APP_SECRET_KEY'] = 'test-secret-key-32-chars-long-for-testing'
os.environ['JWT_SECRET'] = 'test-jwt-secret-32-chars-long-for-testing'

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

print("Testing Tiny Office AI backend auth module...")

# Test password hashing/verification
hashed = hash_password("TestPassword123!")
assert verify_password("TestPassword123!", hashed) is True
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
os.environ["ADMIN_SETUP_TOKEN"] = "test-setup-token-123"
assert check_admin_setup_token("test-setup-token-123") is True
assert check_admin_setup_token("wrong-token") is False
print("Admin setup token validation works")

# Test constants
assert ALGORITHM == "HS256"
assert ACCESS_TOKEN_EXPIRE_MINUTES == 43200
print("Auth constants correct")

# Test require_admin is a callable dependency
import inspect
assert inspect.iscoroutinefunction(require_admin)
print("require_admin is a coroutine function")

print("\nAll auth tests passed!")
