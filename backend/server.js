const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { google } = require('googleapis');
const stream = require('stream');
const fs = require('fs');
const crypto = require('crypto');
const { hashPassword, verifyPassword, PASSWORD_HASH_PREFIX } = require('./password-hash');
const { parseOptionalPositiveId, isValidIsoDate, isValidTime } = require('./request-validation');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const db = require('./database');
const setupSocket = require('./socket');
const configStore = require('./config-store');
const permissions = require('./permissions');

const app = express();
if (process.env.RENDER === 'true' || process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}
const server = http.createServer(app);
let io;

const SERVER_ID = crypto.randomUUID();
let heartbeatInterval = null;

function registerHeartbeat() {
  db.run("INSERT OR REPLACE INTO servers (id, last_heartbeat) VALUES (?, datetime('now'))", [SERVER_ID], (err) => {
    if (err) console.error('[server] Failed to register heartbeat:', err.message);
  });
  heartbeatInterval = setInterval(() => {
    db.run("UPDATE servers SET last_heartbeat = datetime('now') WHERE id = ?", [SERVER_ID]);
  }, 30000);
}

function stopHeartbeat() {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval);
    heartbeatInterval = null;
  }
  db.run("DELETE FROM servers WHERE id = ?", [SERVER_ID]);
}

const cleanQuit = () => {
  console.log('[server] Shutdown signal received. Cleaning up presence...');
  stopHeartbeat();
  db.run("UPDATE sessions SET ended_at = started_at WHERE ended_at IS NULL AND server_id = ?", [SERVER_ID], () => {
    db.run(`
      UPDATE users
      SET status = 'offline'
      WHERE id NOT IN (
        SELECT DISTINCT user_id FROM sessions WHERE ended_at IS NULL
      )
    `, () => {
      process.exit(0);
    });
  });
};

process.on('SIGINT', cleanQuit);
process.on('SIGTERM', cleanQuit);

const PORT = process.env.PORT || 3000;

function loadJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const production = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
    if (production) {
      throw new Error('[security] JWT_SECRET is required in production. Refusing to start without it.');
    }
    console.warn('[security] No JWT_SECRET set — using ephemeral development key. Sessions will invalidate on restart.');
    return crypto.randomBytes(48).toString('hex');
  }
  if (secret.length < 32) {
    throw new Error('[security] JWT_SECRET must be at least 32 characters long.');
  }
  return secret;
}

const JWT_SECRET = loadJwtSecret();

const allowedOrigins = (process.env.ALLOWED_ORIGINS || `http://localhost:${PORT}`).split(',').map(o => o.trim()).filter(Boolean);
const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const HOSTED_ORIGIN = /^https:\/\/([a-z0-9-]+\.)*(netlify\.app|netlify\.live)$/i;
const APP_SHELL_ORIGINS = new Set(['capacitor://localhost', 'ionic://localhost', 'file://', 'null']);

const corsOriginCheck = (origin, cb) => {
  if (!origin) return cb(null, true);
  if (allowedOrigins.includes(origin) || LOOPBACK_ORIGIN.test(origin) || HOSTED_ORIGIN.test(origin) || APP_SHELL_ORIGINS.has(origin)) return cb(null, true);
  return cb(new Error(`Origin not allowed by CORS: ${origin}`));
};

