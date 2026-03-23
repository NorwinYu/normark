// IPC channel constants
export const IPC_CHANNELS = {
  // File operations
  FILE_OPEN: 'file:open',
  FILE_SAVE: 'file:save',
  FILE_READ: 'file:read',
  FILE_WRITE: 'file:write',
  FILE_DELETE: 'file:delete',
  FILE_RENAME: 'file:rename',
  FILE_CREATE: 'file:create',
  FILE_EXISTS: 'file:exists',

  // Directory operations
  DIRECTORY_SELECT: 'directory:select',
  DIRECTORY_READ: 'directory:read',
  DIRECTORY_CREATE: 'directory:create',

  // Export
  EXPORT_PDF: 'export:pdf',
  EXPORT_HTML: 'export:html',

  // Store
  STORE_GET: 'store:get',
  STORE_SET: 'store:set',
  STORE_DELETE: 'store:delete',

  // App
  APP_GET_VERSION: 'app:get-version',
  APP_GET_PATH: 'app:get-path',

  // Window
  WINDOW_TOGGLE_SIDEBAR: 'window:toggle-sidebar',
} as const

// File node type
export interface FileNode {
  id: string
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FileNode[]
  isMarkdown: boolean
  isCode: boolean
}

// Workspace type (folder)
export interface Workspace {
  id: string
  name: string
  path: string
  addedAt: number
}

// Favorite item type
export interface FavoriteItem {
  filePath: string
  fileName: string
  addedAt: number
}

// Category type
export interface Category {
  id: string
  name: string
  color: string
  icon?: string
  filePaths: string[]
  createdAt: number
  updatedAt: number
}

// App settings type
export interface AppSettings {
  theme: 'light' | 'dark' | 'system'
  fontSize: number
  fontFamily: string
  editorMode: 'edit' | 'preview' | 'split'
  autoSave: boolean
  autoSaveDelay: number
  recentFiles: RecentFile[]
  workspaces: Workspace[]
  lastOpenedDirectory: string | null
  sidebarWidth: number
}

// Recent file type
export interface RecentFile {
  path: string
  lastOpened: number
}
