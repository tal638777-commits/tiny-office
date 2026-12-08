const path = require('path');
const bcrypt = require('bcryptjs');

let dbPath = path.resolve(__dirname, '..', 'office.db');
try {
  const { app } = require('electron');
  if (app) { dbPath = path.join(app.getPath('userData'), 'office.db'); }
} catch (e) {}

let db;

function makeLibsqlAdapter(client) {
  let chain = Promise.resolve();
  const enqueue = (op) => { chain = chain.then(() => op().catch((e) => e)); return chain; };
  const norm = (params, cb) => { if (typeof params === 'function') { cb = params; params = []; } if (params == null) params = []; else if (!Array.isArray(params)) params = [params]; params = params.map((v) => (v === undefined ? null : v)); return { params, cb }; };
  const rowToObj = (cols, row) => { const o = {}; cols.forEach((c, i) => { const v = row[i]; o[c] = (typeof v === 'bigint') ? Number(v) : v; }); return o; };
  return {
    run(sql, params, cb) { const n = norm(params, cb); enqueue(async () => { try { const rs = await client.execute({ sql, args: n.params }); if (n.cb) n.cb.call({ lastID: rs.lastInsertRowid != null ? Number(rs.lastInsertRowid) : undefined, changes: rs.rowsAffected }, null); } catch (e) { if (n.cb) n.cb.call({}, e); else console.error('[db.run]', e.message); } }); },
    get(sql, params, cb) { const n = norm(params, cb); enqueue(async () => { try { const rs = await client.execute({ sql, args: n.params }); if (n.cb) n.cb(null, rs.rows[0] ? rowToObj(rs.columns, rs.rows[0]) : undefined); } catch (e) { if (n.cb) n.cb(e); } }); },
    all(sql, params, cb) { const n = norm(params, cb); enqueue(async () => { try { const rs = await client.execute({ sql, args: n.params }); if (n.cb) n.cb(null, rs.rows.map((r) => rowToObj(rs.columns, r))); } catch (e) { if (n.cb) n.cb(e, []); } }); },
    serialize(fn) { if (fn) fn(); },
    close(cb) { if (cb) cb(null); }
  };
}

const tursoUrl = process.env.TURSO_DATABASE_URL;
if (tursoUrl) {
  const isRemote = /^(libsql|wss?|https?):/i.test(tursoUrl);
  const { createClient } = require(isRemote ? '@libsql/client/web' : '@libsql/client');
  const client = createClient({ url: tursoUrl, authToken: process.env.TURSO_AUTH_TOKEN });
  db = makeLibsqlAdapter(client);
  console.log(`Connected to Turso (libSQL) database${isRemote ? '' : ' [local]'}.`);
  initDb();
} else {
  const sqlite3 = require('sqlite3').verbose();
  db = new sqlite3.Database(dbPath, (err) => { if (err) console.error('Error opening database', err.message); else { console.log('Connected to the SQLite database.'); initDb(); } });
}

