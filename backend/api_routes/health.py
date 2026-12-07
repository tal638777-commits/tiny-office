"""Health check API routes - Optimized for production"""
from fastapi import APIRouter
from typing import Dict, Any
from datetime import datetime

router = APIRouter()

app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


@router.get("/api/health")
async def health():
    """Health check endpoint - Fast, no external calls"""
    agent_manager = app_state.get("agent_manager")
    general_manager = app_state.get("general_manager")
    project_storage = app_state.get("project_storage")
    
    checks = {
        "agent_manager": agent_manager is not None,
        "general_manager": general_manager is not None,
        "project_storage": project_storage is not None,
    }
    
    # Quick AI provider availability check (config only, no connection test)
    settings = app_state.get("settings")
    if settings:
        for name, config in settings.ai_providers.items():
            if config.enabled:
                # Only check if provider is configured (has key or is ollama)
                has_key = bool(config.api_key) or name == "ollama"
                checks[f"provider_{name}_configured"] = has_key
    
    all_healthy = all(checks.values())
    
    return {
        "status": "healthy" if all_healthy else "degraded",
        "checks": checks,
        "timestamp": datetime.now().isoformat(),
    }


@router.get("/api/health/detailed")
async def detailed_health():
    """Detailed health information"""
    settings = app_state.get("settings")
    agent_manager = app_state.get("agent_manager")
    general_manager = app_state.get("general_manager")
    project_storage = app_state.get("project_storage")
    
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


@router.get("/api/health/ready")
async def readiness():
    """Kubernetes-style readiness probe - checks if app can serve traffic"""
    agent_manager = app_state.get("agent_manager")
    general_manager = app_state.get("general_manager")
    
    # App is ready if managers are initialized and running
    ready = (
        agent_manager is not None and
        general_manager is not None and
        general_manager._running
    )
    
    return {
        "ready": ready,
        "timestamp": datetime.now().isoformat(),
    }


@router.get("/api/health/live")
async def liveness():
    """Kubernetes-style liveness probe - checks if app is alive"""
    return {
        "alive": True,
        "timestamp": datetime.now().isoformat(),
    }