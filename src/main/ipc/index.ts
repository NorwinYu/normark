import { ipcMain, dialog, app, BrowserWindow } from 'electron'
import { readFile, writeFile, readdir, stat, mkdir, unlink, rename } from 'fs/promises'
import { join, extname } from 'path'
import Store from 'electron-store'
import { IPC_CHANNELS, FileNode } from '@shared/ipc-channels'

export function setupIpcHandlers(store: Store): void {
  // Store operations
  ipcMain.handle(IPC_CHANNELS.STORE_GET, (_, key: string) => store.get(key))
  ipcMain.handle(IPC_CHANNELS.STORE_SET, (_, key: string, value: unknown) => store.set(key, value))
  ipcMain.handle(IPC_CHANNELS.STORE_DELETE, (_, key: string) => store.delete(key))

  // App info
  ipcMain.handle(IPC_CHANNELS.APP_GET_VERSION, () => app.getVersion())
  ipcMain.handle(IPC_CHANNELS.APP_GET_PATH, (_, name: string) => app.getPath(name as Parameters<typeof app.getPath>[0]))

  // Select directory
  ipcMain.handle(IPC_CHANNELS.DIRECTORY_SELECT, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Select Folder',
    })
    return result.filePaths[0] || null
  })

  // Read directory structure
  ipcMain.handle(IPC_CHANNELS.DIRECTORY_READ, async (_, dirPath: string): Promise<FileNode[]> => {
    async function readDirectoryRecursive(path: string): Promise<FileNode[]> {
      const entries = await readdir(path, { withFileTypes: true })
      const nodes: FileNode[] = []

      for (const entry of entries) {
        if (entry.name.startsWith('.')) continue

        const fullPath = join(path, entry.name)
        const isDirectory = entry.isDirectory()
        const ext = extname(entry.name).toLowerCase()
        const isMarkdown = !isDirectory && ext === '.md'
        const isCode = !isDirectory && [
          '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte',
          '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift',
          '.c', '.cpp', '.h', '.hpp', '.cs', '.php',
          '.html', '.css', '.scss', '.sass', '.less',
          '.json', '.yaml', '.yml', '.toml', '.ini', '.env',
          '.sh', '.bash', '.zsh', '.fish', '.ps1',
          '.sql', '.graphql', '.prisma',
          '.dart', '.lua', '.r', '.scala', '.clj',
          '.ex', '.exs', '.erl', '.hs', '.ml', '.fs',
          '.vim', '.lua', '.perl', '.rkt',
        ].includes(ext)

        if (!isDirectory && !isMarkdown && !isCode) continue

        const node: FileNode = {
          id: fullPath,
          name: entry.name,
          path: fullPath,
          type: isDirectory ? 'directory' : 'file',
          isMarkdown,
          isCode,
        }

        if (isDirectory) {
          try {
            node.children = await readDirectoryRecursive(fullPath)
          } catch {
            node.children = []
          }
        }

        nodes.push(node)
      }

      return nodes.sort((a, b) => {
        if (a.type !== b.type) {
          return a.type === 'directory' ? -1 : 1
        }
        return a.name.localeCompare(b.name)
      })
    }

    try {
      return await readDirectoryRecursive(dirPath)
    } catch (error) {
      console.error('Failed to read directory:', error)
      return []
    }
  })

  // Create directory
  ipcMain.handle(IPC_CHANNELS.DIRECTORY_CREATE, async (_, dirPath: string) => {
    await mkdir(dirPath, { recursive: true })
  })

  // Read file
  ipcMain.handle(IPC_CHANNELS.FILE_READ, async (_, filePath: string): Promise<string> => {
    return await readFile(filePath, 'utf-8')
  })

  // Write file
  ipcMain.handle(IPC_CHANNELS.FILE_WRITE, async (_, filePath: string, content: string) => {
    await writeFile(filePath, content, 'utf-8')
  })

  // Create file
  ipcMain.handle(IPC_CHANNELS.FILE_CREATE, async (_, filePath: string, content = '') => {
    await writeFile(filePath, content, 'utf-8')
  })

  // Delete file
  ipcMain.handle(IPC_CHANNELS.FILE_DELETE, async (_, filePath: string) => {
    await unlink(filePath)
  })

  // Rename file
  ipcMain.handle(IPC_CHANNELS.FILE_RENAME, async (_, oldPath: string, newPath: string) => {
    await rename(oldPath, newPath)
  })

  // Check if file exists
  ipcMain.handle(IPC_CHANNELS.FILE_EXISTS, async (_, filePath: string): Promise<boolean> => {
    try {
      await stat(filePath)
      return true
    } catch {
      return false
    }
  })

  // Open file dialog
  ipcMain.handle(IPC_CHANNELS.FILE_OPEN, async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openFile'],
      filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
      title: 'Open Markdown File',
    })
    return result.filePaths[0] || null
  })

  // Save file dialog
  ipcMain.handle(IPC_CHANNELS.FILE_SAVE, async (_, defaultName = 'untitled.md') => {
    const result = await dialog.showSaveDialog({
      defaultPath: defaultName,
      filters: [{ name: 'Markdown', extensions: ['md'] }],
      title: 'Save Markdown File',
    })
    return result.filePath || null
  })

  // Export PDF - creates a clean PDF with just the rendered content
  ipcMain.handle(IPC_CHANNELS.EXPORT_PDF, async (event, htmlContent: string, title: string) => {
    const window = BrowserWindow.fromWebContents(event.sender)
    if (!window) return null

    const result = await dialog.showSaveDialog({
      defaultPath: `${title || 'export'}.pdf`,
      filters: [{ name: 'PDF', extensions: ['pdf'] }],
      title: 'Export PDF',
    })

    if (result.filePath) {
      // Create a hidden window with just the content
      const pdfWindow = new BrowserWindow({
        width: 800,
        height: 1000,
        show: false,
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
        },
      })

      // Generate clean HTML for PDF
      const cleanHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <title>${title}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              font-size: 14px;
              line-height: 1.7;
              color: #1a1a1a;
              padding: 48px 64px;
              max-width: 100%;
            }
            h1, h2, h3, h4, h5, h6 {
              margin-top: 24px;
              margin-bottom: 12px;
              font-weight: 600;
              line-height: 1.3;
            }
            h1 { font-size: 28px; border-bottom: 1px solid #e5e5e5; padding-bottom: 8px; }
            h2 { font-size: 22px; border-bottom: 1px solid #e5e5e5; padding-bottom: 6px; }
            h3 { font-size: 18px; }
            p { margin-bottom: 12px; }
            a { color: #2563eb; text-decoration: none; }
            code {
              font-family: 'SF Mono', Monaco, 'Courier New', monospace;
              font-size: 13px;
              background: #f5f5f5;
              padding: 2px 6px;
              border-radius: 3px;
            }
            pre {
              background: #f5f5f5;
              padding: 16px;
              border-radius: 8px;
              overflow-x: auto;
              margin: 16px 0;
            }
            pre code {
              background: none;
              padding: 0;
            }
            blockquote {
              border-left: 4px solid #2563eb;
              padding-left: 16px;
              margin: 16px 0;
              color: #666;
              font-style: italic;
            }
            ul, ol { padding-left: 24px; margin-bottom: 12px; }
            li { margin-bottom: 4px; }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 16px 0;
            }
            th, td {
              border: 1px solid #e5e5e5;
              padding: 8px 12px;
              text-align: left;
            }
            th { background: #f5f5f5; font-weight: 600; }
            img { max-width: 100%; height: auto; }
            hr { border: none; border-top: 1px solid #e5e5e5; margin: 24px 0; }
            @media print {
              body { padding: 0; }
              @page { margin: 20mm; }
            }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
        </html>
      `

      await pdfWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(cleanHtml)}`)

      // Wait for fonts to load
      await new Promise(resolve => setTimeout(resolve, 500))

      const pdfData = await pdfWindow.webContents.printToPDF({
        printBackground: true,
        pageSize: 'A4',
        margins: {
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
        },
      })

      pdfWindow.close()
      await writeFile(result.filePath, pdfData)
      return result.filePath
    }
    return null
  })
}
