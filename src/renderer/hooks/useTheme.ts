import { useEffect, useState, useCallback } from 'react'

type Theme = 'light' | 'dark' | 'system'

/**
 * 主题切换 Hook
 */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    // 从 localStorage 读取主题设置
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme') as Theme
      return saved || 'system'
    }
    return 'system'
  })

  // 获取实际应用的主题
  const getResolvedTheme = useCallback((): 'light' | 'dark' => {
    if (theme === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    return theme
  }, [theme])

  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>(getResolvedTheme)

  // 设置主题
  const setTheme = useCallback((newTheme: Theme) => {
    setThemeState(newTheme)
    localStorage.setItem('theme', newTheme)
  }, [])

  // 监听系统主题变化
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const handleChange = () => {
      if (theme === 'system') {
        setResolvedTheme(mediaQuery.matches ? 'dark' : 'light')
      }
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [theme])

  // 更新 resolvedTheme
  useEffect(() => {
    setResolvedTheme(getResolvedTheme())
  }, [theme, getResolvedTheme])

  // 应用主题到 DOM
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(resolvedTheme)
  }, [resolvedTheme])

  return {
    theme,
    setTheme,
    resolvedTheme,
    isDark: resolvedTheme === 'dark',
  }
}
