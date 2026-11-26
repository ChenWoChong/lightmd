import {
  Archive,
  ArchiveRestore,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Image as ImageIcon,
  MoreVertical,
  Palette,
  Pin,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import {
  checklistToMarkdown,
  extractLinks,
  getNoteSurface,
  markdownToChecklist,
  parseChecklist,
  resolveImageSrc,
  stripMarkdownSyntax,
} from '../lib/keep'
import type { KeepNote, SaveNotePayload, ThemeMode } from '../types/note'
import {
  ColorPalettePopover,
  LabelPickerPopover,
  NoteMoreMenu,
  ReminderPopover,
} from './KeepPopovers'

interface KeepCardProps {
  note: KeepNote
  theme: ThemeMode
  selected: boolean
  allLabels: string[]
  onSelectToggle: (id: string) => void
  onOpen: (id: string) => void
  onPatch: (note: KeepNote, patch: Partial<SaveNotePayload>) => Promise<unknown>
  onToggleTask: (note: KeepNote, index: number) => Promise<void>
  onToggleArchive: (note: KeepNote) => Promise<void>
  onMoveToTrash: (note: KeepNote) => Promise<void>
  onRestore: (note: KeepNote) => Promise<void>
  onDeleteForever: (note: KeepNote) => Promise<void>
  onDuplicate: (note: KeepNote) => Promise<void>
  onCreateLabel: (label: string) => Promise<void>
  onAttachImage: (file: File) => Promise<string | null>
}

function renderInlineTextWithLinks(text: string) {
  const parts = text.split(/(https?:\/\/[^\s)>"'\]`]+)/g)
  return parts.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noreferrer"
          className="keep-inline-link"
          onClick={(event) => event.stopPropagation()}
        >
          {part}
        </a>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

export function KeepCard({
  note,
  theme,
  selected,
  allLabels,
  onSelectToggle,
  onOpen,
  onPatch,
  onToggleTask,
  onToggleArchive,
  onMoveToTrash,
  onRestore,
  onDeleteForever,
  onDuplicate,
  onCreateLabel,
  onAttachImage,
}: KeepCardProps) {
  const [popover, setPopover] = useState<'color' | 'reminder' | 'more' | 'labels' | null>(null)
  const [completedExpanded, setCompletedExpanded] = useState(true)

  const cardRef = useRef<HTMLElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!popover) return
    const onOutside = (event: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
        setPopover(null)
      }
    }
    document.addEventListener('mousedown', onOutside)
    return () => document.removeEventListener('mousedown', onOutside)
  }, [popover])

  const surface = getNoteSurface(note.color, theme)
  const checklistItems = useMemo(
    () => (note.isChecklist ? parseChecklist(note.content) : []),
    [note.content, note.isChecklist],
  )
  const unchecked = useMemo(
    () =>
      checklistItems
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => !item.checked),
    [checklistItems],
  )
  const checked = useMemo(
    () =>
      checklistItems
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => item.checked),
    [checklistItems],
  )

  const plainBody = useMemo(() => stripMarkdownSyntax(note.content), [note.content])
  const links = useMemo(() => extractLinks(`${note.title}\n${note.content}`), [note.content, note.title])

  const handleImagePick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const saved = await onAttachImage(file)
    if (saved) {
      await onPatch(note, { images: [...note.images, saved] })
    }
  }

  return (
    <article
      ref={cardRef}
      className={`keep-card ${selected ? 'is-selected' : ''} ${popover ? 'has-popover' : ''}`}
      style={{ backgroundColor: surface.background, borderColor: surface.borderColor }}
      onClick={() => onOpen(note.id)}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => void handleImagePick(event)}
      />

      {/* Top-left selection checkmark */}
      <button
        type="button"
        className={`keep-card-select ${selected ? 'is-selected' : ''}`}
        title={selected ? '取消选择' : '选择记事'}
        aria-label="选择记事"
        onClick={(event) => {
          event.stopPropagation()
          onSelectToggle(note.id)
        }}
      >
        <Check size={13} strokeWidth={3} />
      </button>

      {/* Top-right pin button */}
      {!note.trashed ? (
        <button
          type="button"
          className={`keep-card-pin keep-icon-btn ${note.pinned ? 'is-pinned' : ''}`}
          title={note.pinned ? '取消置顶' : '置顶记事'}
          aria-label={note.pinned ? '取消置顶' : '置顶记事'}
          onClick={(event) => {
            event.stopPropagation()
            void onPatch(note, { pinned: !note.pinned, archived: false })
          }}
        >
          <Pin size={16} />
        </button>
      ) : null}

      {/* Attached images */}
      {note.images.length > 0 ? (
        <div className="keep-card-images">
          {note.images.map((src, idx) => (
            <img key={`${src}-${idx}`} src={resolveImageSrc(src)} alt="" className="keep-card-image" />
          ))}
        </div>
      ) : null}

      <div className="keep-card-inner">
        {note.title ? <h3 className="keep-card-title">{note.title}</h3> : null}

        {note.isChecklist ? (
          <div className="keep-card-checklist">
            {unchecked.slice(0, 10).map(({ item, idx }) => (
              <div
                key={item.id}
                className="keep-card-check-item"
                onClick={(event) => event.stopPropagation()}
              >
                <input
                  type="checkbox"
                  className="keep-checkbox"
                  checked={false}
                  onChange={() => void onToggleTask(note, idx)}
                />
                <span className="keep-card-check-text">{renderInlineTextWithLinks(item.text)}</span>
              </div>
            ))}
            {unchecked.length > 10 ? (
              <div className="keep-card-more-hint">还有 {unchecked.length - 10} 项…</div>
            ) : null}

            {checked.length > 0 ? (
              <div className="keep-card-completed" onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  className="keep-card-completed-toggle"
                  onClick={() => setCompletedExpanded((prev) => !prev)}
                >
                  {completedExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span>{checked.length} 个已完成的清单项</span>
                </button>
                {completedExpanded
                  ? checked.slice(0, 6).map(({ item, idx }) => (
                      <div key={item.id} className="keep-card-check-item is-checked">
                        <input
                          type="checkbox"
                          className="keep-checkbox"
                          checked
                          onChange={() => void onToggleTask(note, idx)}
                        />
                        <span className="keep-card-check-text">
                          {renderInlineTextWithLinks(item.text)}
                        </span>
                      </div>
                    ))
                  : null}
              </div>
            ) : null}
          </div>
        ) : plainBody ? (
          <div className="keep-card-body">{renderInlineTextWithLinks(plainBody)}</div>
        ) : null}

        {note.reminder || note.labels.length > 0 || note.archived ? (
          <div className="keep-chip-row keep-chip-row--card">
            {note.reminder ? (
              <span
                className="keep-chip keep-chip--reminder"
                onClick={(event) => event.stopPropagation()}
              >
                <Clock size={11} />
                <span>{note.reminder}</span>
                <button
                  type="button"
                  className="keep-chip-remove"
                  onClick={() => void onPatch(note, { reminder: null })}
                  aria-label="移除提醒"
                >
                  <X size={10} />
                </button>
              </span>
            ) : null}

            {note.labels.map((label) => (
              <span
                key={label}
                className="keep-chip"
                onClick={(event) => event.stopPropagation()}
              >
                <span>{label}</span>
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
                  <X size={10} />
                </button>
              </span>
            ))}
          </div>
        ) : null}
      </div>

      {/* Link preview strips like Google Keep */}
      {links.length > 0 ? (
        <div className="keep-card-links" onClick={(event) => event.stopPropagation()}>
          {links.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="keep-link-preview"
              title={link.url}
            >
              <div className="keep-link-preview-text">
                <div className="keep-link-preview-host">{link.host}</div>
                <div className="keep-link-preview-url">{link.display}</div>
              </div>
              <ExternalLink size={13} className="keep-link-preview-icon" />
            </a>
          ))}
        </div>
      ) : null}

      {/* Hover action bar */}
      <div className="keep-card-toolbar" onClick={(event) => event.stopPropagation()}>
        {note.trashed ? (
          <div className="keep-card-toolbar-actions">
            <button
              type="button"
              className="keep-icon-btn"
              title="彻底删除"
              onClick={() => void onDeleteForever(note)}
            >
              <Trash2 size={15} />
            </button>
            <button
              type="button"
              className="keep-icon-btn"
              title="还原"
              onClick={() => void onRestore(note)}
            >
              <RotateCcw size={15} />
            </button>
          </div>
        ) : (
          <div className="keep-card-toolbar-actions">
            <div className="keep-popover-anchor">
              <button
                type="button"
                className="keep-icon-btn"
                title="提醒我"
                onClick={() => setPopover((p) => (p === 'reminder' ? null : 'reminder'))}
              >
                <Bell size={15} />
              </button>
              {popover === 'reminder' ? (
                <ReminderPopover
                  reminder={note.reminder}
                  onChange={(next) => void onPatch(note, { reminder: next })}
                  onClose={() => setPopover(null)}
                />
              ) : null}
            </div>

            <div className="keep-popover-anchor">
              <button
                type="button"
                className="keep-icon-btn"
                title="背景选项"
                onClick={() => setPopover((p) => (p === 'color' ? null : 'color'))}
              >
                <Palette size={15} />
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

            <button
              type="button"
              className="keep-icon-btn"
              title="添加图片"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon size={15} />
            </button>

            <button
              type="button"
              className="keep-icon-btn"
              title={note.archived ? '取消归档' : '归档'}
              onClick={() => void onToggleArchive(note)}
            >
              {note.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
            </button>

            <div className="keep-popover-anchor">
              <button
                type="button"
                className="keep-icon-btn"
                title="更多"
                onClick={() => setPopover((p) => (p === 'more' ? null : 'more'))}
              >
                <MoreVertical size={15} />
              </button>
              {popover === 'more' ? (
                <NoteMoreMenu
                  isChecklist={note.isChecklist}
                  onDelete={() => {
                    void onMoveToTrash(note)
                    setPopover(null)
                  }}
                  onOpenLabels={() => setPopover('labels')}
                  onDuplicate={() => {
                    void onDuplicate(note)
                    setPopover(null)
                  }}
                  onToggleChecklist={() => {
                    void onPatch(note, {
                      isChecklist: !note.isChecklist,
                      content: note.isChecklist
                        ? checklistToMarkdown(note.content)
                        : markdownToChecklist(note.content),
                    })
                    setPopover(null)
                  }}
                />
              ) : null}
              {popover === 'labels' ? (
                <LabelPickerPopover
                  allLabels={allLabels}
                  selectedLabels={note.labels}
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
          </div>
        )}
      </div>
    </article>
  )
}
