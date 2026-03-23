import { useEffect, useMemo, useRef } from 'react'
import MarkdownIt from 'markdown-it'
import { useEditorStore } from '@renderer/store/slices/editorSlice'
import { useSettingsStore } from '@renderer/store/slices/settingsSlice'
import hljs from 'highlight.js'

// Create markdown parser
const createMdParser = () => {
  return new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    breaks: true,
    highlight: function (str: string, lang: string) {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return `<pre class="hljs"><code>${hljs.highlight(str, { language: lang }).value}</code></pre>`
        } catch {}
      }
      return `<pre class="hljs"><code>${str}</code></pre>`
    },
  })
}

// Get language from file extension
const getLanguage = (filePath: string): string => {
  const ext = filePath.split('.').pop()?.toLowerCase() || ''
  const langMap: Record<string, string> = {
    js: 'javascript', jsx: 'javascript', ts: 'typescript', tsx: 'typescript',
    vue: 'vue', svelte: 'svelte', py: 'python', rb: 'ruby', go: 'go',
    rs: 'rust', java: 'java', kt: 'kotlin', swift: 'swift',
    c: 'c', cpp: 'cpp', h: 'c', hpp: 'cpp', cs: 'csharp',
    php: 'php', html: 'html', css: 'css', scss: 'scss', sass: 'sass',
    json: 'json', yaml: 'yaml', yml: 'yaml', toml: 'toml', ini: 'ini',
    sh: 'bash', bash: 'bash', zsh: 'bash', sql: 'sql', graphql: 'graphql',
    md: 'markdown', markdown: 'markdown',
  }
  return langMap[ext] || 'plaintext'
}

export default function MarkdownPreview() {
  const { content, filePath, fileType } = useEditorStore()
  const { theme } = useSettingsStore()
  const containerRef = useRef<HTMLDivElement>(null)
  const md = useMemo(() => createMdParser(), [])

  const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  // Render content based on file type
  const htmlContent = useMemo(() => {
    if (!content) return ''

    if (fileType === 'code' && filePath) {
      const lang = getLanguage(filePath)
      try {
        const highlighted = hljs.highlight(content, { language: lang }).value
        return `<pre class="hljs code-block"><code>${highlighted}</code></pre>`
      } catch {
        return `<pre class="hljs code-block"><code>${content}</code></pre>`
      }
    }

    // Markdown
    try {
      return md.render(content)
    } catch {
      return '<p class="error">Render error</p>'
    }
  }, [content, fileType, filePath, md])

  // Handle link clicks
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (target.tagName === 'A') {
        const href = target.getAttribute('href')
        if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
          e.preventDefault()
          window.open(href, '_blank', 'noopener,noreferrer')
        }
      }
    }

    container.addEventListener('click', handleClick)
    return () => container.removeEventListener('click', handleClick)
  }, [])

  return (
    <div
      ref={containerRef}
      className={`markdown-body ${isDark ? 'dark' : ''}`}
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  )
}
