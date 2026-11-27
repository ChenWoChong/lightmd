import { X } from 'lucide-react'
import { useEffect } from 'react'
import { KEEP_SHORTCUT_GROUPS } from '../lib/shortcuts'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = '取消',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCancel()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onCancel])

  return (
    <div className="keep-modal-backdrop keep-modal-backdrop--confirm" onClick={onCancel} role="presentation">
      <div
        className="keep-confirm-dialog"
        onClick={(event) => event.stopPropagation()}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="keep-confirm-title"
      >
        <div id="keep-confirm-title" className="keep-confirm-title">
          {title}
        </div>
        <div className="keep-confirm-message">{message}</div>
        <div className="keep-confirm-actions">
          <button type="button" className="keep-dialog-btn" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`keep-dialog-btn ${destructive ? 'keep-dialog-btn--danger' : 'keep-dialog-btn--primary'}`}
            onClick={onConfirm}
            autoFocus
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

interface ShortcutsModalProps {
  onClose: () => void
}

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="keep-modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="keep-shortcuts-modal"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="键盘快捷键"
      >
        <div className="keep-shortcuts-header">
          <span>键盘快捷键</span>
          <button
            type="button"
            className="keep-icon-btn"
            onClick={onClose}
            title="关闭"
            aria-label="关闭"
          >
            <X size={18} />
          </button>
        </div>
        <div className="keep-shortcuts-scroll">
          <table className="keep-shortcuts-table" aria-label="键盘快捷键一览表">
            <tbody>
              {KEEP_SHORTCUT_GROUPS.map((group) => (
                <ShortcutGroupRows key={group.title} title={group.title} items={group.items} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function ShortcutGroupRows({
  title,
  items,
}: {
  title: string
  items: { keys: string; desc: string }[]
}) {
  return (
    <>
      <tr className="keep-shortcut-group-row">
        <th colSpan={2}>{title}</th>
      </tr>
      {items.map((item) => (
        <tr key={`${title}-${item.keys}`} className="keep-shortcut-item-row">
          <td className="keep-shortcut-desc">{item.desc}</td>
          <td className="keep-shortcut-keys">
            <kbd className="keep-shortcut-kbd">{item.keys}</kbd>
          </td>
        </tr>
      ))}
    </>
  )
}
