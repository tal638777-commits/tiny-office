"""Projects API routes"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

router = APIRouter()

app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    url: str = ""


@router.get("/api/projects")
async def list_projects():
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    return project_storage.list_projects()


@router.get("/api/projects/{slug}")
async def get_project(slug: str):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    return project.to_dict()


@router.post("/api/projects")
async def create_project(project_data: ProjectCreate):
    project_storage = app_state.get("project_storage")
    agent_manager = app_state.get("agent_manager")
    if not project_storage or not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    # Generate slug from name
    import re
    slug = re.sub(r'[^a-z0-9]+', '-', project_data.name.lower()).strip('-')
    
    # Check if exists
    existing = project_storage.load_project(slug)
    if existing:
        raise HTTPException(status_code=400, detail="Project slug already exists")
    
    from ..models.project import Project
    project = Project(
        slug=slug,
        name=project_data.name,
        description=project_data.description,
        url=project_data.url,
    )
    
    if project_storage.save_project(project):
        # Create a task for Ollie to set up the project
        if agent_manager:
            await agent_manager.assign_task(
                agent_id="ollie",
                kind="chore",
                title=f"Set up project: {project_data.name}",
                text=f"Initialize project folder structure for '{project_data.name}'",
                project_slug=slug,
            )
    
    return project.to_dict()


@router.patch("/api/projects/{slug}")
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


@router.get("/api/projects/{slug}/files")
async def list_project_files(slug: str, limit: int = 400):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    tree = project_storage.get_file_tree(slug, limit)
    return tree


@router.get("/api/projects/{slug}/file")
async def get_project_file(slug: str, path: str):
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    content = project_storage.get_project_file(slug, path)
    if content is None:
        raise HTTPException(status_code=404, detail="File not found")
    
    return {"content": content}


@router.post("/api/projects/{slug}/reveal")
async def reveal_project(slug: str):
    """Reveal project folder in file manager (OS-specific)"""
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    import subprocess
    import sys
    project_path = project_storage.projects_dir / slug
    
    try:
        if sys.platform == "win32":
            subprocess.run(["explorer", str(project_path)], check=False)
        elif sys.platform == "darwin":
            subprocess.run(["open", str(project_path)], check=False)
        else:
            subprocess.run(["xdg-open", str(project_path)], check=False)
        return {"success": True}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


import re