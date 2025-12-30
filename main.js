const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  mainWindow.loadFile('index.html');
}

// IPC обработчики для работы с файлами
ipcMain.handle('read-file', async (event, filePath) => {
  try {
    return await fs.promises.readFile(filePath, 'utf-8');
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('write-file', async (event, filePath, content) => {
  try {
    await fs.promises.writeFile(filePath, content, 'utf-8');
    return true;
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('delete-file', async (event, filePath) => {
  try {
    await fs.promises.unlink(filePath);
    return true;
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('list-files', async (event, dirPath) => {
  try {
    const files = await fs.promises.readdir(dirPath);
    return files.filter(file => file.endsWith('.html'));
  } catch (error) {
    throw error;
  }
});

ipcMain.handle('create-file', async (event, filePath) => {
  try {
    const defaultContent = `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>Новая заметка</title>
    <style>
        /* CSS здесь */
        body {
            font-family: Arial, sans-serif;
            padding: 20px;
        }
    </style>
</head>
<body>
    <h1>Новая заметка</h1>
    
    <script>
        // JavaScript здесь
        console.log('Hello HTMNote!');
    </script>
</body>
</html>`;
    
    await fs.promises.writeFile(filePath, defaultContent, 'utf-8');
    return true;
  } catch (error) {
    throw error;
  }
});

app.whenReady().then(createWindow);