import { create } from 'zustand'
import { AppSettings, RecentFile } from '@shared/ipc-channels'

interface SettingsState extends AppSettings {
  setTheme: (theme: 'light' | 'dark' | 'system') => void
  setFontSize: (fontSize: number) => void
  setFontFamily: (fontFamily: string) => void
  setEditorMode: (mode: 'edit' | 'preview' | 'split') => void
  setAutoSave: (autoSave: boolean) => void
  setAutoSaveDelay: (delay: number) => void
  addRecentFile: (path: string) => Promise<void>
  clearRecentFiles: () => void
  setLastOpenedDirectory: (path: string | null) => void
  setSidebarWidth: (width: number) => void
  loadSettings: () => Promise<void>
}

const defaultSettings: AppSettings = {
  theme: 'system',
  fontSize: 14,
  fontFamily: 'SF Mono, Monaco, monospace',
  editorMode: 'split',
  autoSave: true,
  autoSaveDelay: 1000,
  recentFiles: [],
  lastOpenedDirectory: null,
  sidebarWidth: 250,
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...defaultSettings,

  setTheme: (theme) => {
    set({ theme })
    get().saveSettings()
  },
  setFontSize: (fontSize) => {
    set({ fontSize })
    get().saveSettings()
  },
  setFontFamily: (fontFamily) => {
    set({ fontFamily })
    get().saveSettings()
  },
  setEditorMode: (editorMode) => {
    set({ editorMode })
    get().saveSettings()
  },
  setAutoSave: (autoSave) => {
    set({ autoSave })
    get().saveSettings()
  },
  setAutoSaveDelay: (autoSaveDelay) => {
    set({ autoSaveDelay })
    get().saveSettings()
  },

  addRecentFile: async (path) => {
    const { recentFiles } = get()
    const existing = recentFiles.find((f) => f.path === path)
    const newFile: RecentFile = { path, lastOpened: Date.now() }
    const updatedFiles = existing
      ? recentFiles.map((f) => (f.path === path ? newFile : f))
      : [newFile, ...recentFiles].slice(0, 20)
    set({ recentFiles: updatedFiles })
    // Save to store
    await window.electronAPI.store.set('settings.recentFiles', updatedFiles)
  },

  clearRecentFiles: () => {
    set({ recentFiles: [] })
    window.electronAPI.store.set('settings.recentFiles', [])
  },

  setLastOpenedDirectory: (lastOpenedDirectory) => {
    set({ lastOpenedDirectory })
    window.electronAPI.store.set('settings.lastOpenedDirectory', lastOpenedDirectory)
  },
  setSidebarWidth: (sidebarWidth) => {
    set({ sidebarWidth })
  },

  loadSettings: async () => {
    try {
      const savedSettings = await window.electronAPI.store.get('settings')
      if (savedSettings && typeof savedSettings === 'object') {
        const settings = savedSettings as Partial<AppSettings>
        set({
          theme: settings.theme || defaultSettings.theme,
          fontSize: settings.fontSize || defaultSettings.fontSize,
          fontFamily: settings.fontFamily || defaultSettings.fontFamily,
          editorMode: settings.editorMode || defaultSettings.editorMode,
          autoSave: settings.autoSave ?? defaultSettings.autoSave,
          autoSaveDelay: settings.autoSaveDelay || defaultSettings.autoSaveDelay,
          recentFiles: Array.isArray(settings.recentFiles) ? settings.recentFiles : [],
          lastOpenedDirectory: settings.lastOpenedDirectory || null,
          sidebarWidth: settings.sidebarWidth || defaultSettings.sidebarWidth,
        })
      }
    } catch (error) {
      console.error('Failed to load settings:', error)
    }
  },

  saveSettings: async () => {
    const state = get()
    await window.electronAPI.store.set('settings', {
      theme: state.theme,
      fontSize: state.fontSize,
      fontFamily: state.fontFamily,
      editorMode: state.editorMode,
      autoSave: state.autoSave,
      autoSaveDelay: state.autoSaveDelay,
      recentFiles: state.recentFiles,
      lastOpenedDirectory: state.lastOpenedDirectory,
      sidebarWidth: state.sidebarWidth,
    })
  },
}))
