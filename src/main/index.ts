import { app, BrowserWindow, nativeImage } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import { setupIpcHandlers } from './ipc'
import { createMenu } from './menu'
import Store from 'electron-store'

// Set app name (important for macOS dock and menu)
app.setName('NorMark')

// Initialize storage
const store = new Store({
  defaults: {
    settings: {
      theme: 'system',
      fontSize: 14,
      fontFamily: 'SF Mono, Monaco, monospace',
      editorMode: 'split',
      autoSave: true,
      autoSaveDelay: 1000,
      recentFiles: [],
      lastOpenedDirectory: null,
      sidebarWidth: 250,
    },
    favorites: [],
    categories: [],
  },
})

// Global reference
let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  // Get saved window state
  const windowState = store.get('windowState') as {
    width: number
    height: number
    x?: number
    y?: number
    isMaximized: boolean
  } | undefined

  // Create icon for window
  const iconPath = join(__dirname, '../../resources/icons/icon.png')
  const icon = nativeImage.createFromPath(iconPath)

  mainWindow = new BrowserWindow({
    width: windowState?.width || 1200,
    height: windowState?.height || 800,
    x: windowState?.x,
    y: windowState?.y,
    minWidth: 800,
    minHeight: 600,
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 10 },
    icon: icon,
    title: 'NorMark',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // Set dock icon on macOS
  if (process.platform === 'darwin' && app.dock) {
    app.dock.setIcon(icon)
  }

  // Show window when ready
  mainWindow.on('ready-to-show', () => {
    if (mainWindow) {
      mainWindow.show()
      if (windowState?.isMaximized) {
        mainWindow.maximize()
      }
    }
  })

  // Save window state
  mainWindow.on('close', () => {
    if (mainWindow) {
      const bounds = mainWindow.getBounds()
      store.set('windowState', {
        width: bounds.width,
        height: bounds.height,
        x: bounds.x,
        y: bounds.y,
        isMaximized: mainWindow.isMaximized(),
      })
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Load the renderer
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// App ready
app.whenReady().then(() => {
  // Set app user model ID
  electronApp.setAppUserModelId('com.normark.app')

  // Open DevTools in development
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Setup IPC handlers
  setupIpcHandlers(store)

  // Create menu
  createMenu()

  // Create window
  createWindow()

  // Create window when app is activated (macOS)
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

// Quit when all windows are closed (Windows & Linux)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
