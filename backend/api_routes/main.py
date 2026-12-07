"""Main API routes"""
from fastapi import APIRouter, Request, Response, HTTPException
from fastapi.responses import FileResponse
from datetime import datetime
import os

router = APIRouter()

# This will be set by the main app
app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


def _map_task_status(backend_status: str) -> str:
    """Map backend task status to frontend expected status"""
    mapping = {
        "pending": "queued",
        "assigned": "waiting",
        "in_progress": "working",
        "delivered": "review",
        "under_review": "review",
        "approved": "done",
        "rejected": "rejected",
        "needs_revision": "working",
        "failed": "error",
    }
    return mapping.get(backend_status, backend_status)


def _map_agent_status(backend_status: str) -> str:
    """Map backend agent status to frontend expected status"""
    mapping = {
        "idle": "idle",
        "working": "working",
        "coffee_break": "coffee",
        "paused": "idle",
    }
    return mapping.get(backend_status, backend_status)


def _transform_task_for_frontend(task: dict) -> dict:
    """Transform backend task dict to frontend expected format"""
    # Map status
    frontend_status = _map_task_status(task.get("status", "pending"))
    
    # Create transformed task with frontend-expected fields
    return {
        "id": task.get("id"),
        "agent": task.get("agent_id"),
        "title": task.get("title"),
        "status": frontend_status,
        "ts": task.get("created_at"),
        "finished": task.get("delivered_at") or task.get("reviewed_at"),
        "project": task.get("project_slug"),
        "output": task.get("output"),
        "files": task.get("meta", {}).get("files", []),
        "review": {
            "approved": task.get("status") == "approved",
            "feedback": task.get("review_feedback", ""),
            "score": task.get("review_score"),
        } if task.get("status") in ("approved", "rejected", "under_review") else None,
        "revision": task.get("revision_of"),
        "hidden": False,
        "meta": {
            "via": task.get("meta", {}).get("via"),
            "kind": task.get("kind"),
        },
    }


def _transform_agent_for_frontend(agent: dict) -> dict:
    """Transform backend agent dict to frontend expected format"""
    return {
        "id": agent.get("id"),
        "name": agent.get("name"),
        "role": agent.get("role"),
        "team": agent.get("team"),
        "status": _map_agent_status(agent.get("status", "idle")),
        "current_task_id": agent.get("current_task_id"),
    }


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
    
    # Transform for frontend
    transformed_agents = [_transform_agent_for_frontend(a) for a in agents]
    transformed_tasks = [_transform_task_for_frontend(t) for t in filtered_tasks]
    
    # Generate event_id (simple incrementing counter for now)
    event_id = int(datetime.now().timestamp() * 1000)
    
    # Create events from recent task changes (simplified)
    events = []
    for task in filtered_tasks:
        events.append({
            "id": event_id,
            "type": "task_update",
            "task": _transform_task_for_frontend(task),
            "timestamp": int(task.get("updated_at", datetime.now()).timestamp() if isinstance(task.get("updated_at"), str) else datetime.now().timestamp()),
        })
        event_id += 1
    
    return {
        "agents": transformed_agents,
        "tasks": transformed_tasks,
        "events": events,
        "event_id": event_id,
        "timestamp": int(datetime.now().timestamp()),
    }


@router.get("/api/board")
async def get_board():
    """Get board data for Kanban and Calendar views"""
    agent_manager = app_state.get("agent_manager")
    project_storage = app_state.get("project_storage")
    
    if not agent_manager or not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    from ..models.task import TaskStatus
    
    tasks = list(agent_manager.tasks.values())
    projects = project_storage.list_projects()
    
    # Transform tasks for frontend
    transformed_tasks = [_transform_task_for_frontend(t.to_dict()) for t in tasks]
    
    # Transform projects for frontend
    transformed_projects = []
    for project in projects:
        project_tasks = [t for t in transformed_tasks if t.get("project") == project.get("slug")]
        transformed_projects.append({
            "slug": project.get("slug"),
            "name": project.get("name"),
            "description": project.get("description"),
            "url": project.get("url"),
            "tasks": len(project_tasks),
            "counts": {
                "queued": len([t for t in project_tasks if t.get("status") == "queued"]),
                "working": len([t for t in project_tasks if t.get("status") == "working"]),
                "review": len([t for t in project_tasks if t.get("status") == "review"]),
                "done": len([t for t in project_tasks if t.get("status") == "done"]),
                "rejected": len([t for t in project_tasks if t.get("status") == "rejected"]),
            },
            "created_at": project.get("created_at"),
            "updated_at": project.get("updated_at"),
        })
    
    return {
        "tasks": transformed_tasks,
        "projects": transformed_projects,
        "timestamp": int(datetime.now().timestamp()),
    }


@router.get("/api/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}
