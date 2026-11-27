import {
  Archive,
  Baseline,
  Bell,
  Brush,
  CheckSquare,
  Clock,
  Image as ImageIcon,
  MoreVertical,
  Palette,
  Pin,
  Redo2,
  Undo2,
  X,
} from 'lucide-react'
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import {
  checklistToMarkdown,
  getNoteSurface,
  markdownToChecklist,
  resolveImageSrc,
} from '../lib/keep'
import { focusToolbarFirstButton, hasPrimaryModifier } from '../lib/shortcuts'
import type { KeepRoute, SaveNotePayload, ThemeMode } from '../types/note'
import { ChecklistEditor } from './ChecklistEditor'
import { KeepFormatBar } from './KeepFormatBar'
import { KeepMilkdown, type KeepEditorHandle } from './KeepMilkdown'
import {
  ColorPalettePopover,
  LabelPickerPopover,
  NoteMoreMenu,
  ReminderPopover,
} from './KeepPopovers'

export interface KeepComposerHandle {
  openNote: () => void
  openChecklist: () => void
  isExpanded: () => boolean
}

interface KeepComposerProps {
  route: KeepRoute
  theme: ThemeMode
  allLabels: string[]
  onSaveNewNote: (payload: SaveNotePayload) => Promise<unknown>
  onCreateLabel: (label: string) => Promise<void>
  onAttachImage: (file: File) => Promise<string | null>
}

