import { create } from 'zustand'
import { FileNode, FavoriteItem, Category, Workspace } from '@shared/ipc-channels'

interface FileState {
  // Workspaces (multiple folders)
  workspaces: Workspace[]
  activeWorkspaceId: string | null

  // File trees (keyed by workspace id)
  fileTrees: Record<string, FileNode[]>
  expandedFolders: Set<string>
  selectedFile: string | null

  // Favorites
  favorites: FavoriteItem[]

  // Categories
  categories: Category[]

  // UI state
  isLoading: boolean
  sidebarOpen: boolean

  // Workspace actions
  addWorkspace: (path: string) => Promise<Workspace | null>
  removeWorkspace: (id: string) => void
  setActiveWorkspace: (id: string | null) => void
  renameWorkspace: (id: string, name: string) => void

  // File tree actions
  setFileTree: (workspaceId: string, tree: FileNode[]) => void
  toggleFolder: (path: string) => void
  selectFile: (path: string | null) => void
  setLoading: (loading: boolean) => void

  // File operations
  openFolder: () => Promise<void>
  openFile: () => Promise<void>
  saveFile: (content: string) => Promise<void>
  saveFileAs: (content: string) => Promise<void>
  refreshWorkspace: (workspaceId: string) => Promise<void>

  // Favorites
  addFavorite: (filePath: string, fileName: string) => void
  removeFavorite: (filePath: string) => void
  isFavorite: (filePath: string) => boolean

  // Categories
  addCategory: (name: string, color: string) => void
  removeCategory: (id: string) => void
  updateCategory: (id: string, data: Partial<Category>) => void
  addFileToCategory: (categoryId: string, filePath: string) => void
  removeFileFromCategory: (categoryId: string, filePath: string) => void

  // Sidebar
  toggleSidebar: () => void

  // Load/Save
  loadData: () => Promise<void>
  saveData: () => Promise<void>
}

