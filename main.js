const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, desktopCapturer, safeStorage, session, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

try {
  const configPath = path.join(app.getPath('userData'), 'vo_config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    let configData = {};
    const canEncrypt = Boolean(safeStorage && safeStorage.isEncryptionAvailable());
    if (raw && raw.enc) {
      if (canEncrypt) configData = JSON.parse(safeStorage.decryptString(Buffer.from(raw.enc, 'base64')));
    } else {
      if (raw && raw.plain) configData = JSON.parse(raw.plain);
      else configData = raw || {};
      if (!configData || typeof configData !== 'object' || Array.isArray(configData)) configData = {};
      const migrated = canEncrypt ? { enc: safeStorage.encryptString(JSON.stringify(configData)).toString('base64') } : { plain: JSON.stringify(configData) };
      const temporary = `${configPath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      try {
        fs.writeFileSync(temporary, JSON.stringify(migrated), { mode: 0o600, flag: 'wx' });
        fs.renameSync(temporary, configPath);
      } catch (migrationError) {
        try { fs.unlinkSync(temporary); } catch (cleanupError) {} throw migrationError;
      }
      if (!canEncrypt) configData = configData;
    }
    if (configData.perfHardware === false) { app.disableHardwareAcceleration(); console.log('[perf] GPU Hardware Acceleration disabled.'); }
  }
} catch (e) { console.error('[perf] Failed to check hardware acceleration settings:', e); }

const { exec, spawn, execFile } = require('child_process');
const { app: serverApp, server } = require('./backend/server');

const PORT = process.env.PORT || 3000;
let BASE_URL = `http://localhost:${PORT}`;
let serverReady = false;
let isSecondaryInstance = false;

let mainWindow;
let miniWindow = null;
let tray = null;
let pendingShareSourceId = null;
const isDev = !app.isPackaged;

const startHidden = process.argv.includes('--hidden');
const configStore = require('./backend/config-store');

const intentionalShutdownPath = () => path.join(app.getPath('userData'), 'vo-intentional-shutdown.json');
const desktopAuthPath = () => path.join(app.getPath('userData'), 'vo-desktop-auth.json');
const hasIntentionalShutdown = () => fs.existsSync(intentionalShutdownPath());
function clearIntentionalShutdown() { try { if (hasIntentionalShutdown()) fs.unlinkSync(intentionalShutdownPath()); } catch (e) {} }

function headquartersOrigin(address) {
  const url = new URL(address);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Invalid Headquarters Address');
  }
  return url.origin;
}

function saveDesktopAuth(auth) {
  if (!safeStorage || !safeStorage.isEncryptionAvailable()) {
    console.warn('[security] OS secure storage is unavailable; desktop auto-login was not persisted.');
    return;
  }
  const encrypted = safeStorage.encryptString(JSON.stringify(auth));
  const temporary = `${desktopAuthPath()}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temporary, JSON.stringify({ enc: encrypted.toString('base64') }), { mode: 0o600, flag: 'wx' });
    fs.renameSync(temporary, desktopAuthPath());
  } catch (e) {
    try { fs.unlinkSync(temporary); } catch {} throw e;
  }
}

function loadDesktopAuth() {
  if (!safeStorage || !safeStorage.isEncryptionAvailable()) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(desktopAuthPath(), 'utf8'));
    if (raw && raw.enc) {
      return JSON.parse(safeStorage.decryptString(Buffer.from(raw.enc, 'base64')));
    }
  } catch (e) { return null; }
  return null;
}

function stripSecretsForPlaintext(obj) {
  const stripped = { ...obj };
  delete stripped.token;
  delete stripped.quitPassword;
  return stripped;
}

let serverProcess = null;

function startLocalServer() {
  return new Promise((resolve, reject) => {
    if (serverReady) {
      resolve();
      return;
    }
    try {
      server.listen(PORT, () => {
        console.log(`[electron] Local server running on port ${PORT}`);
        BASE_URL = `http://localhost:${PORT}`;
        serverReady = true;
        resolve();
      });
      server.on('error', (err) => {
        console.error('[electron] Server error:', err);
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
}

app.whenReady().then(async () => {
  if (startHidden && hasIntentionalShutdown()) {
    clearIntentionalShutdown();
    app.quit();
    return;
  }
  if (!startHidden) {
    clearIntentionalShutdown();
  }

  const configuredAutostartEnabled = app.getLoginItemSettings().openAtLogin;
  const shouldAutostart = configuredAutostartEnabled && !hasIntentionalShutdown();
  app.setLoginItemSettings({ openAtLogin: shouldAutostart });

  await cleanupLegacyExternalSupervisors();
  writeStopFlag();
  startWatchdog();

  const desktopAuth = loadDesktopAuth();
  if (desktopAuth && desktopAuth.token && desktopAuth.user && desktopAuth.serverUrl) {
    BASE_URL = desktopAuth.serverUrl;
    serverReady = true;
  }

  createWindow();
  createTray();

  // Always start the local server so the app works on first run
  try {
    await startLocalServer();
  } catch (err) {
    console.error('[electron] Failed to start local server:', err);
  }
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hidden',
    trafficLightPosition: { x: 16, y: 16 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    show: false,
  });
  mainWindow.once('ready-to-show', () => { mainWindow.show(); });
  mainWindow.on('close', (event) => {
    if (!isSecondaryInstance && !app.isPackaged) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.loadURL(BASE_URL);
}

function createTray() {
  const iconPath = path.join(__dirname, 'frontend/assets/icon.png');
  tray = new Tray(iconPath);
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Virtual Office', click: () => { mainWindow.show(); } },
    { type: 'separator' },
    { label: 'Quit', click: () => { app.quit(); } },
  ]);
  tray.setToolTip('Virtual Office');
  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => { mainWindow.show(); });
}

function cleanupLegacyExternalSupervisors() {
  // No-op: legacy external supervisors removed
}

function writeStopFlag() {
  // No-op: stop flag handled by intentional shutdown file
}

function startWatchdog() {
  // No-op: watchdog not needed for local server
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

ipcMain.handle('authenticate-headquarters', async (_, { username, password, hq }) => {
  try {
    const origin = headquartersOrigin(hq);
    const response = await fetch(`${origin}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await response.json();
    if (!response.ok || !data.token || !data.user) {
      return { success: false, error: data.error || 'Invalid credentials' };
    }
    // Save desktop auth for auto-login
    saveDesktopAuth({
      token: data.token,
      user: data.user,
      serverUrl: origin,
    });
    BASE_URL = origin;
    serverReady = true;
    return { success: true, token: data.token, user: data.user };
  } catch (err) {
    return { success: false, error: err.message || 'Authentication failed' };
  }
});

ipcMain.handle('get-config', async () => {
  try {
    return configStore.readConfig();
  } catch (err) {
    console.error('[electron] get-config error:', err);
    return {};
  }
});

ipcMain.handle('set-config', async (_, data) => {
  try {
    return configStore.writeConfig(data);
  } catch (err) {
    console.error('[electron] set-config error:', err);
    throw err;
  }
});

ipcMain.handle('clear-config', async () => {
  try {
    const configPath = path.join(app.getPath('userData'), 'runtime-config.enc');
    if (fs.existsSync(configPath)) fs.unlinkSync(configPath);
    return { success: true };
  } catch (err) {
    console.error('[electron] clear-config error:', err);
    return { success: false };
  }
});

ipcMain.handle('get-desktop-sources', async () => {
  try {
    const sources = await desktopCapturer.getSources({ types: ['window', 'screen'] });
    return sources.map(s => ({ id: s.id, name: s.name, thumbnail: s.thumbnail.toDataURL() }));
  } catch (err) {
    console.error('[electron] get-desktop-sources error:', err);
    return [];
  }
});

ipcMain.handle('set-share-source', async (_, id) => {
  pendingShareSourceId = id;
  return { success: true };
});

ipcMain.handle('get-open-windows', async () => {
  try {
    const windows = BrowserWindow.getAllWindows();
    return windows.map(w => ({ id: w.id, title: w.getTitle(), url: w.webContents.getURL() }));
  } catch (err) {
    console.error('[electron] get-open-windows error:', err);
    return [];
  }
});

ipcMain.handle('inject-input', async (_, input) => {
  // Native input injection requires @nut-tree-fork/nut-js
  // This is a placeholder - actual implementation depends on nut-js availability
  console.warn('[electron] inject-input called but nut-js not available');
  return { success: false, error: 'Native input not available' };
});

ipcMain.handle('open-mini-chat', async () => {
  if (!miniWindow || miniWindow.isDestroyed()) {
    miniWindow = new BrowserWindow({
      width: 350,
      height: 500,
      frame: false,
      alwaysOnTop: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    miniWindow.loadURL(`${BASE_URL}/mini.html`);
  }
  miniWindow.show();
  return { success: true };
});

ipcMain.handle('close-mini-chat', async () => {
  if (miniWindow && !miniWindow.isDestroyed()) {
    miniWindow.close();
  }
  return { success: true };
});

ipcMain.handle('show-main-window', async () => {
  if (mainWindow) mainWindow.show();
  return { success: true };
});

ipcMain.handle('clear-desktop-auth', async () => {
  try {
    const authPath = desktopAuthPath();
    if (fs.existsSync(authPath)) fs.unlinkSync(authPath);
    return { success: true };
  } catch (err) {
    return { success: false };
  }
});

ipcMain.handle('turn-off-v-office', async () => {
  try {
    clearIntentionalShutdown();
    // Write intentional shutdown file to prevent auto-restart
    fs.writeFileSync(intentionalShutdownPath(), JSON.stringify({ timestamp: Date.now() }));
    app.quit();
    return { success: true };
  } catch (err) {
    return { success: false };
  }
});

ipcMain.handle('check-for-updates', async () => {
  try {
    const { autoUpdater } = require('electron-updater');
    const updateInfo = await autoUpdater.checkForUpdates();
    return { available: !!updateInfo, info: updateInfo };
  } catch (err) {
    console.error('[electron] check-for-updates error:', err);
    return { available: false, error: err.message };
  }
});

ipcMain.handle('download-update', async () => {
  try {
    const { autoUpdater } = require('electron-updater');
    await autoUpdater.downloadUpdate();
    return { success: true };
  } catch (err) {
    console.error('[electron] download-update error:', err);
    return { success: false };
  }
});

ipcMain.handle('install-update', async () => {
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.quitAndInstall();
    return { success: true };
  } catch (err) {
    console.error('[electron] install-update error:', err);
    return { success: false };
  }
});

ipcMain.handle('get-client-stats', async () => {
  try {
    const { totalmem, freemem, cpus } = require('os');
    return {
      platform: process.platform,
      arch: process.arch,
      totalMemory: totalmem(),
      freeMemory: freemem(),
      cpuCount: cpus().length,
      appVersion: app.getVersion(),
    };
  } catch (err) {
    return {};
  }
});

ipcMain.handle('has-native-control-support', async () => {
  try {
    require('@nut-tree-fork/nut-js');
    return true;
  } catch {
    return false;
  }
});

const { autoUpdater } = require('electron-updater');
autoUpdater.logger = require('electron-log');
autoUpdater.checkForUpdatesAndNotify();
