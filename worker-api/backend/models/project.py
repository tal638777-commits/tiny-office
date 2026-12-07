"""Project models for Tiny Office"""
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, List
from datetime import datetime


@dataclass
class ProjectFile:
    path: str
    content: str
    size: int
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "path": self.path,
            "content": self.content,
            "size": self.size,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }


@dataclass
class Project:
    slug: str
    name: str
    description: str = ""
    url: str = ""
    files: Dict[str, ProjectFile] = field(default_factory=dict)
    docs: Dict[str, str] = field(default_factory=dict)  # path -> markdown content
    task_log: List[Dict[str, Any]] = field(default_factory=list)
    meta: Dict[str, Any] = field(default_factory=dict)
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "slug": self.slug,
            "name": self.name,
            "description": self.description,
            "url": self.url,
            "files": {k: v.to_dict() for k, v in self.files.items()},
            "docs": self.docs,
            "task_log": self.task_log,
            "meta": self.meta,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Project":
        project = cls(
            slug=data["slug"],
            name=data["name"],
            description=data.get("description", ""),
            url=data.get("url", ""),
            docs=data.get("docs", {}),
            task_log=data.get("task_log", []),
            meta=data.get("meta", {}),
        )
        if "files" in data:
            project.files = {
                k: ProjectFile(
                    path=v["path"],
                    content=v["content"],
                    size=v["size"],
                    created_at=datetime.fromisoformat(v["created_at"]),
                    updated_at=datetime.fromisoformat(v["updated_at"]),
                )
                for k, v in data["files"].items()
            }
        for field_name in ["created_at", "updated_at"]:
            if data.get(field_name):
                setattr(project, field_name, datetime.fromisoformat(data[field_name]))
        return project