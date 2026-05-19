const { app, BrowserWindow, ipcMain, Tray, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

const isDev = process.env.NODE_ENV !== 'production';

let mainWindow;
let tray;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        minWidth: 800,
        minHeight: 600,
        fullscreen: true,
        autoHideMenuBar: true,
        resizable: false,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    if (isDev) {
        // Vite dev server URL
        mainWindow.loadURL('http://localhost:5173');
        // mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, 'dist/index.html'));
    }

    // Keep running in background when closed via 'X' but not when quitting app explicitly
    mainWindow.on('close', (event) => {
        if (!app.isQuitting) {
            event.preventDefault();
            mainWindow.hide();
        }
        return false;
    });
}

function createTray() {
    // Basic tray icon (fallback if no local icon available)
    // We expect the user to provide an icon later.
    tray = new Tray(path.join(__dirname, 'src/assets/icon.png')); // We will need a fallback if it crashes. Wrap in try/catch or just leave it for later.
    
    // For now skip the tray icon loading file until we generate one
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        } else {
            BrowserWindow.getAllWindows()[0].show();
        }
    });
});

app.on('before-quit', () => {
    app.isQuitting = true;
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Reshow window via IPC or other means could be implemented below

// IPC Handler for Save
ipcMain.handle('save-game', (event, data) => {
    const savePath = path.join(app.getPath('userData'), 'savegame.json');
    try {
        fs.writeFileSync(savePath, data, 'utf-8');
        return { success: true };
    } catch (e) {
        return { success: false, error: e.message };
    }
});

ipcMain.handle('load-game', (event) => {
    const savePath = path.join(app.getPath('userData'), 'savegame.json');
    try {
        if (fs.existsSync(savePath)) {
            return fs.readFileSync(savePath, 'utf-8');
        }
        return null; // No save
    } catch (e) {
        return null;
    }
});

// XML Load helper for renderer
ipcMain.handle('load-xml', (event, targetPath) => {
    try {
        let fullPath = path.join(__dirname, targetPath);
        if (!fs.existsSync(fullPath)) {
            return null;
        }
        return fs.readFileSync(fullPath, 'utf8');
    } catch (e) {
        console.error(e);
        return null;
    }
});
