"""
Tiny Office - Cloudflare Pages Functions API
FastAPI API adapted for Cloudflare Pages Functions
"""
import os
import sys
import json
import re
import asyncio
import logging
from contextlib import asynccontextmanager
from datetime import datetime
from pathlib import Path
from typing import Optional, Dict, Any, List

# Add parent directory to path for backend imports
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# ============================================================================
# Import backend models and managers
# ============================================================================
sys.path.insert(0, str(Path(__file__).parent.parent.parent))

from backend.models.settings import Settings, AIProviderConfig
from backend.models.agent import Agent, AgentRole, AgentTeam, BUILTIN_AGENTS, CHAT_ONLY, FILE_ROLES, FILE_RULE
from backend.models.task import Task, TaskStatus, TaskKind
from backend.models.project import Project, ProjectFile
from backend.models.chat import ChatMessage

from backend.storage.json_storage import JSONStorage
from backend.storage.project_storage import ProjectStorage
from backend.storage.backup_manager import BackupManager

from backend.ai_providers.factory import AIProviderFactory
from backend.ai_providers.ollama import OllamaProvider
from backend.ai_providers.openai import OpenAIProvider
from backend.ai_providers.anthropic import AnthropicProvider
from backend.ai_providers.gemini import GeminiProvider
from backend.ai_providers.deepseek import DeepSeekProvider
from backend.ai_providers.qwen import QwenProvider
from backend.ai_providers.nvidia import NVIDIAProvider
from backend.ai_providers.sovereign import SovereignProvider

from backend.agents.manager import AgentManager
from backend.agents.general_manager import GeneralManager
from backend.agents.collaboration import CollaborationManager

# ============================================================================
# Global state
# ============================================================================
app_state = {}

