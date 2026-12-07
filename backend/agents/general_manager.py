"""General Manager AI - Oversees the entire office operations"""
import asyncio
import logging
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta

from ..models.agent import Agent, AgentRole, AgentTeam
from ..models.task import Task, TaskStatus, TaskKind
from ..models.project import Project
from .manager import AgentManager
from ..ai_providers.factory import AIProviderFactory

logger = logging.getLogger(__name__)


class GeneralManager:
    """General Manager - Strategic oversight of the office"""
    
    def __init__(self, agent_manager: AgentManager, settings: Any, project_storage: Any):
        self.agent_manager = agent_manager
        self.settings = settings
        self.project_storage = project_storage
        self.gm_agent = self.agent_manager.get_agent("boto")
        self._running = False
        self._monitor_task: Optional[asyncio.Task] = None
        self._scheduler_task: Optional[asyncio.Task] = None
    
    async def start(self):
        """Start the general manager monitoring"""
        self._running = True
        self._monitor_task = asyncio.create_task(self._monitor_loop())
        self._scheduler_task = asyncio.create_task(self._scheduler_loop())
        logger.info("General Manager started")
    
    async def stop(self):
        """Stop the general manager"""
        self._running = False
        if self._monitor_task:
            self._monitor_task.cancel()
        if self._scheduler_task:
            self._scheduler_task.cancel()
        await asyncio.gather(
            self._monitor_task, self._scheduler_task,
            return_exceptions=True
        )
        logger.info("General Manager stopped")
    
    async def _monitor_loop(self):
        """Main monitoring loop - runs every 30 seconds"""
        while self._running:
            try:
                await self._check_office_health()
                await self._check_stuck_tasks()
                await self._check_agent_workload()
                await self._check_project_progress()
            except Exception as e:
                logger.error(f"General Manager monitor error: {e}")
            
            await asyncio.sleep(30)
    
    async def _scheduler_loop(self):
        """Scheduled tasks loop - runs every minute"""
        while self._running:
            try:
                await self._process_scheduled_tasks()
            except Exception as e:
                logger.error(f"General Manager scheduler error: {e}")
            await asyncio.sleep(60)
    
    async def _check_office_health(self):
        """Check overall office health"""
        agents = self.agent_manager.list_agents()
        total_agents = len(agents)
        active_agents = sum(1 for a in agents if a["status"] == "working")
        idle_agents = sum(1 for a in agents if a["status"] == "idle")
        paused_agents = sum(1 for a in agents if a["status"] == "paused")
        
        # Check for overloaded agents
        for agent_data in agents:
            if agent_data["status"] == "working":
                current_task_id = agent_data.get("current_task_id")
                if current_task_id:
                    task = self.agent_manager.get_task(current_task_id)
                    if task and task.started_at:
                        # task.started_at is already a datetime object
                        started = task.started_at
                        if datetime.now() - started > timedelta(minutes=30):
                            # Task running too long
                            await self._flag_stuck_task(task.id, agent_data["id"])
        
        # Log health summary
        logger.debug(f"Office health: {active_agents}/{total_agents} active, {idle_agents} idle, {paused_agents} paused")
    
    async def _check_stuck_tasks(self):
        """Check for tasks that are stuck"""
        all_tasks = self.agent_manager.tasks.values()
        now = datetime.now()
        
        for task in all_tasks:
            if task.status in (TaskStatus.IN_PROGRESS, TaskStatus.ASSIGNED):
                if task.started_at:
                    # task.started_at is already a datetime object
                    started = task.started_at
                    if now - started > timedelta(minutes=45):
                        await self._handle_stuck_task(task)
                elif task.assigned_at:
                    # task.assigned_at is already a datetime object
                    assigned = task.assigned_at
                    if now - assigned > timedelta(minutes=10):
                        # Task assigned but not started
                        await self._reassign_task(task)
    
    async def _check_agent_workload(self):
        """Check and balance agent workload"""
        agents = self.agent_manager.list_agents()
        workload = {}
        
        for agent_data in agents:
            if agent_data["id"] in ("sara", "max", "boto"):
                continue  # Skip chat-only agents
            
            pending = sum(1 for t in self.agent_manager.tasks.values()
                         if t.agent_id == agent_data["id"] and t.status in (TaskStatus.PENDING, TaskStatus.ASSIGNED))
            working = 1 if agent_data["status"] == "working" else 0
            workload[agent_data["id"]] = pending + working
        
        # If any agent has >10 pending tasks, flag for review
        for agent_id, count in workload.items():
            if count > 10:
                logger.warning(f"Agent {agent_id} has high workload: {count} tasks")
                await self._notify_overload(agent_id, count)
    
    async def _check_project_progress(self):
        """Check project progress and deadlines"""
        projects = self.project_storage.list_projects()
        
        for project in projects:
            # Check if project has been inactive for too long
            if project.get("updated_at"):
                updated_str = project["updated_at"]
                if isinstance(updated_str, str):
                    updated = datetime.fromisoformat(updated_str)
                else:
                    updated = updated_str
                if datetime.now() - updated > timedelta(days=7):
                    # Project inactive for a week
                    await self._suggest_project_continuation(project["slug"])
    
    async def _flag_stuck_task(self, task_id: int, agent_id: str):
        """Flag a task that's taking too long"""
        logger.warning(f"Task {task_id} for agent {agent_id} appears stuck")
        # Could notify user or attempt auto-recovery
    
    async def _handle_stuck_task(self, task: Task):
        """Handle a stuck task - retry or reassign"""
        logger.warning(f"Handling stuck task {task.id}")
        
        # Try to get AI provider to continue
        agent = self.agent_manager.get_agent(task.agent_id)
        if not agent:
            return
        
        provider = await self.agent_manager._get_agent_provider(agent)
        if not provider:
            return
        
        # Add a follow-up prompt
        follow_up = f"Continue your previous work. You were: {task.title}. Current status: {task.output or 'No output yet'}. Please continue and complete the task."
        
        # Create a follow-up task
        await self.agent_manager.assign_task(
            agent_id=task.agent_id,
            kind=TaskKind.FIX,
            title=f"Continue: {task.title}",
            text=follow_up,
            project_slug=task.project_slug,
            parent_task_id=task.id,
        )
        
        # Mark original as needing revision
        task.status = TaskStatus.NEEDS_REVISION
    
    async def _reassign_task(self, task: Task):
        """Reassign a task that hasn't been picked up"""
        # Find another available agent in the same team
        agent = self.agent_manager.get_agent(task.agent_id)
        if not agent:
            return
        
        available_agents = [
            a for a in self.agent_manager.agents.values()
            if a.team == agent.team and a.id != agent.id and a.status == "idle" and not a.is_custom
        ]
        
        if available_agents:
            new_agent = min(available_agents, key=lambda a: len(self.agent_manager.get_agent_tasks(a.id)))
            task.agent_id = new_agent.id
            task.status = TaskStatus.PENDING
            await self.agent_manager.queues[new_agent.id].put(task)
            logger.info(f"Reassigned task {task.id} from {agent.id} to {new_agent.id}")
    
    async def _notify_overload(self, agent_id: str, count: int):
        """Notify about agent overload"""
        logger.warning(f"Agent {agent_id} overloaded with {count} tasks")
        # Could create a notification task for Sara/Max
    
    async def _suggest_project_continuation(self, project_slug: str):
        """Suggest continuing an inactive project"""
        logger.info(f"Project {project_slug} inactive for 7+ days")
        # Could create a task for Max to review
    
    async def _process_scheduled_tasks(self):
        """Process scheduled/recurring tasks"""
        # Check for scheduled tasks in project metadata
        projects = self.project_storage.list_projects()
        
        for project in projects:
            project_obj = self.project_storage.load_project(project["slug"])
            if not project_obj:
                continue
            
            # Check for scheduled tasks in project meta
            scheduled = project_obj.meta.get("scheduled_tasks", [])
            now = datetime.now()
            
            for scheduled_task in scheduled:
                if "next_run" in scheduled_task:
                    next_run_str = scheduled_task["next_run"]
                    if isinstance(next_run_str, str):
                        next_run = datetime.fromisoformat(next_run_str)
                    else:
                        next_run = next_run_str
                    if now >= next_run:
                        # Create the task
                        await self.agent_manager.assign_task(
                            agent_id=scheduled_task.get("agent_id", "sara"),
                            kind=TaskKind.ROUTINE,
                            title=scheduled_task.get("title", "Scheduled task"),
                            text=scheduled_task.get("text", ""),
                            project_slug=project["slug"],
                        )
                        
                        # Update next run
                        if "interval_days" in scheduled_task:
                            scheduled_task["next_run"] = (now + timedelta(days=scheduled_task["interval_days"])).isoformat()
            
            # Save updated project
            self.project_storage.save_project(project_obj)
    
    async def distribute_task(self, title: str, description: str, project_slug: Optional[str] = None) -> List[Task]:
        """Intelligently distribute a complex task to appropriate agents"""
        # Use Sara (secretary) to analyze and route
        sara = self.agent_manager.get_agent("sara")
        if not sara:
            return []
        
        provider = await self.agent_manager._get_agent_provider(sara)
        if not provider:
            return []
        
        routing_prompt = f"""
        A new request came in: "{title}"
        Description: {description}
        
        Available agents:
        - Webb (Web Developer): HTML/CSS/JS, React/Next.js, Python/FastAPI
        - Momo (Mobile Developer): Flutter, React Native
        - Gigi (Graphic Designer): SVG, logos, icons, UI designs
        - Wren (Content Writer): Blogs, articles, copy, scripts
        - Rex (SEO Specialist): Keywords, audits, meta, technical SEO
        - Dex (Ads & Analytics): Paid ads, audiences, budgets, KPIs
        - Vito (Video Editor): Scripts, storyboards, shot lists
        - Sam (Marketing Strategist): Campaigns, content calendars
        - Mira (Email Manager): Email replies, newsletters
        - Wally (WhatsApp Support): WhatsApp replies
        - Iggy (Instagram Creator): DMs, comments, captions
        - Ollie (Office Boy): File organization, cleanup
        
        Analyze the request and respond with a JSON object:
        {{
            "project_name": "suggested project name",
            "tasks": [
                {{"agent": "webb", "title": "task title", "description": "what to do", "kind": "routine"}},
                {{"agent": "gigi", "title": "task title", "description": "what to do", "kind": "routine"}}
            ]
        }}
        
        Only include agents that are truly needed. Max 4 tasks.
        """
        
        try:
            response = await provider.chat(
                system="You are Sara, the AI secretary. Route requests to the right specialists.",
                messages=[{"role": "user", "content": routing_prompt}],
                max_tokens=2000,
                temperature=0.3,
                json_mode=True,
            )
            
            import json
            routing = json.loads(response.content)
            
            created_tasks = []
            for task_spec in routing.get("tasks", []):
                agent_id = task_spec.get("agent")
                if agent_id in self.agent_manager.agents:
                    task = await self.agent_manager.assign_task(
                        agent_id=agent_id,
                        kind=TaskKind(task_spec.get("kind", "routine")),
                        title=task_spec.get("title", "Task"),
                        text=task_spec.get("description", ""),
                        project_slug=project_slug,
                    )
                    if task:
                        created_tasks.append(task)
            
            return created_tasks
            
        except Exception as e:
            logger.error(f"Task distribution failed: {e}")
            return []
    
    def get_office_status(self) -> Dict[str, Any]:
        """Get comprehensive office status"""
        agents = self.agent_manager.list_agents()
        all_tasks = list(self.agent_manager.tasks.values())
        projects = self.project_storage.list_projects()
        
        return {
            "agents": {
                "total": len(agents),
                "by_status": {
                    "working": sum(1 for a in agents if a["status"] == "working"),
                    "idle": sum(1 for a in agents if a["status"] == "idle"),
                    "paused": sum(1 for a in agents if a["status"] == "paused"),
                },
                "by_team": {
                    team.value: sum(1 for a in agents if a["team"] == team.value)
                    for team in [AgentTeam.STAFF, AgentTeam.MARKETING, AgentTeam.CREATIVE, AgentTeam.DEV, AgentTeam.MANAGEMENT]
                },
            },
            "tasks": {
                "total": len(all_tasks),
                "by_status": {
                    status.value: sum(1 for t in all_tasks if t.status == status)
                    for status in TaskStatus
                },
            },
            "projects": {
                "total": len(projects),
                "active": sum(1 for p in projects
                             if (lambda u: datetime.now() - (datetime.fromisoformat(u) if isinstance(u, str) else u) < timedelta(days=7))(p.get("updated_at"))),
            },
            "timestamp": datetime.now().isoformat(),
        }