// main.js - Electron main process for Agamo (Windows PC edition)
const { app, BrowserWindow, Tray, Menu, screen, ipcMain, powerMonitor, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

app.setAppUserModelId('com.agamo.app');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

let win = null;
let tray = null;
let cursorTimer = null;
let lastCursor = { x: -1, y: -1 };
let pollIntervalMs = 125; // 8Hz default
let psAppWatcher = null;

const settingsPath = path.join(app.getPath('userData'), 'settings.json');
const defaultSettings = {
  chatty: 'normal', // quiet, normal, chatty
  voice: true,
  egyptianLines: true,
  noticeApps: true,
  breakReminders: true,
  showBuddy: true,
  outfit: 'auto',
  scene: 'auto', // auto, snow, rain, beach, off
  showHouse: true,
  roofColor: '#b9483b',
  wallColor: '#ead9b7',
  houseLights: true,
  housePlant: true,
  houseFlag: false,
  startAtLogin: false
};

function loadSettings() {
  try {
    if (fs.existsSync(settingsPath)) {
      return { ...defaultSettings, ...JSON.parse(fs.readFileSync(settingsPath, 'utf8')) };
    }
  } catch (e) {}
  return { ...defaultSettings };
}

function saveSettings(s) {
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(s, null, 2), 'utf8');
    if (typeof s.startAtLogin === 'boolean') {
      app.setLoginItemSettings({ openAtLogin: s.startAtLogin });
    }
  } catch (e) {}
}

function fitToPrimaryDisplay() {
  if (!win) return;
  const display = screen.getPrimaryDisplay();
  const { x, y, width, height } = display.workArea;
  win.setBounds({ x, y, width, height });
  win.webContents.send('display-metrics', {
    workArea: display.workArea,
    scaleFactor: display.scaleFactor
  });
}

function startCursorPolling() {
  if (cursorTimer) clearInterval(cursorTimer);
  cursorTimer = setInterval(() => {
    if (!win || win.isDestroyed()) return;
    const pt = screen.getCursorScreenPoint();
    if (pt.x !== lastCursor.x || pt.y !== lastCursor.y) {
      lastCursor = pt;
      const bounds = win.getBounds();
      win.webContents.send('cursor-pos', { x: pt.x - bounds.x, y: pt.y - bounds.y });
    }
  }, pollIntervalMs);
}

