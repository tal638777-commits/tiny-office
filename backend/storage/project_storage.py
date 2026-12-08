"""Project file storage for Tiny Office"""
import os
import shutil
import posixpath
from pathlib import Path
from typing import Dict, List, Optional, Any
from datetime import datetime

from .json_storage import JSONStorage
from ..models.project import Project, ProjectFile


class ProjectStorage:
    """Manages project folders and files"""

    def __init__(self, projects_dir: str, storage: JSONStorage):
        self.projects_dir = Path(projects_dir).resolve()
        self.projects_dir.mkdir(parents=True, exist_ok=True)
        self.storage = storage

    def _get_project_path(self, slug: str) -> Path:
        return self.projects_dir / slug

    def _validate_relative_path(self, rel_path: str) -> str:
        """Validate and normalize a relative path to prevent path traversal."""
        # Normalize the path
        normalized = posixpath.normpath(rel_path)
        # Reject absolute paths
        if normalized.startswith('/') or normalized.startswith('\\'):
            raise ValueError(f"Invalid path: {rel_path} - absolute paths not allowed")
        # Reject path traversal
        if '..' in normalized.split('/'):
            raise ValueError(f"Invalid path: {rel_path} - path traversal not allowed")
        # Reject null bytes
        if '\x00' in normalized:
            raise ValueError(f"Invalid path: {rel_path} - null bytes not allowed")
        return normalized

    def load_project(self, slug: str) -> Optional[Project]:
        """Load project from disk"""
        project_path = self._get_project_path(slug)
        if not project_path.exists():
            return None

        # Load project meta
        meta_file = project_path / "project.json"
        if meta_file.exists():
            import json
            with open(meta_file, 'r', encoding='utf-8') as f:
                data = json.load(f)
            return Project.from_dict(data)
        return None

    def save_project(self, project: Project) -> bool:
        """Save project to disk"""
        project_path = self._get_project_path(project.slug)
        project_path.mkdir(parents=True, exist_ok=True)

        # Save project meta
        meta_file = project_path / "project.json"
        import json
        with open(meta_file, 'w', encoding='utf-8') as f:
            json.dump(project.to_dict(), f, ensure_ascii=False, indent=2, default=str)

        # Save individual files
        for rel_path, project_file in project.files.items():
            safe_path = self._validate_relative_path(rel_path)
            file_path = project_path / safe_path
            # Ensure the resolved path is within the project directory
            resolved = file_path.resolve()
            if not str(resolved).startswith(str(project_path.resolve())):
                raise ValueError(f"File path escapes project directory: {rel_path}")
            file_path.parent.mkdir(parents=True, exist_ok=True)
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(project_file.content)

        # Save docs
        docs_dir = project_path / "docs"
        docs_dir.mkdir(exist_ok=True)
        for doc_path, content in project.docs.items():
            safe_doc_path = self._validate_relative_path(doc_path)
            doc_file = docs_dir / safe_doc_path
            resolved = doc_file.resolve()
            if not str(resolved).startswith(str(docs_dir.resolve())):
                raise ValueError(f"Doc path escapes docs directory: {doc_path}")
            doc_file.parent.mkdir(parents=True, exist_ok=True)
            with open(doc_file, 'w', encoding='utf-8') as f:
                f.write(content)

        # Update README
        self._write_readme(project)

        return True

    def _write_readme(self, project: Project):
        """Generate and write README.md"""
        readme_path = self._get_project_path(project.slug) / "README.md"
        lines = [
            f"# {project.name}",
            "",
            project.description or "No description provided.",
            "",
            f"**URL:** {project.url}" if project.url else "",
            "",
            "## Task Log",
            "",
        ]
        for entry in project.task_log:
            lines.append(f"- [{entry.get('timestamp', '')}] {entry.get('agent', '')}: {entry.get('action', '')}")

        content = "\n".join(filter(None, lines))
        with open(readme_path, 'w', encoding='utf-8') as f:
            f.write(content)

    def list_projects(self) -> List[Dict[str, Any]]:
        """List all projects with basic info"""
        projects = []
        for item in self.projects_dir.iterdir():
            if item.is_dir():
                project = self.load_project(item.name)
                if project:
                    projects.append({
                        "slug": project.slug,
                        "name": project.name,
                        "description": project.description,
                        "url": project.url,
                        "file_count": len(project.files),
                        "created_at": project.created_at.isoformat(),
                        "updated_at": project.updated_at.isoformat(),
                    })
        return sorted(projects, key=lambda p: p["updated_at"], reverse=True)

    def delete_project(self, slug: str) -> bool:
        """Delete a project folder"""
        project_path = self._get_project_path(slug)
        if project_path.exists():
            shutil.rmtree(project_path)
            return True
        return False

    def get_project_file(self, slug: str, rel_path: str) -> Optional[str]:
        """Get a single file from a project"""
        project = self.load_project(slug)
        if not project:
            return None
        safe_path = self._validate_relative_path(rel_path)
        if safe_path in project.files:
            return project.files[safe_path].content
        return None

    def get_file_tree(self, slug: str, limit: int = 400) -> List[Dict[str, Any]]:
        """Get file tree for a project"""
        project_path = self._get_project_path(slug)
        if not project_path.exists():
            return []

        tree = []
        for file_path in project_path.rglob("*"):
            if file_path.is_file():
                rel = file_path.relative_to(project_path)
                stat = file_path.stat()
                tree.append({
                    "path": str(rel),
                    "size": stat.st_size,
                    "modified": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                })
                if len(tree) >= limit:
                    break
        return tree
