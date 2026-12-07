"""Main API routes"""
from fastapi import APIRouter, Request, Response
from fastapi.responses import FileResponse
import os

router = APIRouter()

# This will be set by the main app
app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


@router.get("/")
async def index():
    """Serve the main UI"""
    static_dir = app_state.get("static_dir", "static")
    return FileResponse(os.path.join(static_dir, "index.html"))


@router.get("/api/state")
async def get_state(since: int = 0):
    """Get current office state"""
    agent_manager = app_state.get("agent_manager")
    general_manager = app_state.get("general_manager")
    
    if not agent_manager:
        return {"error": "Not initialized"}
    
    agents = agent_manager.list_agents()
    tasks = list(agent_manager.tasks.values())
    
    # Filter tasks by timestamp
    filtered_tasks = [t.to_dict() for t in tasks if t.updated_at.timestamp() > since]
    
    return {
        "agents": agents,
        "tasks": filtered_tasks,
        "timestamp": int(datetime.now().timestamp()),
    }


@router.get("/api/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}


from datetime import datetime