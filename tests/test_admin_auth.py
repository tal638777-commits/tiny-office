import sys
sys.path.insert(0, '.')

from backend.main import app
from fastapi.testclient import TestClient

print("Testing Tiny Office AI backend...")

with TestClient(app) as client:
    response = client.get("/api/health")
    assert response.status_code == 200
    print("Health check passed")

    response = client.get("/api/agents")
    assert response.status_code == 200
    print("Agents endpoint passed")

    response = client.get("/api/tasks")
    assert response.status_code == 200
    print("Tasks endpoint passed")

    response = client.get("/api/projects")
    assert response.status_code == 200
    print("Projects endpoint passed")

print("All tests passed!")
