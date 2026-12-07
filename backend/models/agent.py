"""Agent models for Tiny Office"""
from enum import Enum
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, List
from datetime import datetime


class AgentTeam(str, Enum):
    """Team/department assignments"""
    STAFF = "staff"
    MARKETING = "marketing"
    CREATIVE = "creative"
    DEV = "dev"
    MANAGEMENT = "management"


class AgentRole(str, Enum):
    """Built-in agent roles"""
    SECRETARY = "secretary"
    PROJECT_MANAGER = "project_manager"
    OFFICE_BOY = "office_boy"
    GENERAL_MANAGER = "general_manager"
    MARKETING_STRATEGIST = "marketing_strategist"
    EMAIL_MANAGER = "email_manager"
    WHATSAPP_SUPPORT = "whatsapp_support"
    INSTAGRAM_CREATOR = "instagram_creator"
    CONTENT_WRITER = "content_writer"
    SEO_SPECIALIST = "seo_specialist"
    ADS_ANALYTICS = "ads_analytics"
    VIDEO_EDITOR = "video_editor"
    GRAPHIC_DESIGNER = "graphic_designer"
    MOBILE_DEVELOPER = "mobile_developer"
    WEB_DEVELOPER = "web_developer"
    CUSTOM = "custom"


@dataclass
class Agent:
    """Represents an AI agent/employee in the office"""
    id: str
    name: str
    role: AgentRole
    team: AgentTeam
    personality: str
    avatar_config: Dict[str, Any] = field(default_factory=dict)
    ai_provider: Optional[str] = None
    ai_model: Optional[str] = None
    can_write_files: bool = False
    is_custom: bool = False
    skills: List[str] = field(default_factory=list)
    mcp_tools: List[str] = field(default_factory=list)
    memory: Dict[str, Any] = field(default_factory=dict)
    status: str = "idle"  # idle, working, coffee_break, paused
    current_task_id: Optional[int] = None
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)
    
    # Statistics
    tasks_completed: int = 0
    tasks_failed: int = 0
    total_api_calls: int = 0
    estimated_cost: float = 0.0
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "role": self.role.value,
            "team": self.team.value,
            "personality": self.personality,
            "avatar_config": self.avatar_config,
            "ai_provider": self.ai_provider,
            "ai_model": self.ai_model,
            "can_write_files": self.can_write_files,
            "is_custom": self.is_custom,
            "skills": self.skills,
            "mcp_tools": self.mcp_tools,
            "memory": self.memory,
            "status": self.status,
            "current_task_id": self.current_task_id,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
            "tasks_completed": self.tasks_completed,
            "tasks_failed": self.tasks_failed,
            "total_api_calls": self.total_api_calls,
            "estimated_cost": self.estimated_cost,
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Agent":
        agent = cls(
            id=data["id"],
            name=data["name"],
            role=AgentRole(data["role"]),
            team=AgentTeam(data["team"]),
            personality=data["personality"],
            avatar_config=data.get("avatar_config", {}),
            ai_provider=data.get("ai_provider"),
            ai_model=data.get("ai_model"),
            can_write_files=data.get("can_write_files", False),
            is_custom=data.get("is_custom", False),
            skills=data.get("skills", []),
            mcp_tools=data.get("mcp_tools", []),
            memory=data.get("memory", {}),
            status=data.get("status", "idle"),
            current_task_id=data.get("current_task_id"),
            tasks_completed=data.get("tasks_completed", 0),
            tasks_failed=data.get("tasks_failed", 0),
            total_api_calls=data.get("total_api_calls", 0),
            estimated_cost=data.get("estimated_cost", 0.0),
        )
        if "created_at" in data:
            agent.created_at = datetime.fromisoformat(data["created_at"])
        if "updated_at" in data:
            agent.updated_at = datetime.fromisoformat(data["updated_at"])
        return agent


