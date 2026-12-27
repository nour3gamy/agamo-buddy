// preload.js - Safe IPC bridge with allow-listed channels
const { contextBridge, ipcRenderer } = require('electron');

const sendChannels = [
  'set-ignore-mouse',
  'set-polling-rate',
  'save-settings',
  'quit-app',
  'chat-focus',
  'wa-send',
  'tg-send',
  'open-panel-request'
];

const receiveChannels = [
  'cursor-pos',
  'display-metrics',
  'power-state',
  'idle-time',
  'active-app',
  'window-rect',
  'settings-loaded',
  'toggle-panel'
];

contextBridge.exposeInMainWorld('agamoAPI', {
  send: (channel, data) => {
    if (sendChannels.includes(channel)) ipcRenderer.send(channel, data);
  },
  invoke: (channel, data) => {
    if (['get-settings', 'save-settings', 'tg-setup', 'tg-poll'].includes(channel)) {
      return ipcRenderer.invoke(channel, data);
    }
    return Promise.resolve(null);
  },
  on: (channel, func) => {
    if (receiveChannels.includes(channel)) {
      ipcRenderer.on(channel, (_event, ...args) => func(...args));
    }
  }
});