app.use(cors({ origin: corsOriginCheck, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// CSRF protection for state-changing requests
const STATE_CHANGING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
app.use((req, res, next) => {
  if (!STATE_CHANGING_METHODS.has(req.method)) return next();
  // Skip CSRF for API endpoints that use Bearer token authentication (stateless)
  const auth = req.headers.authorization;
  if (auth?.startsWith('Bearer ')) return next();
  // For session-based auth, require CSRF token
  const csrfToken = req.headers['x-csrf-token'] || req.headers['x-xsrf-token'];
  const expectedToken = req.session?.csrfToken;
  if (!csrfToken || !expectedToken || csrfToken !== expectedToken) {
    return res.status(403).json({ error: 'CSRF token missing or invalid' });
  }
  next();
});

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

function authRequired(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  const token = auth.slice(7);
  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err || !decoded || !Number.isSafeInteger(Number(decoded.id))) return res.status(401).json({ error: 'Invalid or expired token' });
    db.get('SELECT id, username, auth_version FROM users WHERE id = ?', [decoded.id], (dbErr, user) => {
      if (dbErr || !user || Number(user.auth_version || 0) !== Number(decoded.auth_version || 0)) return res.status(401).json({ error: 'Token revoked' });
      req.user = { id: Number(user.id), username: user.username, auth_version: Number(user.auth_version || 0) };
      next();
    });
  });
}

function adminRequired(req, res, next) {
  authRequired(req, res, () => {
    if (req.user.username !== process.env.ADMIN_USERNAME) return res.status(403).json({ error: 'Admin only' });
    next();
  });
}

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  db.get('SELECT id, username, password_hash, auth_version FROM users WHERE username = ?', [username], async (err, user) => {
    if (err || !user) return res.status(401).json({ error: 'Invalid credentials' });
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, auth_version: user.auth_version }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, username: user.username } });
  });
});

app.post('/api/auth/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
  if (username.length > 32) return res.status(400).json({ error: 'Username too long' });
  if (password.length < 8) return res.status(400).json({ error: 'Password too short (min 8 chars)' });
  const hash = await hashPassword(password);
  db.run('INSERT INTO users (username, password_hash) VALUES (?, ?)', [username, hash], function(err) {
    if (err) return res.status(409).json({ error: 'Username already exists' });
    const token = jwt.sign({ id: this.lastID, auth_version: 0 }, JWT_SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user: { id: this.lastID, username } });
  });
});

app.get('/api/users', authRequired, (req, res) => {
  db.all('SELECT id, username, avatar, role, status, status_message, designation FROM users', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ users: rows });
  });
});

app.get('/api/users/me', authRequired, (req, res) => {
  db.get('SELECT id, username, avatar, role, status, status_message, designation, auth_version FROM users WHERE id = ?', [req.user.id], (err, user) => {
    if (err || !user) return res.status(404).json({ error: 'User not found' });
    res.json({ user });
  });
});

app.patch('/api/users/me', authRequired, (req, res) => {
  const { avatar, status_message, designation, current_password, new_password } = req.body;
  const updates = [];
  const params = [];
  if (avatar !== undefined) { updates.push('avatar = ?'); params.push(avatar); }
  if (status_message !== undefined) { updates.push('status_message = ?'); params.push(status_message.slice(0, 240)); }
  if (designation !== undefined) { updates.push('designation = ?'); params.push(designation.slice(0, 80)); }
  if (current_password && new_password) {
    db.get('SELECT password_hash FROM users WHERE id = ?', [req.user.id], async (err, row) => {
      if (err || !row) return res.status(404).json({ error: 'User not found' });
      const valid = await verifyPassword(current_password, row.password_hash);
      if (!valid) return res.status(401).json({ error: 'Current password incorrect' });
      if (new_password.length < 8) return res.status(400).json({ error: 'New password too short' });
      const hash = await hashPassword(new_password);
      updates.push('password_hash = ?', 'auth_version = auth_version + 1');
      params.push(hash);
      params.push(req.user.id);
      db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params, function(err) {
        if (err) return res.status(500).json({ error: 'Failed to update' });
        if (this.changes === 0) return res.status(404).json({ error: 'User not found' });
        io?.to(`user:${req.user.id}`).emit('session_revoked', { reason: 'credentials_changed' });
        io?.in(`user:${req.user.id}`).disconnectSockets(true);
        res.json({ success: true });
      });
      return;
    });
  }
  if (updates.length === 0) return res.status(400).json({ error: 'No valid fields to update' });
  params.push(req.user.id);
  db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, params, function(err) {
    if (err) return res.status(500).json({ error: 'Failed to update' });
    res.json({ success: true });
  });
});

