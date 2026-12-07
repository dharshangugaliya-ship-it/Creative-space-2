import { app, BrowserWindow, dialog, Menu, shell } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { startServer, type StartedServer } from '../server';

const PREFERRED_DESKTOP_PORT = 34567;

let mainWindow: BrowserWindow | null = null;
let runningServer: StartedServer | null = null;
let isQuitting = false;

/**
 * Resolves the bundled static frontend directory for Electron.
 */
function resolveDistDir(): string {
  return path.join(app.getAppPath(), 'dist');
}

/**
 * Resolves the application icon path if available.
 */
function resolveIconPath(): string | undefined {
  const candidates = [
    path.join(process.resourcesPath, 'pwa-512x512.png'),
    path.join(app.getAppPath(), 'public', 'pwa-512x512.png'),
    path.join(app.getAppPath(), 'dist', 'pwa-512x512.png'),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

/**
 * Seeds the user's writable data directory on first launch if a bundled seed exists.
 */
function ensureUserDataSeeded(targetDataDir: string): void {
  const targetDb = path.join(targetDataDir, 'creative-space.db');
  if (fs.existsSync(targetDb)) {
    return;
  }

  fs.mkdirSync(targetDataDir, { recursive: true });

  const seedCandidates = [
    path.join(process.resourcesPath, 'seed-data'),
    path.join(app.getAppPath(), 'data'),
  ];
  const seedDir = seedCandidates.find((dir) =>
    fs.existsSync(path.join(dir, 'creative-space.db')),
  );
  if (!seedDir) {
    return;
  }

  // Avoid copying a directory into itself in local electron:dev runs.
  if (path.resolve(seedDir) === path.resolve(targetDataDir)) {
    return;
  }

  fs.cpSync(seedDir, targetDataDir, { recursive: true, force: false });
}

/**
 * Starts the embedded Express + SQLite server, preferring a stable local port
 * and falling back to an ephemeral port if that port is already occupied.
 */
async function startDesktopServer(dataDir: string, distDir: string): Promise<StartedServer> {
  const baseOptions = {
    host: '127.0.0.1',
    distDir,
    dataDir,
    isProd: true,
    attachSignalHandlers: false,
  };

  try {
    return await startServer({ ...baseOptions, port: PREFERRED_DESKTOP_PORT });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EADDRINUSE') {
      return startServer({ ...baseOptions, port: 0 });
    }
    throw err;
  }
}

/**
 * Configures a minimal desktop menu for navigation, reload, zoom, and DevTools.
 */
function setupApplicationMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'File',
      submenu: [{ role: 'quit' }],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/**
 * Creates the main Creative Space desktop window pointing at the local server.
 */
async function createMainWindow(serverUrl: string): Promise<void> {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'Creative Space',
    icon: resolveIconPath(),
    autoHideMenuBar: true,
    backgroundColor: '#0f172a',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Open external links in the user's default browser instead of navigating away.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(serverUrl)) {
      void shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith(serverUrl) && /^https?:\/\//i.test(url)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(serverUrl);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      setupApplicationMenu();
      const dataDir = path.join(app.getPath('userData'), 'data');
      ensureUserDataSeeded(dataDir);
      const distDir = resolveDistDir();
      runningServer = await startDesktopServer(dataDir, distDir);
      const serverUrl = `http://127.0.0.1:${runningServer.port}`;
      await createMainWindow(serverUrl);
    } catch (err) {
      const message = err instanceof Error ? err.stack || err.message : String(err);
      dialog.showErrorBox('Creative Space Startup Error', message);
      app.quit();
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });

  app.on('before-quit', (event) => {
    if (isQuitting || !runningServer) return;
    event.preventDefault();
    isQuitting = true;
    const srv = runningServer;
    runningServer = null;
    void srv.close().finally(() => {
      app.quit();
    });
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && runningServer) {
      void createMainWindow(`http://127.0.0.1:${runningServer.port}`);
    }
  });
}
