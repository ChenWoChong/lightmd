import { ChevronDown, ChevronRight, Plus, X } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'
import { parseChecklist, serializeChecklist } from '../lib/keep'
import type { ChecklistItem } from '../types/note'

interface ChecklistEditorProps {
  value: string
  onChange: (nextMarkdown: string) => void
}

export function ChecklistEditor({ value, onChange }: ChecklistEditorProps) {
  const [completedOpen, setCompletedOpen] = useState(true)
  const [newItemText, setNewItemText] = useState('')

  const items = useMemo(() => parseChecklist(value), [value])
  const uncheckedItems = items.filter((item) => !item.checked)
  const checkedItems = items.filter((item) => item.checked)

  const commitItems = (next: ChecklistItem[]) => {
    onChange(serializeChecklist(next))
  }

  const updateItem = (targetId: string, patch: Partial<ChecklistItem>) => {
    commitItems(
      items.map((item) => (item.id === targetId ? { ...item, ...patch } : item)),
    )
  }

  const removeItem = (targetId: string) => {
    commitItems(items.filter((item) => item.id !== targetId))
  }

  const appendItem = (text: string) => {
    const clean = text.trim()
    if (!clean) return
    commitItems([...items, { id: `item-${Date.now()}`, text: clean, checked: false }])
    setNewItemText('')
  }

  const handleNewKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      appendItem(newItemText)
    }
  }

  return (
    <div className="keep-checklist-editor">
      {uncheckedItems.map((item) => (
        <div key={item.id} className="keep-checklist-row">
          <input
            type="checkbox"
            className="keep-checkbox"
            checked={false}
            onChange={() => updateItem(item.id, { checked: true })}
          />
          <input
            type="text"
            className="keep-checklist-input"
            value={item.text}
            placeholder="清单项"
            onChange={(event) => updateItem(item.id, { text: event.target.value })}
          />
          <button
            type="button"
            className="keep-checklist-remove"
            onClick={() => removeItem(item.id)}
            aria-label="删除清单项"
          >
            <X size={14} />
          </button>
        </div>
      ))}

      <div className="keep-checklist-row keep-checklist-add-row">
        <Plus size={16} className="keep-checklist-plus" />
        <input
          type="text"
          className="keep-checklist-input"
          value={newItemText}
          placeholder="清单项"
          onChange={(event) => setNewItemText(event.target.value)}
          onKeyDown={handleNewKeyDown}
          onBlur={() => {
            if (newItemText.trim()) appendItem(newItemText)
          }}
        />
      </div>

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
            ? checkedItems.map((item) => (
                <div key={item.id} className="keep-checklist-row is-checked">
                  <input
                    type="checkbox"
                    className="keep-checkbox"
                    checked
                    onChange={() => updateItem(item.id, { checked: false })}
                  />
                  <input
                    type="text"
                    className="keep-checklist-input"
                    value={item.text}
                    onChange={(event) => updateItem(item.id, { text: event.target.value })}
                  />
                  <button
                    type="button"
                    className="keep-checklist-remove"
                    onClick={() => removeItem(item.id)}
                    aria-label="删除清单项"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))
            : null}
        </div>
      ) : null}
    </div>
  )
}