app.post('/api/upload', authRequired, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const googleConfig = configStore.getGoogleConfig();
  if (!googleConfig.clientId || !googleConfig.clientSecret || !googleConfig.refreshToken || !googleConfig.folderId) {
    return res.status(503).json({ error: 'Google Drive not configured' });
  }
  try {
    const { google } = require('googleapis');
    const oauth2Client = new google.auth.OAuth2(googleConfig.clientId, googleConfig.clientSecret);
    oauth2Client.setCredentials({ refresh_token: googleConfig.refreshToken });
    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    const fileMetadata = { name: req.file.originalname, parents: [googleConfig.folderId] };
    const media = { mimeType: req.file.mimetype, body: new stream.PassThrough().end(req.file.buffer) };
    const response = await drive.files.create({ resource: fileMetadata, media, fields: 'id, webViewLink, webContentLink' });
    db.run('INSERT INTO files (uploader_id, filename, filepath, mimetype, size) VALUES (?, ?, ?, ?, ?)', [req.user.id, req.file.originalname, response.data.id, req.file.mimetype, req.file.size], function(err) {
      if (err) return res.status(500).json({ error: 'Failed to save file record' });
      res.json({ fileId: this.lastID, driveId: response.data.id, link: response.data.webViewLink });
    });
  } catch (e) {
    console.error('[upload] Google Drive error:', e);
    res.status(500).json({ error: 'Upload failed' });
  }
});

app.get('/api/files', authRequired, (req, res) => {
  db.all('SELECT id, filename, mimetype, size, created_at FROM files WHERE uploader_id = ? ORDER BY created_at DESC', [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ files: rows });
  });
});

app.delete('/api/files/:id', authRequired, (req, res) => {
  const fileId = parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(fileId)) return res.status(400).json({ error: 'Invalid file ID' });
  db.run('DELETE FROM files WHERE id = ? AND uploader_id = ?', [fileId, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (this.changes === 0) return res.status(404).json({ error: 'File not found' });
    res.json({ success: true });
  });
});

app.get('/api/messages', authRequired, (req, res) => {
  const channel = req.query.channel || 'general';
  const limit = Math.min(parseInt(req.query.limit) || 100, 500);
  db.all('SELECT m.*, u.username FROM messages m JOIN users u ON m.sender_id = u.id WHERE m.channel = ? AND m.recipient_id IS NULL ORDER BY m.timestamp DESC LIMIT ?', [channel, limit], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ messages: rows.reverse() });
  });
});

app.get('/api/messages/dm/:userId', authRequired, (req, res) => {
  const otherId = parseInt(req.params.userId, 10);
  if (!Number.isSafeInteger(otherId)) return res.status(400).json({ error: 'Invalid user ID' });
  db.all(`SELECT m.*, u.username FROM messages m JOIN users u ON m.sender_id = u.id WHERE (m.sender_id = ? AND m.recipient_id = ?) OR (m.sender_id = ? AND m.recipient_id = ?) ORDER BY m.timestamp ASC`, [req.user.id, otherId, otherId, req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ messages: rows });
  });
});

app.post('/api/tasks', authRequired, (req, res) => {
  const { title, description, assignee_id, due_date, priority, project_id } = req.body;
  if (!title) return res.status(400).json({ error: 'Title required' });
  db.run('INSERT INTO tasks (title, description, assignee_id, due_date, priority, project_id, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)', [title, description || '', assignee_id || null, due_date || null, priority || 'Medium', project_id || null, req.user.id], function(err) {
    if (err) return res.status(500).json({ error: 'Failed to create task' });
    res.status(201).json({ id: this.lastID, title, description, assignee_id, due_date, priority, project_id, created_by: req.user.id });
  });
});

app.get('/api/tasks', authRequired, (req, res) => {
  db.all('SELECT t.*, u.username as assignee_name FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id ORDER BY t.created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ tasks: rows });
  });
});