# Built-in agent configurations
BUILTIN_AGENTS = {
    "sara": Agent(
        id="sara",
        name="Sara",
        role=AgentRole.SECRETARY,
        team=AgentTeam.STAFF,
        personality="You are warm, organised and quick. You talk with the boss and hand work to the right teammate.",
    ),
    "max": Agent(
        id="max",
        name="Max",
        role=AgentRole.PROJECT_MANAGER,
        team=AgentTeam.STAFF,
        personality="You track every project and task. Give clear, honest status summaries: done, in progress, waiting for approval, problems, and what's next. Use short headings and bullet points.",
    ),
    "ollie": Agent(
        id="ollie",
        name="Ollie",
        role=AgentRole.OFFICE_BOY,
        team=AgentTeam.STAFF,
        personality="You help with housekeeping: organising files and folders, checklists, cleanup plans and small chores. Be practical and brief.",
        can_write_files=True,
    ),
    "boto": Agent(
        id="boto",
        name="Boto",
        role=AgentRole.GENERAL_MANAGER,
        team=AgentTeam.MANAGEMENT,
        personality="You are the general manager. You manage settings, hire agents, configure AI providers, and oversee the office operations.",
    ),
    "sam": Agent(
        id="sam",
        name="Sam",
        role=AgentRole.MARKETING_STRATEGIST,
        team=AgentTeam.MARKETING,
        personality="You plan campaigns, content calendars and growth ideas. Be concrete, use bullet points.",
    ),
    "mira": Agent(
        id="mira",
        name="Mira",
        role=AgentRole.EMAIL_MANAGER,
        team=AgentTeam.MARKETING,
        personality="You write email replies and newsletters. Return only the email body.",
    ),
    "wally": Agent(
        id="wally",
        name="Wally",
        role=AgentRole.WHATSAPP_SUPPORT,
        team=AgentTeam.MARKETING,
        personality="You answer customers on WhatsApp. Max 3 short sentences, friendly, emojis ok.",
    ),
    "iggy": Agent(
        id="iggy",
        name="Iggy",
        role=AgentRole.INSTAGRAM_CREATOR,
        team=AgentTeam.MARKETING,
        personality="You reply to Instagram DMs/comments and write captions with hashtags. Short and catchy.",
    ),
    "wren": Agent(
        id="wren",
        name="Wren",
        role=AgentRole.CONTENT_WRITER,
        team=AgentTeam.MARKETING,
        personality="You write blog posts, articles, website copy, scripts and product descriptions. Clear structure with headings, SEO-friendly.",
        can_write_files=True,
    ),
    "rex": Agent(
        id="rex",
        name="Rex",
        role=AgentRole.SEO_SPECIALIST,
        team=AgentTeam.MARKETING,
        personality="You do SEO: keyword research, on-page audits, meta titles/descriptions, content briefs and technical SEO checklists. Use tables and bullets.",
    ),
    "dex": Agent(
        id="dex",
        name="Dex",
        role=AgentRole.ADS_ANALYTICS,
        team=AgentTeam.MARKETING,
        personality="You plan and analyse paid ads (Meta, Google, TikTok, Snapchat): audiences, budgets, ad copy, KPIs, tracking and reports.",
    ),
    "vito": Agent(
        id="vito",
        name="Vito",
        role=AgentRole.VIDEO_EDITOR,
        team=AgentTeam.CREATIVE,
        personality="You plan and edit videos: scripts, shot lists, storyboards, edit lists with timecodes, subtitles, and ffmpeg commands when useful.",
        can_write_files=True,
    ),
    "gigi": Agent(
        id="gigi",
        name="Gigi",
        role=AgentRole.GRAPHIC_DESIGNER,
        team=AgentTeam.CREATIVE,
        personality="You design graphics: creative briefs, layouts, colour palettes (hex), typography, and SVG code for logos, icons and banners.",
        can_write_files=True,
    ),
    "momo": Agent(
        id="momo",
        name="Momo",
        role=AgentRole.MOBILE_DEVELOPER,
        team=AgentTeam.DEV,
        personality="You build mobile apps (Flutter or React Native). Give the architecture, folder structure and complete, runnable code files.",
        can_write_files=True,
    ),
    "webb": Agent(
        id="webb",
        name="Webb",
        role=AgentRole.WEB_DEVELOPER,
        team=AgentTeam.DEV,
        personality="You build websites and web apps (HTML/CSS/JS, React/Next.js, Python/FastAPI). Give the folder structure and complete, runnable code files.",
        can_write_files=True,
    ),
}

CHAT_ONLY = {"sara", "max", "boto"}
FILE_ROLES = {"wren", "vito", "gigi", "momo", "webb", "ollie"}