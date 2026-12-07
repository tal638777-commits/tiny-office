"""Collaboration Manager - Handles inter-agent communication and task delegation"""
import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime

from ..models.agent import Agent, AgentTeam
from ..models.task import Task, TaskStatus, TaskKind
from .manager import AgentManager
from ..ai_providers.factory import AIProviderFactory

logger = logging.getLogger(__name__)


class CollaborationManager:
    """Manages inter-agent collaboration, task delegation, and knowledge sharing"""
    
    def __init__(self, agent_manager: AgentManager, settings: Any):
        self.agent_manager = agent_manager
        self.settings = settings
        self._running = False
        self._collab_task: Optional[asyncio.Task] = None
        self.message_queues: Dict[str, asyncio.Queue] = {}
        self.collaboration_sessions: Dict[str, Dict[str, Any]] = {}
    
    async def start(self):
        """Start collaboration manager"""
        self._running = True
        self._collab_task = asyncio.create_task(self._collaboration_loop())
        logger.info("Collaboration Manager started")
    
    async def stop(self):
        """Stop collaboration manager"""
        self._running = False
        if self._collab_task:
            self._collab_task.cancel()
        await asyncio.gather(self._collab_task, return_exceptions=True)
        logger.info("Collaboration Manager stopped")
    
    async def _collaboration_loop(self):
        """Main collaboration loop"""
        while self._running:
            try:
                await self._process_collaboration_messages()
                await self._check_collaboration_timeouts()
            except Exception as e:
                logger.error(f"Collaboration loop error: {e}")
            await asyncio.sleep(10)
    
    async def send_message(
        self,
        from_agent_id: str,
        to_agent_id: str,
        message: str,
        message_type: str = "chat",
        context: Optional[Dict[str, Any]] = None,
    ) -> bool:
        """Send a message from one agent to another"""
        if to_agent_id not in self.agent_manager.agents:
            return False
        
        if to_agent_id not in self.message_queues:
            self.message_queues[to_agent_id] = asyncio.Queue()
        
        msg = {
            "from": from_agent_id,
            "to": to_agent_id,
            "message": message,
            "type": message_type,
            "context": context or {},
            "timestamp": datetime.now().isoformat(),
        }
        
        await self.message_queues[to_agent_id].put(msg)
        return True
    
    async def broadcast_message(
        self,
        from_agent_id: str,
        message: str,
        team: Optional[str] = None,
        message_type: str = "announcement",
    ) -> int:
        """Broadcast a message to all agents or a specific team"""
        count = 0
        for agent_id, agent in self.agent_manager.agents.items():
            if agent_id == from_agent_id:
                continue
            if team and agent.team.value != team:
                continue
            if agent_id not in self.message_queues:
                self.message_queues[agent_id] = asyncio.Queue()
            
            msg = {
                "from": from_agent_id,
                "to": agent_id,
                "message": message,
                "type": message_type,
                "broadcast": True,
                "timestamp": datetime.now().isoformat(),
            }
            await self.message_queues[agent_id].put(msg)
            count += 1
        return count
    
    async def request_collaboration(
        self,
        requester_id: str,
        target_id: str,
        task_description: str,
        task_title: str,
        project_slug: Optional[str] = None,
    ) -> Optional[int]:
        """Request another agent to collaborate on a task"""
        if target_id not in self.agent_manager.agents:
            return None
        
        # Create a collaboration task
        task = await self.agent_manager.assign_task(
            agent_id=target_id,
            kind=TaskKind.COLLABORATION,
            title=f"Collab: {task_title}",
            text=f"Collaboration request from {requester_id}: {task_description}",
            project_slug=project_slug,
            meta={
                "requester_id": requester_id,
                "collaboration": True,
            },
        )
        
        # Notify the target agent
        await self.send_message(
            from_agent_id=requester_id,
            to_agent_id=target_id,
            message=f"I need your help with: {task_description}",
            message_type="collaboration_request",
            context={"task_id": task.id if task else None, "project_slug": project_slug},
        )
        
        return task.id if task else None
    
    async def delegate_subtask(
        self,
        parent_task_id: int,
        requester_id: str,
        target_id: str,
        subtask_title: str,
        subtask_description: str,
        project_slug: Optional[str] = None,
    ) -> Optional[int]:
        """Delegate a subtask to another agent"""
        parent_task = self.agent_manager.get_task(parent_task_id)
        if not parent_task:
            return None
        
        # Create subtask
        subtask = await self.agent_manager.assign_task(
            agent_id=target_id,
            kind=TaskKind.SUBTASK,
            title=subtask_title,
            text=subtask_description,
            project_slug=project_slug or parent_task.project_slug,
            parent_task_id=parent_task_id,
            meta={
                "requester_id": requester_id,
                "delegated": True,
            },
        )
        
        if subtask:
            parent_task.subtask_ids.append(subtask.id)
            parent_task.updated_at = datetime.now()
        
        return subtask.id if subtask else None
    
    async def share_knowledge(
        self,
        from_agent_id: str,
        to_agent_id: str,
        knowledge_type: str,
        content: str,
        context: Optional[Dict[str, Any]] = None,
    ) -> bool:
        """Share knowledge between agents"""
        return await self.send_message(
            from_agent_id=from_agent_id,
            to_agent_id=to_agent_id,
            message=f"Knowledge share ({knowledge_type}): {content}",
            message_type="knowledge_share",
            context=context or {"knowledge_type": knowledge_type},
        )
    
    async def start_collaboration_session(
        self,
        session_id: str,
        participants: List[str],
        topic: str,
        project_slug: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Start a multi-agent collaboration session"""
        session = {
            "id": session_id,
            "participants": participants,
            "topic": topic,
            "project_slug": project_slug,
            "created_at": datetime.now().isoformat(),
            "messages": [],
            "status": "active",
        }
        self.collaboration_sessions[session_id] = session
        return session
    
    async def add_session_message(
        self,
        session_id: str,
        from_agent_id: str,
        message: str,
    ) -> bool:
        """Add a message to a collaboration session"""
        session = self.collaboration_sessions.get(session_id)
        if not session:
            return False
        
        session["messages"].append({
            "from": from_agent_id,
            "message": message,
            "timestamp": datetime.now().isoformat(),
        })
        return True
    
    async def end_collaboration_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        """End a collaboration session and return summary"""
        session = self.collaboration_sessions.pop(session_id, None)
        if not session:
            return None
        
        session["status"] = "completed"
        session["ended_at"] = datetime.now().isoformat()
        return session
    
    async def _process_collaboration_messages(self):
        """Process pending collaboration messages"""
        for agent_id, queue in self.message_queues.items():
            if queue.empty():
                continue
            
            agent = self.agent_manager.get_agent(agent_id)
            if not agent:
                continue
            
            # Process messages in batches
            messages = []
            while not queue.empty() and len(messages) < 5:
                try:
                    messages.append(queue.get_nowait())
                except asyncio.QueueEmpty:
                    break
            
            if messages:
                await self._process_agent_messages(agent, messages)
    
    async def _process_agent_messages(self, agent: Agent, messages: List[Dict[str, Any]]):
        """Process incoming messages for an agent"""
        # For now, add to agent's memory/knowledge
        for msg in messages:
            # Store in agent's memory
            agent.memory.setdefault("messages", []).append(msg)
            
            # Keep only last 50 messages in memory
            if len(agent.memory["messages"]) > 50:
                agent.memory["messages"] = agent.memory["messages"][-50:]
            
            # If it's a collaboration request, the agent should respond
            if msg.get("type") == "collaboration_request":
                await self._handle_collaboration_request(agent, msg)
            elif msg.get("type") == "knowledge_share":
                await self._handle_knowledge_share(agent, msg)
    
    async def _handle_collaboration_request(self, agent: Agent, msg: Dict[str, Any]):
        """Handle a collaboration request"""
        # Agent could auto-accept or queue for review
        # For now, we'll log it
        logger.info(f"Agent {agent.id} received collaboration request from {msg['from']}")
    
    async def _handle_knowledge_share(self, agent: Agent, msg: Dict[str, Any]):
        """Handle knowledge sharing"""
        knowledge_type = msg.get("context", {}).get("knowledge_type", "general")
        agent.memory.setdefault("knowledge", {})[knowledge_type] = msg.get("message", "")
        logger.info(f"Agent {agent.id} received knowledge share: {knowledge_type}")
    
    async def _check_collaboration_timeouts(self):
        """Check for timed-out collaboration sessions"""
        now = datetime.now()
        timed_out = []
        
        for session_id, session in self.collaboration_sessions.items():
            if session["status"] != "active":
                continue
            
            created = datetime.fromisoformat(session["created_at"])
            if now - created > timedelta(hours=2):
                timed_out.append(session_id)
        
        for session_id in timed_out:
            await self.end_collaboration_session(session_id)
    
    def get_collaboration_stats(self) -> Dict[str, Any]:
        """Get collaboration statistics"""
        total_messages = sum(q.qsize() for q in self.message_queues.values())
        active_sessions = sum(1 for s in self.collaboration_sessions.values() if s["status"] == "active")
        
        return {
            "pending_messages": total_messages,
            "active_sessions": active_sessions,
            "total_sessions": len(self.collaboration_sessions),
        }