app.patch('/api/tasks/:id', authRequired, (req, res) => {
  const taskId = parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(taskId)) return res.status(400).json({ error: 'Invalid task ID' });
  const { title, description, done, assignee_id, due_date, priority, status, project_id } = req.body;
  const updates = [];
  const params = [];
  if (title !== undefined) { updates.push('title = ?'); params.push(title); }
  if (description !== undefined) { updates.push('description = ?'); params.push(description); }
  if (done !== undefined) { updates.push('done = ?'); params.push(done ? 1 : 0); }
  if (assignee_id !== undefined) { updates.push('assignee_id = ?'); params.push(assignee_id); }
  if (due_date !== undefined) { updates.push('due_date = ?'); params.push(due_date); }
  if (priority !== undefined) { updates.push('priority = ?'); params.push(priority); }
  if (status !== undefined) { updates.push('status = ?'); params.push(status); }
  if (project_id !== undefined) { updates.push('project_id = ?'); params.push(project_id); }
  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
  params.push(taskId);
  db.run(`UPDATE tasks SET ${updates.join(', ')} WHERE id = ?`, params, function(err) {
    if (err) return res.status(500).json({ error: 'Failed to update' });
    if (this.changes === 0) return res.status(404).json({ error: 'Task not found' });
    res.json({ success: true });
  });
});

app.delete('/api/tasks/:id', authRequired, (req, res) => {
  const taskId = parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(taskId)) return res.status(400).json({ error: 'Invalid task ID' });
  db.run('DELETE FROM tasks WHERE id = ?', [taskId], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (this.changes === 0) return res.status(404).json({ error: 'Task not found' });
    res.json({ success: true });
  });
});

app.get('/api/projects', authRequired, (req, res) => {
  db.all('SELECT * FROM projects ORDER BY created_at DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ projects: rows });
  });
});

app.post('/api/projects', authRequired, (req, res) => {
  const { name, description, status, owner_id } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  db.run('INSERT INTO projects (name, description, status, owner_id) VALUES (?, ?, ?, ?)', [name, description || '', status || 'active', owner_id || req.user.id], function(err) {
    if (err) return res.status(500).json({ error: 'Failed to create project' });
    res.status(201).json({ id: this.lastID, name, description, status: 'active', owner_id: owner_id || req.user.id });
  });
});

app.patch('/api/projects/:id', authRequired, (req, res) => {
  const projectId = parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(projectId)) return res.status(400).json({ error: 'Invalid project ID' });
  const { name, description, status, owner_id } = req.body;
  const updates = [];
  const params = [];
  if (name !== undefined) { updates.push('name = ?'); params.push(name); }
  if (description !== undefined) { updates.push('description = ?'); params.push(description); }
  if (status !== undefined) { updates.push('status = ?'); params.push(status); }
  if (owner_id !== undefined) { updates.push('owner_id = ?'); params.push(owner_id); }
  if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
  params.push(projectId);
  db.run(`UPDATE projects SET ${updates.join(', ')} WHERE id = ?`, params, function(err) {
    if (err) return res.status(500).json({ error: 'Failed to update' });
    if (this.changes === 0) return res.status(404).json({ error: 'Project not found' });
    res.json({ success: true });
  });
});

app.delete('/api/projects/:id', authRequired, (req, res) => {
  const projectId = parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(projectId)) return res.status(400).json({ error: 'Invalid project ID' });
  db.run('DELETE FROM projects WHERE id = ?', [projectId], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (this.changes === 0) return res.status(404).json({ error: 'Project not found' });
    res.json({ success: true });
  });
});

app.get('/api/events', authRequired, (req, res) => {
  db.all('SELECT * FROM events ORDER BY date, time', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ events: rows });
  });
});

