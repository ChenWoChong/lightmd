import { useEffect, useMemo, useState } from 'react'
import { MilkdownEditor } from './components/MilkdownEditor'
import { Sidebar } from './components/Sidebar'
import { Titlebar } from './components/Titlebar'
import { useVault } from './hooks/useVault'
import type { ThemeMode } from './types/note'

const THEME_STORAGE_KEY = 'lightmd:theme'

function loadInitialTheme(): ThemeMode {
  const stored = localStorage.getItem(THEME_STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function countWords(text: string): number {
  const cjk = (text.match(/[\u3400-\u9fff\uf900-\ufaff]/g) ?? []).length
  const latin = (
    text
      .replace(/[\u3400-\u9fff\uf900-\ufaff]/g, ' ')
      .match(/[A-Za-z0-9][A-Za-z0-9'_-]*/g) ?? []
  ).length
  return cjk + latin
}

export function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme)

  const {
    vaultPath,
    tree,
    activeNote,
    content,
    saveStatus,
    loading,
    error,
    clearError,
    openVaultPicker,
    refreshTree,
    selectNote,
    updateContent,
    flushSave,
    createNote,
    renameActiveNote,
    deleteNote,
  } = useVault()

  const wordCount = useMemo(() => countWords(content), [content])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  useEffect(() => {
    document.title = activeNote ? `${activeNote.name} · lightmd` : 'lightmd'
  }, [activeNote])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return
      const key = event.key.toLowerCase()

      if (key === 's') {
        event.preventDefault()
        void flushSave()
      } else if (key === 'n') {
        event.preventDefault()
        void createNote()
      } else if (key === '\\') {
        event.preventDefault()
        setSidebarOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [createNote, flushSave])

  return (
    <div className="app-shell">
      <Titlebar
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        noteName={activeNote?.name ?? null}
        saveStatus={saveStatus}
        wordCount={wordCount}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onRenameNote={renameActiveNote}
      />

      <div className="app-body">
        {sidebarOpen ? (
          <Sidebar
            vaultPath={vaultPath}
            tree={tree}
            activePath={activeNote?.path ?? null}
            loading={loading}
            onSelectNote={(path) => void selectNote(path)}
            onCreateNote={() => void createNote()}
            onDeleteNote={(path) => void deleteNote(path)}
            onOpenVault={() => void openVaultPicker()}
            onRefresh={() => void refreshTree()}
          />
        ) : null}

        <main className="editor-stage">
          {error ? (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button type="button" onClick={clearError}>
                关闭
              </button>
            </div>
          ) : null}

          {activeNote ? (
            <div className="editor-scroll">
              <MilkdownEditor
                key={activeNote.path}
                initialValue={activeNote.content}
                onChange={updateContent}
              />
            </div>
          ) : (
            <div className="empty-state">
              <h2>没有打开的笔记</h2>
              <p>从左侧选择一篇笔记，或直接创建一篇新的 Markdown 文档。</p>
              <button
                type="button"
                className="primary-button"
                onClick={() => void createNote()}
              >
                新建笔记
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default App
