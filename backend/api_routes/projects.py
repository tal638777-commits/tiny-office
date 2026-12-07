"""Projects API routes"""
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
import os
from pathlib import Path

from ..auth import require_admin

router = APIRouter()

app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    url: str = ""


def _safe_join(base: Path, path: str) -> Path:
    """Safely join path to base, preventing directory traversal"""
    base = base.resolve()
    target = (base / path).resolve()
    if not target.is_relative_to(base):
        raise HTTPException(status_code=400, detail="Invalid path: directory traversal not allowed")
    return target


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
async def create_project(project_data: ProjectCreate, admin: bool = Depends(require_admin)):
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
async def update_project(slug: str, updates: Dict[str, Any], admin: bool = Depends(require_admin)):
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
    
    # Validate path to prevent directory traversal
    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Validate path
    if not path or ".." in path or path.startswith("/"):
        raise HTTPException(status_code=400, detail="Invalid path")
    
    # Check if file exists in project
    if path not in project.files:
        raise HTTPException(status_code=404, detail="File not found")
    
    content = project_storage.get_project_file(slug, path)
    if content is None:
        raise HTTPException(status_code=404, detail="File not found")
    
    return {"content": content}


@router.post("/api/projects/{slug}/reveal")
async def reveal_project(slug: str, admin: bool = Depends(require_admin)):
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


# Store pending file extractions (in production, use a proper queue)
_pending_file_extractions = []


def add_file_extraction(task_id: int, project_slug: str, files: list):
    """Add file extraction to be processed"""
    _pending_file_extractions.append({
        "task_id": task_id,
        "project_slug": project_slug,
        "files": files,
    })


def get_pending_file_extractions() -> list:
    """Get and clear pending file extractions"""
    global _pending_file_extractions
    extractions = _pending_file_extractions
    _pending_file_extractions = []
    return extractions


@router.post("/api/projects/{slug}/save-files")
async def save_extracted_files(slug: str, admin: bool = Depends(require_admin)):
    """Save extracted files to project"""
    project_storage = app_state.get("project_storage")
    if not project_storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    project = project_storage.load_project(slug)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    extractions = get_pending_file_extractions()
    project_extractions = [e for e in extractions if e["project_slug"] == slug]
    
    if not project_extractions:
        return {"saved": 0, "message": "No pending files for this project"}
    
    saved_count = 0
    for extraction in project_extractions:
        for file_info in extraction["files"]:
            rel_path = file_info["path"]
            content = file_info["content"]
            
            # Validate path
            if ".." in rel_path or rel_path.startswith("/"):
                continue
            
            # Add to project
            from ..models.project import ProjectFile
            project.files[rel_path] = ProjectFile(
                path=rel_path,
                content=content,
                size=len(content.encode('utf-8')),
            )
            saved_count += 1
    
    # Save project
    project.updated_at = project.updated_at.__class__.now()
    project_storage.save_project(project)
    
    return {"saved": saved_count, "message": f"Saved {saved_count} files to project"}


import re
