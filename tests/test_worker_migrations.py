import sys
sys.path.insert(0, '.')

import sqlite3
import tempfile
import os

print("Testing worker migrations...")

with tempfile.NamedTemporaryFile(suffix='.db', delete=False) as f:
    db_path = f.name

try:
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    with open('worker/migrations/0001_init.sql', 'r') as f:
        sql = f.read()
    cursor.executescript(sql)
    conn.commit()
    
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = [row[0] for row in cursor.fetchall()]
    expected_tables = ['settings', 'agents', 'tasks', 'chats', 'projects', 'project_files']
    for table in expected_tables:
        assert table in tables, f"Table {table} not found"
    print("Migration 0001 tables created")
    
    with open('worker/migrations/0002_project_files.sql', 'r') as f:
        sql = f.read()
    cursor.executescript(sql)
    conn.commit()
    print("Migration 0002 applied")
    
    cursor.execute("INSERT INTO agents (id, name, role, team, personality, data_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                   ('test-agent', 'Test Agent', 'tester', 'test', 'Test personality', '{}', '2024-01-01'))
    cursor.execute("INSERT INTO tasks (agent_id, kind, title, text, status, meta_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                   ('test-agent', 'routine', 'Test Task', 'Test description', 'pending', '{}', '2024-01-01', '2024-01-01'))
    cursor.execute("INSERT INTO projects (slug, name, description, url, data_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                   ('test-project', 'Test Project', 'Description', '', '{}', '2024-01-01', '2024-01-01'))
    conn.commit()
    print("Data insertion test passed")
    
    print("All worker migration tests passed!")

finally:
    conn.close()
    os.unlink(db_path)