import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  noteContainsUrl,
  parseHashRoute,
  toHashRoute,
  toggleChecklistMarkdown,
} from '../lib/keep'
import {
  deleteKeepNoteForever,
  deleteLabel as deleteLabelApi,
  emptyTrash as emptyTrashApi,
  getDefaultVault,
  loadKeepWorkspace,
  pickVaultFolder,
  renameLabel as renameLabelApi,
  saveKeepNote,
  saveLabels as saveLabelsApi,
  saveNoteImage,
} from '../lib/tauri'
import type {
  KeepNote,
  KeepRoute,
  KeepToast,
  SaveNotePayload,
  SearchTypeFilter,
  ThemeMode,
  ViewMode,
} from '../types/note'

const LAST_VAULT_KEY = 'lightmd:last-vault'
const THEME_KEY = 'lightmd:keep-theme'
const VIEW_KEY = 'lightmd:keep-view'

function loadInitialTheme(): ThemeMode {
  const stored = localStorage.getItem(THEME_KEY)
  if (stored === 'light' || stored === 'dark') return stored
  return 'light'
}

function loadInitialView(): ViewMode {
  const stored = localStorage.getItem(VIEW_KEY)
  return stored === 'list' ? 'list' : 'grid'
}

function sortNotes(notes: KeepNote[]): KeepNote[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    const ordA = a.order ?? -a.updatedAt
    const ordB = b.order ?? -b.updatedAt
    if (ordA !== ordB) return ordA - ordB
    return b.updatedAt - a.updatedAt
  })
}

