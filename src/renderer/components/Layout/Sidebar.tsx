import { useState, useMemo, useEffect } from 'react'
import {
  FolderOpen,
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  Star,
  Search,
  Clock,
  X,
  RefreshCw,
  FolderPlus,
  Code,
} from 'lucide-react'
import { useFileStore } from '@renderer/store/slices/fileSlice'
import { useEditorStore } from '@renderer/store/slices/editorSlice'
import { useSettingsStore } from '@renderer/store/slices/settingsSlice'
import { FileNode, FavoriteItem, Workspace } from '@shared/ipc-channels'

type TabType = 'files' | 'favorites' | 'recent'

// File icon based on extension
const getFileIcon = (node: FileNode) => {
  if (node.type === 'directory') return Folder

  if (node.isMarkdown) return FileText

  // Code file colors
  const ext = node.name.split('.').pop()?.toLowerCase() || ''

  const codeColors: Record<string, string> = {
    js: '#f7df1e', jsx: '#61dafb', ts: '#3178c6', tsx: '#3178c6',
    vue: '#42b883', svelte: '#ff3e00',
    py: '#3776ab', rb: '#cc342d', go: '#00add8', rs: '#dea584',
    java: '#b07219', kt: '#7f52ff', swift: '#fa7343',
    c: '#555555', cpp: '#f34b7d', h: '#555555', cs: '#239120',
    php: '#4f5d95', html: '#e34c26', css: '#1572b6',
    json: '#000000', yaml: '#cb171e', yml: '#cb171e',
    sql: '#e38c00', graphql: '#e10098', prisma: '#2d3748',
    sh: '#4eaa25', bash: '#4eaa25', zsh: '#4eaa25',
  }

  if (node.isCode) {
    const color = codeColors[ext] || 'var(--text-muted)'
    return ({ className }: { className?: string }) => (
      <Code className={className} style={{ color }} />
    )
  }

  return FileText
}

