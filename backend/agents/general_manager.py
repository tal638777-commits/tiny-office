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
        self._running = True
        self._monitor_task = asyncio.create_task(self._monitor_loop())
        self._scheduler_task = asyncio.create_task(self._scheduler_loop())
        logger.info("General Manager started")

    async def stop(self):
        self._running = False
        if self._monitor_task:
            self._monitor_task.cancel()
        if self._scheduler_task:
            self._scheduler_task.cancel()
        await asyncio.gather(self._monitor_task, self._scheduler_task, return_exceptions=True)
        logger.info("General Manager stopped")

    async def _monitor_loop(self):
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
        while self._running:
            try:
                await self._process_scheduled_tasks()
            except Exception as e:
                logger.error(f"General Manager scheduler error: {e}")
            await asyncio.sleep(60)

    async def _check_office_health(self):
        agents = self.agent_manager.list_agents()
        total_agents = len(agents)
        active_agents = sum(1 for a in agents if a["status"] == "working")
        idle_agents = sum(1 for a in agents if a["status"] == "idle")
        paused_agents = sum(1 for a in agents if a["status"] == "paused")
        logger.debug(f"Office health: {active_agents}/{total_agents} active, {idle_agents} idle, {paused_agents} paused")

    async def _check_stuck_tasks(self):
        all_tasks = self.agent_manager.tasks.values()
        now = datetime.now()
        for task in all_tasks:
            if task.status in (TaskStatus.IN_PROGRESS, TaskStatus.ASSIGNED):
                if task.started_at:
                    started = datetime.fromisoformat(task.started_at)
                    if now - started > timedelta(minutes=45):
                        await self._handle_stuck_task(task)
                elif task.assigned_at:
                    assigned = datetime.fromisoformat(task.assigned_at)
                    if now - assigned > timedelta(minutes=10):
                        await self._reassign_task(task)

    async def _check_agent_workload(self):
        agents = self.agent_manager.list_agents()
        workload = {}
        for agent_data in agents:
            if agent_data["id"] in ("sara", "max", "boto"):
                continue
            pending = sum(1 for t in self.agent_manager.tasks.values() if t.agent_id == agent_data["id"] and t.status in (TaskStatus.PENDING, TaskStatus.ASSIGNED))
            working = 1 if agent_data["status"] == "working" else 0
            workload[agent_data["id"]] = pending + working
        for agent_id, count in workload.items():
            if count > 10:
                logger.warning(f"Agent {agent_id} has high workload: {count} tasks")
                await self._notify_overload(agent_id, count)

    async def _check_project_progress(self):
        projects = self.project_storage.list_projects()
        for project in projects:
            if project["updated_at"]:
                updated = datetime.fromisoformat(project["updated_at"])
                if datetime.now() - updated > timedelta(days=7):
                    await self._suggest_project_continuation(project["slug"])

    async def _flag_stuck_task(self, task_id: int, agent_id: str):
        logger.warning(f"Task {task_id} for agent {agent_id} appears stuck")

    async def _handle_stuck_task(self, task: Task):
        logger.warning(f"Handling stuck task {task.id}")
        agent = self.agent_manager.get_agent(task.agent_id)
        if not agent:
            return
        provider = await self.agent_manager._get_agent_provider(agent)
        if not provider:
            return
        follow_up = f"Continue your previous work. You were: {task.title}. Current status: {task.output or 'No output yet'}. Please continue and complete the task."
        await self.agent_manager.assign_task(agent_id=task.agent_id, kind=TaskKind.FIX, title=f"Continue: {task.title}", text=follow_up, project_slug=task.project_slug, parent_task_id=task.id)
        task.status = TaskStatus.NEEDS_REVISION

    async def _reassign_task(self, task: Task):
        agent = self.agent_manager.get_agent(task.agent_id)
        if not agent:
            return
        available_agents = [a for a in self.agent_manager.agents.values() if a.team == agent.team and a.id != agent.id and a.status == "idle" and not a.is_custom]
        if available_agents:
            new_agent = min(available_agents, key=lambda a: len(self.agent_manager.get_agent_tasks(a.id)))
            task.agent_id = new_agent.id
            task.status = TaskStatus.PENDING
            await self.agent_manager.queues[new_agent.id].put(task)
            logger.info(f"Reassigned task {task.id} from {agent.id} to {new_agent.id}")

    async def _notify_overload(self, agent_id: str, count: int):
        logger.warning(f"Agent {agent_id} overloaded with {count} tasks")

    async def _suggest_project_continuation(self, project_slug: str):
        logger.info(f"Project {project_slug} inactive for 7+ days")

    async def _process_scheduled_tasks(self):
        projects = self.project_storage.list_projects()
        for project in projects:
            project_obj = self.project_storage.load_project(project["slug"])
            if not project_obj:
                continue
            scheduled = project_obj.meta.get("scheduled_tasks", [])
            now = datetime.now()
            for scheduled_task in scheduled:
                if "next_run" in scheduled_task:
                    next_run = datetime.fromisoformat(scheduled_task["next_run"])
                    if now >= next_run:
                        await self.agent_manager.assign_task(agent_id=scheduled_task.get("agent_id", "sara"), kind=TaskKind.ROUTINE, title=scheduled_task.get("title", "Scheduled task"), text=scheduled_task.get("text", ""), project_slug=project["slug"])
                        if "interval_days" in scheduled_task:
                            scheduled_task["next_run"] = (now + timedelta(days=scheduled_task["interval_days"])).isoformat()
            self.project_storage.save_project(project_obj)

    async def distribute_task(self, title: str, description: str, project_slug: Optional[str] = None) -> List[Task]:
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
                {{"agent": "webb", "title": "task title", "description": "what to do", "kind": "routine"}}
            ]
        }}

        Only include agents that are truly needed. Max 4 tasks.
        """
        try:
            response = await provider.chat(system="You are Sara, the AI secretary. Route requests to the right specialists.", messages=[{"role": "user", "content": routing_prompt}], max_tokens=2000, temperature=0.3, json_mode=True)
            import json
            routing = json.loads(response.content)
            created_tasks = []
            for task_spec in routing.get("tasks", []):
                agent_id = task_spec.get("agent")
                if agent_id in self.agent_manager.agents:
                    task = await self.agent_manager.assign_task(agent_id=agent_id, kind=TaskKind(task_spec.get("kind", "routine")), title=task_spec.get("title", "Task"), text=task_spec.get("description", ""), project_slug=project_slug)
                    if task:
                        created_tasks.append(task)
            return created_tasks
        except Exception as e:
            logger.error(f"Task distribution failed: {e}")
            return []

    def get_office_status(self) -> Dict[str, Any]:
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
                "active": sum(1 for p in projects if datetime.now() - datetime.fromisoformat(p["updated_at"]) < timedelta(days=7)),
            },
            "timestamp": datetime.now().isoformat(),
        }