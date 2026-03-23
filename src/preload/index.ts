import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS } from '@shared/ipc-channels'

// API exposed to renderer process
const electronAPI = {
  // Store
  store: {
    get: (key: string) => ipcRenderer.invoke(IPC_CHANNELS.STORE_GET, key),
    set: (key: string, value: unknown) => ipcRenderer.invoke(IPC_CHANNELS.STORE_SET, key, value),
    delete: (key: string) => ipcRenderer.invoke(IPC_CHANNELS.STORE_DELETE, key),
  },

  // File operations
  file: {
    open: () => ipcRenderer.invoke(IPC_CHANNELS.FILE_OPEN),
    save: (defaultName?: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_SAVE, defaultName),
    read: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_READ, filePath),
    write: (filePath: string, content: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_WRITE, filePath, content),
    create: (filePath: string, content?: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_CREATE, filePath, content),
    delete: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_DELETE, filePath),
    rename: (oldPath: string, newPath: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_RENAME, oldPath, newPath),
    exists: (filePath: string) => ipcRenderer.invoke(IPC_CHANNELS.FILE_EXISTS, filePath),
  },

  // Directory operations
  directory: {
    select: () => ipcRenderer.invoke(IPC_CHANNELS.DIRECTORY_SELECT),
    read: (dirPath: string) => ipcRenderer.invoke(IPC_CHANNELS.DIRECTORY_READ, dirPath),
    create: (dirPath: string) => ipcRenderer.invoke(IPC_CHANNELS.DIRECTORY_CREATE, dirPath),
  },

  // Export
  export: {
    pdf: (htmlContent: string, title: string) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_PDF, htmlContent, title),
  },

  // App info
  app: {
    getVersion: () => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_VERSION),
    getPath: (name: string) => ipcRenderer.invoke(IPC_CHANNELS.APP_GET_PATH, name),
  },

  // Menu events
  onMenuAction: (callback: (action: string, data?: unknown) => void) => {
    const handlers: { [key: string]: (_event: Electron.IpcRendererEvent, data?: unknown) => void } = {}

    const actions = [
      'menu:open-folder',
      'menu:open-file',
      'menu:save',
      'menu:save-as',
      'menu:export-pdf',
      'menu:toggle-sidebar',
      'menu:mode',
      'menu:toggle-theme',
    ]

    actions.forEach((action) => {
      handlers[action] = (_event, data) => callback(action, data)
      ipcRenderer.on(action, handlers[action])
    })

    return () => {
      actions.forEach((action) => {
        ipcRenderer.removeListener(action, handlers[action])
      })
    }
  },
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)
