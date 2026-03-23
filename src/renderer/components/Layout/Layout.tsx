import { useEffect } from 'react'
import Sidebar from './Sidebar'
import Header from './Header'
import MainContent from './MainContent'
import { useFileStore } from '@renderer/store/slices/fileSlice'
import { useSettingsStore } from '@renderer/store/slices/settingsSlice'

export default function Layout() {
  const { loadData } = useFileStore()
  const { loadSettings } = useSettingsStore()

  // Load saved data on mount
  useEffect(() => {
    loadData()
    loadSettings()
  }, [loadData, loadSettings])

  return (
    <div className="flex h-full bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Fixed Sidebar */}
      <Sidebar />

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <MainContent />
      </div>
    </div>
  )
}
