"""Tasks API routes"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

router = APIRouter()

app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


class TaskCreate(BaseModel):
    # Frontend-compatible fields
    agent: Optional[str] = None
    agent_id: Optional[str] = None
    text: Optional[str] = None
    title: Optional[str] = None
    kind: Optional[str] = None
    project: Optional[str] = None
    project_slug: Optional[str] = None
    new_project: Optional[str] = None
    image_url: Optional[str] = None
    meta: Optional[Dict[str, Any]] = None


@router.get("/api/tasks")
async def list_tasks(agent_id: Optional[str] = None, status: Optional[str] = None, limit: int = 100):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    tasks = list(agent_manager.tasks.values())
    
    if agent_id:
        tasks = [t for t in tasks if t.agent_id == agent_id]
    if status:
        from ..models.task import TaskStatus
        # Map frontend status to backend status
        status_map = {
            "queued": "pending",
            "waiting": "assigned",
            "working": "in_progress",
            "review": "delivered",
            "done": "approved",
            "rejected": "rejected",
            "error": "failed",
        }
        backend_status = status_map.get(status, status)
        tasks = [t for t in tasks if t.status.value == backend_status]
    
    # Sort by created_at descending
    tasks.sort(key=lambda t: t.created_at, reverse=True)
    
    return [t.to_dict() for t in tasks[:limit]]


@router.get("/api/tasks/{task_id}")
async def get_task(task_id: int):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    return task.to_dict()


@router.post("/api/tasks")
async def create_task(task_data: TaskCreate):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    from ..models.task import TaskKind, TaskStatus
    
    # Handle frontend-compatible field names
    agent_id = task_data.agent or task_data.agent_id
    text = task_data.text or ""
    title = task_data.title or text[:50] if text else "Untitled Task"
    kind_str = task_data.kind or "routine"
    project_slug = task_data.project or task_data.project_slug
    
    # Handle new project creation
    if task_data.new_project and not project_slug:
        import re
        project_slug = re.sub(r'[^a-z0-9]+', '-', task_data.new_project.lower()).strip('-')
        # Create the project
        project_storage = app_state.get("project_storage")
        if project_storage:
            from ..models.project import Project
            existing = project_storage.load_project(project_slug)
            if not existing:
                project = Project(
                    slug=project_slug,
                    name=task_data.new_project,
                    description="",
                    url="",
                )
                project_storage.save_project(project)
    
    # Handle image_url in meta
    meta = task_data.meta or {}
    if task_data.image_url:
        meta["image_url"] = task_data.image_url
    
    try:
        kind = TaskKind(kind_str)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid task kind")
    
    if not agent_id:
        raise HTTPException(status_code=400, detail="agent_id is required")
    
    task = await agent_manager.assign_task(
        agent_id=agent_id,
        kind=kind,
        title=title,
        text=text,
        project_slug=project_slug,
        **(meta or {}),
    )
    
    if not task:
        raise HTTPException(status_code=400, detail="Could not assign task")
    
    return task.to_dict()


@router.post("/api/tasks/{task_id}/approve")
async def approve_task(task_id: int):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.status = task.status.__class__.APPROVED
    task.updated_at = task.updated_at.__class__.now()
    
    # Notify agent
    await agent_manager._emit_event("task_approved", task.to_dict())
    
    return task.to_dict()


@router.post("/api/tasks/{task_id}/reject")
async def reject_task(task_id: int, feedback: str = ""):
    agent_manager = app_state.get("agent_manager")
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    task = agent_manager.get_task(task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task.status = task.status.__class__.REJECTED
    task.review_feedback = feedback
    task.updated_at = task.updated_at.__class__.now()
    
    # Create revision task
    revision = await agent_manager.assign_task(
        agent_id=task.agent_id,
        kind=task.kind.__class__.FIX,
        title=f"Fix: {task.title}",
        text=f"Revision needed: {feedback}\n\nPrevious output: {task.output}",
        project_slug=task.project_slug,
        revision_of=task.id,
    )
    
    task.status = task.status.__class__.NEEDS_REVISION
    task.revision_of = revision.id if revision else None
    
    return task.to_dict()


@router.get("/api/tasks/{task_id}/subtasks")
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