function startActiveAppWatcher() {
  if (process.platform !== 'win32') return;
  const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public class WinUtil {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint pid);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
}
"@
[void][WinUtil]::SetProcessDPIAware()
while ($true) {
  $h = [WinUtil]::GetForegroundWindow()
  $pidOut = 0
  [void][WinUtil]::GetWindowThreadProcessId($h, [ref]$pidOut)
  if ($pidOut -gt 0) {
    $p = Get-Process -Id $pidOut -ErrorAction SilentlyContinue
    if ($p) {
      $r = New-Object WinUtil+RECT
      [void][WinUtil]::GetWindowRect($h, [ref]$r)
      Write-Output "$($p.ProcessName)|$($r.L),$($r.T),$($r.R),$($r.B)"
    }
  }
  Start-Sleep -Seconds 1
}
`;
  try {
    psAppWatcher = spawn('powershell.exe', ['-NoProfile', '-WindowStyle', 'Hidden', '-Command', psScript], {
      windowsHide: true
    });
    let lastApp = '';
    psAppWatcher.stdout.on('data', (chunk) => {
      const line = chunk.toString().trim().split(/\r?\n/).pop();
      if (!line || !win || win.isDestroyed()) return;
      const [name, nums] = line.split('|');
      if (name !== lastApp) {
        lastApp = name;
        win.webContents.send('active-app', name);
      }
      // Skip our own window and the desktop
      if (!nums || /^(agamo|electron|explorer)$/i.test(name)) return win.webContents.send('window-rect', null);
      const [l, t, r, btm] = nums.split(',').map(Number);
      const d = screen.screenToDipRect(win, { x: l, y: t, width: r - l, height: btm - t });
      const b = win.getBounds();
      const rect = { x: d.x - b.x, y: d.y - b.y, width: d.width };
      // Maximized or minimized windows have no visible top edge
      win.webContents.send('window-rect', rect.y > 20 && rect.width > 100 ? rect : null);
    });
  } catch (e) {}
}

function createWindow() {
  Menu.setApplicationMenu(null);
  const display = screen.getPrimaryDisplay();
  const { x, y, width, height } = display.workArea;

  win = new BrowserWindow({
    x, y, width, height,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'index.html'));

  win.webContents.on('did-finish-load', () => {
    win.webContents.send('settings-loaded', loadSettings());
    win.webContents.send('display-metrics', {
      workArea: display.workArea,
      scaleFactor: display.scaleFactor
    });
    win.webContents.send('power-state', powerMonitor.isOnBatteryPower());
  });

  screen.on('display-metrics-changed', fitToPrimaryDisplay);
  screen.on('display-added', fitToPrimaryDisplay);
  screen.on('display-removed', fitToPrimaryDisplay);

  powerMonitor.on('on-battery', () => win && win.webContents.send('power-state', true));
  powerMonitor.on('on-ac', () => win && win.webContents.send('power-state', false));

  setInterval(() => {
    if (win && !win.isDestroyed()) {
      win.webContents.send('idle-time', powerMonitor.getSystemIdleTime());
    }
  }, 15000);

  startCursorPolling();
  startActiveAppWatcher();
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray-16.png');
  const icon = nativeImage.createFromPath(iconPath);
  tray = new Tray(icon);
  tray.setToolTip('Agamo Desktop Buddy');
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open Agamo Panel', click: () => win && win.webContents.send('toggle-panel') },
    { type: 'separator' },
    { label: 'Quit Agamo', click: () => app.quit() }
  ]);
  tray.setContextMenu(contextMenu);
  tray.on('click', () => win && win.webContents.send('toggle-panel'));
}

ipcMain.on('set-ignore-mouse', (_e, ignore) => {
  if (!win || win.isDestroyed()) return;
  win.setIgnoreMouseEvents(!!ignore, { forward: true });
});

ipcMain.on('set-polling-rate', (_e, hz) => {
  const targetMs = hz >= 60 ? 16 : hz <= 1 ? 1000 : 125;
  if (targetMs !== pollIntervalMs) {
    pollIntervalMs = targetMs;
    startCursorPolling();
  }
});

ipcMain.handle('get-settings', () => loadSettings());
ipcMain.handle('save-settings', (_e, s) => {
  saveSettings(s);
  return true;
});
ipcMain.on('save-settings', (_e, s) => saveSettings(s));
// The window is not focusable by default; allow typing while chat is open
ipcMain.on('chat-focus', (_e, on) => {
  if (!win || win.isDestroyed()) return;
  win.setFocusable(!!on);
  win.setSkipTaskbar(true);
  win.setAlwaysOnTop(true, 'screen-saver');
  if (on) win.focus(); else win.blur();
});
// WhatsApp reminder to the user's own number through CallMeBot
ipcMain.on('wa-send', (_e, { phone, key, text }) => {
  const q = new URLSearchParams({ phone, apikey: key, text });
  require('electron').net.fetch('https://api.callmebot.com/whatsapp.php?' + q)
    .catch((err) => console.error('WhatsApp failed:', err.message));
});
// Telegram reminders through the user's own bot
async function telegram(token, method, params) {
  const url = `https://api.telegram.org/bot${token}/${method}?` + new URLSearchParams(params);
  const res = await require('electron').net.fetch(url);
  return res.json();
}
ipcMain.handle('tg-setup', async (_e, token) => {
  try {
    const up = await telegram(token, 'getUpdates', {});
    if (!up.ok) return { error: 'token' };
    // the newest private chat that messaged the bot
    const msg = up.result.map((u) => u.message).filter((m) => m && m.chat.type === 'private').pop();
    if (!msg) return { error: 'start' };
    await telegram(token, 'sendMessage', { chat_id: msg.chat.id, text: 'Agamo اتوصل بالتليجرام ✅' });
    return { chat: msg.chat.id };
  } catch (err) {
    return { error: 'net' };
  }
});
ipcMain.handle('tg-poll', async (_e, { token, offset }) => {
  try {
    const up = await telegram(token, 'getUpdates', { offset });
    return up.ok ? up.result : [];
  } catch (err) {
    return [];
  }
});
ipcMain.on('tg-send', (_e, { token, chat, text }) => {
  telegram(token, 'sendMessage', { chat_id: chat, text }).catch(() => console.error('Telegram send failed'));
});
ipcMain.on('quit-app', () => app.quit());

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('before-quit', () => {
  if (psAppWatcher) {
    try { psAppWatcher.kill(); } catch (e) {}
  }
});
