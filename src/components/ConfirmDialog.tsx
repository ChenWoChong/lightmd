import { useEffect } from 'react'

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

const SHORTCUTS = [
  { keys: 'C', desc: '创建新记事' },
  { keys: '/', desc: '搜索记事' },
  { keys: '⌘ K', desc: '聚焦搜索框' },
  { keys: 'J / K', desc: '在记事卡片间向下/向上选择' },
  { keys: 'E', desc: '归档已选中的记事' },
  { keys: 'Delete / #', desc: '将已选中的记事移至回收站' },
  { keys: 'Esc', desc: '关闭弹窗、收起创建栏或清除选择' },
  { keys: '?', desc: '打开键盘快捷键帮助' },
]

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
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
        <div className="keep-shortcuts-header">键盘快捷键</div>
        <div className="keep-shortcuts-list">
          {SHORTCUTS.map((item) => (
            <div key={item.keys} className="keep-shortcut-row">
              <span>{item.desc}</span>
              <kbd className="keep-shortcut-kbd">{item.keys}</kbd>
            </div>
          ))}
        </div>
        <div className="keep-edit-labels-footer">
          <button type="button" className="keep-close-btn" onClick={onClose}>
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
