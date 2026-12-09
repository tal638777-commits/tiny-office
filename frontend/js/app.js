/* global console, document, window, navigator, RTCPeerConnection, io */
let currentUser = null;
let token = null;
let socket = null;
let users = [];
let API_URL = 'https://virtual-office-clean.onrender.com';

let clockIntervalId = null;

// Store login submit handler reference to allow cleanup on logout/reload
let loginSubmitHandler = null;

const authScreen = document.getElementById('auth-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const serverUrlInput = document.getElementById('server-url');

let previousSessionUnexpected = false;
let currentDeviceId = '';
let currentSessionId = null;

if (window.electronAPI) {
  window.electronAPI.getConfig().then(config => {
    if (config) {
      currentDeviceId = config.deviceId || '';
      if (config.wasUnexpectedExit) previousSessionUnexpected = true;
    }
  }).catch(() => {});
}

async function checkAutoLogin() {
  if (window.electronAPI) {
    const config = await window.electronAPI.getConfig();
    if (config) {
      currentDeviceId = config.deviceId || '';
      if (config.wasUnexpectedExit) previousSessionUnexpected = true;
    }
    if (config && config.token && config.user && config.serverUrl) {
      token = config.token;
      currentUser = config.user;
      API_URL = config.serverUrl;
      authScreen.classList.add('hidden');
      dashboardScreen.classList.remove('hidden');
      initApp();
      return;
    }
  }
}
checkAutoLogin();

// Define handler separately so it can be removed later
loginSubmitHandler = async (e) => {
  e.preventDefault();
  API_URL = serverUrlInput.value.replace(/\\/$/, '');
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    let data;
    if (window.electronAPI?.authenticateHeadquarters) {
      data = await window.electronAPI.authenticateHeadquarters(username, password, API_URL);
      if (!data.success) throw new Error(data.error || 'Invalid credentials');
    } else {
      const res = await fetch(`${API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      data = await res.json();
      if (!res.ok) throw new Error(data.error);
    }

    token = data.token;
    currentUser = data.user;

    if (window.electronAPI) {
      const config = await window.electronAPI.getConfig();
      if (config) currentDeviceId = config.deviceId || '';
      await window.electronAPI.setConfig({ token, user: currentUser, serverUrl: API_URL });
    }

    authScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    initApp();
  } catch (err) {
    loginError.textContent = `Could not connect to HQ: ${err.message}`;
  }
};

// Only add the listener if not already attached (prevents duplicates on reload)
if (loginForm && !loginForm._listenerAttached) {
  loginForm.addEventListener('submit', loginSubmitHandler);
  loginForm._listenerAttached = true;
}

let appInitialized = false;
async function initApp() {
  if (appInitialized) return;
  appInitialized = true;

  const prof = document.getElementById('my-profile');
  prof.innerHTML = `<img class="avatar" alt="Avatar"><div><div class="pname"></div><div class="pver">Team HQ · v1.0.0</div></div>`;
  prof.querySelector('img').src = currentUser.avatar || '';
  prof.querySelector('.pname').textContent = currentUser.username;

  startClock();

  getAppConfig().then(config => {
    applyAppearanceTheme(config.themeMode || 'dark', localStorage.getItem('vo_theme'));
  });

  connectSocket();
  loadUsers();
  setupEventListeners();
  setupViewNavigation();
  setupChat();
  setupCall();
  setupWhiteboard();
  setupProfileModal();
  setupSettings();
  setupQuickActions();
  setupCommandPalette();
}

function startClock() {
  const clock = document.getElementById('clock');
  if (!clock) return;
  if (clockIntervalId) clearInterval(clockIntervalId);
  clockIntervalId = setInterval(() => {
    clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }, 1000);
}

function stopClock() {
  if (clockIntervalId) {
    clearInterval(clockIntervalId);
    clockIntervalId = null;
  }
}

function getAppConfig() {
  return window.electronAPI?.getConfig() || Promise.resolve({});
}

function applyAppearanceTheme(themeMode, savedTheme) {
  const theme = savedTheme || themeMode;
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('vo_theme', theme);
}

function connectSocket() {
  if (socket?.connected) return;
  socket = io(API_URL, { auth: { token }, transports: ['websocket', 'polling'] });

  socket.on('connect', () => console.log('Socket connected'));
  socket.on('disconnect', (reason) => console.log('Socket disconnected:', reason));
  socket.on('connect_error', (err) => console.error('Socket error:', err));

  socket.on('user_status_change', (data) => updateUserStatus(data));
  socket.on('new_message', (msg) => renderMessage(msg));
  socket.on('activity_snapshot', (activities) => activities.forEach(a => updateUserActivity(a)));
  socket.on('user_activity', (data) => updateUserActivity(data));
  socket.on('apps_snapshot', (apps) => apps.forEach(a => updateUserApps(a)));
  socket.on('user_apps', (data) => updateUserApps(data));
  socket.on('control_support_snapshot', (supports) => supports.forEach(s => updateUserControlSupport(s)));
  socket.on('user_control_support', (data) => updateUserControlSupport(data));
  socket.on('call_roster', (data) => updateCallRoster(data.roster));
  socket.on('webrtc_offer', handleWebRTCOffer);
  socket.on('webrtc_answer', handleWebRTCAnswer);
  socket.on('webrtc_ice_candidate', handleICECandidate);
  socket.on('peer_stopped_sharing', handlePeerStoppedSharing);
  socket.on('control_requested', handleControlRequested);
  socket.on('control_granted', handleControlGranted);
  socket.on('control_denied', handleControlDenied);
  socket.on('control_revoked', handleControlRevoked);
  socket.on('control_input', handleControlInput);
  socket.on('call_peer_joined', handleCallPeerJoined);
  socket.on('call_peer_left', handleCallPeerLeft);
  socket.on('call_signal', handleCallSignal);
  socket.on('call_state', handleCallState);
  socket.on('call_ringing', handleCallRinging);
  socket.on('call_declined', handleCallDeclined);
  socket.on('wb_stroke', (stroke) => drawWhiteboardStroke(stroke));
  socket.on('wb_clear', () => clearWhiteboardCanvas());
  socket.on('session_revoked', () => { token = null; currentUser = null; location.reload(); });
}

function loadUsers() {
  fetch(`${API_URL}/api/users`, { headers: { Authorization: `Bearer ${token}` } })
    .then(r => r.json())
    .then(data => { users = data.users || []; renderTeamGrid(); })
    .catch(console.error);
}

function renderTeamGrid() {
  const grid = document.getElementById('team-grid');
  if (!grid) return;
  grid.innerHTML = users.map(u => `
    <div class="team-card" data-user-id="${u.id}">
      <div class="team-avatar" style="background: ${u.avatar || 'var(--primary)'}">${u.username?.[0]?.toUpperCase() || '?'}</div>
      <div class="team-name">${escapeHtml(u.username)}</div>
      <div class="team-status ${u.status}">${u.status === 'online' ? 'Online' : 'Offline'}</div>
    </div>
  `).join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function updateUserStatus(data) {
  const user = users.find(u => u.id === data.id);
  if (user) { user.status = data.status; user.last_seen = data.last_seen; }
  renderTeamGrid();
  updateCallRoster();
}

function updateUserActivity(data) { }
function updateUserApps(data) { }
function updateUserControlSupport(data) { }
function updateCallRoster(roster) { }

function setupEventListeners() { }
function setupViewNavigation() { }
function setupChat() { }
function setupCall() { }
function setupWhiteboard() { }
function setupProfileModal() { }
function setupSettings() { }
function setupQuickActions() { }
function setupCommandPalette() { }

function renderMessage(msg) { }
function handleWebRTCOffer(data) { }
function handleWebRTCAnswer(data) { }
function handleICECandidate(data) { }
function handlePeerStoppedSharing(data) { }
function handleControlRequested(data) { }
function handleControlGranted(data) { }
function handleControlDenied(data) { }
function handleControlRevoked(data) { }
function handleControlInput(data) { }
function handleCallPeerJoined(data) { }
function handleCallPeerLeft(data) { }
function handleCallSignal(data) { }
function handleCallState(data) { }
function handleCallRinging(data) { }
function handleCallDeclined(data) { }
function drawWhiteboardStroke(stroke) { }
function clearWhiteboardCanvas() { }

// Cleanup: stop clock, disconnect socket, and remove login event listener on logout or session revocation.
export function destroyApp() {
  stopClock();
  if (socket) {
    socket.disconnect();
    socket = null;
  }
  token = null;
  currentUser = null;
  users = [];
  appInitialized = false;
  // Remove login form submit listener to prevent memory leak on reload
  if (loginForm && loginSubmitHandler) {
    loginForm.removeEventListener('submit', loginSubmitHandler);
    loginSubmitHandler = null;
    loginForm._listenerAttached = false;
  }
}