export const KeepComposer = forwardRef<KeepComposerHandle, KeepComposerProps>(
  function KeepComposer(
    {
      route,
      theme,
      allLabels,
      onSaveNewNote,
      onCreateLabel,
      onAttachImage,
    },
    ref,
  ) {
    const [expanded, setExpanded] = useState(false)
    const [editorInstanceKey, setEditorInstanceKey] = useState(0)
    const [title, setTitle] = useState('')
    const [content, setContent] = useState('')
    const [color, setColor] = useState('default')
    const [pinned, setPinned] = useState(false)
    const [isChecklist, setIsChecklist] = useState(false)
    const [formatBarOpen, setFormatBarOpen] = useState(false)
    const [labels, setLabels] = useState<string[]>([])
    const [reminder, setReminder] = useState<string | null>(null)
    const [images, setImages] = useState<string[]>([])
    const [openPopover, setOpenPopover] = useState<'color' | 'reminder' | 'more' | 'labels' | null>(null)

    const containerRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const editorRef = useRef<KeepEditorHandle>(null)

    const resetDraft = () => {
      setTitle('')
      setContent('')
      setColor('default')
      setPinned(false)
      setIsChecklist(false)
      setFormatBarOpen(false)
      setLabels([])
      setReminder(null)
      setImages([])
      setOpenPopover(null)
      setEditorInstanceKey((k) => k + 1)
    }

    const openComposer = (opts?: { checklist?: boolean; showFormat?: boolean }) => {
      const defaultLabels = route.kind === 'label' ? [route.label] : []
      setLabels(defaultLabels)
      setIsChecklist(Boolean(opts?.checklist))
      setFormatBarOpen(Boolean(opts?.showFormat))
      setReminder(route.kind === 'reminders' ? '今天 20:00' : null)
      setExpanded(true)
      setEditorInstanceKey((k) => k + 1)
    }

    useImperativeHandle(ref, () => ({
      openNote() {
        openComposer()
      },
      openChecklist() {
        openComposer({ checklist: true })
      },
      isExpanded() {
        return expanded
      },
    }))

    const commitAndClose = async (forceArchived = false) => {
      const hasContent =
        title.trim().length > 0 ||
        content.trim().length > 0 ||
        images.length > 0

      if (hasContent) {
        await onSaveNewNote({
          title: title.trim(),
          content,
          color,
          pinned: forceArchived ? false : pinned,
          archived: forceArchived,
          trashed: false,
          isChecklist,
          labels,
          reminder,
          images,
        })
      }
      setExpanded(false)
      resetDraft()
    }

    const commitRef = useRef(commitAndClose)
    useEffect(() => {
      commitRef.current = commitAndClose
    })

    useEffect(() => {
      if (!expanded) return
      const handleOutside = (event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          void commitRef.current(false)
        }
      }
      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          if (openPopover) {
            setOpenPopover(null)
          } else {
            void commitRef.current(false)
          }
        }
      }
      document.addEventListener('mousedown', handleOutside)
      window.addEventListener('keydown', handleKeyDown)
      return () => {
        document.removeEventListener('mousedown', handleOutside)
        window.removeEventListener('keydown', handleKeyDown)
      }
    }, [expanded, openPopover])

    const toggleChecklistMode = () => {
      setContent((curr) =>
        isChecklist ? checklistToMarkdown(curr) : markdownToChecklist(curr),
      )
      setIsChecklist((prev) => !prev)
      setEditorInstanceKey((k) => k + 1)
      setOpenPopover(null)
    }

    const handleExpandedKeyDownCapture = (event: ReactKeyboardEvent<HTMLDivElement>) => {
      if (hasPrimaryModifier(event.nativeEvent) && !event.altKey && !event.shiftKey && event.key === 'Enter') {
        event.preventDefault()
        event.stopPropagation()
        void commitAndClose(false)
        return
      }

      if (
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
        (event.altKey && event.code === 'F10') ||
        (hasPrimaryModifier(event.nativeEvent) && event.altKey && event.code === 'KeyT')
      ) {
        event.preventDefault()
        event.stopPropagation()
        focusToolbarFirstButton(containerRef.current)
      }
    }

    const handleImagePick = async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file) return
      const saved = await onAttachImage(file)
      if (saved) {
        if (!expanded) {
          openComposer()
        }
        setImages((prev) => [...prev, saved])
      }
    }

    const surface = getNoteSurface(color, theme)

    return (
      <div className="keep-composer-wrap" ref={containerRef}>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => void handleImagePick(event)}
        />

        {!expanded ? (
          <div
            className="keep-composer-collapsed"
            onClick={() => openComposer()}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') openComposer()
            }}
          >
            <span className="keep-composer-placeholder">添加记事...</span>
            <div className="keep-composer-quick-actions" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="keep-icon-btn keep-icon-btn--lg"
                title="新建清单 (L)"
                onClick={() => openComposer({ checklist: true })}
              >
                <CheckSquare size={19} />
              </button>
              <button
                type="button"
                className="keep-icon-btn keep-icon-btn--lg"
                title="新建带格式记事"
                onClick={() => openComposer({ checklist: false, showFormat: true })}
              >
                <Brush size={19} />
              </button>
              <button
                type="button"
                className="keep-icon-btn keep-icon-btn--lg"
                title="新建含图片的记事"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon size={19} />
              </button>
            </div>
          </div>
        ) : (
          <div
            className="keep-composer-expanded"
            style={{ backgroundColor: surface.background, borderColor: surface.borderColor }}
            onKeyDownCapture={handleExpandedKeyDownCapture}
          >
            {images.length > 0 ? (
              <div className="keep-note-images">
                {images.map((src, idx) => (
                  <div key={`${src}-${idx}`} className="keep-note-image-wrap">
                    <img src={resolveImageSrc(src)} alt="" className="keep-note-image" />
                    <button
                      type="button"
                      className="keep-image-remove"
                      onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                      title="移除图片"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="keep-composer-title-row">
              <input
                type="text"
                className="keep-note-title-input"
                placeholder="标题"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !hasPrimaryModifier(event.nativeEvent)) {
                    event.preventDefault()
                    editorRef.current?.focus()
                  }
                }}
              />
              <button
                type="button"
                className={`keep-icon-btn ${pinned ? 'is-pinned' : ''}`}
                onClick={() => setPinned((prev) => !prev)}
                title={pinned ? '取消置顶' : '置顶记事'}
              >
                <Pin size={18} />
              </button>
            </div>

            <div className="keep-composer-body">
              {isChecklist ? (
                <ChecklistEditor value={content} autoFocusNew onChange={setContent} />
              ) : (
                <KeepMilkdown
                  ref={editorRef}
                  key={`composer-${editorInstanceKey}`}
                  initialValue={content}
                  autoFocus
                  onChange={setContent}
                />
              )}
            </div>

            {labels.length > 0 || reminder ? (
              <div className="keep-chip-row">
                {reminder ? (
                  <span className="keep-chip keep-chip--reminder">
                    <Clock size={12} />
                    <span>{reminder}</span>
                    <button
                      type="button"
                      className="keep-chip-remove"
                      onClick={() => setReminder(null)}
                      aria-label="移除提醒"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ) : null}
                {labels.map((label) => (
                  <span key={label} className="keep-chip">
                    <span>{label}</span>
                    <button
                      type="button"
                      className="keep-chip-remove"
                      onClick={() => setLabels((prev) => prev.filter((l) => l !== label))}
                      aria-label={`移除标签 ${label}`}
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            ) : null}

            {!isChecklist && formatBarOpen ? (
              <KeepFormatBar onAction={(action) => editorRef.current?.exec(action)} />
            ) : null}

            <div className="keep-note-toolbar">
              <div className="keep-note-toolbar-actions">
                {!isChecklist ? (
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
                    onClick={() => setOpenPopover((p) => (p === 'color' ? null : 'color'))}
                  >
                    <Palette size={16} />
                  </button>
                  {openPopover === 'color' ? (
                    <ColorPalettePopover
                      currentColor={color}
                      theme={theme}
                      onSelect={(next) => {
                        setColor(next)
                        setOpenPopover(null)
                      }}
                    />
                  ) : null}
                </div>

                <div className="keep-popover-anchor">
                  <button
                    type="button"
                    className="keep-icon-btn"
                    title="提醒我"
                    onClick={() => setOpenPopover((p) => (p === 'reminder' ? null : 'reminder'))}
                  >
                    <Bell size={16} />
                  </button>
                  {openPopover === 'reminder' ? (
                    <ReminderPopover
                      reminder={reminder}
                      onChange={setReminder}
                      onClose={() => setOpenPopover(null)}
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
                  title="归档"
                  onClick={() => void commitAndClose(true)}
                >
                  <Archive size={16} />
                </button>

                <div className="keep-popover-anchor">
                  <button
                    type="button"
                    className="keep-icon-btn"
                    title="更多"
                    onClick={() => setOpenPopover((p) => (p === 'more' ? null : 'more'))}
                  >
                    <MoreVertical size={16} />
                  </button>
                  {openPopover === 'more' ? (
                    <NoteMoreMenu
                      isChecklist={isChecklist}
                      canDuplicate={false}
                      canDelete={false}
                      onOpenLabels={() => setOpenPopover('labels')}
                      onToggleChecklist={toggleChecklistMode}
                    />
                  ) : null}
                  {openPopover === 'labels' ? (
                    <LabelPickerPopover
                      allLabels={allLabels}
                      selectedLabels={labels}
                      onBack={() => setOpenPopover('more')}
                      onToggleLabel={(label) =>
                        setLabels((prev) =>
                          prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label],
                        )
                      }
                      onCreateAndAddLabel={async (label) => {
                        await onCreateLabel(label)
                        setLabels((prev) => (prev.includes(label) ? prev : [...prev, label]))
                      }}
                    />
                  ) : null}
                </div>

                {!isChecklist ? (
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

              <button
                type="button"
                className="keep-close-btn"
                onClick={() => void commitAndClose(false)}
                title="完成修改 (⌘Enter)"
              >
                关闭
              </button>
            </div>
          </div>
        )}
      </div>
    )
  },
)
