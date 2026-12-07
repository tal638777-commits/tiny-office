#!/usr/bin/env python3
"""Test script for Tiny Office backend"""
import asyncio
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))

async def test_models():
    """Test data models"""
    print("Testing data models...")
    
    from backend.models.agent import Agent, AgentRole, AgentTeam, BUILTIN_AGENTS
    from backend.models.task import Task, TaskStatus, TaskKind
    from backend.models.project import Project, ProjectFile
    from backend.models.settings import Settings, AIProviderConfig
    from backend.models.chat import ChatMessage
    
    # Test Agent
    agent = Agent(
        id="test",
        name="Test Agent",
        role=AgentRole.WEB_DEVELOPER,
        team=AgentTeam.DEV,
        personality="Test personality",
        can_write_files=True,
    )
    print(f"  Agent: {agent.name} ({agent.role.value})")
    
    # Test built-in agents
    print(f"  Built-in agents: {len(BUILTIN_AGENTS)}")
    for aid, a in BUILTIN_AGENTS.items():
        print(f"    - {a.name} ({a.role.value})")
    
    # Test Task
    task = Task(
        id=1,
        agent_id="webb",
        kind=TaskKind.ROUTINE,
        title="Test Task",
        text="Create a landing page",
    )
    print(f"  Task: {task.title} ({task.status.value})")
    
    # Test Project
    project = Project(
        slug="test-project",
        name="Test Project",
        description="A test project",
    )
    print(f"  Project: {project.name} ({project.slug})")
    
    # Test Settings
    settings = Settings()
    print(f"  Settings: default_provider={settings.default_provider}")
    
    print("  ✓ All models work")


async def test_storage():
    """Test storage layer"""
    print("\nTesting storage layer...")
    
    import tempfile
    from backend.storage.json_storage import JSONStorage
    from backend.storage.project_storage import ProjectStorage
    from backend.storage.backup_manager import BackupManager
    
    with tempfile.TemporaryDirectory() as tmpdir:
        storage = JSONStorage(tmpdir, backup_dir=os.path.join(tmpdir, "backups"))
        
        # Test save/load
        test_data = {"key": "value", "number": 42, "list": [1, 2, 3]}
        storage.save("test.json", test_data)
        loaded = storage.load("test.json")
        assert loaded == test_data, "Data mismatch"
        print("  ✓ JSON storage works")
        
        # Test project storage
        projects_dir = os.path.join(tmpdir, "projects")
        project_storage = ProjectStorage(projects_dir, storage)
        
        from backend.models.project import Project
        project = Project(slug="test", name="Test Project")
        project_storage.save_project(project)
        loaded_project = project_storage.load_project("test")
        assert loaded_project.name == "Test Project"
        print("  ✓ Project storage works")
        
        # Test backup manager
        backup_manager = BackupManager(tmpdir, os.path.join(tmpdir, "backups"))
        backup_path = backup_manager.create_backup("test_backup")
        assert os.path.exists(backup_path)
        print("  ✓ Backup manager works")
    
    print("  ✓ All storage works")


async def test_ai_providers():
    """Test AI provider factory"""
    print("\nTesting AI provider factory...")
    
    from backend.ai_providers.factory import AIProviderFactory
    
    providers = AIProviderFactory.list_providers()
    print(f"  Available providers: {providers}")
    assert len(providers) >= 6
    print("  ✓ AI provider factory works")


async def test_agent_manager():
    """Test agent manager"""
    print("\nTesting agent manager...")
    
    import tempfile
    from backend.storage.json_storage import JSONStorage
    from backend.models.settings import Settings
    from backend.agents.manager import AgentManager
    
    with tempfile.TemporaryDirectory() as tmpdir:
        storage = JSONStorage(tmpdir)
        settings = Settings()
        
        agent_manager = AgentManager(storage, settings)
        await agent_manager.initialize()
        
        # Test listing agents
        agents = agent_manager.list_agents()
        print(f"  Agents loaded: {len(agents)}")
        assert len(agents) >= 15
        
        # Test getting agent
        sara = agent_manager.get_agent("sara")
        assert sara is not None
        assert sara.name == "Sara"
        print("  ✓ Agent manager works")
        
        await agent_manager.shutdown()


async def test_general_manager():
    """Test general manager"""
    print("\nTesting general manager...")
    
    import tempfile
    from backend.storage.json_storage import JSONStorage
    from backend.storage.project_storage import ProjectStorage
    from backend.models.settings import Settings
    from backend.agents.manager import AgentManager
    from backend.agents.general_manager import GeneralManager
    
    with tempfile.TemporaryDirectory() as tmpdir:
        storage = JSONStorage(tmpdir)
        settings = Settings()
        project_storage = ProjectStorage(os.path.join(tmpdir, "projects"), storage)
        
        agent_manager = AgentManager(storage, settings)
        await agent_manager.initialize()
        
        general_manager = GeneralManager(agent_manager, settings, project_storage)
        await general_manager.start()
        
        # Get office status
        status = general_manager.get_office_status()
        print(f"  Office status: {status['agents']['total']} agents, {status['tasks']['total']} tasks")
        assert status['agents']['total'] >= 15
        
        await general_manager.stop()
        await agent_manager.shutdown()
        
    print("  ✓ General manager works")


async def main():
    """Run all tests"""
    print("=" * 50)
    print("Tiny Office Backend Tests")
    print("=" * 50)
    
    try:
        await test_models()
        await test_storage()
        await test_ai_providers()
        await test_agent_manager()
        await test_general_manager()
        
        print("\n" + "=" * 50)
        print("✓ ALL TESTS PASSED!")
        print("=" * 50)
        return True
    except Exception as e:
        print(f"\n✗ TEST FAILED: {e}")
        import traceback
        traceback.print_exc()
        return False


if __name__ == "__main__":
    success = asyncio.run(main())
    sys.exit(0 if success else 1)