export function useKeepVault() {
  const [vaultPath, setVaultPath] = useState<string | null>(null)
  const [notes, setNotes] = useState<KeepNote[]>([])
  const [labels, setLabels] = useState<string[]>([])
  const [route, setRouteState] = useState<KeepRoute>(() => parseHashRoute(window.location.hash))
  const lastNonSearchRouteRef = useRef<KeepRoute>(
    parseHashRoute(window.location.hash).kind === 'search'
      ? { kind: 'label', label: 'ARTS' }
      : parseHashRoute(window.location.hash),
  )

  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme)
  const [viewMode, setViewMode] = useState<ViewMode>(loadInitialView)
  const [searchQuery, setSearchQuery] = useState('')
  const [colorFilter, setColorFilter] = useState<string | null>(null)
  const [labelFilter, setLabelFilter] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState<SearchTypeFilter | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<KeepToast | null>(null)

  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((message: string, undo?: () => void) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    setToast({ id: Date.now(), message, undo })
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null)
    }, 5500)
  }, [])

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
    setToast(null)
  }, [])

  const setRoute = useCallback((nextRoute: KeepRoute) => {
    if (nextRoute.kind !== 'search') {
      lastNonSearchRouteRef.current = nextRoute
    }
    setRouteState(nextRoute)
    setSelectedIds([])
    const targetHash = toHashRoute(nextRoute)
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash
    }
  }, [])

  const enterSearchMode = useCallback(() => {
    if (route.kind !== 'search') {
      lastNonSearchRouteRef.current = route
      setRoute({ kind: 'search' })
    }
  }, [route, setRoute])

  const exitSearchMode = useCallback(() => {
    setSearchQuery('')
    setColorFilter(null)
    setLabelFilter(null)
    setTypeFilter(null)
    if (route.kind === 'search') {
      setRoute(lastNonSearchRouteRef.current)
    }
  }, [route.kind, setRoute])

  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = toHashRoute(route)
    }
    const onHashChange = () => {
      const parsed = parseHashRoute(window.location.hash)
      if (parsed.kind !== 'search') {
        lastNonSearchRouteRef.current = parsed
      }
      setRouteState(parsed)
      setSelectedIds([])
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [route])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  useEffect(() => {
    localStorage.setItem(VIEW_KEY, viewMode)
  }, [viewMode])

  const loadWorkspace = useCallback(async (targetVault: string) => {
    setSyncing(true)
    setError(null)
    try {
      const ws = await loadKeepWorkspace(targetVault)
      setVaultPath(ws.vaultPath)
      setNotes(sortNotes(ws.notes))
      setLabels(ws.labels)
      localStorage.setItem(LAST_VAULT_KEY, ws.vaultPath)
    } catch (err) {
      console.error(err)
      setError(err instanceof Error ? err.message : '加载本地笔记库失败')
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    async function bootstrap() {
      const remembered = localStorage.getItem(LAST_VAULT_KEY)
      if (remembered) {
        try {
          const ws = await loadKeepWorkspace(remembered)
          if (!cancelled) {
            setVaultPath(ws.vaultPath)
            setNotes(sortNotes(ws.notes))
            setLabels(ws.labels)
            setLoading(false)
            return
          }
        } catch {
          localStorage.removeItem(LAST_VAULT_KEY)
        }
      }

      try {
        const defaultVault = await getDefaultVault()
        if (!cancelled) {
          await loadWorkspace(defaultVault)
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err)
          setError(err instanceof Error ? err.message : '初始化默认笔记库失败')
          setLoading(false)
        }
      }
    }
    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [loadWorkspace])

  const refreshWorkspace = useCallback(async () => {
    if (!vaultPath) return
    await loadWorkspace(vaultPath)
  }, [loadWorkspace, vaultPath])

  const openVault = useCallback(async () => {
    const selected = await pickVaultFolder()
    if (selected) {
      setLoading(true)
      await loadWorkspace(selected)
    }
  }, [loadWorkspace])

  const upsertNote = useCallback(
    async (payload: SaveNotePayload): Promise<KeepNote | null> => {
      if (!vaultPath) return null
      try {
        const normalizedPayload: SaveNotePayload = {
          ...payload,
          order: payload.order !== undefined ? payload.order : payload.path ? undefined : -Date.now(),
        }
        const saved = await saveKeepNote(vaultPath, normalizedPayload)
        setNotes((prev) => {
          const exists = prev.some((n) => n.path === saved.path || n.id === saved.id)
          const next = exists
            ? prev.map((n) => (n.path === saved.path || n.id === saved.id ? saved : n))
            : [saved, ...prev]
          return sortNotes(next)
        })
        if (saved.labels.length > 0) {
          setLabels((prev) => {
            const set = new Set(prev)
            let changed = false
            for (const label of saved.labels) {
              if (!set.has(label)) {
                set.add(label)
                changed = true
              }
            }
            return changed ? Array.from(set) : prev
          })
        }
        return saved
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '保存记事失败')
        return null
      }
    },
    [vaultPath],
  )

  const patchNote = useCallback(
    async (note: KeepNote, patch: Partial<SaveNotePayload>) => {
      return upsertNote({
        id: note.id,
        path: note.path,
        title: patch.title ?? note.title,
        content: patch.content ?? note.content,
        color: patch.color ?? note.color,
        pinned: patch.pinned ?? note.pinned,
        archived: patch.archived ?? note.archived,
        trashed: patch.trashed ?? note.trashed,
        isChecklist: patch.isChecklist ?? note.isChecklist,
        labels: patch.labels ?? note.labels,
        reminder: patch.reminder !== undefined ? patch.reminder : note.reminder,
        images: patch.images ?? note.images,
        order: patch.order !== undefined ? patch.order : note.order ?? null,
        createdAt: note.createdAt,
      })
    },
    [upsertNote],
  )

  const moveNoteOrder = useCallback(
    async (noteId: string, direction: -1 | 1, sectionNotes: KeepNote[]) => {
      const idx = sectionNotes.findIndex((n) => n.id === noteId)
      const targetIdx = idx + direction
      if (idx === -1 || targetIdx < 0 || targetIdx >= sectionNotes.length) return

      const reordered = [...sectionNotes]
      const [moved] = reordered.splice(idx, 1)
      reordered.splice(targetIdx, 0, moved)

      const updates: Array<{ note: KeepNote; nextOrder: number }> = []
      reordered.forEach((item, pos) => {
        const nextOrder = (pos + 1) * 100
        if (item.order !== nextOrder) {
          updates.push({ note: item, nextOrder })
        }
      })

      await Promise.all(
        updates.map(({ note, nextOrder }) => patchNote(note, { order: nextOrder })),
      )
    },
    [patchNote],
  )

  const toggleArchive = useCallback(
    async (note: KeepNote) => {
      const nextArchived = !note.archived
      await patchNote(note, {
        archived: nextArchived,
        pinned: nextArchived ? false : note.pinned,
        trashed: false,
      })
      showToast(nextArchived ? '记事已归档' : '已取消归档记事', () => {
        void patchNote(note, { archived: note.archived, pinned: note.pinned, trashed: note.trashed })
      })
    },
    [patchNote, showToast],
  )

  const moveToTrash = useCallback(
    async (note: KeepNote) => {
      await patchNote(note, { trashed: true, pinned: false })
      if (activeNoteId === note.id) setActiveNoteId(null)
      showToast('记事已移至回收站', () => {
        void patchNote(note, { trashed: false, pinned: note.pinned })
      })
    },
    [activeNoteId, patchNote, showToast],
  )

  const restoreFromTrash = useCallback(
    async (note: KeepNote) => {
      await patchNote(note, { trashed: false })
      showToast('已还原记事')
    },
    [patchNote, showToast],
  )

  const deleteForever = useCallback(
    async (note: KeepNote) => {
      try {
        await deleteKeepNoteForever(note.path)
        setNotes((prev) => prev.filter((n) => n.id !== note.id))
        if (activeNoteId === note.id) setActiveNoteId(null)
        showToast('已永久删除记事')
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '永久删除失败')
      }
    },
    [activeNoteId, showToast],
  )

  const emptyTrash = useCallback(async () => {
    if (!vaultPath) return
    try {
      await emptyTrashApi(vaultPath)
      setNotes((prev) => prev.filter((n) => !n.trashed))
      showToast('已清空回收站')
    } catch (err) {
      console.error(err)
      setError(err instanceof Error ? err.message : '清空回收站失败')
    }
  }, [showToast, vaultPath])

  const duplicateNote = useCallback(
    async (note: KeepNote) => {
      const created = await upsertNote({
        title: note.title ? `${note.title}（副本）` : '',
        content: note.content,
        color: note.color,
        pinned: false,
        archived: false,
        trashed: false,
        isChecklist: note.isChecklist,
        labels: [...note.labels],
        reminder: note.reminder,
        images: [...note.images],
      })
      if (created) showToast('已创建记事副本')
    },
    [showToast, upsertNote],
  )

  const toggleNoteTask = useCallback(
    async (note: KeepNote, index: number) => {
      const nextContent = toggleChecklistMarkdown(note.content, index)
      await patchNote(note, { content: nextContent })
    },
    [patchNote],
  )

  const addLabel = useCallback(
    async (name: string) => {
      if (!vaultPath) return
      const clean = name.trim()
      if (!clean || labels.includes(clean)) return
      const next = await saveLabelsApi(vaultPath, [...labels, clean])
      setLabels(next)
    },
    [labels, vaultPath],
  )

  const renameLabel = useCallback(
    async (oldName: string, newName: string) => {
      if (!vaultPath) return
      const clean = newName.trim()
      if (!clean || clean === oldName) return
      const ws = await renameLabelApi(vaultPath, oldName, clean)
      setNotes(sortNotes(ws.notes))
      setLabels(ws.labels)
      if (route.kind === 'label' && route.label === oldName) {
        setRoute({ kind: 'label', label: clean })
      }
      if (labelFilter === oldName) {
        setLabelFilter(clean)
      }
    },
    [labelFilter, route, setRoute, vaultPath],
  )

  const deleteLabel = useCallback(
    async (name: string) => {
      if (!vaultPath) return
      const ws = await deleteLabelApi(vaultPath, name)
      setNotes(sortNotes(ws.notes))
      setLabels(ws.labels)
      if (route.kind === 'label' && route.label === name) {
        setRoute({ kind: 'home' })
      }
      if (labelFilter === name) {
        setLabelFilter(null)
      }
    },
    [labelFilter, route, setRoute, vaultPath],
  )

  const attachImageFromFile = useCallback(
    async (file: File): Promise<string | null> => {
      if (!vaultPath) return null
      const buffer = await file.arrayBuffer()
      return saveNoteImage(vaultPath, file.name, new Uint8Array(buffer))
    },
    [vaultPath],
  )

  const toggleSelectNote = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }, [])

  const clearSelection = useCallback(() => setSelectedIds([]), [])

  const bulkUpdate = useCallback(
    async (updater: (note: KeepNote) => Partial<SaveNotePayload>, message?: string, undoable = false) => {
      const targets = notes.filter((n) => selectedIds.includes(n.id))
      await Promise.all(targets.map((n) => patchNote(n, updater(n))))
      setSelectedIds([])
      if (message) {
        showToast(
          message,
          undoable
            ? () => {
                void Promise.all(
                  targets.map((orig) =>
                    patchNote(orig, {
                      pinned: orig.pinned,
                      archived: orig.archived,
                      trashed: orig.trashed,
                      color: orig.color,
                      labels: orig.labels,
                    }),
                  ),
                )
              }
            : undefined,
        )
      }
    },
    [notes, patchNote, selectedIds, showToast],
  )

  const hasSearchCriteria = Boolean(
    searchQuery.trim() || colorFilter || labelFilter || typeFilter,
  )

  const visibleNotes = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase()

    return notes.filter((note) => {
      if (route.kind === 'search') {
        if (note.trashed) return false
        if (!hasSearchCriteria) return false
      } else if (route.kind === 'trash') {
        if (!note.trashed) return false
      } else if (route.kind === 'archive') {
        if (note.trashed || !note.archived) return false
      } else if (route.kind === 'reminders') {
        if (note.trashed || !note.reminder) return false
      } else if (route.kind === 'label') {
        if (note.trashed || !note.labels.includes(route.label)) return false
      } else {
        if (note.trashed || note.archived) return false
      }

      if (colorFilter && note.color !== colorFilter) return false
      if (labelFilter && !note.labels.includes(labelFilter)) return false
      if (typeFilter === 'reminders' && !note.reminder) return false
      if (typeFilter === 'lists' && !note.isChecklist) return false
      if (typeFilter === 'images' && note.images.length === 0) return false
      if (typeFilter === 'urls' && !noteContainsUrl(note)) return false

      if (keyword) {
        const hay = `${note.title}\n${note.content}\n${note.labels.join(' ')}`.toLowerCase()
        if (!hay.includes(keyword)) return false
      }
      return true
    })
  }, [colorFilter, hasSearchCriteria, labelFilter, notes, route, searchQuery, typeFilter])

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
    [activeNoteId, notes],
  )

  const availableSearchColors = useMemo(() => {
    const set = new Set<string>()
    notes.forEach((n) => {
      if (!n.trashed) set.add(n.color || 'default')
    })
    return Array.from(set)
  }, [notes])

  return {
    vaultPath,
    notes,
    visibleNotes,
    labels,
    route,
    setRoute,
    enterSearchMode,
    exitSearchMode,
    theme,
    setTheme,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    colorFilter,
    setColorFilter,
    labelFilter,
    setLabelFilter,
    typeFilter,
    setTypeFilter,
    hasSearchCriteria,
    availableSearchColors,
    selectedIds,
    toggleSelectNote,
    clearSelection,
    bulkUpdate,
    activeNote,
    setActiveNoteId,
    loading,
    syncing,
    error,
    clearError: () => setError(null),
    toast,
    showToast,
    dismissToast,
    refreshWorkspace,
    openVault,
    upsertNote,
    patchNote,
    moveNoteOrder,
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
  }
}
