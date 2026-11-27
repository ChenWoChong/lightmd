import {
  Archive,
  ArchiveRestore,
  Baseline,
  Bell,
  Clock,
  Image as ImageIcon,
  MoreVertical,
  Palette,
  Pin,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import {
  checklistToMarkdown,
  formatEditedTime,
  getNoteSurface,
  markdownToChecklist,
  resolveImageSrc,
} from '../lib/keep'
import { focusToolbarFirstButton, hasPrimaryModifier } from '../lib/shortcuts'
import type { KeepNote, SaveNotePayload, ThemeMode } from '../types/note'
import { ChecklistEditor } from './ChecklistEditor'
import { KeepFormatBar } from './KeepFormatBar'
import { KeepMilkdown, type KeepEditorHandle } from './KeepMilkdown'
import {
  ColorPalettePopover,
  LabelPickerPopover,
  NoteMoreMenu,
  ReminderPopover,
} from './KeepPopovers'

interface KeepNoteModalProps {
  note: KeepNote
  theme: ThemeMode
  allLabels: string[]
  onClose: () => void
  onPatch: (note: KeepNote, patch: Partial<SaveNotePayload>) => Promise<unknown>
  onToggleArchive: (note: KeepNote) => Promise<void>
  onMoveToTrash: (note: KeepNote) => Promise<void>
  onRestore: (note: KeepNote) => Promise<void>
  onRequestDeleteForever: (note: KeepNote) => void
  onDuplicate: (note: KeepNote) => Promise<void>
  onCopyText: (note: KeepNote) => void
  onCreateLabel: (label: string) => Promise<void>
  onAttachImage: (file: File) => Promise<string | null>
}

export function KeepNoteModal({
  note,
  theme,
  allLabels,
  onClose,
  onPatch,
  onToggleArchive,
  onMoveToTrash,
  onRestore,
  onRequestDeleteForever,
  onDuplicate,
  onCopyText,
  onCreateLabel,
  onAttachImage,
}: KeepNoteModalProps) {
  const [title, setTitle] = useState(note.title)
  const [content, setContent] = useState(note.content)
  const [formatBarOpen, setFormatBarOpen] = useState(false)
  const [popover, setPopover] = useState<'color' | 'reminder' | 'more' | 'labels' | null>(null)
  const [editorResetKey, setEditorResetKey] = useState(0)

  const modalRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const editorRef = useRef<KeepEditorHandle>(null)
  const latestNoteRef = useRef(note)
  const latestTitleRef = useRef(title)
  const latestContentRef = useRef(content)
  const saveTimerRef = useRef<number | null>(null)

  useEffect(() => {
    latestNoteRef.current = note
  }, [note])

  useEffect(() => {
    latestTitleRef.current = title
  }, [title])

  useEffect(() => {
    latestContentRef.current = content
  }, [content])

  const flushDraft = async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
      saveTimerRef.current = null
    }
    const target = latestNoteRef.current
    if (target.trashed) return
    if (latestTitleRef.current !== target.title || latestContentRef.current !== target.content) {
      await onPatch(target, {
        title: latestTitleRef.current,
        content: latestContentRef.current,
      })
    }
  }

  const scheduleDraftSave = () => {
    if (note.trashed) return
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current)
    }
    saveTimerRef.current = window.setTimeout(() => {
      void flushDraft()
    }, 450)
  }

  const handleClose = async () => {
    await flushDraft()
    onClose()
  }

  const handleCloseRef = useRef(handleClose)
  useEffect(() => {
    handleCloseRef.current = handleClose
  })

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (popover) {
          setPopover(null)
        } else {
          void handleCloseRef.current()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current)
      }
    }
  }, [popover])

  const toggleChecklistMode = () => {
    if (note.trashed) return
    const nextContent = note.isChecklist
      ? checklistToMarkdown(content)
      : markdownToChecklist(content)
    setContent(nextContent)
    setEditorResetKey((k) => k + 1)
    void onPatch(note, {
      title,
      isChecklist: !note.isChecklist,
      content: nextContent,
    })
    setPopover(null)
  }

  const handleModalKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (hasPrimaryModifier(event.nativeEvent) && !event.altKey && !event.shiftKey && event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      void handleClose()
      return
    }

    if (
      !note.trashed &&
      hasPrimaryModifier(event.nativeEvent) &&
      event.shiftKey &&
      !event.altKey &&
      (event.code === 'Digit8' || event.code === 'Digit9')
    ) {
      event.preventDefault()
      event.stopPropagation()
      toggleChecklistMode()
      return
    }

    if (
      !note.trashed &&
      ((event.altKey && event.code === 'F10') ||
        (hasPrimaryModifier(event.nativeEvent) && event.altKey && event.code === 'KeyT'))
    ) {
      event.preventDefault()
      event.stopPropagation()
      focusToolbarFirstButton(modalRef.current)
    }
  }

  const handleImagePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const saved = await onAttachImage(file)
    if (saved) {
      await onPatch(note, { images: [...note.images, saved] })
    }
  }

  const surface = getNoteSurface(note.color, theme)

  return (
    <div
      className="keep-modal-backdrop"
      onClick={() => void handleClose()}
      role="presentation"
    >
      <div
        ref={modalRef}
        className="keep-modal"
        style={{ backgroundColor: surface.background, borderColor: surface.borderColor }}
        onClick={(event) => {
          event.stopPropagation()
          if (popover) setPopover(null)
        }}
        onKeyDownCapture={handleModalKeyDownCapture}
        role="dialog"
        aria-modal="true"
        aria-label={title || '编辑记事'}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => void handleImagePick(event)}
        />

        <div className="keep-modal-scroll">
          {note.images.length > 0 ? (
            <div className="keep-note-images">
              {note.images.map((src, idx) => (
                <div key={`${src}-${idx}`} className="keep-note-image-wrap">
                  <img src={resolveImageSrc(src)} alt="" className="keep-note-image" />
                  {!note.trashed ? (
                    <button
                      type="button"
                      className="keep-image-remove"
                      onClick={() =>
                        void onPatch(note, {
                          images: note.images.filter((_, i) => i !== idx),
                        })
                      }
                      title="移除图片"
                    >
                      <X size={13} />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          <div className="keep-modal-title-row">
            <input
              type="text"
              className="keep-note-title-input keep-note-title-input--modal"
              placeholder={note.trashed ? '' : '标题'}
              value={title}
              readOnly={note.trashed}
              onChange={(event) => {
                setTitle(event.target.value)
                scheduleDraftSave()
              }}
            />
            {!note.trashed ? (
              <button
                type="button"
                className={`keep-icon-btn ${note.pinned ? 'is-pinned' : ''}`}
                onClick={() => void onPatch(note, { pinned: !note.pinned, archived: false })}
                title={note.pinned ? '取消置顶' : '置顶记事'}
              >
                <Pin size={19} />
              </button>
            ) : null}
          </div>

          <div className="keep-modal-body">
            {note.isChecklist ? (
              <ChecklistEditor
                value={content}
                readOnly={note.trashed}
                onChange={(next) => {
                  setContent(next)
                  scheduleDraftSave()
                }}
              />
            ) : (
              <KeepMilkdown
                ref={editorRef}
                key={`${note.id}-${editorResetKey}`}
                initialValue={content}
                autoFocus={!note.trashed}
                readOnly={note.trashed}
                onChange={(next) => {
                  setContent(next)
                  scheduleDraftSave()
                }}
              />
            )}
          </div>

          {note.labels.length > 0 || note.reminder ? (
            <div className="keep-chip-row">
              {note.reminder ? (
                <span className="keep-chip keep-chip--reminder">
                  <Clock size={12} />
                  <span>{note.reminder}</span>
                  {!note.trashed ? (
                    <button
                      type="button"
                      className="keep-chip-remove"
                      onClick={() => void onPatch(note, { reminder: null })}
                      aria-label="移除提醒"
                    >
                      <X size={11} />
                    </button>
                  ) : null}
                </span>
              ) : null}
              {note.labels.map((label) => (
                <span key={label} className="keep-chip">
                  <span>{label}</span>
                  {!note.trashed ? (
                    <button
                      type="button"
                      className="keep-chip-remove"
                      onClick={() =>
                        void onPatch(note, {
                          labels: note.labels.filter((l) => l !== label),
                        })
                      }
                      aria-label={`移除标签 ${label}`}
                    >
                      <X size={11} />
                    </button>
                  ) : null}
                </span>
              ))}
            </div>
          ) : null}

          <div className="keep-modal-meta">
            <span title={note.path}>
              {note.trashed ? '无法在回收站中修改记事' : note.fileName}
            </span>
            <span>{formatEditedTime(note.updatedAt)}</span>
          </div>
        </div>

        {!note.trashed && !note.isChecklist && formatBarOpen ? (
          <KeepFormatBar onAction={(action) => editorRef.current?.exec(action)} />
        ) : null}

        <div className="keep-note-toolbar keep-note-toolbar--modal">
          {note.trashed ? (
            <div className="keep-note-toolbar-actions">
              <button
                type="button"
                className="keep-icon-btn"
                title="彻底删除"
                onClick={() => onRequestDeleteForever(note)}
              >
                <Trash2 size={16} />
              </button>
              <button
                type="button"
                className="keep-icon-btn"
                title="还原"
                onClick={() => {
                  void onRestore(note)
                  onClose()
                }}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          ) : (
            <div className="keep-note-toolbar-actions" onClick={(e) => e.stopPropagation()}>
              {!note.isChecklist ? (
                <button
                  type="button"
                  className={`keep-icon-btn ${formatBarOpen ? 'is-active' : ''}`}
                  title="格式设置选项"
                  onClick={() => setFormatBarOpen((prev) => !prev)}
                >
                  <Baseline size={16} />
                </button>
              ) : null}

              <div className="keep-popover-anchor">
                <button
                  type="button"
                  className="keep-icon-btn"
                  title="背景选项"
                  onClick={() => setPopover((p) => (p === 'color' ? null : 'color'))}
                >
                  <Palette size={16} />
                </button>
                {popover === 'color' ? (
                  <ColorPalettePopover
                    currentColor={note.color}
                    theme={theme}
                    onSelect={(nextColor) => {
                      void onPatch(note, { color: nextColor })
                      setPopover(null)
                    }}
                  />
                ) : null}
              </div>

              <div className="keep-popover-anchor">
                <button
                  type="button"
                  className="keep-icon-btn"
                  title="提醒我"
                  onClick={() => setPopover((p) => (p === 'reminder' ? null : 'reminder'))}
                >
                  <Bell size={16} />
                </button>
                {popover === 'reminder' ? (
                  <ReminderPopover
                    reminder={note.reminder}
                    onChange={(next) => void onPatch(note, { reminder: next })}
                    onClose={() => setPopover(null)}
                  />
                ) : null}
              </div>

              <button
                type="button"
                className="keep-icon-btn"
                title="添加图片"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon size={16} />
              </button>

              <button
                type="button"
                className="keep-icon-btn"
                title={note.archived ? '取消归档' : '归档'}
                onClick={() => {
                  void onToggleArchive(note)
                  onClose()
                }}
              >
                {note.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
              </button>

              <div className="keep-popover-anchor">
                <button
                  type="button"
                  className="keep-icon-btn"
                  title="更多"
                  onClick={() => setPopover((p) => (p === 'more' ? null : 'more'))}
                >
                  <MoreVertical size={16} />
                </button>
                {popover === 'more' ? (
                  <NoteMoreMenu
                    isChecklist={note.isChecklist}
                    onDelete={() => {
                      void onMoveToTrash(note)
                      onClose()
                    }}
                    onOpenLabels={() => setPopover('labels')}
                    onDuplicate={() => {
                      void onDuplicate(note)
                      setPopover(null)
                    }}
                    onCopyText={() => {
                      onCopyText(note)
                      setPopover(null)
                    }}
                    onToggleChecklist={toggleChecklistMode}
                  />
                ) : null}
                {popover === 'labels' ? (
                  <LabelPickerPopover
                    allLabels={allLabels}
                    selectedLabels={note.labels}
                    onBack={() => setPopover('more')}
                    onToggleLabel={(label) => {
                      const nextLabels = note.labels.includes(label)
                        ? note.labels.filter((l) => l !== label)
                        : [...note.labels, label]
                      void onPatch(note, { labels: nextLabels })
                    }}
                    onCreateAndAddLabel={async (label) => {
                      await onCreateLabel(label)
                      void onPatch(note, {
                        labels: note.labels.includes(label) ? note.labels : [...note.labels, label],
                      })
                    }}
                  />
                ) : null}
              </div>

              {!note.isChecklist ? (
                <>
                  <button
                    type="button"
                    className="keep-icon-btn"
                    title="撤销"
                    onClick={() => editorRef.current?.undo()}
                  >
                    <Undo2 size={16} />
                  </button>
                  <button
                    type="button"
                    className="keep-icon-btn"
                    title="重做"
                    onClick={() => editorRef.current?.redo()}
                  >
                    <Redo2 size={16} />
                  </button>
                </>
              ) : null}
            </div>
          )}

          <button
            type="button"
            className="keep-close-btn"
            onClick={() => void handleClose()}
            title="完成修改 (⌘Enter)"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  )
}
