"""Agents API routes"""
from fastapi import APIRouter, HTTPException, Request, Depends
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

from ..auth import require_admin

router = APIRouter()


class AgentCreate(BaseModel):
    id: str
    name: str
    role: str
    team: str
    personality: str
    avatar_config: Optional[Dict[str, Any]] = None
    ai_provider: Optional[str] = None
    ai_model: Optional[str] = None
    can_write_files: bool = False
    skills: List[str] = []
    mcp_tools: List[str] = []


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    team: Optional[str] = None
    personality: Optional[str] = None
    avatar_config: Optional[Dict[str, Any]] = None
    ai_provider: Optional[str] = None
    ai_model: Optional[str] = None
    can_write_files: Optional[bool] = None
    skills: Optional[List[str]] = None
    mcp_tools: Optional[List[str]] = None
    status: Optional[str] = None


@router.get("/api/agents")
async def list_agents(request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")
    return agent_manager.list_agents()


@router.get("/api/agents/{agent_id}")
async def get_agent(agent_id: str, request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    stats = agent_manager.get_agent_stats(agent_id)
    return stats


@router.post("/api/agents")
async def create_agent(request: Request, agent_data: AgentCreate, admin: bool = Depends(require_admin)):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    from ..models.agent import Agent, AgentRole, AgentTeam

    try:
        agent = Agent(
            id=agent_data.id,
            name=agent_data.name,
            role=AgentRole(agent_data.role),
            team=AgentTeam(agent_data.team),
            personality=agent_data.personality,
            avatar_config=agent_data.avatar_config or {},
            ai_provider=agent_data.ai_provider,
            ai_model=agent_data.ai_model,
            can_write_files=agent_data.can_write_files,
            is_custom=True,
            skills=agent_data.skills,
            mcp_tools=agent_data.mcp_tools,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not agent_manager.add_custom_agent(agent):
        raise HTTPException(status_code=400, detail="Agent ID already exists")

    return agent.to_dict()


@router.patch("/api/agents/{agent_id}")
async def update_agent(agent_id: str, request: Request, updates: AgentUpdate, admin: bool = Depends(require_admin)):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    update_dict = updates.model_dump(exclude_unset=True)

    # Convert enums if present
    if "role" in update_dict:
        from ..models.agent import AgentRole
        update_dict["role"] = AgentRole(update_dict["role"])
    if "team" in update_dict:
        from ..models.agent import AgentTeam
        update_dict["team"] = AgentTeam(update_dict["team"])
    if "status" in update_dict:
        update_dict["status"] = update_dict["status"]

    if not agent_manager.update_agent(agent_id, update_dict):
        raise HTTPException(status_code=404, detail="Agent not found or cannot update built-in agent")

    agent = agent_manager.get_agent(agent_id)
    return agent.to_dict()


@router.delete("/api/agents/{agent_id}")
async def delete_agent(agent_id: str, request: Request, admin: bool = Depends(require_admin)):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    if not agent_manager.remove_agent(agent_id):
        raise HTTPException(status_code=404, detail="Agent not found or cannot delete built-in agent")

    return {"success": True}


@router.get("/api/agents/{agent_id}/stats")
async def get_agent_stats(agent_id: str, request: Request):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    stats = agent_manager.get_agent_stats(agent_id)
    if not stats:
        raise HTTPException(status_code=404, detail="Agent not found")
    return stats


@router.get("/api/agents/{agent_id}/chat")
async def get_agent_chat(agent_id: str, request: Request, limit: int = 50):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    agent = agent_manager.get_agent(agent_id)
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")

    return agent_manager.get_chat_history(agent_id, limit)


@router.post("/api/agents/{agent_id}/pause")
async def pause_agent(agent_id: str, request: Request, admin: bool = Depends(require_admin)):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    if not agent_manager.update_agent(agent_id, {"status": "paused"}):
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"success": True}


@router.post("/api/agents/{agent_id}/resume")
async def resume_agent(agent_id: str, request: Request, admin: bool = Depends(require_admin)):
    agent_manager = request.app.state.agent_manager
    if not agent_manager:
        raise HTTPException(status_code=503, detail="Not initialized")

    if not agent_manager.update_agent(agent_id, {"status": "idle"}):
        raise HTTPException(status_code=404, detail="Agent not found")
    return {"success": True}