export default function Sidebar() {
  const [activeTab, setActiveTab] = useState<TabType>('files')
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedWorkspaces, setExpandedWorkspaces] = useState<Set<string>>(new Set())

  const {
    workspaces,
    activeWorkspaceId,
    fileTrees,
    expandedFolders,
    selectedFile,
    toggleFolder,
    selectFile,
    openFolder,
    removeWorkspace,
    setActiveWorkspace,
    refreshWorkspace,
    favorites,
    addFavorite,
    removeFavorite,
    isFavorite,
    loadData,
  } = useFileStore()

  const { setContent, setFilePath, setFileType } = useEditorStore()
  const { recentFiles, addRecentFile, clearRecentFiles, loadSettings } = useSettingsStore()

  useEffect(() => {
    loadData()
    loadSettings()
  }, [loadData, loadSettings])

  useEffect(() => {
    if (workspaces.length > 0) {
      setExpandedWorkspaces(new Set(workspaces.map(w => w.id)))
    }
  }, [workspaces])

  const filterTree = (nodes: FileNode[], query: string): FileNode[] => {
    if (!query) return nodes
    return nodes
      .map((node) => {
        if (node.type === 'directory' && node.children) {
          const filtered = filterTree(node.children, query)
          if (filtered.length > 0 || node.name.toLowerCase().includes(query.toLowerCase())) {
            return { ...node, children: filtered }
          }
          return null
        }
        return node.name.toLowerCase().includes(query.toLowerCase()) ? node : null
      })
      .filter(Boolean) as FileNode[]
  }

  const handleOpenFile = async (node: FileNode) => {
    try {
      const content = await window.electronAPI.file.read(node.path)
      setContent(content)
      setFilePath(node.path)
      selectFile(node.path)
      setFileType(node.isMarkdown ? 'markdown' : node.isCode ? 'code' : 'text')
      await addRecentFile(node.path)
    } catch (error) {
      console.error('Failed to read file:', error)
    }
  }

  const renderWorkspace = (workspace: Workspace) => {
    const isExpanded = expandedWorkspaces.has(workspace.id)
    const isActive = activeWorkspaceId === workspace.id
    const tree = fileTrees[workspace.id] || []
    const filteredTree = searchQuery ? filterTree(tree, searchQuery) : tree

    return (
      <div key={workspace.id} className="mb-1">
        <div
          className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors ${
            isActive ? 'bg-[var(--hover-bg)]' : 'hover:bg-[var(--hover-bg)]'
          }`}
          onClick={() => {
            setActiveWorkspace(workspace.id)
            setExpandedWorkspaces(prev => {
              const newSet = new Set(prev)
              if (newSet.has(workspace.id)) newSet.delete(workspace.id)
              else newSet.add(workspace.id)
              return newSet
            })
          }}
        >
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
          )}
          <Folder className="w-4 h-4 text-[var(--accent-color)] shrink-0" />
          <span className="flex-1 truncate text-[13px] font-medium">{workspace.name}</span>
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
            <button
              className="p-1 hover:bg-[var(--active-bg)] rounded"
              onClick={(e) => { e.stopPropagation(); refreshWorkspace(workspace.id) }}
            >
              <RefreshCw className="w-3 h-3 text-[var(--text-muted)]" />
            </button>
            <button
              className="p-1 hover:bg-red-500/20 rounded"
              onClick={(e) => { e.stopPropagation(); removeWorkspace(workspace.id) }}
            >
              <X className="w-3 h-3 text-[var(--text-muted)]" />
            </button>
          </div>
        </div>
        {isExpanded && filteredTree.length > 0 && (
          <div className="pb-1">{filteredTree.map((node) => renderFileNode(node, 0))}</div>
        )}
      </div>
    )
  }

  const renderFileNode = (node: FileNode, depth: number) => {
    const isExpanded = expandedFolders.has(node.path)
    const isSelected = selectedFile === node.path
    const isFav = isFavorite(node.path)
    const indent = depth * 10 + 12
    const Icon = getFileIcon(node)

    return (
      <div key={node.id}>
        <div
          className={`group flex items-center gap-1.5 px-2 py-1 cursor-pointer rounded-md mx-2 transition-all ${
            isSelected ? 'bg-[var(--accent-color)] text-white' : 'hover:bg-[var(--hover-bg)]'
          }`}
          style={{ paddingLeft: `${indent}px` }}
          onClick={() => node.type === 'directory' ? toggleFolder(node.path) : handleOpenFile(node)}
        >
          {node.type === 'directory' ? (
            <>
              {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />}
              <Folder className="w-4 h-4 text-[var(--accent-color)] shrink-0" />
            </>
          ) : (
            <>
              <span className="w-3.5 shrink-0" />
              <Icon className="w-4 h-4 shrink-0" />
            </>
          )}
          <span className="flex-1 truncate text-[13px]">{node.name}</span>
          {node.type === 'file' && (
            <button
              className={`p-1 rounded transition-all ${
                isFav ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
              } ${isSelected ? 'hover:bg-white/20' : 'hover:bg-[var(--active-bg)]'}`}
              onClick={(e) => { e.stopPropagation(); isFav ? removeFavorite(node.path) : addFavorite(node.path, node.name) }}
            >
              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-yellow-400 text-yellow-400' : isSelected ? 'text-white/70' : 'text-[var(--text-muted)]'}`} />
            </button>
          )}
        </div>
        {node.type === 'directory' && isExpanded && node.children && (
          <div>{node.children.map((child) => renderFileNode(child, depth + 1))}</div>
        )}
      </div>
    )
  }

  const renderFavoriteItem = (fav: FavoriteItem) => {
    const isSelected = selectedFile === fav.filePath
    return (
      <div
        key={fav.filePath}
        className={`group flex items-center gap-2 px-3 py-1.5 cursor-pointer rounded-md mx-2 transition-colors ${
          isSelected ? 'bg-[var(--accent-color)] text-white' : 'hover:bg-[var(--hover-bg)]'
        }`}
        onClick={async () => {
          const content = await window.electronAPI.file.read(fav.filePath)
          setContent(content)
          setFilePath(fav.filePath)
          selectFile(fav.filePath)
        }}
      >
        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400 shrink-0" />
        <span className="flex-1 truncate text-[13px]">{fav.fileName}</span>
        <button
          className={`p-1 rounded opacity-0 group-hover:opacity-100 ${isSelected ? 'hover:bg-white/20' : 'hover:bg-[var(--active-bg)]'}`}
          onClick={(e) => { e.stopPropagation(); removeFavorite(fav.filePath) }}
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    )
  }

  const getTimeAgo = (timestamp: number): string => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000)
    if (seconds < 60) return 'Just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d ago`
    return new Date(timestamp).toLocaleDateString()
  }

  const renderRecentItem = (file: { path: string; lastOpened: number }) => {
    const fileName = file.path.split('/').pop() || file.path
    const isSelected = selectedFile === file.path
    const isFav = isFavorite(file.path)

    return (
      <div
        key={file.path}
        className={`group flex items-center gap-2 px-3 py-1.5 cursor-pointer rounded-md mx-2 transition-colors ${
          isSelected ? 'bg-[var(--accent-color)] text-white' : 'hover:bg-[var(--hover-bg)]'
        }`}
        onClick={async () => {
          const content = await window.electronAPI.file.read(file.path)
          setContent(content)
          setFilePath(file.path)
          selectFile(file.path)
        }}
      >
        <Clock className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[13px]">{fileName}</span>
            {isFav && <Star className="w-3 h-3 fill-yellow-400 text-yellow-400 shrink-0" />}
          </div>
          <span className={`text-[11px] ${isSelected ? 'text-white/60' : 'text-[var(--text-muted)]'}`}>
            {getTimeAgo(file.lastOpened)}
          </span>
        </div>
        <button
          className={`p-1 rounded opacity-0 group-hover:opacity-100 ${isSelected ? 'hover:bg-white/20' : 'hover:bg-[var(--active-bg)]'}`}
          onClick={(e) => { e.stopPropagation(); isFav ? removeFavorite(file.path) : addFavorite(file.path, fileName) }}
        >
          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-yellow-400 text-yellow-400' : isSelected ? 'text-white/70' : 'text-[var(--text-muted)]'}`} />
        </button>
      </div>
    )
  }

  const EmptyState = ({ icon: Icon, title, description }: { icon: typeof Folder; title: string; description: string }) => (
    <div className="flex flex-col items-center justify-center py-12 px-6">
      <div className="w-14 h-14 rounded-2xl bg-[var(--bg-tertiary)] flex items-center justify-center mb-3">
        <Icon className="w-7 h-7 text-[var(--text-muted)]" />
      </div>
      <p className="text-sm font-medium text-[var(--text-primary)] mb-1">{title}</p>
      <p className="text-xs text-[var(--text-muted)] text-center">{description}</p>
    </div>
  )

  return (
    <aside className="h-full flex flex-col bg-[var(--sidebar-bg)] border-r border-[var(--border-color)] w-[280px] shrink-0">
      <div className="p-4 border-b border-[var(--border-color)]">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-sm font-semibold text-[var(--text-primary)]">Markdown Reader</h1>
          <button
            className="p-1.5 hover:bg-[var(--hover-bg)] rounded-md transition-colors"
            onClick={openFolder}
            title="Add workspace"
          >
            <FolderPlus className="w-4 h-4 text-[var(--text-muted)]" />
          </button>
        </div>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-[13px] bg-[var(--bg-primary)] border border-[var(--border-color)] rounded-md focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]/20 focus:border-[var(--accent-color)] transition-all"
          />
        </div>
      </div>

      <div className="flex border-b border-[var(--border-color)] px-2">
        {(['files', 'favorites', 'recent'] as const).map((tab) => (
          <button
            key={tab}
            className={`flex-1 py-2.5 text-[11px] font-medium uppercase tracking-wide transition-colors border-b-2 -mb-px ${
              activeTab === tab
                ? 'text-[var(--accent-color)] border-[var(--accent-color)]'
                : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-secondary)]'
            }`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto py-2">
        {activeTab === 'files' && (
          workspaces.length > 0 ? (
            <div className="space-y-0.5">{workspaces.map((ws) => renderWorkspace(ws))}</div>
          ) : (
            <EmptyState icon={FolderPlus} title="No workspaces" description="Click the folder icon above to add a workspace" />
          )
        )}

        {activeTab === 'favorites' && (
          favorites.length > 0 ? (
            <div className="space-y-0.5">
              <div className="px-4 py-1.5 text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-wide">Starred ({favorites.length})</div>
              {favorites.map((fav) => renderFavoriteItem(fav))}
            </div>
          ) : (
            <EmptyState icon={Star} title="No favorites" description="Click the star icon next to any file to add it here" />
          )
        )}

        {activeTab === 'recent' && (
          recentFiles.length > 0 ? (
            <div className="space-y-0.5">
              <div className="px-4 py-1.5 text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-wide flex items-center justify-between">
                <span>Recent ({recentFiles.length})</span>
                <button className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" onClick={clearRecentFiles}>Clear</button>
              </div>
              {recentFiles.map((file) => renderRecentItem(file))}
            </div>
          ) : (
            <EmptyState icon={Clock} title="No recent files" description="Your recently opened files will appear here" />
          )
        )}
      </div>

      <div className="p-3 border-t border-[var(--border-color)]">
        <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
          <span>v1.0.0</span>
          <span>by Norwin Yu</span>
        </div>
      </div>
    </aside>
  )
}