app.post('/api/events', authRequired, (req, res) => {
  const { title, date, time } = req.body;
  if (!title || !date) return res.status(400).json({ error: 'Title and date required' });
  db.run('INSERT INTO events (title, date, time, created_by) VALUES (?, ?, ?, ?)', [title, date, time || '', req.user.id], function(err) {
    if (err) return res.status(500).json({ error: 'Failed to create event' });
    res.status(201).json({ id: this.lastID, title, date, time, created_by: req.user.id });
  });
});

app.delete('/api/events/:id', authRequired, (req, res) => {
  const eventId = parseInt(req.params.id, 10);
  if (!Number.isSafeInteger(eventId)) return res.status(400).json({ error: 'Invalid event ID' });
  db.run('DELETE FROM events WHERE id = ?', [eventId], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (this.changes === 0) return res.status(404).json({ error: 'Event not found' });
    res.json({ success: true });
  });
});

app.get('/api/whiteboard', authRequired, (req, res) => {
  db.all('SELECT * FROM whiteboard_strokes ORDER BY created_at ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ strokes: rows.map(r => ({ ...r, data: JSON.parse(r.data) })) });
  });
});

app.post('/api/whiteboard', authRequired, (req, res) => {
  const { data } = req.body;
  if (!data) return res.status(400).json({ error: 'Stroke data required' });
  db.run('INSERT INTO whiteboard_strokes (data, created_by) VALUES (?, ?)', [JSON.stringify(data), req.user.id], function(err) {
    if (err) return res.status(500).json({ error: 'Failed to save stroke' });
    res.status(201).json({ id: this.lastID, data, created_by: req.user.id });
  });
});

app.delete('/api/whiteboard', authRequired, (req, res) => {
  db.run('DELETE FROM whiteboard_strokes', [], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ success: true });
  });
});

app.get('/api/settings', authRequired, (req, res) => {
  db.all('SELECT key, value FROM settings', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    const obj = {}; rows.forEach(r => obj[r.key] = r.value);
    res.json({ settings: obj });
  });
});

app.post('/api/settings', adminRequired, (req, res) => {
  const { key, value } = req.body;
  if (!key) return res.status(400).json({ error: 'Key required' });
  db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value], function(err) {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ success: true });
  });
});

app.get('/api/admin/stats', adminRequired, (req, res) => {
  db.all('SELECT u.id, u.username, u.status, u.last_seen, COUNT(s.id) as session_count FROM users u LEFT JOIN sessions s ON u.id = s.user_id GROUP BY u.id', [], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    res.json({ users: rows });
  });
});

app.post('/api/admin/google-drive', adminRequired, (req, res) => {
  const { clientId, clientSecret, refreshToken, folderId } = req.body;
  if (!clientId || !clientSecret || !refreshToken || !folderId) return res.status(400).json({ error: 'All fields required' });
  configStore.writeConfig({ google: { clientId, clientSecret, refreshToken, folderId } });
  res.json({ success: true });
});

app.post('/api/admin/google-drive/test', adminRequired, async (req, res) => {
  const googleConfig = configStore.getGoogleConfig();
  if (!googleConfig.clientId) return res.status(400).json({ error: 'Not configured' });
  try {
    const { google } = require('googleapis');
    const oauth2Client = new google.auth.OAuth2(googleConfig.clientId, googleConfig.clientSecret);
    oauth2Client.setCredentials({ refresh_token: googleConfig.refreshToken });
    const drive = google.drive({ version: 'v3', auth: oauth2Client });
    await drive.files.list({ pageSize: 1, fields: 'files(id)' });
    res.json({ success: true });
  } catch (e) {
    console.error('[google-drive-test] Test failed:', e);
    res.status(500).json({ error: 'Test failed' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

io = setupSocket(server, db, JWT_SECRET, SERVER_ID);
registerHeartbeat();

// server.listen(PORT) is called by startServer() in server-only.js to avoid ERR_SERVER_ALREADY_LISTEN

module.exports = { app, server, startServer: (port) => server.listen(port) };
