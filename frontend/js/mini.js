/* global console, document, window, navigator, require, ipcRenderer */
// Mini chat window for Electron
const { ipcRenderer } = require('electron');

let miniWindow = null;

ipcRenderer.on('show-mini-chat', () => {
  if (!miniWindow) {
    miniWindow = window.open('', 'mini-chat', 'width=360,height=600,alwaysOnTop=yes');
    miniWindow.document.write(`
      <html><head><title>Mini Chat</title><style>body{font-family:system-ui;margin:0;background:#0f0f12;color:#eaeaea;height:100vh;display:flex;flex-direction:column}</style></head><body><div id="messages" style="flex:1;overflow-y:auto;padding:16px"></div><form id="form" style="padding:16px;border-top:1px solid #27272a;display:flex;gap:8px"><input id="input" style="flex:1;padding:12px;border-radius:8px;border:1px solid #27272a;background:#18181b;color:#eaeaea" placeholder="Type a message..."><button style="padding:12px 20px;border-radius:8px;background:#6366f1;color:white;border:none;font-weight:600">Send</button></form></body></html>
    `);
  }
  miniWindow.focus();
});

ipcRenderer.on('hide-mini-chat', () => {
  if (miniWindow) { miniWindow.close(); miniWindow = null; }
});
