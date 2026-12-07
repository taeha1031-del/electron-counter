const { app, BrowserWindow } = require('electron');
const path = require('path');

function createWindow() {
  const win = new BrowserWindow({
    width: 480,
    height: 560,
    minWidth: 280,
    minHeight: 320,
    resizable: true,
    show: false,
    center: true,
    autoHideMenuBar: true,
    title: '카운터',
    backgroundColor: '#f4f6fb',
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });

  win.loadFile(path.join(__dirname, 'index.html'));

  // 창이 다른 창 뒤에 숨어 안 보이는 문제 방지: 준비되면 앞으로 띄우고 포커스
  win.once('ready-to-show', () => {
    win.show();
    win.focus();
    win.setAlwaysOnTop(true);
    setTimeout(() => win.setAlwaysOnTop(false), 300);
  });
}

// 이미 실행 중이면 두 번째 실행은 기존 창을 앞으로
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const w = BrowserWindow.getAllWindows()[0];
    if (w) { if (w.isMinimized()) w.restore(); w.focus(); }
  });
  app.whenReady().then(createWindow);
  app.on('window-all-closed', () => app.quit());
}
