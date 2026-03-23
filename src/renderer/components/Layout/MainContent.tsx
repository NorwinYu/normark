import { useSettingsStore } from '@renderer/store/slices/settingsSlice'
import { useFileStore } from '@renderer/store/slices/fileSlice'
import MarkdownEditor from '../Editor/MarkdownEditor'
import MarkdownPreview from '../Preview/MarkdownPreview'
import { FileText, FolderOpen, PenLine } from 'lucide-react'

export default function MainContent() {
  const { editorMode } = useSettingsStore()
  const { selectedFile, openFolder } = useFileStore()

  if (!selectedFile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[var(--bg-primary)]">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-[var(--bg-secondary)] flex items-center justify-center">
            <PenLine className="w-10 h-10 text-[var(--accent-color)]" />
          </div>
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
            Welcome to Markdown Reader
          </h2>
          <p className="text-[var(--text-secondary)] mb-6">
            Select a file from the sidebar or open a folder to get started
          </p>
          <button
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--accent-color)] text-white rounded-lg hover:bg-[var(--accent-hover)] transition-colors font-medium text-sm"
            onClick={openFolder}
          >
            <FolderOpen className="w-4 h-4" />
            Open Folder
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      {editorMode === 'edit' && (
        <div className="flex-1 overflow-hidden">
          <MarkdownEditor />
        </div>
      )}

      {editorMode === 'preview' && (
        <div className="flex-1 overflow-auto bg-[var(--preview-bg)]">
          <div className="max-w-4xl mx-auto px-8 py-6">
            <MarkdownPreview />
          </div>
        </div>
      )}

      {editorMode === 'split' && (
        <>
          <div className="flex-1 overflow-hidden border-r border-[var(--border-color)]">
            <MarkdownEditor />
          </div>
          <div className="flex-1 overflow-auto bg-[var(--preview-bg)]">
            <div className="max-w-4xl mx-auto px-8 py-6">
              <MarkdownPreview />
            </div>
          </div>
        </>
      )}
    </div>
  )
}