export const useFileStore = create<FileState>((set, get) => ({
  workspaces: [],
  activeWorkspaceId: null,
  fileTrees: {},
  expandedFolders: new Set(),
  selectedFile: null,
  favorites: [],
  categories: [],
  isLoading: false,
  sidebarOpen: true,

  // Add a new workspace
  addWorkspace: async (path: string) => {
    const existing = get().workspaces.find(w => w.path === path)
    if (existing) {
      set({ activeWorkspaceId: existing.id })
      return existing
    }

    const name = path.split('/').pop() || 'Workspace'
    const workspace: Workspace = {
      id: `ws-${Date.now()}`,
      name,
      path,
      addedAt: Date.now(),
    }

    set(state => ({
      workspaces: [...state.workspaces, workspace],
      activeWorkspaceId: workspace.id,
    }))

    // Load file tree for this workspace
    try {
      const tree = await window.electronAPI.directory.read(path)
      set(state => ({
        fileTrees: { ...state.fileTrees, [workspace.id]: tree }
      }))
    } catch (error) {
      console.error('Failed to read workspace:', error)
    }

    await get().saveData()
    return workspace
  },

  // Remove workspace
  removeWorkspace: (id: string) => {
    set(state => {
      const newWorkspaces = state.workspaces.filter(w => w.id !== id)
      const newFileTrees = { ...state.fileTrees }
      delete newFileTrees[id]

      return {
        workspaces: newWorkspaces,
        fileTrees: newFileTrees,
        activeWorkspaceId: state.activeWorkspaceId === id
          ? (newWorkspaces[0]?.id || null)
          : state.activeWorkspaceId,
      }
    })
    get().saveData()
  },

  // Set active workspace
  setActiveWorkspace: (id: string | null) => {
    set({ activeWorkspaceId: id })
  },

  // Rename workspace
  renameWorkspace: (id: string, name: string) => {
    set(state => ({
      workspaces: state.workspaces.map(w =>
        w.id === id ? { ...w, name } : w
      )
    }))
    get().saveData()
  },

  // Set file tree for a workspace
  setFileTree: (workspaceId: string, tree: FileNode[]) => {
    set(state => ({
      fileTrees: { ...state.fileTrees, [workspaceId]: tree }
    }))
  },

  toggleFolder: (path: string) => {
    const { expandedFolders } = get()
    const newSet = new Set(expandedFolders)
    if (newSet.has(path)) {
      newSet.delete(path)
    } else {
      newSet.add(path)
    }
    set({ expandedFolders: newSet })
  },

  selectFile: (selectedFile) => set({ selectedFile }),
  setLoading: (isLoading) => set({ isLoading }),

  // Open folder (adds as workspace)
  openFolder: async () => {
    try {
      const path = await window.electronAPI.directory.select()
      if (path) {
        await get().addWorkspace(path)
      }
    } catch (error) {
      console.error('Failed to open folder:', error)
    }
  },

  // Open file
  openFile: async () => {
    try {
      const path = await window.electronAPI.file.open()
      if (path) {
        const content = await window.electronAPI.file.read(path)
        const { selectFile } = get()
        selectFile(path)

        const editorStore = await import('./editorSlice')
        editorStore.useEditorStore.getState().setContent(content)
        editorStore.useEditorStore.getState().setFilePath(path)

        const settingsStore = await import('./settingsSlice')
        settingsStore.useSettingsStore.getState().addRecentFile(path)
      }
    } catch (error) {
      console.error('Failed to open file:', error)
    }
  },

  // Save file
  saveFile: async (content: string) => {
    const { selectedFile } = get()
    if (selectedFile) {
      try {
        await window.electronAPI.file.write(selectedFile, content)
        const editorStore = await import('./editorSlice')
        editorStore.useEditorStore.getState().markSaved()
      } catch (error) {
        console.error('Failed to save file:', error)
      }
    }
  },

  // Save file as
  saveFileAs: async (content: string) => {
    try {
      const path = await window.electronAPI.file.save()
      if (path) {
        await window.electronAPI.file.write(path, content)
        const { selectFile } = get()
        selectFile(path)
        const editorStore = await import('./editorSlice')
        editorStore.useEditorStore.getState().setFilePath(path)
        editorStore.useEditorStore.getState().markSaved()
      }
    } catch (error) {
      console.error('Failed to save file as:', error)
    }
  },

  // Refresh workspace
  refreshWorkspace: async (workspaceId: string) => {
    const workspace = get().workspaces.find(w => w.id === workspaceId)
    if (workspace) {
      try {
        const tree = await window.electronAPI.directory.read(workspace.path)
        set(state => ({
          fileTrees: { ...state.fileTrees, [workspaceId]: tree }
        }))
      } catch (error) {
        console.error('Failed to refresh workspace:', error)
      }
    }
  },

  // Favorites
  addFavorite: (filePath, fileName) => {
    const { favorites } = get()
    if (!favorites.find(f => f.filePath === filePath)) {
      const newFavorites = [...favorites, { filePath, fileName, addedAt: Date.now() }]
      set({ favorites: newFavorites })
      get().saveData()
    }
  },

  removeFavorite: (filePath) => {
    const { favorites } = get()
    const newFavorites = favorites.filter(f => f.filePath !== filePath)
    set({ favorites: newFavorites })
    get().saveData()
  },

  isFavorite: (filePath) => {
    return get().favorites.some(f => f.filePath === filePath)
  },

  // Categories
  addCategory: (name, color) => {
    const { categories } = get()
    const newCategory: Category = {
      id: `cat-${Date.now()}`,
      name,
      color,
      filePaths: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    const newCategories = [...categories, newCategory]
    set({ categories: newCategories })
    get().saveData()
  },

  removeCategory: (id) => {
    const { categories } = get()
    const newCategories = categories.filter(c => c.id !== id)
    set({ categories: newCategories })
    get().saveData()
  },

  updateCategory: (id, data) => {
    const { categories } = get()
    const newCategories = categories.map(c =>
      c.id === id ? { ...c, ...data, updatedAt: Date.now() } : c
    )
    set({ categories: newCategories })
    get().saveData()
  },

  addFileToCategory: (categoryId, filePath) => {
    const { categories } = get()
    const newCategories = categories.map(c =>
      c.id === categoryId && !c.filePaths.includes(filePath)
        ? { ...c, filePaths: [...c.filePaths, filePath], updatedAt: Date.now() }
        : c
    )
    set({ categories: newCategories })
    get().saveData()
  },

  removeFileFromCategory: (categoryId, filePath) => {
    const { categories } = get()
    const newCategories = categories.map(c =>
      c.id === categoryId
        ? { ...c, filePaths: c.filePaths.filter(p => p !== filePath), updatedAt: Date.now() }
        : c
    )
    set({ categories: newCategories })
    get().saveData()
  },

  toggleSidebar: () => set(state => ({ sidebarOpen: !state.sidebarOpen })),

  // Load saved data
  loadData: async () => {
    try {
      const savedWorkspaces = await window.electronAPI.store.get('workspaces')
      const savedFavorites = await window.electronAPI.store.get('favorites')
      const savedCategories = await window.electronAPI.store.get('categories')

      const workspaces = Array.isArray(savedWorkspaces) ? savedWorkspaces : []
      const favorites = Array.isArray(savedFavorites) ? savedFavorites : []
      const categories = Array.isArray(savedCategories) ? savedCategories : []

      set({ workspaces, favorites, categories })

      // Load file trees for all workspaces
      const fileTrees: Record<string, FileNode[]> = {}
      for (const ws of workspaces) {
        try {
          fileTrees[ws.id] = await window.electronAPI.directory.read(ws.path)
        } catch {
          fileTrees[ws.id] = []
        }
      }
      set({ fileTrees, activeWorkspaceId: workspaces[0]?.id || null })
    } catch (error) {
      console.error('Failed to load data:', error)
    }
  },

  // Save data
  saveData: async () => {
    const { workspaces, favorites, categories } = get()
    await window.electronAPI.store.set('workspaces', workspaces)
    await window.electronAPI.store.set('favorites', favorites)
    await window.electronAPI.store.set('categories', categories)
  },
}))
