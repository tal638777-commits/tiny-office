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
    agent_id: str
    kind: str
    title: str
    text: str
    project_slug: Optional[str] = None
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
        tasks = [t for t in tasks if t.status.value == status]
    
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