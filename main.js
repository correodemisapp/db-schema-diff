const { app, BrowserWindow } = require('electron');
const path = require('path');

// Levantar el Backend automáticamente de forma interna
require('./index.js'); 

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "SQL Server Schema Diff Tool",
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  // IMPORTANTE: Asegurar la ruta exacta al frontend compilado
  const rutaHtml = path.join(__dirname, 'frontend', 'dist', 'index.html');
  mainWindow.loadFile(rutaHtml);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});