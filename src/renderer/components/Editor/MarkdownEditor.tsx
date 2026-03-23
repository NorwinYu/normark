import { useEffect, useRef, useCallback, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLineGutter,
  highlightSpecialChars,
  drawSelection,
  dropCursor,
  rectangularSelection,
  crosshairCursor,
  highlightActiveLine,
} from '@codemirror/view'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import {
  syntaxHighlighting,
  indentOnInput,
  bracketMatching,
  foldGutter,
  foldKeymap,
  HighlightStyle,
} from '@codemirror/language'
import { closeBrackets, autocompletion, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete'
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search'
import { EditorState, StateField, StateEffect } from '@codemirror/state'
import { useEditorStore } from '@renderer/store/slices/editorSlice'
import { useSettingsStore } from '@renderer/store/slices/settingsSlice'
import { Eye, EyeOff, Type } from 'lucide-react'

// Focus mode effect
const focusModeEffect = StateEffect.define<boolean>()

// Create custom theme
const createTheme = (isDark: boolean) => {
  return HighlightStyle.define([
    { tag: 'heading1', fontWeight: '700', fontSize: '1.75em' },
    { tag: 'heading2', fontWeight: '600', fontSize: '1.5em' },
    { tag: 'heading3', fontWeight: '600', fontSize: '1.25em' },
    { tag: 'heading4', fontWeight: '600', fontSize: '1.1em' },
    { tag: 'strong', fontWeight: '600' },
    { tag: 'emphasis', fontStyle: 'italic' },
    { tag: 'strikethrough', textDecoration: 'line-through' },
    {
      tag: 'link',
      color: isDark ? '#60a5fa' : '#2563eb',
      textDecoration: 'underline',
    },
    {
      tag: 'url',
      color: isDark ? '#60a5fa' : '#2563eb',
    },
    {
      tag: 'monospace',
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
      borderRadius: '3px',
      padding: '0 2px',
    },
    {
      tag: 'quote',
      color: isDark ? '#94a3b8' : '#64748b',
      fontStyle: 'italic',
    },
    { tag: 'list', color: isDark ? '#60a5fa' : '#2563eb' },
    { tag: 'meta', color: isDark ? '#94a3b8' : '#64748b' },
    { tag: 'processingInstruction', color: isDark ? '#94a3b8' : '#64748b' },
  ])
}

export default function MarkdownEditor() {
  const { content, setContent, updateStats } = useEditorStore()
  const { fontSize, fontFamily, theme, autoSave, autoSaveDelay } = useSettingsStore()
  const editorRef = useRef<EditorView | null>(null)
  const [focusMode, setFocusMode] = useState(false)
  const [typewriterMode, setTypewriterMode] = useState(false)

  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const onChange = useCallback((value: string) => {
    setContent(value)
  }, [setContent])

  // Auto save
  useEffect(() => {
    if (!autoSave) return
    const timer = setTimeout(() => {
      const { isDirty, filePath } = useEditorStore.getState()
      if (isDirty && filePath) {
        window.electronAPI.file.write(filePath, content)
        useEditorStore.getState().markSaved()
      }
    }, autoSaveDelay)
    return () => clearTimeout(timer)
  }, [content, autoSave, autoSaveDelay])

  // Update stats
  useEffect(() => {
    updateStats()
  }, [content, updateStats])

  // Editor extensions
  const extensions = [
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter({
      openGutterClass: 'cm-fold-gutter-open',
      closedGutterClass: 'cm-fold-gutter-closed',
    }),
    drawSelection(),
    dropCursor(),
    EditorState.allowMultipleSelections.of(true),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    autocompletion(),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    keymap.of([
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...completionKeymap,
      indentWithTab,
    ]),
    markdown({ base: markdownLanguage, codeLanguages: languages }),
    syntaxHighlighting(createTheme(isDark)),
    EditorView.theme({
      '&': {
        height: '100%',
        fontSize: `${fontSize}px`,
        fontFamily: fontFamily,
        backgroundColor: 'var(--editor-bg)',
      },
      '.cm-content': {
        caretColor: isDark ? '#f1f5f9' : '#1e293b',
        fontFamily: fontFamily,
        padding: '24px 0',
      },
      '.cm-line': {
        padding: '0 24px',
        transition: 'opacity 0.2s ease',
      },
      '.cm-cursor': {
        borderLeftColor: isDark ? '#f1f5f9' : '#1e293b',
        borderLeftWidth: '2px',
      },
      '.cm-gutters': {
        backgroundColor: 'transparent',
        color: isDark ? '#475569' : '#94a3b8',
        border: 'none',
        paddingRight: '8px',
      },
      '.cm-gutter': {
        minWidth: '48px',
      },
      '.cm-lineNumbers .cm-gutterElement': {
        padding: '0 8px 0 16px',
        minWidth: '32px',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'transparent',
        color: isDark ? '#94a3b8' : '#64748b',
        fontWeight: '500',
      },
      '.cm-activeLine': {
        backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
      },
      '.cm-selectionMatch': {
        backgroundColor: isDark ? 'rgba(96, 165, 250, 0.2)' : 'rgba(37, 99, 235, 0.15)',
      },
      '.cm-foldGutter': {
        width: '16px',
      },
      '.cm-foldGutter .cm-gutterElement': {
        cursor: 'pointer',
        color: isDark ? '#64748b' : '#94a3b8',
        padding: '0 4px',
      },
      '.cm-scroller': {
        overflow: 'auto',
        fontFamily: fontFamily,
      },
    }),
    EditorView.lineWrapping,
  ]

  return (
    <div className="h-full relative bg-[var(--editor-bg)]">
      {/* Editor toolbar */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
        <button
          className={`p-1.5 rounded-md transition-colors ${
            focusMode
              ? 'bg-[var(--accent-color)] text-white'
              : 'hover:bg-[var(--hover-bg)] text-[var(--text-muted)]'
          }`}
          onClick={() => setFocusMode(!focusMode)}
          title="Focus mode"
        >
          {focusMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
        <button
          className={`p-1.5 rounded-md transition-colors ${
            typewriterMode
              ? 'bg-[var(--accent-color)] text-white'
              : 'hover:bg-[var(--hover-bg)] text-[var(--text-muted)]'
          }`}
          onClick={() => setTypewriterMode(!typewriterMode)}
          title="Typewriter mode"
        >
          <Type className="w-4 h-4" />
        </button>
      </div>

      <CodeMirror
        value={content}
        height="100%"
        extensions={extensions}
        onChange={onChange}
        onCreateEditor={(view) => {
          editorRef.current = view
        }}
        basicSetup={false}
        className={`h-full ${focusMode ? 'focus-mode' : ''} ${typewriterMode ? 'typewriter-mode' : ''}`}
      />
    </div>
  )
}
