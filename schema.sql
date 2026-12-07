-- Tiny Office D1 Database Schema
-- Run with: wrangler d1 execute tiny-office-db --file=schema.sql

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Agents table
CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    team TEXT NOT NULL,
    personality TEXT,
    avatar_config TEXT, -- JSON
    ai_provider TEXT,
    ai_model TEXT,
    can_write_files INTEGER DEFAULT 0,
    is_custom INTEGER DEFAULT 0,
    skills TEXT, -- JSON array
    mcp_tools TEXT, -- JSON array
    memory TEXT, -- JSON
    status TEXT DEFAULT 'idle',
    current_task_id INTEGER,
    tasks_completed INTEGER DEFAULT 0,
    tasks_failed INTEGER DEFAULT 0,
    total_api_calls INTEGER DEFAULT 0,
    estimated_cost REAL DEFAULT 0.0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    text TEXT NOT NULL,
    project_slug TEXT,
    status TEXT DEFAULT 'pending',
    meta TEXT, -- JSON
    assigned_at TEXT,
    started_at TEXT,
    delivered_at TEXT,
    reviewed_at TEXT,
    output TEXT,
    review_score INTEGER,
    review_feedback TEXT,
    revision_of INTEGER,
    parent_task_id INTEGER,
    subtask_ids TEXT, -- JSON array
    api_calls INTEGER DEFAULT 0,
    prompt_tokens INTEGER DEFAULT 0,
    completion_tokens INTEGER DEFAULT 0,
    estimated_cost REAL DEFAULT 0.0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- Chat messages table
CREATE TABLE IF NOT EXISTS chats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agent_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    project_slug TEXT,
    task_id INTEGER,
    meta TEXT, -- JSON
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (agent_id) REFERENCES agents(id)
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    url TEXT,
    files TEXT, -- JSON
    docs TEXT, -- JSON
    task_log TEXT, -- JSON
    meta TEXT, -- JSON
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- Project files table (for individual file access)
CREATE TABLE IF NOT EXISTS project_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_slug TEXT NOT NULL,
    path TEXT NOT NULL,
    content TEXT,
    size INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (project_slug) REFERENCES projects(slug),
    UNIQUE(project_slug, path)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tasks_agent ON tasks(agent_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_project ON tasks(project_slug);
CREATE INDEX IF NOT EXISTS idx_chats_agent ON chats(agent_id);
CREATE INDEX IF NOT EXISTS idx_project_files_project ON project_files(project_slug);