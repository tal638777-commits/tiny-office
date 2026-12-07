"""Tiny Office - Main Application Entry Point for Cloudflare Workers"""
import os
import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from .models.settings import Settings
from .storage.json_storage import JSONStorage
from .storage.project_storage import ProjectStorage
from .storage.backup_manager import BackupManager
from .agents.manager import AgentManager
from .agents.general_manager import GeneralManager
from .agents.collaboration import CollaborationManager
from .api_routes import main_router, agents_router, tasks_router, projects_router, settings_router, health_router

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

# Global state
app_state = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager"""
    logger.info("Starting Tiny Office...")
    
    # Initialize base paths
    base_path = Path(os.path.dirname(os.path.abspath(__file__))).parent
    projects_dir = base_path / "projects"
    projects_dir.mkdir(exist_ok=True)
    
    # Initialize storage
    storage = JSONStorage(base_path, backup_dir=base_path / "backups")
    project_storage = ProjectStorage(str(projects_dir), storage)
    backup_manager = BackupManager(str(base_path), str(base_path / "backups"))
    
    # Load or create settings
    settings_data = storage.load("settings.json")
    if settings_data:
        settings = Settings.from_dict(settings_data)
    else:
        settings = Settings()
        # Load from environment
        settings.default_provider = os.getenv("LLM_PROVIDER", "ollama")
        settings.parallel_calls = int(os.getenv("PARALLEL", "3"))
        
        # Ollama
        if os.getenv("OLLAMA_URL"):
            settings.ai_providers["ollama"] = settings.ai_providers.get("ollama", type("", (), {})())
            from .models.settings import AIProviderConfig
            settings.ai_providers["ollama"] = AIProviderConfig(
                provider="ollama",
                api_key=os.getenv("OLLAMA_API_KEY", ""),
                base_url=os.getenv("OLLAMA_URL", "http://localhost:11434"),
                model=os.getenv("OLLAMA_MODEL", "llama3.1:8b"),
            )
        
        # Other providers
        for provider in ["openai", "anthropic", "gemini", "deepseek", "qwen", "nvidia", "sovereign"]:
            api_key = os.getenv(f"{provider.upper()}_API_KEY")
            if api_key:
                from .models.settings import AIProviderConfig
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
        
        storage.save("settings.json", settings.to_dict())
    
    # Initialize managers
    agent_manager = AgentManager(storage, settings)
    await agent_manager.initialize()
    
    general_manager = GeneralManager(agent_manager, settings, project_storage)
    await general_manager.start()
    
    collaboration_manager = CollaborationManager(agent_manager, settings)
    await collaboration_manager.start()
    
    # Store in app state
    app_state.update({
        "storage": storage,
        "project_storage": project_storage,
        "backup_manager": backup_manager,
        "settings": settings,
        "agent_manager": agent_manager,
        "general_manager": general_manager,
        "collaboration_manager": collaboration_manager,
        "static_dir": str(Path(__file__).parent.parent / "static"),
    })
    
    # Set app state for routers (each module defines its own module-level set_app_state)
    from .api_routes import main as main_mod
    from .api_routes import agents as agents_mod
    from .api_routes import tasks as tasks_mod
    from .api_routes import projects as projects_mod
    from .api_routes import settings as settings_mod
    from .api_routes import health as health_mod
    main_mod.set_app_state(app_state)
    agents_mod.set_app_state(app_state)
    tasks_mod.set_app_state(app_state)
    projects_mod.set_app_state(app_state)
    settings_mod.set_app_state(app_state)
    health_mod.set_app_state(app_state)
    
    logger.info("Tiny Office started successfully")
    
    yield
    
    # Shutdown
    logger.info("Shutting down Tiny Office...")
    await collaboration_manager.stop()
    await general_manager.stop()
    await agent_manager.shutdown()
    logger.info("Tiny Office shutdown complete")


def create_app() -> FastAPI:
    """Create and configure the FastAPI application"""
    app = FastAPI(
        title="Tiny Office",
        description="A multi-agent AI virtual office",
        version="2.0.0",
        lifespan=lifespan,
    )
    
    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include routers
    app.include_router(main_router)
    app.include_router(agents_router)
    app.include_router(tasks_router)
    app.include_router(projects_router)
    app.include_router(settings_router)
    app.include_router(health_router)
    
    return app


def create_app() -> FastAPI:
    """Create and configure the FastAPI application"""
    app = FastAPI(
        title="Tiny Office",
        description="A multi-agent AI virtual office",
        version="2.0.0",
        lifespan=lifespan,
    )
    
    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include routers
    app.include_router(main_router)
    app.include_router(agents_router)
    app.include_router(tasks_router)
    app.include_router(projects_router)
    app.include_router(settings_router)
    app.include_router(health_router)
    
    return app


app = create_app()

# Export for Cloudflare Workers
try:
    from workers.asgi import entrypoint
    worker = entrypoint(app)
    
    export = {
        "fetch": worker.fetch,
        "scheduled": worker.scheduled,
        "queue": worker.queue,
    }
except ImportError:
    # Fallback for local development
    pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
