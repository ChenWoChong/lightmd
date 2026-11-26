import { Moon, PanelLeft, Sun } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import type { SaveStatus, ThemeMode } from '../types/note'

interface TitlebarProps {
  sidebarOpen: boolean
  onToggleSidebar: () => void
  noteName: string | null
  saveStatus: SaveStatus
  wordCount: number
  theme: ThemeMode
  onToggleTheme: () => void
  onRenameNote: (newName: string) => Promise<void>
}

const SAVE_LABEL: Record<SaveStatus, string> = {
  saved: '已保存',
  dirty: '未保存',
  saving: '保存中…',
  error: '保存失败',
}

export function Titlebar({
  sidebarOpen,
  onToggleSidebar,
  noteName,
  saveStatus,
  wordCount,
  theme,
  onToggleTheme,
  onRenameNote,
}: TitlebarProps) {
  const [editing, setEditing] = useState(false)
  const [draftName, setDraftName] = useState('')

  const displayName = noteName ? noteName.replace(/\.(md|markdown|mdown|mkd|mdx)$/i, '') : 'lightmd'

  const startRename = () => {
    if (!noteName) return
    setDraftName(displayName)
    setEditing(true)
  }

  const commitRename = () => {
    const trimmed = draftName.trim()
    setEditing(false)
    if (trimmed && trimmed !== displayName) {
      void onRenameNote(trimmed)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitRename()
    } else if (event.key === 'Escape') {
      setEditing(false)
    }
  }

  return (
    <header className="titlebar" data-tauri-drag-region>
      <div className="titlebar-left">
        <button
          type="button"
          className="icon-button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? '隐藏侧边栏 (⌘\\)' : '显示侧边栏 (⌘\\)'}
          aria-label="切换侧边栏"
        >
          <PanelLeft size={16} />
        </button>
      </div>

      <div className="titlebar-center" data-tauri-drag-region>
        {editing ? (
          <input
            className="title-rename-input"
            value={draftName}
            autoFocus
            onChange={(event) => setDraftName(event.target.value)}
            onBlur={commitRename}
            onKeyDown={handleKeyDown}
          />
        ) : (
          <button
            type="button"
            className="title-button"
            onDoubleClick={startRename}
            title={noteName ? '双击重命名笔记' : undefined}
            disabled={!noteName}
          >
            <span className="title-text">{displayName}</span>
          </button>
        )}

        {noteName ? (
          <span className={`save-badge save-badge--${saveStatus}`}>
            {SAVE_LABEL[saveStatus]}
          </span>
        ) : null}
      </div>

      <div className="titlebar-right">
        {noteName ? <span className="word-count">{wordCount} 字</span> : null}
        <button
          type="button"
          className="icon-button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? '切换浅色模式' : '切换深色模式'}
          aria-label="切换主题"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>
      </div>
    </header>
  )
}
