import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createNote,
  deleteNote,
  getDefaultVault,
  pickVaultFolder,
  readNote,
  readVaultTree,
  renameNote,
  writeNote,
} from '../lib/tauri'
import type { FileNode, NoteDocument, SaveStatus } from '../types/note'

const LAST_VAULT_KEY = 'lightmd:last-vault'
const AUTOSAVE_DELAY_MS = 650

function findFirstNote(nodes: FileNode[]): FileNode | null {
  for (const node of nodes) {
    if (!node.isDir) return node
    if (node.children?.length) {
      const nested = findFirstNote(node.children)
      if (nested) return nested
    }
  }
  return null
}

export function useVault() {
  const [vaultPath, setVaultPath] = useState<string | null>(null)
  const [tree, setTree] = useState<FileNode[]>([])
  const [activeNote, setActiveNote] = useState<NoteDocument | null>(null)
  const [content, setContent] = useState('')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const autosaveTimerRef = useRef<number | null>(null)
  const latestContentRef = useRef(content)
  const activePathRef = useRef<string | null>(null)
  const dirtyRef = useRef(false)

  useEffect(() => {
    latestContentRef.current = content
  }, [content])

  useEffect(() => {
    activePathRef.current = activeNote?.path ?? null
  }, [activeNote])

  const clearAutosaveTimer = useCallback(() => {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current)
      autosaveTimerRef.current = null
    }
  }, [])

  const flushSave = useCallback(async () => {
    clearAutosaveTimer()
    const path = activePathRef.current
    if (!path || !dirtyRef.current) return

    setSaveStatus('saving')
    try {
      const saved = await writeNote(path, latestContentRef.current)
      dirtyRef.current = false
      setActiveNote((current) =>
        current && current.path === saved.path
          ? { ...current, modifiedAt: saved.modifiedAt }
          : current,
      )
      setSaveStatus('saved')
    } catch (err) {
      console.error(err)
      setSaveStatus('error')
      setError(err instanceof Error ? err.message : '保存失败')
    }
  }, [clearAutosaveTimer])

  const selectNote = useCallback(
    async (path: string) => {
      if (path === activePathRef.current) return
      await flushSave()
      try {
        setError(null)
        const doc = await readNote(path)
        dirtyRef.current = false
        setActiveNote(doc)
        setContent(doc.content)
        setSaveStatus('saved')
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '读取笔记失败')
      }
    },
    [flushSave],
  )

  const refreshTree = useCallback(async (root: string) => {
    const nextTree = await readVaultTree(root)
    setTree(nextTree)
    return nextTree
  }, [])

  const loadVault = useCallback(
    async (root: string) => {
      await flushSave()
      setLoading(true)
      setError(null)
      try {
        const nextTree = await refreshTree(root)
        setVaultPath(root)
        localStorage.setItem(LAST_VAULT_KEY, root)

        const first = findFirstNote(nextTree)
        if (first) {
          const doc = await readNote(first.path)
          dirtyRef.current = false
          setActiveNote(doc)
          setContent(doc.content)
          setSaveStatus('saved')
        } else {
          dirtyRef.current = false
          setActiveNote(null)
          setContent('')
          setSaveStatus('saved')
        }
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '打开笔记目录失败')
      } finally {
        setLoading(false)
      }
    },
    [flushSave, refreshTree],
  )

  useEffect(() => {
    let cancelled = false
    async function bootstrap() {
      const savedVault = localStorage.getItem(LAST_VAULT_KEY)
      if (savedVault) {
        try {
          await readVaultTree(savedVault)
          if (!cancelled) {
            await loadVault(savedVault)
            return
          }
        } catch {
          localStorage.removeItem(LAST_VAULT_KEY)
        }
      }

      try {
        const defaultVault = await getDefaultVault()
        if (!cancelled) {
          await loadVault(defaultVault)
        }
      } catch (err) {
        if (!cancelled) {
          console.error(err)
          setError(err instanceof Error ? err.message : '初始化默认笔记目录失败')
          setLoading(false)
        }
      }
    }

    void bootstrap()
    return () => {
      cancelled = true
      clearAutosaveTimer()
    }
  }, [clearAutosaveTimer, loadVault])

  const openVaultPicker = useCallback(async () => {
    const selected = await pickVaultFolder()
    if (selected) {
      await loadVault(selected)
    }
  }, [loadVault])

  const updateContent = useCallback(
    (nextMarkdown: string) => {
      latestContentRef.current = nextMarkdown
      setContent(nextMarkdown)
      if (!activePathRef.current) return
      dirtyRef.current = true
      setSaveStatus('dirty')
      clearAutosaveTimer()
      autosaveTimerRef.current = window.setTimeout(() => {
        void flushSave()
      }, AUTOSAVE_DELAY_MS)
    },
    [clearAutosaveTimer, flushSave],
  )

  const handleCreateNote = useCallback(
    async (targetDir?: string) => {
      const dir = targetDir ?? vaultPath
      if (!dir) return
      await flushSave()
      try {
        setError(null)
        const doc = await createNote(dir, 'Untitled.md')
        if (vaultPath) {
          await refreshTree(vaultPath)
        }
        dirtyRef.current = false
        setActiveNote(doc)
        setContent(doc.content)
        setSaveStatus('saved')
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '新建笔记失败')
      }
    },
    [flushSave, refreshTree, vaultPath],
  )

  const handleRenameActiveNote = useCallback(
    async (newName: string) => {
      if (!activeNote) return
      await flushSave()
      try {
        setError(null)
        const updated = await renameNote(activeNote.path, newName)
        dirtyRef.current = false
        setActiveNote(updated)
        setContent(updated.content)
        if (vaultPath) {
          await refreshTree(vaultPath)
        }
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '重命名失败')
      }
    },
    [activeNote, flushSave, refreshTree, vaultPath],
  )

  const handleDeleteNote = useCallback(
    async (path: string) => {
      if (path === activePathRef.current) {
        clearAutosaveTimer()
        dirtyRef.current = false
      }
      try {
        setError(null)
        await deleteNote(path)
        if (!vaultPath) return
        const nextTree = await refreshTree(vaultPath)
        if (path === activePathRef.current) {
          const next = findFirstNote(nextTree)
          if (next) {
            const doc = await readNote(next.path)
            setActiveNote(doc)
            setContent(doc.content)
            setSaveStatus('saved')
          } else {
            setActiveNote(null)
            setContent('')
            setSaveStatus('saved')
          }
        }
      } catch (err) {
        console.error(err)
        setError(err instanceof Error ? err.message : '删除笔记失败')
      }
    },
    [clearAutosaveTimer, refreshTree, vaultPath],
  )

  return {
    vaultPath,
    tree,
    activeNote,
    content,
    saveStatus,
    loading,
    error,
    clearError: () => setError(null),
    openVaultPicker,
    refreshTree: () => (vaultPath ? refreshTree(vaultPath) : Promise.resolve([])),
    selectNote,
    updateContent,
    flushSave,
    createNote: handleCreateNote,
    renameActiveNote: handleRenameActiveNote,
    deleteNote: handleDeleteNote,
  }
}
