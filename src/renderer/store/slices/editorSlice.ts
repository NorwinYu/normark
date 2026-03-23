import { create } from 'zustand'

type FileType = 'markdown' | 'code' | 'text'

interface EditorState {
  content: string
  filePath: string | null
  fileType: FileType
  isDirty: boolean
  scrollTop: number
  cursorLine: number

  setContent: (content: string) => void
  setFilePath: (path: string | null) => void
  setFileType: (type: FileType) => void
  markSaved: () => void
  setScrollTop: (scrollTop: number) => void
  setCursorLine: (line: number) => void

  wordCount: number
  charCount: number
  lineCount: number
  updateStats: () => void
}

export const useEditorStore = create<EditorState>((set, get) => ({
  content: '',
  filePath: null,
  fileType: 'markdown',
  isDirty: false,
  scrollTop: 0,
  cursorLine: 1,

  setContent: (content) => {
    set({ content, isDirty: true })
    get().updateStats()
  },

  setFilePath: (filePath) => set({ filePath }),
  setFileType: (fileType) => set({ fileType }),
  markSaved: () => set({ isDirty: false }),
  setScrollTop: (scrollTop) => set({ scrollTop }),
  setCursorLine: (cursorLine) => set({ cursorLine }),

  wordCount: 0,
  charCount: 0,
  lineCount: 0,

  updateStats: () => {
    const { content } = get()
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length
    const englishWords = content
      .replace(/[\u4e00-\u9fa5]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 0).length
    set({
      wordCount: chineseChars + englishWords,
      charCount: content.length,
      lineCount: content.split('\n').length,
    })
  },
}))