# ============================================================================
# FastAPI App
# ============================================================================
app = FastAPI(
    title="Tiny Office",
    description="A multi-agent AI virtual office",
    version="2.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# Lifespan
# ============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Tiny Office...")
    
    base_path = Path(__file__).parent.parent.parent
    projects_dir = base_path / "projects"
    projects_dir.mkdir(exist_ok=True)
    
    storage = JSONStorage(base_path, backup_dir=base_path / "backups")
    project_storage = ProjectStorage(str(projects_dir), storage)
    backup_manager = BackupManager(str(base_path), str(base_path / "backups"))
    
    settings_data = storage.load("settings.json")
    if settings_data:
        settings = Settings.from_dict(settings_data)
    else:
        settings = Settings()
        settings.default_provider = os.getenv("LLM_PROVIDER", "ollama")
        settings.parallel_calls = int(os.getenv("PARALLEL", "3"))
        
        if os.getenv("OLLAMA_URL"):
            from backend.models.settings import AIProviderConfig
            settings.ai_providers["ollama"] = AIProviderConfig(
                provider="ollama",
                api_key=os.getenv("OLLAMA_API_KEY", ""),
                base_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
                model=os.getenv("OLLAMA_MODEL", "llama3.1:8b"),
            )
        
        for provider in ["openai", "anthropic", "gemini", "deepseek", "qwen", "nvidia", "sovereign"]:
            api_key = os.getenv(f"{provider.upper()}_API_KEY")
            if api_key:
                from backend.models.settings import AIProviderConfig
                settings.ai_providers[provider] = AIProviderConfig(
                    provider=provider,
                    api_key=api_key,
                    base_url=os.getenv(f"{provider.upper()}_BASE_URL", ""),
                    model=os.getenv(f"{provider.upper()}_MODEL", ""),
                )
        
        settings.projects_dir = os.getenv("PROJECTS_DIR", "./projects")
        settings.brand_profile = os.getenv("BRAND_PROFILE", settings.brand_profile)
        settings.auto_send = os.getenv("AUTO_SEND", "false").lower() == "true"
        settings.pm_review = os.getenv("PM_REVIEW", "true").lower() == "true"
        settings.coffee_seconds = int(os.getenv("COFFEE_SECONDS", "12"))
        settings.storage.save("settings.json", settings.to_dict())
    
    agent_manager = AgentManager(storage, settings)
    await agent_manager.initialize()
    
    general_manager = GeneralManager(agent_manager, settings, project_storage)
    await general_manager.start()
    
    collaboration_manager = CollaborationManager(agent_manager, settings)
    await collaboration_manager.start()
    
    app_state.update({
        "storage": storage,
        "project_storage": project_storage,
        "backup_manager": backup_manager,
        "settings": settings,
        "agent_manager": agent_manager,
        "general_manager": general_manager,
        "collaboration_manager": collaboration_manager,
        "static_dir": str(base_path / "static"),
    })
    
    logger.info("Tiny Office started successfully")
    yield
    
    logger.info("Shutting down Tiny Office...")
    await collaboration_manager.stop()
    await general_manager.stop()
    await agent_manager.shutdown()
    logger.info("Tiny Office shutdown complete")

# ============================================================================
# FastAPI App
# ============================================================================
app = FastAPI(
    title="Tiny Office",
    description="A multi-agent AI virtual office",
    version="2.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# Lifespan
# ============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Tiny Office...")
    
    base_path = Path(__file__).parent.parent.parent
    projects_dir = base_path / "projects"
    projects_dir.mkdir(exist_ok=True)
    
    storage = JSONStorage(base_path, backup_dir=base_path / "backups")
    project_storage = ProjectStorage(str(projects_dir), storage)
    backup_manager = BackupManager(str(base_path), str(base_path / "backups"))
    
    settings_data = storage.load("settings.json")
    if settings_data:
        settings = Settings.from_dict(settings_data)
    else:
        settings = Settings()
        settings.default_provider = os.getenv("LLM_PROVIDER", "ollama")
        settings.parallel_calls = int(os.getenv("PARALLEL", "3"))
        
        if os.getenv("OLLAMA_URL"):
            from backend.models.settings import AIProviderConfig
            settings.ai_providers["ollama"] = AIProviderConfig(
                provider="ollama",
                api_key=os.getenv("OLLAMA_API_KEY", ""),
                base_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
                model=os.getenv("OLLAMA_MODEL", "llama3.1:8b"),
            )
        
        for provider in ["openai", "anthropic", "gemini", "deepseek", "qwen", "nvidia", "sovereign"]:
            api_key = os.getenv(f"{provider.upper()}_API_KEY")
            if api_key:
                from backend.models.settings import AIProviderConfig
                settings.ai_providers[provider] = AIProviderConfig(
                    provider=provider,
                    api_key=api_key,
                    base_url=os.getenv(f"{provider.upper()}_BASE_URL", ""),
                    model=os.getenv(f"{provider.upper()}_MODEL", ""),
                )
        
        settings.projects_dir = os.getenv("PROJECTS_DIR", "./projects")
        settings.brand_profile = os.getenv("BRAND_PROFILE", settings.brand_profile)
        settings.auto_send = os.getenv("AUTO_SEND", "false").lower() == "true"
        settings.pm_review = os.getenv("PM_REVIEW", "true").lower() == "true"
        settings.coffee_seconds = int(os.getenv("COFFEE_SECONDS", "12"))
        settings.storage.save("settings.json", settings.to_dict())
    
    agent_manager = AgentManager(storage, settings)
    await agent_manager.initialize()
    
    general_manager = GeneralManager(agent_manager, settings, project_storage)
    await general_manager.start()
    
    collaboration_manager = CollaborationManager(agent_manager, settings)
    await collaboration_manager.start()
    
    app_state.update({
        "storage": storage,
        "project_storage": project_storage,
        "backup_manager": backup_manager,
        "settings": settings,
        "agent_manager": agent_manager,
        "general_manager": general_manager,
        "collaboration_manager": collaboration_manager,
        "static_dir": str(base_path / "static"),
    }
    
    logger.info("Tiny Office started successfully")
    yield
    
    logger.info("Shutting down Tiny Office...")
    await collaboration_manager.stop()
    await general_manager.stop()
    await agent_manager.shutdown()
    logger.info("Tiny Office shutdown complete")

# ============================================================================
# FastAPI App
# ============================================================================
app = FastAPI(
    title="Tiny Office",
    description="A multi-agent AI virtual office",
    version="2.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# Lifespan
# ============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Tiny Office...")
    
    base_path = Path(__file__).parent.parent.parent
    projects_dir = base_path / "projects"
    projects_dir.mkdir(exist_ok=True)
    
    storage = JSONStorage(base_path, backup_dir=base_path / "backups")
    project_storage = ProjectStorage(str(projects_dir), storage)
    backup_manager = BackupManager(str(base_path), str(base_path / "backups"))
    
    settings_data = storage.load("settings.json")
    if settings_data:
        settings = Settings.from_dict(settings_data)
    else:
        settings = Settings()
        settings.default_provider = os.getenv("LLM_PROVIDER", "ollama")
        settings.parallel_calls = int(os.getenv("PARALLEL", "3"))
        
        if os.getenv("OLLAMA_URL"):
            from backend.models.settings import AIProviderConfig
            settings.ai_providers["ollama"] = AIProviderConfig(
                provider="ollama",
                api_key=os.getenv("OLLAMA_API_KEY", ""),
                base_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
                model=os.getenv("OLLAMA_MODEL", "llama3.1:8b"),
            )
        
        for provider in ["openai", "anthropic", "gemini", "deepseek", "qwen", "nvidia", "sovereign"]:
            api_key = os.getenv(f"{provider.upper()}_API_KEY")
            if api_key:
                from backend.models.settings import AIProviderConfig
                settings.ai_providers[provider] = AIProviderConfig(
                    provider=provider,
                    api_key=api_key,
                    base_url=os.getenv(f"{provider.upper()}_BASE_URL", ""),
                    model=os.getenv(f"{provider.upper()}_MODEL", ""),
                )
        
        settings.projects_dir = os.getenv("PROJECTS_DIR", "./projects")
        settings.brand_profile = os.getenv("BRAND_PROFILE", settings.brand_profile)
        settings.auto_send = os.getenv("AUTO_SEND", "false").lower() == "true"
        settings.pm_review = os.getenv("PM_REVIEW", "true").lower() == "true"
        settings.coffee_seconds = int(os.getenv("COFFEE_SECONDS", "12"))
        settings.storage.save("settings.json", settings.to_dict())
    
    agent_manager = AgentManager(storage, settings)
    await agent_manager.initialize()
    
    general_manager = GeneralManager(agent_manager, settings, project_storage)
    await general_manager.start()
    
    collaboration_manager = CollaborationManager(agent_manager, settings)
    await collaboration_manager.start()
    
    app_state.update({
        "storage": storage,
        "project_storage": project_storage,
        "backup_manager": backup_manager,
        "settings": settings,
        "agent_manager": agent_manager,
        "general_manager": general_manager,
        "collaboration_manager": collaboration_manager,
        "static_dir": str(base_path / "static"),
    }
    
    logger.info("Tiny Office started successfully")
    yield
    
    logger.info("Shutting down Tiny Office...")
    await collaboration_manager.stop()
    await general_manager.stop()
    await agent_manager.shutdown()
    logger.info("Tiny Office shutdown complete")

# ============================================================================
# FastAPI App
# ============================================================================
app = FastAPI(
    title="Tiny Office",
    description="A multi-agent AI virtual office",
    version="2.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# Lifespan
# ============================================================================
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Tiny Office...")
    
    base_path = Path(__file__).parent.parent.parent
    projects_dir = base_path / "projects"
    projects_dir.mkdir(exist_ok=True)
    
    storage = JSONStorage(base_path, backup_dir=base_path / "backups")
    project_storage = ProjectStorage(str(projects_dir), storage)
    backup_manager = BackupManager(str(base_path), str(base_path / "backups"))
    
    settings_data = storage.load("settings.json")
    if settings_data:
        settings = Settings.from_dict(settings_data)
    else:
        settings = Settings()
        settings.default_provider = os.getenv("LLM_PROVIDER", "ollama")
        settings.parallel_calls = int(os.getenv("PARALLEL", "3"))
        
        if os.getenv("OLLAMA_URL"):
            from backend.models.settings import AIProviderConfig
            settings.ai_providers["ollama"] = AIProviderConfig(
                provider="ollama",
                api_key=os.getenv("OLLAMA_API_KEY", ""),
                base_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
                model=os.getenv("OLLAMA_MODEL", "llama3.1:8b"),
            )
        
        for provider in ["openai", "anthropic", "gemini", "deepseek", "qwen", "nvidia", "sovereign"]:
            api_key = os.getenv(f"{provider.upper()}_API_KEY")
            if api_key:
                from backend.models.settings import AIProviderConfig
                settings.ai_providers[provider] = AIProviderConfig(
                    provider=provider,
                    api_key=api_key,
                    base_url=os.getenv(f"{provider.upper()}_BASE_URL", ""),
                    model=os.getenv(f"{provider.upper()}_MODEL", ""),
                )
        
        settings.projects_dir = os.getenv("PROJECTS_DIR", "./projects")
        settings.brand_profile = os.getenv("BRAND_PROFILE", settings.brand_profile)
        settings.auto_send = os.getenv("AUTO_SEND", "false").lower() == "true"
        settings.pm_review = os.getenv("PM_REVIEW", "true").lower() == "true"
        settings.coffee_seconds = int(os.getenv("COFFEE_SECONDS", "12"))
        settings.storage.save("settings.json", settings.to_dict())
    
    agent_manager = AgentManager(storage, settings)
    await agent_manager.initialize()
    
    general_manager = GeneralManager(agent_manager, settings, project_storage)
    await general_manager.start()
    
    collaboration_manager = CollaborationManager(agent_manager, settings)
    await collaboration_manager.start()
    
    app_state.update({
        "storage": storage,
        "project_storage": project_storage,
        "backup_manager": backup_manager,
        "settings": settings,
        "agent_manager": agent_manager,
        "general_manager": general_manager,
        "collaboration_manager": collaboration_manager,
        "static_dir": str(base_path / "static"),
    }
    
    logger.info("Tiny Office started successfully")
    yield
    
    logger.info("Shutting down Tiny Office...")
    await collaboration_manager.stop()
    await general_manager.stop()
    await agent_manager.shutdown()
    logger.info("Tiny Office shutdown complete")

# ============================================================================
# FastAPI App
# ============================================================================
app = FastAPI(
    title="Tiny Office",
    description="A multi-agent AI virtual office",
    version="2.0.0",
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# API Routes - Secretary
# ============================================================================
@app.get("/api/state")
async def get_state(since: int = 0):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        return {"error": "Not initialized"}
    agents = agent_manager.list_agents()
    tasks = list(agent_manager.tasks.values())
    filtered_tasks = [t.to_dict() for t in tasks if t.updated_at.timestamp() > since]
    return {
        "agents": agents,
        "tasks": filtered_tasks,
        "timestamp": int(datetime.now().timestamp()),
    }

@app.post("/api/secretary")
async def secretary(request: Request):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    body = await request.json()
    return {"status": "ok", "message": "Secretary received request", "body": body}

@app.post("/api/pm")
async def pm(request: Request):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    body = await request.json()
    return {"status": "ok", "message": "PM received request", "body": body}

@app.post("/api/officeboy")
async def officeboy(request: Request):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    body = await request.json()
    return {"status": "ok", "message": "Office boy received request", "body": body}

# ============================================================================
# API Routes - Agents
# ============================================================================
class AgentCreate(BaseModel):
    id: str
    name: str
    role: str
    team: str
    personality: str
    avatar_config: Optional[Dict[str, Any]] = None
    ai_provider: Optional[str] = None
    ai_model: Optional[str] = None
    can_write_files: bool = False
    skills: List[str] = []
    mcp_tools: List[str] = []

class AgentUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    team: Optional[str] = None
    personality: Optional[str] = None
    avatar_config: Optional[Dict[str, Any]] = None
    ai_provider: Optional[str] = None
    ai_model: Optional[str] = None
    can_write_files: Optional[bool] = None
    skills: Optional[List[str]] = None
    mcp_tools: Optional[List[str]] = None
    status: Optional[str] = None

@app.get("/api/agents")
async def list_agents():
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    return agent_manager.list_agents()

@app.get("/api/agents/{agent_id}")
async def get_agent(agent_id: str):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    stats = agent_manager.get_agent_stats(agent_id)
    return stats

@app.post("/api/agents")
async def create_agent(agent_data: AgentCreate):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    try:
        agent = Agent(
            id=agent_data.id,
            name=agent_data.name,
            role=AgentRole(agent_data.role),
            team=AgentTeam(agent_data.team),
            personality=agent_data.personality,
            avatar_config=agent_data.avatar_config or {},
            ai_provider=agent_data.ai_provider,
            ai_model=agent_data.ai_model,
            can_write_files=agent_data.can_write_files,
            is_custom=True,
            skills=agent_data.skills,
            mcp_tools=agent_data.mcp_tools,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    if not agent_manager.add_custom_agent(agent):
        raise HTTPException(status_code=400, detail="Agent ID already exists")
    return agent.to_dict()

@app.patch("/api/agents/{agent_id}")
async def update_agent(agent_id: str, updates: AgentUpdate):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    update_dict = updates.model_dump(exclude_unset=True)
    if "role" in update_dict:
        from backend.models.agent import AgentRole
        update_dict["role"] = AgentRole(update_dict["role"])
    if "team" in update_dict:
        from backend.models.agent import AgentTeam
        update_dict["team"] = AgentTeam(update_dict["team"])
    if "status" in update_dict:
        update_dict["status"] = update_dict["status"]
    if not agent_manager.update_agent(agent_id, update_dict):
        raise HTTPException(status_code=404, detail="Agent not found or cannot update built-in agent")
    agent = agent_manager.get_agent(agent_id)
    return agent.to_dict()

@app.delete("/api/agents/{agent_id}")
async def delete_agent(agent_id: str):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    if not agent_manager.remove_agent(agent_id):
        raise HTTPException(status_code=404, detail="Agent not found or cannot delete built-in agent")
    return {"success": True}

@app.get("/api/agents/{agent_id}/stats")
async def get_agent_stats(agent_id: str):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    stats = agent_manager.get_agent_stats(agent_id)
    if not stats:
        raise HTTPException(status_code=404, detail="Agent not found")
    return stats

@app.get("/api/agents/{agent_id}/chat")
async def get_agent_chat(agent_id: str, limit: int = 50):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent_manager.get_chat_history(agent_id, limit)

@app.post("/api/agents/{agent_id}/pause")
async def pause_agent(agent_id: str):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    if not agent_manager.update_agent(agent_id, {"status": "paused"}):
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"success": True}

@app.post("/api/agents/{agent_id}/resume")
async def resume_agent(agent_id: str):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    if not agent_manager.update_agent(agent_id, {"status": "idle"}):
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"success": True}

# ============================================================================
# API Routes - Tasks
# ============================================================================
class TaskCreate(BaseModel):
    agent_id: str
    kind: str
    title: str
    text: str
    project_slug: Optional[str] = None
    meta: Optional[Dict[str, Any]] = None

@app.get("/api/tasks")
async def list_tasks(agent_id: Optional[str] = None, status: Optional[str] = None, limit: int = 100):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    tasks = list(agent_manager.tasks.values())
    if agent_id:
        tasks = [t for t in tasks if t.agent_id == agent_id]
    if status:
        tasks = [t for t in tasks if t.status.value == status]
    tasks.sort(key=lambda t: t.created_at, reverse=True)
    return [t.to_dict() for t in tasks[:limit]]

@app.get("/api/tasks/{task_id}")
async def get_task(task_id: int):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task.to_dict()

@app.post("/api/tasks")
async def create_task(task_data: TaskCreate):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    try:
        kind = TaskKind(task_data.kind)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid task kind")
    task = await agent_manager.assign_task(
        agent_id=task_data.agent_id,
        kind=kind,
        title=task_data.title,
        text=task_data.text,
        project_slug=task_data.project_slug,
        **(task_data.meta or {}),
    )
    if not task:
        raise HTTPException(status_code=400, detail="Could not assign task")
    return task.to_dict()

@app.post("/api/tasks/{task_id}/approve")
async def approve_task(task_id: int):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = TaskStatus.APPROVED
    task.updated_at = task.updated_at.__class__.now()
    await agent_manager._emit_event("task_approved", task.to_dict())
    return task.to_dict()

@app.post("/api/tasks/{task_id}/reject")
async def reject_task(task_id: int, feedback: str = ""):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = TaskStatus.REJECTED
    task.review_feedback = feedback
    task.updated_at = task.updated_at.__class__.now()
    revision = await agent_manager.assign_task(
        agent_id=task.agent_id,
        kind=TaskKind.FIX,
        title=f"Fix: {task.title}",
        text=f"Revision needed: {feedback}\n\nPrevious output: {task.output}",
        project_slug=task.project_slug,
        revision_of=task.id,
    )
    task.status = TaskStatus.NEEDS_REVISION
    task.revision_of = revision.id if revision else None
    return task.to_dict()

@app.get("/api/tasks/{task_id}/subtasks")
async def get_subtasks(task_id: int):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    subtasks = []
    for subtask_id in task.subtask_ids:
        subtask = agent_manager.get_task(subtask_id)
        if subtask:
            subtasks.append(subtask.to_dict())
    return subtasks

# ============================================================================
# API Routes - Projects
# ============================================================================
class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    url: str = ""

@app.get("/api/projects")
async def list_projects():
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    return project_storage.list_projects()

@app.get("/api/projects/{slug}")
async def get_project(slug: str):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project.to_dict()

@app.post("/api/projects")
async def create_project(project_data: ProjectCreate):
    project_storage = app_state.get("project_storage")
    agent_manager = app_state.get("agent_manager")
    if not project_storage or not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    slug = re.sub(r'[^a-z0-9]+', '-', project_data.name.lower()).strip('-')
    existing = project_storage.load_project(slug)
    if existing:
        raise HTTPException(status_code=400, detail="Project slug already exists")
    project = Project(
        slug=slug,
        name=project_data.name,
        description=project_data.description,
        url=project_data.url,
    )
    if project_storage.save_project(project):
        if agent_manager:
            await agent_manager.assign_task(
                agent_id="ollie",
                kind="chore",
                title=f"Set up project: {project_data.name}",
                text=f"Initialize project folder structure for '{project_data.name}'",
                project_slug=slug,
            )
    return project.to_dict()

@app.patch("/api/projects/{slug}")
async def update_project(slug: str, updates: Dict[str, Any]):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    for key, value in updates.items():
        if hasattr(project, key) and key not in ("slug", "created_at"):
            setattr(project, key, value)
    project.updated_at = project.updated_at.__class__.now()
    project_storage.save_project(project)
    return project.to_dict()

@app.get("/api/projects/{slug}/files")
async def list_project_files(slug: str, limit: int = 400):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    tree = project_storage.get_file_tree(slug, limit)
    return tree

@app.get("/api/projects/{slug}/file")
async def get_project_file(slug: str, path: str):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    content = project_storage.get_project_file(slug, path)
    if content is None:
        raise HTTPException(status_code=404, detail="File not found")
    return {"content": content}

# ============================================================================
# API Routes - Settings
# ============================================================================
@app.get("/api/settings")
async def get_settings():
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    return settings.mask_secrets()

@app.post("/api/settings")
async def save_settings(updates: Dict[str, Any]):
    settings = app_state.get("settings")
    storage = app_state.get("storage")
    if not settings or not storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    for key, value in updates.items():
        if hasattr(settings, key):
            if key == "ai_providers" and isinstance(value, dict):
                settings.ai_providers = {
                    k: AIProviderConfig.from_dict(v) for k, v in value.items()
                }
            else:
                setattr(settings, key, value)
    settings.updated_at = settings.updated_at.__class__.now()
    if storage.save("settings.json", settings.to_dict()):
        return settings.mask_secrets()
    else:
        raise HTTPException(status_code=500, detail="Failed to save settings")

@app.get("/api/models")
async def list_models(provider: str):
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    provider_config = settings.ai_providers.get(provider)
    if not provider_config or not provider_config.enabled:
        raise HTTPException(status_code=400, detail="Provider not configured")
    if not provider_config.api_key and provider != "ollama":
        raise HTTPException(status_code=400, detail="API key not set")
    try:
        provider_instance = AIProviderFactory.create(
            provider,
            api_key=provider_config.api_key,
            base_url=provider_config.base_url,
            model=provider_config.model,
        )
        models = await provider_instance.list_models()
        return {"models": models}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/test/{what}")
async def test_connection(what: str):
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    if what not in settings.ai_providers:
        raise HTTPException(status_code=404, detail="Provider not found")
    provider_config = settings.ai_providers[what]
    if not provider_config.enabled:
        raise HTTPException(status_code=400, detail="Provider disabled")
    try:
        provider_instance = AIProviderFactory.create(
            what,
            api_key=provider_config.api_key,
            base_url=provider_config.base_url,
            model=provider_config.model,
        )
        success = await provider_instance.test_connection()
        return {"success": success}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/api/pull")
async def pull_model(model: str = ""):
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    if settings.default_provider != "ollama":
        raise HTTPException(status_code=400, detail="Only Ollama supports model pulling")
    ollama_config = settings.ai_providers.get("ollama")
    if not ollama_config:
        raise HTTPException(status_code=400, detail="Ollama not configured")
    from backend.ai_providers.ollama import OllamaProvider
    provider = OllamaProvider(
        api_key=ollama_config.api_key,
        base_url=ollama_config.base_url,
        model=ollama_config.model,
    )
    target_model = model or ollama_config.model
    success = await provider.pull_model(target_model)
    if success:
        models = await provider.list_models()
        ollama_config.available_models = models
        return {"success": True, "models": models}
    else:
        raise HTTPException(status_code=500, detail="Failed to pull model")

# ============================================================================
# API Routes - Health
# ============================================================================
@app.get("/api/health")
async def health():
    agent_manager = app_state.get("agent_manager")
    general_manager = app_state.get("general_manager")
    project_storage = app_state.get("project_storage")
    checks = {
        "agent_manager": agent_manager is not None,
        "general_manager": general_manager is not None,
        "project_storage": project_storage is not None,
    }
    settings = app_state.get("settings")
    if settings:
        for name, config in settings.ai_providers.items():
            if config.enabled:
                try:
                    provider_instance = AIProviderFactory.create(
                        name,
                        api_key=config.api_key,
                        base_url=config.base_url,
                        model=config.model,
                    )
                    checks[f"provider_{name}"] = await provider_instance.test_connection()
                except Exception:
                    checks[f"provider_{name}"] = False
    all_healthy = all(checks.values())
    return {
        "status": "healthy" if all_healthy else "degraded",
        "checks": checks,
        "timestamp": datetime.now().isoformat(),
    }

@app.get("/api/health/detailed")
async def detailed_health():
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

# ============================================================================
# Serve static files (Three.js frontend)
# ============================================================================
@app.get("/")
async def index():
    static_dir = app_state.get("static_dir", "static")
    return FileResponse(os.path.join(static_dir, "index.html"))

# For Cloudflare Pages Functions - the app is automatically served
# The FastAPI app is already created above and will be served by Cloudflare Pages Functions
