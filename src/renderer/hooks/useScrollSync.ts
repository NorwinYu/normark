import { useEffect, useRef, useCallback } from 'react'

interface ScrollSyncOptions {
  editorRef: React.RefObject<HTMLElement | null>
  previewRef: React.RefObject<HTMLElement | null>
  enabled: boolean
}

/**
 * 实现编辑器和预览之间的滚动同步
 */
export function useScrollSync({ editorRef, previewRef, enabled }: ScrollSyncOptions) {
  const isScrolling = useRef(false)
  const scrollTimeout = useRef<NodeJS.Timeout | null>(null)

  const syncEditorToPreview = useCallback((scrollTop: number) => {
    if (!previewRef.current || !editorRef.current || isScrolling.current) return

    isScrolling.current = true
    const editorContent = editorRef.current.querySelector('.cm-content') as HTMLElement
    if (!editorContent) {
      isScrolling.current = false
      return
    }

    const editorScrollHeight = editorContent.scrollHeight - editorContent.clientHeight
    const previewScrollHeight = previewRef.current.scrollHeight - previewRef.current.clientHeight

    if (previewScrollHeight > 0 && editorScrollHeight > 0) {
      const ratio = scrollTop / previewScrollHeight
      editorContent.scrollTop = ratio * editorScrollHeight
    }

    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current)
    }
    scrollTimeout.current = setTimeout(() => {
      isScrolling.current = false
    }, 100)
  }, [editorRef, previewRef])

  const syncPreviewToEditor = useCallback((scrollTop: number) => {
    if (!previewRef.current || !editorRef.current || isScrolling.current) return

    isScrolling.current = true
    const editorContent = editorRef.current.querySelector('.cm-content') as HTMLElement
    if (!editorContent) {
      isScrolling.current = false
      return
    }

    const editorScrollHeight = editorContent.scrollHeight - editorContent.clientHeight
    const previewScrollHeight = previewRef.current.scrollHeight - previewRef.current.clientHeight

    if (editorScrollHeight > 0 && previewScrollHeight > 0) {
      const ratio = scrollTop / editorScrollHeight
      previewRef.current.scrollTop = ratio * previewScrollHeight
    }

    if (scrollTimeout.current) {
      clearTimeout(scrollTimeout.current)
    }
    scrollTimeout.current = setTimeout(() => {
      isScrolling.current = false
    }, 100)
  }, [editorRef, previewRef])

  useEffect(() => {
    if (!enabled) return

    const editor = editorRef.current
    const preview = previewRef.current

    if (!editor || !preview) return

    const editorContent = editor.querySelector('.cm-content') as HTMLElement
    if (!editorContent) return

    const handleEditorScroll = () => {
      syncPreviewToEditor(editorContent.scrollTop)
    }

    const handlePreviewScroll = () => {
      syncEditorToPreview(preview!.scrollTop)
    }

    editorContent.addEventListener('scroll', handleEditorScroll)
    preview.addEventListener('scroll', handlePreviewScroll)

    return () => {
      editorContent.removeEventListener('scroll', handleEditorScroll)
      preview.removeEventListener('scroll', handlePreviewScroll)
      if (scrollTimeout.current) {
        clearTimeout(scrollTimeout.current)
      }
    }
  }, [enabled, editorRef, previewRef, syncEditorToPreview, syncPreviewToEditor])
}
