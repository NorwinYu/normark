import { useMemo } from 'react'
import { useEditorStore } from '@renderer/store/slices/editorStore'

interface TocItem {
  id: string
  level: number
  text: string
  children?: TocItem[]
}

// 解析标题生成目录
function parseToc(content: string): TocItem[] {
  const lines = content.split('\n')
  const items: TocItem[] = []
  const stack: TocItem[] = []

  lines.forEach((line, index) => {
    const match = line.match(/^(#{1,6})\s+(.+)$/)
    if (match) {
      const level = match[1].length
      const text = match[2].trim()
      const id = `heading-${index}`

      const item: TocItem = { id, level, text }

      // 找到合适的父级
      while (stack.length > 0 && stack[stack.length - 1].level >= level) {
        stack.pop()
      }

      if (stack.length === 0) {
        items.push(item)
      } else {
        const parent = stack[stack.length - 1]
        if (!parent.children) {
          parent.children = []
        }
        parent.children.push(item)
      }

      stack.push(item)
    }
  })

  return items
}

interface TocNavProps {
  onItemClick?: (id: string) => void
}

export default function TocNav({ onItemClick }: TocNavProps) {
  const { content } = useEditorStore()
  const tocItems = useMemo(() => parseToc(content), [content])

  const renderItems = (items: TocItem[], depth = 0) => {
    return items.map((item) => (
      <div key={item.id}>
        <button
          className="w-full text-left px-2 py-1 text-sm hover:bg-[var(--hover-bg)] rounded transition-colors"
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => onItemClick?.(item.id)}
        >
          <span className="text-[var(--text-muted)] mr-2">{'#'.repeat(item.level)}</span>
          <span className="text-[var(--text-primary)]">{item.text}</span>
        </button>
        {item.children && renderItems(item.children, depth + 1)}
      </div>
    ))
  }

  if (tocItems.length === 0) {
    return (
      <div className="p-4 text-sm text-[var(--text-muted)]">
        没有找到标题
      </div>
    )
  }

  return (
    <div className="py-2">
      <div className="px-3 py-2 text-xs font-medium text-[var(--text-muted)] uppercase">
        目录
      </div>
      {renderItems(tocItems)}
    </div>
  )
}
