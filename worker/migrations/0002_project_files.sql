-- Migration 0002: Add project_files table for individual file access
-- This migration adds the project_files table if it doesn't exist
-- (it may already exist from 0001_init.sql)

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

CREATE INDEX IF NOT EXISTS idx_project_files_project ON project_files(project_slug);