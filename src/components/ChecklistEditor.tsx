import { ChevronDown, ChevronRight, GripVertical, Plus, X } from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react'
import { parseChecklist, serializeChecklist } from '../lib/keep'
import type { ChecklistItem } from '../types/note'

interface ChecklistEditorProps {
  value: string
  autoFocusNew?: boolean
  readOnly?: boolean
  onChange: (nextMarkdown: string) => void
}

export function ChecklistEditor({
  value,
  autoFocusNew = false,
  readOnly = false,
  onChange,
}: ChecklistEditorProps) {
  const [completedOpen, setCompletedOpen] = useState(true)
  const [newDraft, setNewDraft] = useState('')
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const pendingFocusIdxRef = useRef<number | null>(null)
  const rowInputRefs = useRef<(HTMLInputElement | null)[]>([])
  const newInputRef = useRef<HTMLInputElement>(null)

  const items = useMemo(() => parseChecklist(value), [value])
  const uncheckedItems = useMemo(
    () => items.map((item, idx) => ({ item, idx })).filter(({ item }) => !item.checked),
    [items],
  )
  const checkedItems = useMemo(
    () => items.map((item, idx) => ({ item, idx })).filter(({ item }) => item.checked),
    [items],
  )

  useEffect(() => {
    if (autoFocusNew && !readOnly) {
      newInputRef.current?.focus()
    }
  }, [autoFocusNew, readOnly])

  useEffect(() => {
    const idx = pendingFocusIdxRef.current
    if (idx === null) return
    pendingFocusIdxRef.current = null
    const target = rowInputRefs.current[idx]
    if (target) {
      target.focus()
      const len = target.value.length
      target.setSelectionRange(len, len)
    }
  }, [items.length])

  const commitItems = (next: ChecklistItem[]) => {
    onChange(serializeChecklist(next))
  }

  const updateItem = (targetIdx: number, patch: Partial<ChecklistItem>) => {
    commitItems(
      items.map((item, idx) => (idx === targetIdx ? { ...item, ...patch } : item)),
    )
  }

  const removeItem = (targetIdx: number, focusUncheckedPos?: number) => {
    if (typeof focusUncheckedPos === 'number') {
      if (focusUncheckedPos >= 0) {
        pendingFocusIdxRef.current = focusUncheckedPos
      } else {
        window.requestAnimationFrame(() => newInputRef.current?.focus())
      }
    }
    commitItems(items.filter((_, idx) => idx !== targetIdx))
  }

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    itemIdx: number,
    uncheckedPos: number,
  ) => {
    if (readOnly) return
    if (event.key === 'Enter') {
      event.preventDefault()
      const next = [...items]
      next.splice(itemIdx + 1, 0, {
        id: `item-${Date.now()}`,
        text: '',
        checked: false,
      })
      pendingFocusIdxRef.current = uncheckedPos + 1
      commitItems(next)
    } else if (event.key === 'Backspace' && items[itemIdx].text === '') {
      event.preventDefault()
      removeItem(itemIdx, Math.max(0, uncheckedPos - 1))
    } else if (event.key === 'ArrowUp' && uncheckedPos > 0) {
      event.preventDefault()
      rowInputRefs.current[uncheckedPos - 1]?.focus()
    } else if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (uncheckedPos + 1 < uncheckedItems.length) {
        rowInputRefs.current[uncheckedPos + 1]?.focus()
      } else {
        newInputRef.current?.focus()
      }
    }
  }

  const handleNewInputChange = (val: string) => {
    if (readOnly) return
    if (!val) {
      setNewDraft('')
      return
    }
    // Instant promotion just like real Google Keep: typing promotes "+ 清单项" into a live item!
    const next = [
      ...items,
      { id: `item-${Date.now()}`, text: val, checked: false },
    ]
    setNewDraft('')
    pendingFocusIdxRef.current = uncheckedItems.length
    commitItems(next)
  }

  const handlePasteLines = (event: ClipboardEvent<HTMLInputElement>, insertAt?: number) => {
    if (readOnly) return
    const text = event.clipboardData.getData('text/plain')
    if (!text.includes('\n')) return
    event.preventDefault()
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*[-*]\s+\[[ xX]\]\s*/, '').trim())
      .filter(Boolean)
    if (lines.length === 0) return

    const created: ChecklistItem[] = lines.map((line, i) => ({
      id: `item-${Date.now()}-${i}`,
      text: line,
      checked: false,
    }))
    if (typeof insertAt === 'number') {
      const next = [...items]
      next.splice(insertAt + 1, 0, ...created)
      commitItems(next)
    } else {
      commitItems([...items, ...created])
      setNewDraft('')
    }
  }

  const handleDropOnUnchecked = (targetUncheckedPos: number) => {
    if (dragIndex === null || dragIndex === targetUncheckedPos) return
    const fromGlobal = uncheckedItems[dragIndex]?.idx
    const toGlobal = uncheckedItems[targetUncheckedPos]?.idx
    if (fromGlobal === undefined || toGlobal === undefined) return

    const next = [...items]
    const [moved] = next.splice(fromGlobal, 1)
    const adjustedTarget = fromGlobal < toGlobal ? toGlobal - 1 : toGlobal
    next.splice(adjustedTarget, 0, moved)
    commitItems(next)
    setDragIndex(null)
  }

  return (
    <div className="keep-checklist-editor">
      {uncheckedItems.map(({ item, idx }, uncheckedPos) => (
        <div
          key={`${item.id}-${idx}`}
          className="keep-checklist-row"
          draggable={!readOnly}
          onDragStart={() => setDragIndex(uncheckedPos)}
          onDragOver={(event: DragEvent<HTMLDivElement>) => event.preventDefault()}
          onDrop={() => handleDropOnUnchecked(uncheckedPos)}
          onDragEnd={() => setDragIndex(null)}
        >
          {!readOnly ? (
            <span className="keep-checklist-grip" title="拖动排序">
              <GripVertical size={13} />
            </span>
          ) : null}
          <input
            type="checkbox"
            className="keep-checkbox"
            checked={false}
            disabled={readOnly}
            onChange={() => updateItem(idx, { checked: true })}
          />
          <input
            ref={(el) => {
              rowInputRefs.current[uncheckedPos] = el
            }}
            type="text"
            className="keep-checklist-input"
            value={item.text}
            readOnly={readOnly}
            placeholder="清单项"
            onChange={(event) => updateItem(idx, { text: event.target.value })}
            onKeyDown={(event) => handleRowKeyDown(event, idx, uncheckedPos)}
            onPaste={(event) => handlePasteLines(event, idx)}
          />
          {!readOnly ? (
            <button
              type="button"
              className="keep-checklist-remove"
              onClick={() => removeItem(idx, uncheckedPos - 1)}
              aria-label="删除清单项"
            >
              <X size={14} />
            </button>
          ) : null}
        </div>
      ))}

      {!readOnly ? (
        <div className="keep-checklist-row keep-checklist-add-row">
          <Plus size={15} className="keep-checklist-plus" />
          <input
            ref={newInputRef}
            type="text"
            className="keep-checklist-input"
            value={newDraft}
            placeholder="清单项"
            onChange={(event) => handleNewInputChange(event.target.value)}
            onPaste={(event) => handlePasteLines(event)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowUp' && uncheckedItems.length > 0) {
                event.preventDefault()
                rowInputRefs.current[uncheckedItems.length - 1]?.focus()
              }
            }}
          />
        </div>
      ) : null}

      {checkedItems.length > 0 ? (
        <div className="keep-checklist-completed-section">
          <button
            type="button"
            className="keep-checklist-completed-toggle"
            onClick={() => setCompletedOpen((prev) => !prev)}
          >
            {completedOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            <span>{checkedItems.length} 个已完成的清单项</span>
          </button>

          {completedOpen
            ? checkedItems.map(({ item, idx }) => (
                <div key={`${item.id}-${idx}`} className="keep-checklist-row is-checked">
                  <input
                    type="checkbox"
                    className="keep-checkbox"
                    checked
                    disabled={readOnly}
                    onChange={() => updateItem(idx, { checked: false })}
                  />
                  <input
                    type="text"
                    className="keep-checklist-input"
                    value={item.text}
                    readOnly={readOnly}
                    onChange={(event) => updateItem(idx, { text: event.target.value })}
                  />
                  {!readOnly ? (
                    <button
                      type="button"
                      className="keep-checklist-remove"
                      onClick={() => removeItem(idx)}
                      aria-label="删除清单项"
                    >
                      <X size={14} />
                    </button>
                  ) : null}
                </div>
              ))
            : null}
        </div>
      ) : null}
    </div>
  )
}
