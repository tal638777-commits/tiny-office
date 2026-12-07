"""Chat models for Tiny Office"""
from dataclasses import dataclass, field
from typing import Optional, Dict, Any
from datetime import datetime


@dataclass
class ChatMessage:
    id: int
    agent_id: str
    role: str  # user, assistant, system
    content: str
    project_slug: Optional[str] = None
    task_id: Optional[int] = None
    meta: Dict[str, Any] = field(default_factory=dict)
    created_at: datetime = field(default_factory=datetime.now)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "agent_id": self.agent_id,
            "role": self.role,
            "content": self.content,
            "project_slug": self.project_slug,
            "task_id": self.task_id,
            "meta": self.meta,
            "created_at": self.created_at.isoformat(),
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "ChatMessage":
        msg = cls(
            id=data["id"],
            agent_id=data["agent_id"],
            role=data["role"],
            content=data["content"],
            project_slug=data.get("project_slug"),
            task_id=data.get("task_id"),
            meta=data.get("meta", {}),
        )
        if "created_at" in data:
            msg.created_at = datetime.fromisoformat(data["created_at"])
        return msg