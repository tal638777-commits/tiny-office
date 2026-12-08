const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

function setupSocket(server, db, JWT_SECRET, SERVER_ID) {
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || `http://localhost:${process.env.PORT || 3000}`)
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);

  const LOOPBACK_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
  const HOSTED_ORIGIN = /^https:\/\/([a-z0-9-]+\.)*(netlify\.app|netlify\.live)$/i;
  const APP_SHELL_ORIGINS = new Set(['capacitor://localhost', 'ionic://localhost', 'file://', 'null']);
  const corsOriginCheck = (origin, cb) => {
    if (!origin) return cb(null, true);
    if (allowedOrigins.includes(origin) || LOOPBACK_ORIGIN.test(origin) || HOSTED_ORIGIN.test(origin) || APP_SHELL_ORIGINS.has(origin)) return cb(null, true);
    return cb(new Error(`Origin not allowed by CORS: ${origin}`));
  };

  const io = new Server(server, {
    cors: { origin: corsOriginCheck },
    pingInterval: 10000,
    pingTimeout: 20000,
    connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000, skipMiddlewares: false }
  });

  const onlineUsers = new Map();
  const callParticipants = new Map();
  const pendingControl = new Map();
  const activeControl = new Map();
  const screenShareSessions = new Map();

  const controlKey = (sharerId, controllerId) => `${sharerId}:${controllerId}`;
  const getOnlineSockets = (userId) => onlineUsers.get(Number(userId)) || new Set();
  const sendToUser = (userId, event, payload, exceptSocketId = null) => {
    for (const sid of getOnlineSockets(userId)) if (sid !== exceptSocketId) io.to(sid).emit(event, payload);
  };
  const payloadWithin = (value, maxBytes) => {
    try { return Buffer.byteLength(JSON.stringify(value), 'utf8') <= maxBytes; } catch { return false; }
  };
  const userActivity = new Map();
  const userApps = new Map();
  const userControlSupport = new Map();

  let heartbeatIntervalId = null;

  function logStatusTransition(userId, status, reason, deviceId = null, appVersion = null) {
    db.run("INSERT INTO user_status_history (user_id, status, reason, device_id, app_version) VALUES (?, ?, ?, ?, ?)", [userId, status, reason, deviceId, appVersion], (err) => {
      if (err) console.error('[presence] Failed to log status transition:', err.message);
    });
  }

  function broadcastCallRoster() {
    const roster = [...callParticipants.keys()];
    io.emit('call_roster', { roster });
  }

  function handleSendMessage(socket, data) {
    if (!data || typeof data.content !== 'string' || data.content.length < 1 || data.content.length > 10000) return;
    const type = ['text', 'image', 'file'].includes(data.type) ? data.type : 'text';
    const recipientId = data.recipient_id == null || data.recipient_id === '' ? null : Number(data.recipient_id);
    if (recipientId !== null && (!Number.isSafeInteger(recipientId) || recipientId <= 0)) return;
    const channel = recipientId == null
      ? (data && typeof data.channel === 'string' && /^[a-z0-9_-]{1,64}$/i.test(data.channel.trim()) ? data.channel.trim() : 'general')
      : null;
    db.run("INSERT INTO messages (sender_id, content, type, recipient_id, channel) VALUES (?, ?, ?, ?, ?)",
      [socket.user.id, data.content, type, recipientId, channel], function (err) {
        if (err) return;
        const msg = { id: this.lastID, sender_id: socket.user.id, username: socket.user.username, content: data.content, type, recipient_id: recipientId, channel, timestamp: new Date() };
        if (recipientId == null) { io.emit('new_message', msg); }
        else {
          const sids = onlineUsers.get(recipientId);
          if (sids) sids.forEach(sid => io.to(sid).emit('new_message', msg));
          io.to(socket.id).emit('new_message', msg);
        }
      });
  }

  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication error'));
    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err || !decoded || !Number.isSafeInteger(Number(decoded.id))) return next(new Error('Authentication error'));
      db.get('SELECT id, username, auth_version FROM users WHERE id = ?', [decoded.id], (dbErr, user) => {
        if (dbErr || !user || Number(user.auth_version || 0) !== Number(decoded.auth_version || 0)) return next(new Error('Authentication error'));
        socket.user = { id: Number(user.id), username: user.username, auth_version: Number(user.auth_version || 0) };
        socket.deviceId = typeof socket.handshake.auth.deviceId === 'string' ? socket.handshake.auth.deviceId.slice(0, 128) : 'browser_client';
        socket.appVersion = typeof socket.handshake.auth.appVersion === 'string' ? socket.handshake.auth.appVersion.slice(0, 64) : '1.0.0';
        next();
      });
    });
  });

  io.on('connection', (socket) => {
    socket.join(`user:${Number(socket.user.id)}`);
    if (socket.handshake.auth && socket.handshake.auth.secondary) {
      console.log(`Secondary (chat) connection: ${socket.user.username}`);
      socket.on('send_message', (data) => handleSendMessage(socket, data));
      return;
    }

    console.log(`User connected: ${socket.user.username}`);
    if (!onlineUsers.has(socket.user.id)) onlineUsers.set(socket.user.id, new Set());
    const isFirstConnection = onlineUsers.get(socket.user.id).size === 0;
    onlineUsers.get(socket.user.id).add(socket.id);

    if (isFirstConnection) {
      db.run("UPDATE users SET status = 'online' WHERE id = ?", [socket.user.id], () => {
        io.emit('user_status_change', { id: socket.user.id, status: 'online' });
      });
    }

    const hasControlSupport = !!socket.handshake.auth.hasControlSupport;
    userControlSupport.set(socket.user.id, hasControlSupport);
    io.emit('user_control_support', { id: socket.user.id, supported: hasControlSupport });

    const finalizeConnection = (socket) => {
      socket.emit('activity_snapshot', [...userActivity.entries()].map(([id, a]) => ({ id, ...a })));
      socket.emit('apps_snapshot', [...userApps.entries()].map(([id, apps]) => ({ id, apps })));
      socket.emit('control_support_snapshot', [...userControlSupport.entries()].map(([id, supported]) => ({ id, supported })));
      socket.emit('call_roster', { roster: [...callParticipants.keys()] });
    };

    const createNewSession = (socket) => {
      socket.sessionId = null;
      db.run("INSERT INTO sessions (user_id, server_id, device_id, app_version, last_heartbeat) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)", [socket.user.id, SERVER_ID, socket.deviceId, socket.appVersion], function (err) {
        if (!err) { socket.sessionId = this.lastID; socket.emit('session_created', { sessionId: this.lastID }); }
        finalizeConnection(socket);
      });
    };

    const existingSessionId = socket.handshake.auth.sessionId ? Number(socket.handshake.auth.sessionId) : null;
    if (existingSessionId) {
      db.get("SELECT id, user_id, device_id FROM sessions WHERE id = ? AND ended_at IS NULL", [existingSessionId], (err, row) => {
        if (!err && row && row.user_id === socket.user.id) {
          socket.sessionId = row.id;
          db.run("UPDATE sessions SET last_heartbeat = CURRENT_TIMESTAMP WHERE id = ?", [row.id]);
          socket.emit('session_created', { sessionId: row.id });
          finalizeConnection(socket);
        } else { createNewSession(socket); }
      });
    } else { createNewSession(socket); }

    socket.on('activity_update', (data) => {
      const view = (data && data.view) || 'office';
      const label = (data && data.label) || '';
      userActivity.set(socket.user.id, { view, label });
      io.emit('user_activity', { id: socket.user.id, view, label });
    });

    socket.on('apps_update', (data) => {
      const apps = Array.isArray(data && data.apps) ? data.apps.slice(0, 25) : [];
      userApps.set(socket.user.id, apps);
      io.emit('user_apps', { id: socket.user.id, apps });
    });

    socket.on('client_graceful_exit', (ack) => {
      socket.isGracefulExit = true;
      if (socket.sessionId) {
        db.run("UPDATE sessions SET ended_at = CURRENT_TIMESTAMP, exit_status = 'graceful', exit_reason = 'Application closed normally' WHERE id = ?", [socket.sessionId], () => {
          if (typeof ack === 'function') ack({ ok: true });
        });
      } else if (typeof ack === 'function') { ack({ ok: true }); }
    });

    socket.on('report_unexpected_termination', (data) => {
      const targetUserId = socket.user.id;
      const targetDeviceId = data && data.deviceId ? data.deviceId : socket.deviceId;
      const targetAppVersion = data && data.appVersion ? data.appVersion : socket.appVersion;
      db.get("SELECT id FROM sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 1", [targetUserId], (err, row) => {
        if (!err && row) db.run("UPDATE sessions SET exit_status = 'unexpected', exit_reason = 'Application stopped unexpectedly (crash/power failure)' WHERE id = ?", [row.id]);
      });
      logStatusTransition(targetUserId, 'unexpected_termination', 'Application startup recovery: previous run ended unexpectedly', targetDeviceId, targetAppVersion);
    });

    socket.on('heartbeat', (data) => {
      if (!data || data.userId !== socket.user.id || data.sessionId !== socket.sessionId || data.deviceId !== socket.deviceId) { console.warn(`[presence] Spoofed/invalid heartbeat from ${socket.user.username}`); return; }
      if (socket.sessionId) {
        const stats = data.stats || {};
        db.run(`UPDATE sessions SET last_heartbeat = CURRENT_TIMESTAMP, cpu_usage = ?, ram_usage = ?, os = ?, network_quality = ? WHERE id = ?`, [stats.cpu !== undefined ? Number(stats.cpu) : null, stats.ram !== undefined ? Number(stats.ram) : null, stats.os || null, stats.network_quality || null, socket.sessionId]);
      }
      socket.emit('heartbeat_ack', { timestamp: data.timestamp });
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.username}`);
      const exitStatus = socket.isGracefulExit ? 'graceful' : 'unexpected';
      const exitReason = socket.isGracefulExit ? 'Application closed normally' : 'Connection dropped unexpectedly';
      for (const map of [pendingControl, activeControl, screenShareSessions]) {
        for (const key of map.keys()) { if (key.startsWith(`${socket.user.id}:`) || key.endsWith(`:${socket.user.id}`)) map.delete(key); }
      }
      if (socket.sessionId) { db.run("UPDATE sessions SET ended_at = CURRENT_TIMESTAMP, exit_status = ?, exit_reason = ? WHERE id = ? AND ended_at IS NULL", [exitStatus, exitReason, socket.sessionId]); }
      const sids = onlineUsers.get(socket.user.id);
      if (sids) {
        sids.delete(socket.id);
        if (sids.size > 0) { logStatusTransition(socket.user.id, 'online', `Client disconnected (exit: ${exitStatus}). Other client(s) still active.`, socket.deviceId, socket.appVersion); return; }
      }
      onlineUsers.delete(socket.user.id);
      userActivity.delete(socket.user.id);
      userApps.delete(socket.user.id);
      userControlSupport.delete(socket.user.id);
      io.emit('user_activity', { id: socket.user.id, view: null, label: '' });
      io.emit('user_apps', { id: socket.user.id, apps: [] });
      io.emit('user_control_support', { id: socket.user.id, supported: false });
      const participantSockets = callParticipants.get(Number(socket.user.id));
      if (participantSockets) { participantSockets.delete(socket.id); if (!participantSockets.size) { callParticipants.delete(Number(socket.user.id)); socket.broadcast.emit('call_peer_left', { id: socket.user.id }); broadcastCallRoster(); } }
      const finalStatus = 'offline';
      const auditStatus = socket.isGracefulExit ? 'closed' : 'disconnected';
      const transitionReason = socket.isGracefulExit ? 'Application closed normally' : 'Lost connection unexpectedly (heartbeat timeout / network lost)';
      db.run("UPDATE users SET status = ?, last_seen = CURRENT_TIMESTAMP WHERE id = ?", [finalStatus, socket.user.id], () => {
        io.emit('user_status_change', { id: socket.user.id, status: finalStatus, last_seen: new Date() });
        logStatusTransition(socket.user.id, auditStatus, transitionReason, socket.deviceId, socket.appVersion);
      });
    });

    socket.on('set_status_message', (data) => {
      const message = data && typeof data.message === 'string' ? data.message.trim().slice(0, 240) : '';
      db.run("UPDATE users SET status_message = ? WHERE id = ?", [message, socket.user.id], () => { io.emit('user_status_change', { id: socket.user.id, message }); });
    });

    socket.on('profile_update', (data) => { io.emit('user_profile_updated', data); });
    socket.on('send_message', (data) => handleSendMessage(socket, data));

    socket.on('webrtc_offer', (data) => {
      const targetId = Number(data && data.target_id);
      const sharerId = Number(socket.user.id);
      if (!Number.isSafeInteger(targetId) || targetId <= 0 || targetId === sharerId || !data.offer || !payloadWithin(data.offer, 256 * 1024)) return;
      if (getOnlineSockets(targetId).size) { screenShareSessions.set(`${sharerId}:${targetId}`, Date.now() + 10 * 60_000); sendToUser(targetId, 'webrtc_offer', { sender_id: sharerId, username: socket.user.username, offer: data.offer }); }
    });

    socket.on('webrtc_answer', (data) => {
      const targetId = Number(data && data.target_id);
      const viewerId = Number(socket.user.id);
      const key = `${targetId}:${viewerId}`;
      if (!Number.isSafeInteger(targetId) || targetId <= 0 || targetId === viewerId || !data.answer || !payloadWithin(data.answer, 256 * 1024)) return;
      const expires = screenShareSessions.get(key);
      if (!expires || expires < Date.now()) { screenShareSessions.delete(key); return; }
      sendToUser(targetId, 'webrtc_answer', { sender_id: viewerId, answer: data.answer });
    });

    socket.on('webrtc_ice_candidate', (data) => {
      const targetId = Number(data && data.target_id);
      const role = data && data.role === 'sharer' ? 'sharer' : 'viewer';
      const key = role === 'sharer' ? `${Number(socket.user.id)}:${targetId}` : `${targetId}:${Number(socket.user.id)}`;
      if (!Number.isSafeInteger(targetId) || targetId <= 0 || targetId === Number(socket.user.id) || !data.candidate || !payloadWithin(data.candidate, 32 * 1024)) return;
      const expires = screenShareSessions.get(key);
      if (!expires || expires < Date.now()) { screenShareSessions.delete(key); return; }
      sendToUser(targetId, 'webrtc_ice_candidate', { sender_id: socket.user.id, candidate: data.candidate, role });
    });

    socket.on('stop_screen_share', () => {
      const prefix = `${Number(socket.user.id)}:`;
      for (const key of screenShareSessions.keys()) if (key.startsWith(prefix)) screenShareSessions.delete(key);
      socket.broadcast.emit('peer_stopped_sharing', { sender_id: socket.user.id });
    });

    socket.on('request_control', (data) => {
      const sharerId = Number(data && data.target_id);
      if (!Number.isSafeInteger(sharerId) || sharerId <= 0 || sharerId === Number(socket.user.id)) return;
      if (!userControlSupport.get(sharerId) || !getOnlineSockets(sharerId).size) return;
      const key = controlKey(sharerId, Number(socket.user.id));
      pendingControl.set(key, Date.now() + 60_000);
      sendToUser(sharerId, 'control_requested', { sender_id: socket.user.id, username: socket.user.username });
    });
    socket.on('grant_control', (data) => {
      const controllerId = Number(data && data.target_id);
      const key = controlKey(Number(socket.user.id), controllerId);
      const expires = pendingControl.get(key);
      if (!Number.isSafeInteger(controllerId) || !expires || expires < Date.now()) return;
      pendingControl.delete(key);
      activeControl.set(key, Date.now() + 5 * 60_000);
      sendToUser(controllerId, 'control_granted', { sender_id: socket.user.id });
    });
    socket.on('deny_control', (data) => {
      const controllerId = Number(data && data.target_id);
      const key = controlKey(Number(socket.user.id), controllerId);
      if (!pendingControl.has(key)) return;
      pendingControl.delete(key);
      sendToUser(controllerId, 'control_denied', { sender_id: socket.user.id });
    });
    socket.on('revoke_control', (data) => {
      const targetId = Number(data && data.target_id);
      if (!Number.isSafeInteger(targetId) || targetId <= 0) return;
      const asSharer = controlKey(Number(socket.user.id), targetId);
      const asController = controlKey(targetId, Number(socket.user.id));
      if (activeControl.has(asSharer)) { activeControl.delete(asSharer); sendToUser(targetId, 'control_revoked', { sender_id: socket.user.id }); }
      else if (activeControl.has(asController)) { activeControl.delete(asController); sendToUser(targetId, 'control_revoked', { sender_id: socket.user.id }); }
    });
    socket.on('control_input', (data) => {
      const sharerId = Number(data && data.target_id);
      if (!Number.isSafeInteger(sharerId) || sharerId <= 0 || !payloadWithin(data && data.input, 16 * 1024)) return;
      const key = controlKey(sharerId, Number(socket.user.id));
      const expires = activeControl.get(key);
      if (!expires || expires < Date.now()) { activeControl.delete(key); return; }
      sendToUser(sharerId, 'control_input', { sender_id: socket.user.id, input: data.input });
    });

    socket.on('call_join', () => {
      const userId = Number(socket.user.id);
      const peers = [...callParticipants.keys()].filter(id => Number(id) !== userId);
      if (!callParticipants.has(userId)) callParticipants.set(userId, new Set());
      callParticipants.get(userId).add(socket.id);
      socket.emit('call_peers', { peers });
      peers.forEach(pid => sendToUser(pid, 'call_peer_joined', { id: userId, username: socket.user.username }));
      broadcastCallRoster();
    });

    socket.on('call_start', (data) => {
      const targets = data && data.targets;
      const ids = (targets === 'all' || !Array.isArray(targets)) ? [...onlineUsers.keys()] : targets;
      ids.map(Number).filter(id => Number.isSafeInteger(id) && id > 0 && id !== Number(socket.user.id)).forEach(id => { sendToUser(id, 'call_ringing', { from: { id: socket.user.id, username: socket.user.username } }); });
    });

    socket.on('call_decline', (data) => {
      const targetId = Number(data && data.target_id);
      if (!Number.isSafeInteger(targetId) || targetId <= 0) return;
      sendToUser(targetId, 'call_declined', { id: socket.user.id, username: socket.user.username });
    });

    socket.on('call_leave', () => {
      const participantSockets = callParticipants.get(Number(socket.user.id));
      if (!participantSockets) return;
      participantSockets.delete(socket.id);
      if (!participantSockets.size) { callParticipants.delete(Number(socket.user.id)); socket.broadcast.emit('call_peer_left', { id: socket.user.id }); }
      broadcastCallRoster();
    });

    socket.on('call_signal', (data) => {
      const targetId = Number(data && data.target_id);
      if (!Number.isSafeInteger(targetId) || targetId <= 0 || targetId === Number(socket.user.id)) return;
      if (!callParticipants.has(Number(socket.user.id)) || !callParticipants.has(targetId) || !payloadWithin(data && data.data, 256 * 1024)) return;
      sendToUser(targetId, 'call_signal', { sender_id: socket.user.id, data: data.data });
    });

    socket.on('call_state', (data) => {
      if (!callParticipants.has(Number(socket.user.id))) return;
      callParticipants.forEach((_sids, uid) => { if (Number(uid) !== Number(socket.user.id)) sendToUser(uid, 'call_state', { sender_id: socket.user.id, cam: !!(data && data.cam), mic: !!(data && data.mic) }); });
    });

    socket.on('wb_stroke', (stroke) => {
      if (!stroke || !payloadWithin(stroke, 64 * 1024)) return;
      db.run("INSERT INTO whiteboard_strokes (data, created_by) VALUES (?, ?)", [JSON.stringify(stroke), socket.user.id]);
      socket.broadcast.emit('wb_stroke', stroke);
    });
    socket.on('wb_clear', () => {
      if (!callParticipants.has(Number(socket.user.id))) return;
      db.run("DELETE FROM whiteboard_strokes");
      socket.broadcast.emit('wb_clear');
    });
  });

  heartbeatIntervalId = setInterval(() => {
    db.all(`SELECT s.id, s.user_id, s.device_id, s.app_version, u.username FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.ended_at IS NULL AND datetime(s.last_heartbeat) < datetime('now', '-90 seconds')`, [], (err, rows) => {
      if (err || !rows) return;
      rows.forEach(row => {
        console.warn(`[presence] Heartbeat timeout detected for user: ${row.username} (session ID: ${row.id})`);
        db.run(`UPDATE sessions SET ended_at = last_heartbeat, exit_status = 'unexpected', exit_reason = 'Heartbeat timeout (unexpected disconnection / network loss)' WHERE id = ?`, [row.id], () => {
          db.get("SELECT COUNT(*) as count FROM sessions WHERE user_id = ? AND ended_at IS NULL", [row.user_id], (err, countRow) => {
            if (!err && countRow && countRow.count === 0) {
              db.run("UPDATE users SET status = 'offline', last_seen = CURRENT_TIMESTAMP WHERE id = ?", [row.user_id], () => {
                io.emit('user_status_change', { id: row.user_id, status: 'offline', last_seen: new Date() });
                logStatusTransition(row.user_id, 'disconnected', 'Lost connection unexpectedly (heartbeat timeout)', row.device_id, row.app_version);
              });
            }
          });
        });
      });
    });
  }, 30000);

  io.userActivity = userActivity;
  io.revokeUserSockets = (userId) => {
    const room = `user:${Number(userId)}`;
    io.to(room).emit('session_revoked', { reason: 'credentials_changed' });
    io.in(room).disconnectSockets(true);
  };

  // Cleanup: clear the heartbeat interval when the server shuts down to prevent memory leaks.
  io.destroyHeartbeatInterval = () => {
    if (heartbeatIntervalId) {
      clearInterval(heartbeatIntervalId);
      heartbeatIntervalId = null;
    }
  };

  return io;
}

module.exports = setupSocket;
