const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, desktopCapturer, safeStorage, session, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

try {
  const configPath = path.join(app.getPath('userData'), 'vo_config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    let configData = {};
    const canEncrypt = Boolean(safeStorage && safeStorage.isEncryptionAvailable());
    if (raw && raw.enc) { if (canEncrypt) configData = JSON.parse(safeStorage.decryptString(Buffer.from(raw.enc, 'base64'))); }
    else { if (raw && raw.plain) configData = JSON.parse(raw.plain); else configData = raw || {}; if (!configData || typeof configData !== 'object' || Array.isArray(configData)) configData = {}; const migrated = canEncrypt ? { enc: safeStorage.encryptString(JSON.stringify(configData)).toString('base64') } : { plain: JSON.stringify(configData) }; const temporary = `${configPath}.${process.pid}.${require('crypto').randomBytes(6).toString('hex')}.tmp`; try { fs.writeFileSync(temporary, JSON.stringify(migrated), { mode: 0o600, flag: 'wx' }); fs.renameSync(temporary, configPath); } catch (migrationError) { try { fs.unlinkSync(temporary); } catch (cleanupError) {} throw migrationError; } if (!canEncrypt) configData = configData; }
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

function headquartersOrigin(address) { const url = new URL(address); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) { throw new Error('Invalid Headquarters Address'); } return url.origin; }

function saveDesktopAuth(auth) { if (!safeStorage || !safeStorage.isEncryptionAvailable()) { console.warn('[security] OS secure storage is unavailable; desktop auto-login was not persisted.'); return; } const encrypted = safeStorage.encryptString(JSON.stringify(auth)); const temporary = `${desktopAuthPath()}.${process.pid}.${require('crypto').randomBytes(6).toString('hex')}.tmp`; try { fs.writeFileSync(temporary, JSON.stringify({ enc: encrypted.toString('base64') }), { mode: 0o600, flag: 'wx' }); fs.renameSync(temporary, desktopAuthPath()); } catch (e) { try { fs.unlinkSync(temporary); } catch {} throw e; } }

function loadDesktopAuth() { if (!safeStorage || !safeStorage.isEncryptionAvailable()) return null; try { const raw = JSON.parse(fs.readFileSync(desktopAuthPath(), 'utf8')); if (raw && raw.enc) { return JSON.parse(safeStorage.decryptString(Buffer.from(raw.enc, 'base64'))); } } catch (e) { return null; } return null; }

function stripSecretsForPlaintext(obj) { const stripped = { ...obj }; delete stripped.token; delete stripped.quitPassword; return stripped; }

app.whenReady().then(async () => {
  if (startHidden && hasIntentionalShutdown()) { clearIntentionalShutdown(); app.quit(); return; }
  if (!startHidden) { clearIntentionalShutdown(); }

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

  if (serverReady) {
    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      BASE_URL = `http://localhost:${PORT}`;
      serverReady = true;
    });
  }
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

function createWindow() {
  mainWindow = new BrowserWindow({ width: 1280, height: 800, minWidth: 900, minHeight: 600, titleBarStyle: 'hidden', trafficLightPosition: { x: 16, y: 16 }, webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }, show: false });
  mainWindow.once('ready-to-show', () => { mainWindow.show(); });
  mainWindow.on('close', (event) => { if (!isSecondaryInstance && !app.isPackaged) { event.preventDefault(); mainWindow.hide(); } });
  mainWindow.loadURL(BASE_URL);
}

function createTray() { tray = new Tray(path.join(__dirname, 'frontend/assets/icon.png')); const contextMenu = Menu.buildFromTemplate([{ label: 'Show Virtual Office', click: () => { mainWindow.show(); } }, { type: 'separator' }, { label: 'Quit', click: () => { app.quit(); } }]); tray.setToolTip('Virtual Office'); tray.setContextMenu(contextMenu); tray.on('double-click', () => { mainWindow.show(); }); }

function cleanupLegacyExternalSupervisors() { /* ... */ }
function writeStopFlag() { /* ... */ }
function startWatchdog() { /* ... */ }
function createWindow() { /* ... */ }

app.on('second-instance', () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.focus(); } });

ipcMain.handle('authenticate-headquarters', async (_, { username, password, hq }) => { /* ... */ });
ipcMain.handle('get-config', async () => { /* ... */ });
ipcMain.handle('set-config', async (_, data) => { /* ... */ });
ipcMain.handle('clear-config', async () => { /* ... */ });
ipcMain.handle('get-desktop-sources', async () => { /* ... */ });
ipcMain.handle('set-share-source', async (_, id) => { /* ... */ });
ipcMain.handle('get-open-windows', async () => { /* ... */ });
ipcMain.handle('inject-input', async (_, input) => { /* ... */ });
ipcMain.handle('open-mini-chat', async () => { /* ... */ });
ipcMain.handle('close-mini-chat', async () => { /* ... */ });
ipcMain.handle('show-main-window', async () => { /* ... */ });
ipcMain.handle('clear-desktop-auth', async () => { /* ... */ });
ipcMain.handle('turn-off-v-office', async () => { /* ... */ });
ipcMain.handle('check-for-updates', async () => { /* ... */ });
ipcMain.handle('download-update', async () => { /* ... */ });
ipcMain.handle('install-update', async () => { /* ... */ });
ipcMain.handle('get-client-stats', async () => { /* ... */ });
ipcMain.handle('has-native-control-support', async () => { /* ... */ });

const { autoUpdater } = require('electron-updater');
autoUpdater.logger = require('electron-log');
autoUpdater.checkForUpdatesAndNotify();