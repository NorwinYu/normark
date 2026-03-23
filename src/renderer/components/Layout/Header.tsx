import { Sun, Moon, Monitor, FileDown, Edit3, Eye, Columns, Save, FolderOpen } from 'lucide-react'
import { useSettingsStore } from '@renderer/store/slices/settingsSlice'
import { useFileStore } from '@renderer/store/slices/fileSlice'
import { useEditorStore } from '@renderer/store/slices/editorSlice'
import { useRef } from 'react'
import MarkdownIt from 'markdown-it'

export default function Header() {
  const { theme, setTheme, editorMode, setEditorMode } = useSettingsStore()
  const { selectedFile, openFolder, openFile } = useFileStore()
  const { isDirty, wordCount, lineCount, content, filePath, markSaved } = useEditorStore()
  const previewRef = useRef<HTMLDivElement>(null)

  const themeIcons = {
    light: <Sun className="w-3.5 h-3.5" />,
    dark: <Moon className="w-3.5 h-3.5" />,
    system: <Monitor className="w-3.5 h-3.5" />,
  }

  const cycleTheme = () => {
    const themes: Array<'light' | 'dark' | 'system'> = ['light', 'dark', 'system']
    const currentIndex = themes.indexOf(theme)
    const nextTheme = themes[(currentIndex + 1) % themes.length]
    setTheme(nextTheme)
  }

  const handleSave = async () => {
    if (filePath) {
      await window.electronAPI.file.write(filePath, content)
      markSaved()
    }
  }

  const handleExportPdf = async () => {
    try {
      // Render markdown to HTML
      const md = new MarkdownIt({
        html: true,
        linkify: true,
        typographer: true,
        breaks: true,
      })
      const htmlContent = md.render(content)

      // Get file name for title
      const title = filePath ? filePath.split('/').pop()?.replace('.md', '') || 'export' : 'export'

      // Export with clean HTML
      const path = await window.electronAPI.export.pdf(htmlContent, title)
      if (path) {
        console.log('PDF exported:', path)
      }
    } catch (error) {
      console.error('Failed to export PDF:', error)
    }
  }

  const fileName = selectedFile ? selectedFile.split('/').pop() : null
  const displayName = fileName && fileName.length > 25 ? fileName.slice(0, 22) + '...' : fileName

  return (
    <header className="h-12 flex items-center justify-between px-4 bg-[var(--header-bg)] border-b border-[var(--border-color)] select-none">
      {/* Left */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-[52px] shrink-0" />
        {displayName && (
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-medium text-[var(--text-primary)] truncate">
              {displayName}
            </span>
            {isDirty && (
              <span className="text-[10px] font-medium text-[var(--accent-color)] bg-[var(--accent-color)]/10 px-1.5 py-0.5 rounded shrink-0">
                Edited
              </span>
            )}
          </div>
        )}
      </div>

      {/* Center: Mode switcher */}
      <div className="flex items-center gap-1 bg-[var(--bg-secondary)] rounded-lg p-0.5 shrink-0">
        {(['edit', 'split', 'preview'] as const).map((mode) => (
          <button
            key={mode}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all duration-200 ${
              editorMode === mode
                ? 'bg-[var(--accent-color)] text-white shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-bg)]'
            }`}
            onClick={() => setEditorMode(mode)}
          >
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </button>
        ))}
      </div>

      {/* Right */}
      <div className="flex items-center gap-1 shrink-0 flex-1 justify-end">
        {selectedFile && (
          <div className="hidden md:flex items-center gap-2 text-xs text-[var(--text-muted)] mr-2 px-2 py-1 bg-[var(--bg-secondary)] rounded-md">
            <span><strong className="text-[var(--text-primary)]">{wordCount}</strong> words</span>
            <span className="text-[var(--border-color)]">·</span>
            <span><strong className="text-[var(--text-primary)]">{lineCount}</strong> lines</span>
          </div>
        )}

        <button
          className="p-2 rounded-md hover:bg-[var(--hover-bg)] transition-colors"
          onClick={cycleTheme}
          title="Toggle theme"
        >
          {themeIcons[theme]}
        </button>

        {selectedFile && (
          <button
            className={`p-2 rounded-md transition-colors ${
              isDirty
                ? 'text-[var(--accent-color)] hover:bg-[var(--accent-color)]/10'
                : 'hover:bg-[var(--hover-bg)]'
            }`}
            onClick={handleSave}
            title="Save (Cmd+S)"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--accent-color)] text-white hover:bg-[var(--accent-hover)] transition-colors text-xs font-medium"
          onClick={handleExportPdf}
        >
          <FileDown className="w-3.5 h-3.5" />
          PDF
        </button>
      </div>
    </header>
  )
}
