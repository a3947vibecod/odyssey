const { app, BrowserWindow } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const net = require('net');

let mainWindow;
let serverProcess;

const PORT = 8234;
const HOST = '127.0.0.1';

function waitForServer(url, timeout = 10000) {
    return new Promise((resolve, reject) => {
        const start = Date.now();
        function check() {
            const req = require('http').get(url, res => {
                res.resume();
                resolve();
            });
            req.on('error', () => {
                if (Date.now() - start > timeout) reject(new Error('Server timeout'));
                else setTimeout(check, 300);
            });
            req.end();
        }
        check();
    });
}

function startServer() {
    const isPackaged = app.isPackaged;
    let appDir, pythonExe;

    if (isPackaged) {
        appDir = path.join(process.resourcesPath, 'app');
        pythonExe = path.join(process.resourcesPath, 'python', 'python.exe');
    } else {
        appDir = __dirname;
        pythonExe = 'python';
    }

    const mainPy = path.join(appDir, 'main.py');

    serverProcess = spawn(pythonExe, [mainPy], {
        cwd: appDir,
        env: { ...process.env, PYTHONUNBUFFERED: '1' },
        stdio: 'ignore'
    });

    serverProcess.on('error', () => {
        if (!isPackaged) return;
        serverProcess = spawn('python', [mainPy], {
            cwd: appDir,
            env: { ...process.env, PYTHONUNBUFFERED: '1' },
            stdio: 'ignore'
        });
    });
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 500,
        icon: path.join(__dirname, 'icon.ico'),
        title: 'Одиссей',
        backgroundColor: '#080c18',
        autoHideMenuBar: true,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true
        }
    });

    mainWindow.loadURL(`http://${HOST}:${PORT}`);
    mainWindow.setMenu(null);

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

app.whenReady().then(async () => {
    startServer();
    try {
        await waitForServer(`http://${HOST}:${PORT}`, 15000);
    } catch (e) {
        console.error('Server failed to start');
    }
    createWindow();
});

app.on('window-all-closed', () => {
    if (serverProcess) serverProcess.kill();
    app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
