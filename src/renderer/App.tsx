import { useEffect } from 'react'
import { useSettingsStore } from './store/slices/settingsSlice'
import { useFileStore } from './store/slices/fileSlice'
import { useEditorStore } from './store/slices/editorSlice'
import Layout from './components/Layout/Layout'
import './styles/themes/light.scss'
import './styles/themes/dark.scss'

declare global {
  interface Window {
    electronAPI: {
      store: {
        get: (key: string) => Promise<unknown>
        set: (key: string, value: unknown) => Promise<void>
        delete: (key: string) => Promise<void>
      }
      file: {
        open: () => Promise<string | null>
        save: (defaultName?: string) => Promise<string | null>
        read: (filePath: string) => Promise<string>
        write: (filePath: string, content: string) => Promise<void>
        create: (filePath: string, content?: string) => Promise<void>
        delete: (filePath: string) => Promise<void>
        rename: (oldPath: string, newPath: string) => Promise<void>
        exists: (filePath: string) => Promise<boolean>
      }
      directory: {
        select: () => Promise<string | null>
        read: (dirPath: string) => Promise<import('@shared/ipc-channels').FileNode[]>
        create: (dirPath: string) => Promise<void>
      }
      export: {
        pdf: (htmlContent: string, title: string) => Promise<string | null>
      }
      app: {
        getVersion: () => Promise<string>
        getPath: (name: string) => Promise<string>
      }
      onMenuAction: (callback: (action: string, data?: unknown) => void) => () => void
    }
  }
}

function App() {
  const { theme, setTheme, editorMode, setEditorMode } = useSettingsStore()
  const { openFile, saveFile, saveFileAs, openFolder, toggleSidebar } = useFileStore()
  const { content } = useEditorStore()

  // Apply theme
  useEffect(() => {
    const applyTheme = () => {
      let effectiveTheme = theme
      if (theme === 'system') {
        effectiveTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      }
      document.documentElement.classList.remove('light', 'dark')
      document.documentElement.classList.add(effectiveTheme)
    }

    applyTheme()

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      mediaQuery.addEventListener('change', applyTheme)
      return () => mediaQuery.removeEventListener('change', applyTheme)
    }
  }, [theme])

  // Menu event listeners
  useEffect(() => {
    const cleanup = window.electronAPI.onMenuAction((action, data) => {
      switch (action) {
        case 'menu:open-folder':
          openFolder()
          break
        case 'menu:open-file':
          openFile()
          break
        case 'menu:save':
          saveFile(content)
          break
        case 'menu:save-as':
          saveFileAs(content)
          break
        case 'menu:toggle-sidebar':
          toggleSidebar()
          break
        case 'menu:mode':
          if (data) setEditorMode(data as 'edit' | 'preview' | 'split')
          break
        case 'menu:toggle-theme':
          const newTheme = theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light'
          setTheme(newTheme)
          break
      }
    })

    return cleanup
  }, [content, theme, openFile, saveFile, saveFileAs, openFolder, toggleSidebar, setEditorMode, setTheme])

  return <Layout />
}

export default App
