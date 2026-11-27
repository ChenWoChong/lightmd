import { ArrowLeft, Check, DropletOff, Plus, Search, X } from 'lucide-react'
import { useState } from 'react'
import { KEEP_COLORS } from '../lib/keep'
import type { ThemeMode } from '../types/note'

interface ColorPalettePopoverProps {
  currentColor: string
  theme: ThemeMode
  onSelect: (colorId: string) => void
}

export function ColorPalettePopover({
  currentColor,
  theme,
  onSelect,
}: ColorPalettePopoverProps) {
  return (
    <div
      className="keep-popover keep-color-popover"
      onClick={(event) => event.stopPropagation()}
      role="dialog"
      aria-label="背景选项"
    >
      <div className="keep-color-grid">
        {KEEP_COLORS.map((swatch) => {
          const active = (currentColor || 'default') === swatch.id
          const bg = theme === 'dark' ? swatch.darkBg : swatch.lightBg
          const border = theme === 'dark' ? swatch.darkBorder : swatch.lightBorder
          return (
            <button
              key={swatch.id}
              type="button"
              className={`keep-color-swatch ${active ? 'is-active' : ''}`}
              style={{ backgroundColor: bg, borderColor: border }}
              title={swatch.label}
              aria-label={swatch.label}
              onClick={() => onSelect(swatch.id)}
            >
              {swatch.id === 'default' && !active ? (
                <DropletOff size={15} className="keep-color-default-icon" />
              ) : null}
              {active ? (
                <span className="keep-color-check">
                  <Check size={12} strokeWidth={3} />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface LabelPickerPopoverProps {
  allLabels: string[]
  selectedLabels: string[]
  onToggleLabel: (label: string) => void
  onCreateAndAddLabel: (label: string) => Promise<void> | void
  onBack?: () => void
}

export function LabelPickerPopover({
  allLabels,
  selectedLabels,
  onToggleLabel,
  onCreateAndAddLabel,
  onBack,
}: LabelPickerPopoverProps) {
  const [query, setQuery] = useState('')
  const trimmed = query.trim()
  const filtered = allLabels.filter((label) =>
    label.toLowerCase().includes(trimmed.toLowerCase()),
  )
  const exactExists = allLabels.some((l) => l.toLowerCase() === trimmed.toLowerCase())

  return (
    <div
      className="keep-popover keep-label-popover"
      onClick={(event) => event.stopPropagation()}
      role="dialog"
      aria-label="添加标签"
    >
      <div className="keep-popover-header-row">
        {onBack ? (
          <button
            type="button"
            className="keep-icon-btn keep-icon-btn--sm"
            onClick={onBack}
            aria-label="返回"
          >
            <ArrowLeft size={14} />
          </button>
        ) : null}
        <div className="keep-popover-title">为记事添加标签</div>
      </div>

      <div className="keep-label-search-row">
        <input
          type="text"
          className="keep-label-search-input"
          placeholder="输入标签名称"
          value={query}
          autoFocus
          onChange={(event) => setQuery(event.target.value)}
        />
        <Search size={14} className="keep-label-search-icon" />
      </div>

      <div className="keep-label-options">
        {filtered.map((label) => {
          const checked = selectedLabels.includes(label)
          return (
            <label key={label} className="keep-label-option">
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleLabel(label)}
              />
              <span>{label}</span>
            </label>
          )
        })}
      </div>

      {trimmed && !exactExists ? (
        <button
          type="button"
          className="keep-label-create-btn"
          onClick={() => {
            void onCreateAndAddLabel(trimmed)
            setQuery('')
          }}
        >
          <Plus size={14} />
          <span>
            创建“<strong>{trimmed}</strong>”
          </span>
        </button>
      ) : null}
    </div>
  )
}

interface ReminderPopoverProps {
  reminder: string | null
  onChange: (nextReminder: string | null) => void
  onClose: () => void
}

export function ReminderPopover({
  reminder,
  onChange,
  onClose,
}: ReminderPopoverProps) {
  const [customValue, setCustomValue] = useState(reminder ?? '')

  const presets = [
    { label: '今天晚些时候', time: '20:00', value: '今天 20:00' },
    { label: '明天', time: '08:00', value: '明天 08:00' },
    { label: '下周一', time: '08:00', value: '下周一 08:00' },
  ]

  return (
    <div
      className="keep-popover keep-reminder-popover"
      onClick={(event) => event.stopPropagation()}
      role="dialog"
      aria-label="提醒我"
    >
      <div className="keep-popover-title">提醒</div>
      <div className="keep-reminder-list">
        {presets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            className="keep-menu-item keep-reminder-item"
            onClick={() => {
              onChange(preset.value)
              onClose()
            }}
          >
            <span>{preset.label}</span>
            <span className="keep-reminder-time">{preset.time}</span>
          </button>
        ))}
      </div>

      <div className="keep-reminder-custom">
        <input
          type="text"
          className="keep-reminder-input"
          placeholder="自定义，如 11月28日 10:00"
          value={customValue}
          onChange={(event) => setCustomValue(event.target.value)}
        />
        <button
          type="button"
          className="keep-text-btn"
          onClick={() => {
            const clean = customValue.trim()
            if (clean) {
              onChange(clean)
              onClose()
            }
          }}
        >
          保存
        </button>
      </div>

      {reminder ? (
        <button
          type="button"
          className="keep-menu-item keep-danger-text"
          onClick={() => {
            onChange(null)
            onClose()
          }}
        >
          <X size={14} />
          <span>清除提醒</span>
        </button>
      ) : null}
    </div>
  )
}

interface NoteMoreMenuProps {
  isChecklist: boolean
  canDuplicate?: boolean
  canDelete?: boolean
  onDelete?: () => void
  onOpenLabels: () => void
  onDuplicate?: () => void
  onToggleChecklist: () => void
  onCopyText?: () => void
}

export function NoteMoreMenu({
  isChecklist,
  canDuplicate = true,
  canDelete = true,
  onDelete,
  onOpenLabels,
  onDuplicate,
  onToggleChecklist,
  onCopyText,
}: NoteMoreMenuProps) {
  return (
    <div
      className="keep-popover keep-more-menu"
      onClick={(event) => event.stopPropagation()}
      role="menu"
    >
      {canDelete && onDelete ? (
        <button type="button" className="keep-menu-item" role="menuitem" onClick={onDelete}>
          删除记事
        </button>
      ) : null}
      <button type="button" className="keep-menu-item" role="menuitem" onClick={onOpenLabels}>
        添加标签
      </button>
      {canDuplicate && onDuplicate ? (
        <button type="button" className="keep-menu-item" role="menuitem" onClick={onDuplicate}>
          制作副本
        </button>
      ) : null}
      <button type="button" className="keep-menu-item" role="menuitem" onClick={onToggleChecklist}>
        {isChecklist ? '隐藏复选框' : '显示复选框'}
      </button>
      {onCopyText ? (
        <button type="button" className="keep-menu-item" role="menuitem" onClick={onCopyText}>
          复制 Markdown 文本
        </button>
      ) : null}
    </div>
  )
}
