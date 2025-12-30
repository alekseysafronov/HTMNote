const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Файловые операции
  readFile: (path) => ipcRenderer.invoke('read-file', path),
  writeFile: (path, content) => ipcRenderer.invoke('write-file', path, content),
  deleteFile: (path) => ipcRenderer.invoke('delete-file', path),
  listFiles: (path) => ipcRenderer.invoke('list-files', path),
  createFile: (path) => ipcRenderer.invoke('create-file', path),
  
  // Диалоги
  showMessage: (options) => ipcRenderer.invoke('show-message', options),
  
  // Системные
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  platform: process.platform
});