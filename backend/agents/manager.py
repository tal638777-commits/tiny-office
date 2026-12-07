"""Agent Manager - Core agent lifecycle and task processing"""
import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime

from ..models.agent import Agent, AgentRole, AgentTeam, BUILTIN_AGENTS, CHAT_ONLY, FILE_ROLES
from ..models.task import Task, TaskStatus, TaskKind
from ..models.chat import ChatMessage
from ..ai_providers.factory import AIProviderFactory
from ..storage.json_storage import JSONStorage

logger = logging.getLogger(__name__)


class AgentManager:
    """Manages all agents, their tasks, and execution"""
    
    def __init__(self, storage: JSONStorage, settings: Any):
        self.storage = storage
        self.settings = settings
        self.agents: Dict[str, Agent] = {}
        self.tasks: Dict[int, Task] = {}
        self.chats: Dict[int, List[ChatMessage]] = {}
        self.queues: Dict[str, asyncio.Queue] = {}
        self.workers: Dict[str, asyncio.Task] = {}
        self.task_counter = 0
        self.chat_counter = 0
        self._running = False
        self.parallel_semaphore: Optional[asyncio.Semaphore] = None
        
        # Load built-in agents
        self._load_builtin_agents()
    
    def _load_builtin_agents(self):
        """Load built-in agent configurations"""
        for agent_id, agent in BUILTIN_AGENTS.items():
            self.agents[agent_id] = agent
            if agent_id not in CHAT_ONLY:
                self.queues[agent_id] = asyncio.Queue()
    
    async def initialize(self):
        """Initialize the agent manager"""
        self._running = True
        parallel = int(getattr(self.settings, 'parallel_calls', 3) or 3)
        self.parallel_semaphore = asyncio.Semaphore(max(1, parallel))
        
        # Start workers for each agent with a queue
        for agent_id in self.queues:
            self.workers[agent_id] = asyncio.create_task(self._worker(agent_id))
        
        logger.info(f"Agent manager initialized with {len(self.agents)} agents")
    
    async def shutdown(self):
        """Shutdown all workers"""
        self._running = False
        for worker in self.workers.values():
            worker.cancel()
        await asyncio.gather(*self.workers.values(), return_exceptions=True)
        logger.info("Agent manager shutdown complete")
    
    def get_agent(self, agent_id: str) -> Optional[Agent]:
        return self.agents.get(agent_id)
    
    def list_agents(self) -> List[Dict[str, Any]]:
        return [agent.to_dict() for agent in self.agents.values()]
    
    def add_custom_agent(self, agent: Agent) -> bool:
        """Add a custom agent"""
        if agent.id in self.agents:
            return False
        
        self.agents[agent.id] = agent
        if agent.id not in CHAT_ONLY:
            self.queues[agent.id] = asyncio.Queue()
            if self._running:
                self.workers[agent.id] = asyncio.create_task(self._worker(agent.id))
        return True
    
    def remove_agent(self, agent_id: str) -> bool:
        """Remove a custom agent (not built-in)"""
        agent = self.agents.get(agent_id)
        if not agent or not agent.is_custom:
            return False
        
        # Cancel worker
        if agent_id in self.workers:
            self.workers[agent_id].cancel()
            del self.workers[agent_id]
        
        if agent_id in self.queues:
            del self.queues[agent_id]
        
        del self.agents[agent_id]
        return True
    
    def update_agent(self, agent_id: str, updates: Dict[str, Any]) -> bool:
        """Update agent configuration"""
        agent = self.agents.get(agent_id)
        if not agent:
            return False
        
        for key, value in updates.items():
            if hasattr(agent, key):
                setattr(agent, key, value)
        agent.updated_at = datetime.now()
        return True
    
    async def assign_task(
        self,
        agent_id: str,
        kind: TaskKind,
        title: str,
        text: str,
        project_slug: Optional[str] = None,
        **meta
    ) -> Optional[Task]:
        """Assign a task to an agent"""
        agent = self.agents.get(agent_id)
        if not agent:
            return None
        
        if agent_id in CHAT_ONLY and kind != TaskKind.CHAT:
            return None
        
        self.task_counter += 1
        task = Task(
            id=self.task_counter,
            agent_id=agent_id,
            kind=kind,
            title=title,
            text=text,
            project_slug=project_slug,
            meta=meta,
        )
        
        self.tasks[task.id] = task
        
        if agent_id in self.queues:
            await self.queues[agent_id].put(task)
        
        return task
    
    def get_task(self, task_id: int) -> Optional[Task]:
        return self.tasks.get(task_id)
    
    def get_agent_tasks(self, agent_id: str, status: Optional[TaskStatus] = None) -> List[Task]:
        tasks = [t for t in self.tasks.values() if t.agent_id == agent_id]
        if status:
            tasks = [t for t in tasks if t.status == status]
        return tasks
    
    async def _worker(self, agent_id: str):
        """Worker coroutine for processing agent tasks"""
        queue = self.queues.get(agent_id)
        if not queue:
            return
        
        agent = self.agents[agent_id]
        
        while self._running:
            try:
                task = await asyncio.wait_for(queue.get(), timeout=1.0)
            except asyncio.TimeoutError:
                continue
            
            if not self._running:
                break
            
            await self._process_task(agent, task)
    
    async def _process_task(self, agent: Agent, task: Task):
        """Process a single task"""
        task.status = TaskStatus.ASSIGNED
        task.assigned_at = datetime.now()
        
        # Update agent status
        agent.status = "working"
        agent.current_task_id = task.id
        
        # Notify UI of task start
        await self._emit_event("task_started", task.to_dict())
        
        try:
            # Brief delay to simulate "walking to desk"
            await asyncio.sleep(2)
            
            task.status = TaskStatus.IN_PROGRESS
            task.started_at = datetime.now()
            
            # Process based on task kind
            if task.kind == TaskKind.CHAT:
                await self._process_chat_task(agent, task)
            else:
                await self._process_work_task(agent, task)
            
        except Exception as e:
            logger.error(f"Task {task.id} failed for agent {agent.id}: {e}")
            task.status = TaskStatus.FAILED
            task.output = f"Error: {str(e)}"
        finally:
            agent.status = "idle"
            agent.current_task_id = None
            await self._emit_event("task_completed", task.to_dict())
    
    async def _process_chat_task(self, agent: Agent, task: Task):
        """Process a chat task (for Sara, Max, Boto)"""
        # Get AI provider for this agent
        provider = await self._get_agent_provider(agent)
        if not provider:
            task.output = "No AI provider configured"
            task.status = TaskStatus.FAILED
            return
        
        # Build context
        system_prompt = agent.personality
        if self.settings.brand_profile:
            system_prompt += f"\n\nBrand Profile: {self.settings.brand_profile}"
        
        # Get recent chat history
        history = self._get_chat_history(agent.id, limit=12)
        
        messages = history + [{"role": "user", "content": task.text}]
        
        # Call AI
        response = await provider.chat(
            system=system_prompt,
            messages=messages,
            max_tokens=2000,
            temperature=0.7,
        )
        
        task.output = response.content
        task.status = TaskStatus.DELIVERED
        task.delivered_at = datetime.now()
        
        # Track usage
        if response.usage:
            task.api_calls = 1
            task.prompt_tokens = response.usage.get("prompt_tokens", 0)
            task.completion_tokens = response.usage.get("completion_tokens", 0)
            task.estimated_cost = response.cost_estimate
        
        # Save to chat history
        self._add_chat_message(agent.id, "user", task.text, task.id)
        self._add_chat_message(agent.id, "assistant", task.output, task.id)
    
    async def _process_work_task(self, agent: Agent, task: Task):
        """Process a work task (file-producing agents)"""
        provider = await self._get_agent_provider(agent)
        if not provider:
            task.output = "No AI provider configured"
            task.status = TaskStatus.FAILED
            return
        
        # Build system prompt with file writing instructions
        system_prompt = agent.personality
        if self.settings.brand_profile:
            system_prompt += f"\n\nBrand Profile: {self.settings.brand_profile}"
        
        if agent.id in FILE_ROLES:
            system_prompt += "\n\n" + FILE_RULE
        
        # Add project context if available
        if task.project_slug:
            system_prompt += f"\n\nProject: {task.project_slug}"
        
        # Get history
        history = self._get_chat_history(agent.id, limit=8)
        
        messages = history + [{"role": "user", "content": task.text}]
        
        # Call AI
        response = await provider.chat(
            system=system_prompt,
            messages=messages,
            max_tokens=12000 if agent.id in ("momo", "webb") else 6000,
            temperature=0.7,
        )
        
        task.output = response.content
        task.status = TaskStatus.DELIVERED
        task.delivered_at = datetime.now()
        
        # Track usage
        if response.usage:
            task.api_calls = 1
            task.prompt_tokens = response.usage.get("prompt_tokens", 0)
            task.completion_tokens = response.usage.get("completion_tokens", 0)
            task.estimated_cost = response.cost_estimate
        
        # If file-producing agent and output contains files, trigger file save
        if agent.id in FILE_ROLES and task.output:
            await self._extract_and_save_files(task)
        
        # Add to chat history
        self._add_chat_message(agent.id, "user", task.text, task.id)
        self._add_chat_message(agent.id, "assistant", task.output, task.id)
    
    async def _extract_and_save_files(self, task: Task):
        """Extract FILE blocks from output and save to project"""
        if not task.project_slug or not task.output:
            return
        
        # Parse FILE blocks from output
        import re
        file_pattern = r'### FILE: (.+?)\n```[\w]*\n(.*?)\n```'
        matches = re.findall(file_pattern, task.output, re.DOTALL)
        
        if not matches:
            return
        
        extracted_files = []
        for rel_path, content in matches:
            rel_path = rel_path.strip()
            content = content.strip()
            if rel_path and content:
                extracted_files.append({
                    "path": rel_path,
                    "content": content,
                })
        
        if extracted_files:
            task.meta["extracted_files"] = extracted_files
            # Emit event for API layer to handle actual file saving
            await self._emit_event("files_extracted", {
                "task_id": task.id,
                "project_slug": task.project_slug,
                "files": extracted_files,
            })
            # Also add to pending extractions for API processing
            try:
                from ..api_routes.projects import add_file_extraction
                add_file_extraction(task.id, task.project_slug, extracted_files)
            except ImportError:
                pass  # API routes not available in test context
    
    async def _get_agent_provider(self, agent: Agent):
        """Get configured AI provider for an agent"""
        # Determine which provider to use
        provider_name = agent.ai_provider or self.settings.default_provider
        provider_config = self.settings.ai_providers.get(provider_name)
        
        if not provider_config or not provider_config.enabled:
            # Fallback to default
            provider_config = self.settings.ai_providers.get(self.settings.default_provider)
            if not provider_config:
                return None
        
        if not provider_config.api_key and provider_name != "ollama":
            return None
        
        return AIProviderFactory.get_instance(
            provider_name,
            api_key=provider_config.api_key,
            base_url=provider_config.base_url,
            model=agent.ai_model or provider_config.model,
        )
    
    def _get_chat_history(self, agent_id: str, limit: int = 12) -> List[Dict[str, str]]:
        """Get recent chat history for an agent"""
        chats = self.chats.get(agent_id, [])
        recent = chats[-limit:] if chats else []
        return [{"role": c.role, "content": c.content} for c in recent]
    
    def _add_chat_message(self, agent_id: str, role: str, content: str, task_id: Optional[int] = None):
        """Add a message to chat history"""
        if agent_id not in self.chats:
            self.chats[agent_id] = []
        
        self.chat_counter += 1
        msg = ChatMessage(
            id=self.chat_counter,
            agent_id=agent_id,
            role=role,
            content=content,
            task_id=task_id,
        )
        self.chats[agent_id].append(msg)
        
        # Keep only last 100 messages per agent
        if len(self.chats[agent_id]) > 100:
            self.chats[agent_id] = self.chats[agent_id][-100:]
    
    def get_chat_history(self, agent_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        chats = self.chats.get(agent_id, [])
        return [c.to_dict() for c in chats[-limit:]]
    
    async def _emit_event(self, event_type: str, data: Any):
        """Emit event for real-time updates (to be connected to WebSocket)"""
        # This will be connected to WebSocket manager in the API layer
        pass
    
    def get_agent_stats(self, agent_id: str) -> Dict[str, Any]:
        """Get statistics for an agent"""
        agent = self.agents.get(agent_id)
        if not agent:
            return {}
        
        tasks = self.get_agent_tasks(agent_id)
        completed = [t for t in tasks if t.status == TaskStatus.APPROVED]
        failed = [t for t in tasks if t.status == TaskStatus.FAILED]
        
        total_cost = sum(t.estimated_cost for t in tasks)
        total_tokens = sum(t.prompt_tokens + t.completion_tokens for t in tasks)
        
        return {
            "agent": agent.to_dict(),
            "total_tasks": len(tasks),
            "completed_tasks": len(completed),
            "failed_tasks": len(failed),
            "pending_tasks": len([t for t in tasks if t.status in (TaskStatus.PENDING, TaskStatus.ASSIGNED, TaskStatus.IN_PROGRESS)]),
            "total_estimated_cost": total_cost,
            "total_tokens": total_tokens,
            "avg_cost_per_task": total_cost / len(tasks) if tasks else 0,
        }