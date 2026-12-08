const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

let userDataPath = null;
let safeStorage = null;
let encryptedConfigReadFailed = false;
try {
  const electron = require('electron');
  if (electron.app) userDataPath = electron.app.getPath('userData');
  safeStorage = electron.safeStorage;
} catch (e) {}

const CONFIG_FILENAME = 'runtime-config.enc';
const LEGACY_FILENAME = 'runtime-config.json';
const CONFIG_PATH = userDataPath ? path.join(userDataPath, CONFIG_FILENAME) : path.join(__dirname, CONFIG_FILENAME);
const LEGACY_PATH = userDataPath ? path.join(userDataPath, LEGACY_FILENAME) : path.join(__dirname, LEGACY_FILENAME);

function isEncryptionSupported() { try { return Boolean(safeStorage && safeStorage.isEncryptionAvailable()); } catch { return false; } }

function deriveKey(secret) {
  // Use bcrypt-derived key material instead of fast SHA-256 to resist brute-force
  // if the config file is ever exposed. bcrypt cost 12 is the same as password hashing.
  const hash = bcrypt.hashSync(secret || '', 12);
  return crypto.createHash('sha256').update(hash, 'utf8').digest();
}

function getEncryptionKey() {
  const secret = process.env.APP_CONFIG_SECRET || process.env.JWT_SECRET || '';
  if (!secret) return null;
  return deriveKey(secret);
}

function encryptConfig(plaintext) {
  if (isEncryptionSupported()) return safeStorage.encryptString(plaintext);
  const key = getEncryptionKey();
  if (!key) throw new Error('APP_CONFIG_SECRET or JWT_SECRET is required to encrypt runtime configuration');
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.from(`AESGCM1:${iv.toString('base64')}:${tag.toString('base64')}:${ciphertext.toString('base64')}`, 'utf8');
}

function decryptConfig(buffer) {
  if (isEncryptionSupported()) {
    try { return safeStorage.decryptString(buffer); } catch (error) {}
  }
  const key = getEncryptionKey();
  if (!key) throw new Error('No encryption key is available to decrypt runtime configuration');
  const [version, iv64, tag64, data64] = buffer.toString('utf8').split(':');
  if (version !== 'AESGCM1' || !iv64 || !tag64 || !data64) throw new Error('Unsupported encrypted configuration format');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv64, 'base64'));
  decipher.setAuthTag(Buffer.from(tag64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data64, 'base64')), decipher.final()]).toString('utf8');
}

function readConfig() {
  if (fs.existsSync(CONFIG_PATH)) {
    try {
      const config = JSON.parse(decryptConfig(fs.readFileSync(CONFIG_PATH)));
      if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('Encrypted config payload must be a JSON object');
      encryptedConfigReadFailed = false;
      delete config.quitPassword;
      return config;
    } catch (error) {
      encryptedConfigReadFailed = true;
      console.error('[config] Encrypted config could not be read; secrets were not loaded.');
      return {};
    }
  }
  encryptedConfigReadFailed = false;
  if (fs.existsSync(LEGACY_PATH)) {
    if (!isEncryptionSupported() && !getEncryptionKey()) {
      console.error('[config] Ignoring legacy plaintext runtime-config.json because no encryption key is configured.');
      return {};
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(LEGACY_PATH, 'utf8'));
      delete parsed.quitPassword;
      fs.writeFileSync(CONFIG_PATH, encryptConfig(JSON.stringify(parsed)), { mode: 0o600 });
      fs.unlinkSync(LEGACY_PATH);
      console.log('[config] Encrypted legacy runtime config and removed the plaintext file.');
      return parsed;
    } catch (error) {
      console.error('[config] Legacy config migration failed.');
    }
  }
  return {};
}

function writeConfig(partial) {
  if (!partial || typeof partial !== 'object' || Array.isArray(partial)) throw new TypeError('Config update must be an object');
  const existing = readConfig();
  if (encryptedConfigReadFailed) throw new Error('Refusing to overwrite unreadable encrypted runtime configuration');
  const merged = { ...existing, ...partial };
  delete merged.quitPassword;
  const encrypted = encryptConfig(JSON.stringify(merged, null, 2));
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  const temporary = `${CONFIG_PATH}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  try {
    fs.writeFileSync(temporary, encrypted, { mode: 0o600, flag: 'wx' });
    fs.renameSync(temporary, CONFIG_PATH);
  } catch (error) {
    try { fs.unlinkSync(temporary); } catch {} throw error;
  }
  return merged;
}

function getGoogleConfig() {
  const googleConfig = readConfig().google || {};
  return {
    clientId: googleConfig.clientId || process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: googleConfig.clientSecret || process.env.GOOGLE_CLIENT_SECRET || '',
    refreshToken: googleConfig.refreshToken || process.env.GOOGLE_REFRESH_TOKEN || '',
    folderId: googleConfig.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID || '',
  };
}
module.exports = { readConfig, writeConfig, getGoogleConfig, CONFIG_PATH };
