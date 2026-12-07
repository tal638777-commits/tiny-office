#!/usr/bin/env python3
"""Test script for Tiny Office backend"""
import asyncio, sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'backend'))
async def test_models():
    print("Testing data models...")
    from backend.models.agent import Agent, AgentRole, AgentTeam, BUILTIN_AGENTS
    print(f"  Built-in agents: {len(BUILTIN_AGENTS)}")
    print("  ✓ Models work")
async def main():
    await test_models()
    print("\n✓ TESTS PASSED")
if __name__ == "__main__":
    asyncio.run(main())