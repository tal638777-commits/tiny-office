"""Health check API routes"""
from fastapi import APIRouter, Request
from typing import Dict, Any
from datetime import datetime

router = APIRouter()


def _get_state(request: Request, key: str, default=None):
    """Safely get app.state attribute with a default."""
    return getattr(request.app.state, key, default)


@router.get("/api/health")
async def health(request: Request):
    """Health check endpoint"""
    agent_manager = _get_state(request, "agent_manager")
    general_manager = _get_state(request, "general_manager")
    project_storage = _get_state(request, "project_storage")

    checks = {
        "agent_manager": agent_manager is not None,
        "general_manager": general_manager is not None,
        "project_storage": project_storage is not None,
    }

    # Check AI providers
    settings = _get_state(request, "settings")
    if settings:
        for name, config in settings.ai_providers.items():
            if config.enabled:
                from ..ai_providers.factory import AIProviderFactory
                try:
                    provider = AIProviderFactory.create(
                        name,
                        api_key=config.api_key,
                        base_url=config.base_url,
                        model=config.model,
                    )
                    checks[f"provider_{name}"] = await provider.test_connection()
                except Exception:
                    checks[f"provider_{name}"] = False

    all_healthy = all(checks.values())

    return {
        "status": "healthy" if all_healthy else "degraded",
        "checks": checks,
        "timestamp": datetime.now().isoformat(),
    }


@router.get("/api/health/detailed")
async def detailed_health(request: Request):
    """Detailed health information"""
    settings = _get_state(request, "settings")
    agent_manager = _get_state(request, "agent_manager")
    general_manager = _get_state(request, "general_manager")
    project_storage = _get_state(request, "project_storage")

    return {
        "timestamp": datetime.now().isoformat(),
        "version": "2.0.0",
        "components": {
            "agent_manager": {
                "initialized": agent_manager is not None,
                "agents_count": len(agent_manager.agents) if agent_manager else 0,
                "tasks_count": len(agent_manager.tasks) if agent_manager else 0,
            },
            "general_manager": {
                "initialized": general_manager is not None,
                "running": general_manager._running if general_manager else False,
            },
            "project_storage": {
                "initialized": project_storage is not None,
                "projects_count": len(project_storage.list_projects()) if project_storage else 0,
            },
            "ai_providers": {
                name: {
                    "enabled": config.enabled,
                    "model": config.model,
                    "has_key": bool(config.api_key) or name == "ollama",
                }
                for name, config in (settings.ai_providers.items() if settings else [])
            },
        },
    }
