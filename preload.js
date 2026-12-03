'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  compile: (payload) => ipcRenderer.invoke('ts:compile', payload),
  saveDraftNotes: (payload) => ipcRenderer.invoke('notes:draft', payload),
  generateNotes: (payload) => ipcRenderer.invoke('notes:generate', payload),
  getPrompt: (payload) => ipcRenderer.invoke('notes:prompt', payload),
  openNotes: () => ipcRenderer.invoke('notes:open'),
  openNotesFolder: () => ipcRenderer.invoke('notes:folder'),
  chooseNotesFolder: () => ipcRenderer.invoke('notes:choose'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (payload) => ipcRenderer.invoke('settings:save', payload),
  openFile: () => ipcRenderer.invoke('file:open'),
  saveFile: (payload) => ipcRenderer.invoke('file:save', payload),
  copy: (text) => ipcRenderer.invoke('clipboard:write', text),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  onMaximizedChange: (callback) => {
    const listener = (event, value) => callback(Boolean(value));
    ipcRenderer.on('window:maximized', listener);
    return () => ipcRenderer.removeListener('window:maximized', listener);
  },
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized')
  }
});