function addColumnIfNotExists(table, column, definition) {
  db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`, (err) => {
    if (err && err.message.includes('duplicate column')) {
      // Column already exists, ignore
    } else if (err) {
      console.error(`[db] Failed to add column ${table}.${column}:`, err.message);
    }
  });
}

function initDb() {
  db.serialize(() => {
    db.run('PRAGMA foreign_keys = ON');
    db.run(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE, password_hash TEXT, avatar TEXT, role TEXT, last_seen DATETIME DEFAULT CURRENT_TIMESTAMP, status TEXT DEFAULT 'offline', status_message TEXT DEFAULT '', current_project TEXT, designation TEXT DEFAULT '', auth_version INTEGER NOT NULL DEFAULT 0)`);
    addColumnIfNotExists('users', 'designation', "TEXT DEFAULT ''");
    addColumnIfNotExists('users', 'auth_version', "INTEGER NOT NULL DEFAULT 0");
    db.run("UPDATE users SET status = 'offline' WHERE status != 'online'");
    db.run(`CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, sender_id INTEGER, content TEXT, type TEXT DEFAULT 'text', recipient_id INTEGER, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(sender_id) REFERENCES users(id))`);
    addColumnIfNotExists('messages', 'recipient_id', 'INTEGER');
    addColumnIfNotExists('messages', 'channel', "TEXT DEFAULT 'general'");
    db.run(`CREATE TABLE IF NOT EXISTS files (id INTEGER PRIMARY KEY AUTOINCREMENT, uploader_id INTEGER, filename TEXT, filepath TEXT, mimetype TEXT, size INTEGER, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(uploader_id) REFERENCES users(id))`);
    db.run(`CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, done INTEGER DEFAULT 0, created_by INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    addColumnIfNotExists('tasks', 'description', 'TEXT');
    addColumnIfNotExists('tasks', 'assignee_id', 'INTEGER');
    addColumnIfNotExists('tasks', 'owner_id', 'INTEGER');
    addColumnIfNotExists('tasks', 'due_date', 'TEXT');
    addColumnIfNotExists('tasks', 'priority', "TEXT DEFAULT 'Medium'");
    addColumnIfNotExists('tasks', 'status', "TEXT DEFAULT 'todo'");
    addColumnIfNotExists('tasks', 'project_id', 'INTEGER');
    db.run(`CREATE TABLE IF NOT EXISTS task_comments (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER, user_id INTEGER, content TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE, FOREIGN KEY(user_id) REFERENCES users(id))`);
    db.run(`CREATE TABLE IF NOT EXISTS task_activities (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER, user_id INTEGER, action TEXT, detail TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE, FOREIGN KEY(user_id) REFERENCES users(id))`);
    db.run(`CREATE TABLE IF NOT EXISTS task_attachments (id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER, file_id INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE, FOREIGN KEY(file_id) REFERENCES files(id) ON DELETE CASCADE)`);
    db.run(`CREATE TABLE IF NOT EXISTS projects (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, description TEXT, status TEXT DEFAULT 'active', owner_id INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, date TEXT, time TEXT, created_by INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS whiteboard_strokes (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT, created_by INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, started_at DATETIME DEFAULT CURRENT_TIMESTAMP, ended_at DATETIME)`);
    addColumnIfNotExists('sessions', 'server_id', 'TEXT');
    addColumnIfNotExists('sessions', 'last_heartbeat', 'DATETIME');
    addColumnIfNotExists('sessions', 'exit_status', "TEXT DEFAULT 'disconnected'");
    addColumnIfNotExists('sessions', 'exit_reason', 'TEXT');
    addColumnIfNotExists('sessions', 'device_id', 'TEXT');
    addColumnIfNotExists('sessions', 'app_version', 'TEXT');
    addColumnIfNotExists('sessions', 'cpu_usage', 'INTEGER');
    addColumnIfNotExists('sessions', 'ram_usage', 'INTEGER');
    addColumnIfNotExists('sessions', 'os', 'TEXT');
    addColumnIfNotExists('sessions', 'network_quality', 'TEXT');
    db.run(`CREATE TABLE IF NOT EXISTS user_status_history (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, status TEXT, reason TEXT, device_id TEXT, app_version TEXT, timestamp DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    addColumnIfNotExists('user_status_history', 'device_id', 'TEXT');
    addColumnIfNotExists('user_status_history', 'app_version', 'TEXT');
    db.run(`CREATE TABLE IF NOT EXISTS servers (id TEXT PRIMARY KEY, last_heartbeat DATETIME DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`);
    db.run(`UPDATE sessions SET ended_at = started_at WHERE ended_at IS NULL AND (server_id IS NULL OR server_id IN (SELECT id FROM servers WHERE datetime(last_heartbeat) < datetime('now', '-90 seconds')))`);
    db.run("DELETE FROM servers WHERE datetime(last_heartbeat) < datetime('now', '-90 seconds')");
    db.run(`UPDATE users SET status = 'offline' WHERE id NOT IN (SELECT DISTINCT user_id FROM sessions WHERE ended_at IS NULL)`);
    if (process.env.ADMIN_USERNAME) { db.run("UPDATE users SET role = 'admin' WHERE username = ?", [process.env.ADMIN_USERNAME], function (err) { if (!err && this.changes > 0) console.log(`[admin] '${process.env.ADMIN_USERNAME}' is set as admin.`); }); }
  });
}

function closeDb() {
  return new Promise((resolve) => {
    if (db) {
      db.close((err) => {
        if (err) console.error('[db] Error closing database:', err.message);
        resolve();
      });
    } else {
      resolve();
    }
  });
}

process.on('SIGINT', () => {
  closeDb().then(() => process.exit(0));
});
process.on('SIGTERM', () => {
  closeDb().then(() => process.exit(0));
});

module.exports = db;
module.exports.closeDb = closeDb;
