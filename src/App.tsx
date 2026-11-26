import { Archive, Bell, Lightbulb, Tag, Trash2, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { EditLabelsModal } from './components/EditLabelsModal'
import { KeepCard } from './components/KeepCard'
import { KeepComposer } from './components/KeepComposer'
import { KeepHeader } from './components/KeepHeader'
import { KeepNoteModal } from './components/KeepNoteModal'
import { KeepSidebar } from './components/KeepSidebar'
import { useKeepVault } from './hooks/useKeepVault'
import type { KeepNote } from './types/note'

function useMasonryColumnCount(containerRef: React.RefObject<HTMLDivElement | null>, viewMode: 'grid' | 'list') {
  const [gridColumns, setGridColumns] = useState(3)

  useEffect(() => {
    if (viewMode === 'list') return
    const element = containerRef.current
    if (!element) return

    const update = () => {
      const width = element.clientWidth
      const next = Math.max(1, Math.floor((width + 16) / (240 + 16)))
      setGridColumns(Math.min(5, next))
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [containerRef, viewMode])

  return viewMode === 'list' ? 1 : gridColumns
}

function splitIntoColumns(notes: KeepNote[], columnCount: number): KeepNote[][] {
  const cols: KeepNote[][] = Array.from({ length: columnCount }, () => [])
  notes.forEach((note, index) => {
    cols[index % columnCount].push(note)
  })
  return cols
}

export function App() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [editLabelsOpen, setEditLabelsOpen] = useState(false)
  const mainRef = useRef<HTMLDivElement>(null)

  const {
    vaultPath,
    visibleNotes,
    labels,
    route,
    setRoute,
    theme,
    setTheme,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    colorFilter,
    setColorFilter,
    selectedIds,
    toggleSelectNote,
    clearSelection,
    bulkUpdate,
    activeNote,
    setActiveNoteId,
    loading,
    syncing,
    error,
    clearError,
    toast,
    dismissToast,
    refreshWorkspace,
    openVault,
    upsertNote,
    patchNote,
    toggleArchive,
    moveToTrash,
    restoreFromTrash,
    deleteForever,
    emptyTrash,
    duplicateNote,
    toggleNoteTask,
    addLabel,
    renameLabel,
    deleteLabel,
    attachImageFromFile,
  } = useKeepVault()

  const columnCount = useMasonryColumnCount(mainRef, viewMode)

  useEffect(() => {
    if (route.kind === 'label') {
      document.title = `${route.label} · Google Keep (Local)`
    } else {
      document.title = 'Google Keep (Local)'
    }
  }, [route])

  const pinnedNotes = useMemo(
    () => (route.kind === 'trash' ? [] : visibleNotes.filter((n) => n.pinned)),
    [route.kind, visibleNotes],
  )
  const otherNotes = useMemo(
    () => (route.kind === 'trash' ? visibleNotes : visibleNotes.filter((n) => !n.pinned)),
    [route.kind, visibleNotes],
  )
  const showSectionHeaders = pinnedNotes.length > 0 && otherNotes.length > 0

  const renderSection = (sectionNotes: KeepNote[], heading?: string) => {
    if (sectionNotes.length === 0) return null
    const cols = splitIntoColumns(sectionNotes, columnCount)

    return (
      <section className="keep-section">
        {heading ? <div className="keep-section-heading">{heading}</div> : null}
        <div
          className={`keep-masonry ${viewMode === 'list' ? 'is-list' : ''}`}
          style={
            viewMode === 'grid'
              ? { gridTemplateColumns: `repeat(${columnCount}, 240px)` }
              : undefined
          }
        >
          {cols.map((colNotes, colIdx) => (
            <div key={colIdx} className="keep-masonry-col">
              {colNotes.map((note) => (
                <KeepCard
                  key={note.id}
                  note={note}
                  theme={theme}
                  selected={selectedIds.includes(note.id)}
                  allLabels={labels}
                  onSelectToggle={toggleSelectNote}
                  onOpen={setActiveNoteId}
                  onPatch={patchNote}
                  onToggleTask={toggleNoteTask}
                  onToggleArchive={toggleArchive}
                  onMoveToTrash={moveToTrash}
                  onRestore={restoreFromTrash}
                  onDeleteForever={deleteForever}
                  onDuplicate={duplicateNote}
                  onCreateLabel={addLabel}
                  onAttachImage={attachImageFromFile}
                />
              ))}
            </div>
          ))}
        </div>
      </section>
    )
  }

  const emptyIcon = () => {
    switch (route.kind) {
      case 'reminders':
        return <Bell size={96} strokeWidth={1.1} />
      case 'archive':
        return <Archive size={96} strokeWidth={1.1} />
      case 'trash':
        return <Trash2 size={96} strokeWidth={1.1} />
      case 'label':
        return <Tag size={96} strokeWidth={1.1} />
      default:
        return <Lightbulb size={96} strokeWidth={1.1} />
    }
  }

  const emptyText = () => {
    if (searchQuery || colorFilter) return '没有匹配的记事'
    switch (route.kind) {
      case 'reminders':
        return '带有即将到来提醒的记事会显示在这里'
      case 'archive':
        return '您归档的记事会显示在这里'
      case 'trash':
        return '回收站中没有任何记事'
      case 'label':
        return `尚无带有“${route.label}”标签的记事`
      default:
        return '您添加的记事会显示在这里'
    }
  }

  return (
    <div className="keep-app">
      <KeepHeader
        route={route}
        vaultPath={vaultPath}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        colorFilter={colorFilter}
        onColorFilterChange={setColorFilter}
        viewMode={viewMode}
        onToggleViewMode={() => setViewMode((prev) => (prev === 'grid' ? 'list' : 'grid'))}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        syncing={syncing}
        onRefresh={() => void refreshWorkspace()}
        onOpenVault={() => void openVault()}
        onToggleSidebar={() => setSidebarCollapsed((prev) => !prev)}
        selectedCount={selectedIds.length}
        onClearSelection={clearSelection}
        onBulkPin={() => void bulkUpdate(() => ({ pinned: true, archived: false }), '已置顶选中记事')}
        onBulkColor={(color) => void bulkUpdate(() => ({ color }), '已更新背景颜色')}
        onBulkToggleLabel={(label) =>
          void bulkUpdate(
            (n) => ({
              labels: n.labels.includes(label) ? n.labels : [...n.labels, label],
            }),
            `已添加标签“${label}”`,
          )
        }
        onBulkCreateLabel={addLabel}
        onBulkArchive={() =>
          void bulkUpdate(() => ({ archived: true, pinned: false }), '已归档选中记事')
        }
        onBulkTrash={() =>
          void bulkUpdate(() => ({ trashed: true, pinned: false }), '已将选中记事移至回收站')
        }
        allLabels={labels}
      />

      <div className="keep-shell-body">
        <KeepSidebar
          collapsed={sidebarCollapsed}
          route={route}
          labels={labels}
          vaultPath={vaultPath}
          onNavigate={setRoute}
          onOpenEditLabels={() => setEditLabelsOpen(true)}
        />

        <main className="keep-main" ref={mainRef}>
          {error ? (
            <div className="keep-error-banner" role="alert">
              <span>{error}</span>
              <button type="button" onClick={clearError}>
                <X size={14} />
              </button>
            </div>
          ) : null}

          {route.kind === 'trash' ? (
            <div className="keep-trash-banner">
              <span>回收站中的记事会在本地目录保留，可随时还原或彻底删除。</span>
              {visibleNotes.length > 0 ? (
                <button
                  type="button"
                  className="keep-trash-empty-btn"
                  onClick={() => void emptyTrash()}
                >
                  清空回收站
                </button>
              ) : null}
            </div>
          ) : route.kind !== 'archive' ? (
            <KeepComposer
              route={route}
              theme={theme}
              allLabels={labels}
              onSaveNewNote={upsertNote}
              onCreateLabel={addLabel}
              onAttachImage={attachImageFromFile}
            />
          ) : null}

          {loading ? (
            <div className="keep-empty-state">
              <div className="keep-empty-text">正在加载记事…</div>
            </div>
          ) : visibleNotes.length === 0 ? (
            <div className="keep-empty-state">
              <div className="keep-empty-icon">{emptyIcon()}</div>
              <div className="keep-empty-text">{emptyText()}</div>
            </div>
          ) : (
            <div className="keep-notes-container">
              {renderSection(pinnedNotes, showSectionHeaders ? '已固定' : undefined)}
              {renderSection(
                otherNotes,
                showSectionHeaders
                  ? '其他'
                  : route.kind === 'label' && otherNotes.some((n) => n.archived)
                    ? undefined
                    : undefined,
              )}
            </div>
          )}
        </main>
      </div>

      {activeNote ? (
        <KeepNoteModal
          key={activeNote.id}
          note={activeNote}
          theme={theme}
          allLabels={labels}
          onClose={() => setActiveNoteId(null)}
          onPatch={patchNote}
          onToggleArchive={toggleArchive}
          onMoveToTrash={moveToTrash}
          onRestore={restoreFromTrash}
          onDeleteForever={deleteForever}
          onDuplicate={duplicateNote}
          onCreateLabel={addLabel}
          onAttachImage={attachImageFromFile}
        />
      ) : null}

      {editLabelsOpen ? (
        <EditLabelsModal
          labels={labels}
          onClose={() => setEditLabelsOpen(false)}
          onCreateLabel={addLabel}
          onRenameLabel={renameLabel}
          onDeleteLabel={deleteLabel}
        />
      ) : null}

      {toast ? (
        <div className="keep-snackbar" role="status">
          <span>{toast.message}</span>
          <div className="keep-snackbar-actions">
            {toast.undo ? (
              <button
                type="button"
                className="keep-snackbar-undo"
                onClick={() => {
                  toast.undo?.()
                  dismissToast()
                }}
              >
                撤销
              </button>
            ) : null}
            <button
              type="button"
              className="keep-snackbar-close"
              onClick={dismissToast}
              aria-label="关闭通知"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export default App
