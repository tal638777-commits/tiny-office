"""API Routes for Tiny Office"""
from .main import router as main_router
from .agents import router as agents_router
from .tasks import router as tasks_router
from .projects import router as projects_router
from .settings import router as settings_router
from .health import router as health_router
from .auth import router as auth_router

__all__ = [
    "main_router",
    "agents_router",
    "tasks_router",
    "projects_router",
    "settings_router",
    "health_router",
    "auth_router",
]