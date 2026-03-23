import { useMemo } from 'react'

interface WordStats {
  words: number
  characters: number
  charactersNoSpaces: number
  lines: number
  paragraphs: number
  readingTime: number // 分钟
}

/**
 * 计算文本的字数统计
 */
export function useWordCount(content: string): WordStats {
  return useMemo(() => {
    if (!content) {
      return {
        words: 0,
        characters: 0,
        charactersNoSpaces: 0,
        lines: 0,
        paragraphs: 0,
        readingTime: 0,
      }
    }

    // 中文字符
    const chineseChars = (content.match(/[\u4e00-\u9fa5]/g) || []).length

    // 英文单词
    const englishWords = content
      .replace(/[\u4e00-\u9fa5]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 0).length

    // 总字数（中文按字符，英文按单词）
    const words = chineseChars + englishWords

    // 字符数
    const characters = content.length

    // 不含空格的字符数
    const charactersNoSpaces = content.replace(/\s/g, '').length

    // 行数
    const lines = content.split('\n').length

    // 段落数（非空行）
    const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length

    // 阅读时间（假设每分钟阅读 300 字）
    const readingTime = Math.ceil(words / 300)

    return {
      words,
      characters,
      charactersNoSpaces,
      lines,
      paragraphs,
      readingTime,
    }
  }, [content])
}
