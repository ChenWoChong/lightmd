import { convertFileSrc, isTauri } from '@tauri-apps/api/core'
import type { ChecklistItem, KeepColorId, KeepNote, KeepRoute, ThemeMode } from '../types/note'

export interface KeepColorSwatch {
  id: KeepColorId
  label: string
  lightBg: string
  lightBorder: string
  darkBg: string
  darkBorder: string
}

export const KEEP_COLORS: KeepColorSwatch[] = [
  { id: 'default', label: '默认', lightBg: '#ffffff', lightBorder: '#e0e0e0', darkBg: '#202124', darkBorder: '#5f6368' },
  { id: 'coral', label: '珊瑚红', lightBg: '#faafa8', lightBorder: '#faafa8', darkBg: '#77172e', darkBorder: '#77172e' },
  { id: 'peach', label: '桃色', lightBg: '#f39f76', lightBorder: '#f39f76', darkBg: '#692b17', darkBorder: '#692b17' },
  { id: 'sand', label: '沙色', lightBg: '#fff8b8', lightBorder: '#fff8b8', darkBg: '#7c4a03', darkBorder: '#7c4a03' },
  { id: 'mint', label: '薄荷绿', lightBg: '#e2f6d3', lightBorder: '#e2f6d3', darkBg: '#264d3b', darkBorder: '#264d3b' },
  { id: 'sage', label: '鼠尾草绿', lightBg: '#b4ddd3', lightBorder: '#b4ddd3', darkBg: '#0c625d', darkBorder: '#0c625d' },
  { id: 'fog', label: '雾色', lightBg: '#d4e4ed', lightBorder: '#d4e4ed', darkBg: '#256377', darkBorder: '#256377' },
  { id: 'storm', label: '暴风蓝', lightBg: '#aeccdc', lightBorder: '#aeccdc', darkBg: '#284255', darkBorder: '#284255' },
  { id: 'dusk', label: '暮光紫', lightBg: '#d3bfdb', lightBorder: '#d3bfdb', darkBg: '#472e5b', darkBorder: '#472e5b' },
  { id: 'blossom', label: '花朵粉', lightBg: '#f6e2dd', lightBorder: '#f6e2dd', darkBg: '#6c394f', darkBorder: '#6c394f' },
  { id: 'clay', label: '陶土棕', lightBg: '#e9e3d4', lightBorder: '#e9e3d4', darkBg: '#4b443a', darkBorder: '#4b443a' },
  { id: 'chalk', label: '粉笔灰', lightBg: '#efeff1', lightBorder: '#efeff1', darkBg: '#232427', darkBorder: '#232427' },
]

export function getNoteSurface(colorId: string, theme: ThemeMode): { background: string; borderColor: string } {
  const found = KEEP_COLORS.find((item) => item.id === colorId) ?? KEEP_COLORS[0]
  return theme === 'dark'
    ? { background: found.darkBg, borderColor: found.darkBorder }
    : { background: found.lightBg, borderColor: found.lightBorder }
}

export function getColorLabel(colorId: string): string {
  return KEEP_COLORS.find((item) => item.id === colorId)?.label ?? colorId
}

export function parseHashRoute(hash: string): KeepRoute {
  const clean = hash.replace(/^#\/?/, '').trim()
  if (!clean) return { kind: 'label', label: 'ARTS' }
  if (clean === 'home' || clean === 'notes') return { kind: 'home' }
  if (clean === 'reminders') return { kind: 'reminders' }
  if (clean === 'archive') return { kind: 'archive' }
  if (clean === 'trash') return { kind: 'trash' }
  if (clean === 'search') return { kind: 'search' }
  if (clean.startsWith('label/')) {
    const label = decodeURIComponent(clean.slice('label/'.length))
    return label ? { kind: 'label', label } : { kind: 'home' }
  }
  return { kind: 'home' }
}

export function toHashRoute(route: KeepRoute): string {
  switch (route.kind) {
    case 'home':
      return '#home'
    case 'reminders':
      return '#reminders'
    case 'archive':
      return '#archive'
    case 'trash':
      return '#trash'
    case 'search':
      return '#search'
    case 'label':
      return `#label/${encodeURIComponent(route.label)}`
  }
}

export function routeTitle(route: KeepRoute): string {
  switch (route.kind) {
    case 'home':
      return 'Keep'
    case 'reminders':
      return '提醒'
    case 'archive':
      return '归档'
    case 'trash':
      return '回收站'
    case 'search':
      return '搜索'
    case 'label':
      return route.label
  }
}

export function parseChecklist(markdown: string): ChecklistItem[] {
  if (!markdown) return []
  const lines = markdown.split('\n')
  const items: ChecklistItem[] = []
  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim()
    if (!trimmed) return
    const taskMatch = rawLine.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/)
    if (taskMatch) {
      items.push({
        id: `item-${index}`,
        checked: taskMatch[1].toLowerCase() === 'x',
        text: taskMatch[2],
      })
    } else {
      items.push({
        id: `item-${index}`,
        checked: false,
        text: trimmed.replace(/^[-*]\s+/, ''),
      })
    }
  })
  return items
}

export function serializeChecklist(items: ChecklistItem[]): string {
  return items
    .map((item) => `- [${item.checked ? 'x' : ' '}] ${item.text}`)
    .join('\n')
}

export function toggleChecklistMarkdown(markdown: string, targetIndex: number): string {
  const items = parseChecklist(markdown)
  if (!items[targetIndex]) return markdown
  items[targetIndex] = { ...items[targetIndex], checked: !items[targetIndex].checked }
  return serializeChecklist(items)
}

export function markdownToChecklist(markdown: string): string {
  const items = parseChecklist(markdown)
  return serializeChecklist(items)
}

export function checklistToMarkdown(markdown: string): string {
  return markdown
    .split('\n')
    .map((line) => line.replace(/^\s*[-*]\s+\[[ xX]\]\s*/, ''))
    .join('\n')
}

export interface LinkPreview {
  url: string
  host: string
  display: string
}

export function extractLinks(text: string): LinkPreview[] {
  const matches = text.match(/https?:\/\/[^\s)>"'\]`]+/g) ?? []
  const seen = new Set<string>()
  const result: LinkPreview[] = []
  for (const raw of matches) {
    const cleaned = raw.replace(/[.,;!?]+$/, '')
    if (seen.has(cleaned)) continue
    seen.add(cleaned)
    try {
      const parsed = new URL(cleaned)
      const tail = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : ''
      result.push({
        url: cleaned,
        host: parsed.hostname,
        display: `${parsed.hostname}${tail}`.slice(0, 48),
      })
    } catch {
      // Ignore malformed URLs
    }
    if (result.length >= 3) break
  }
  return result
}

export function noteContainsUrl(note: KeepNote): boolean {
  return /https?:\/\/[^\s)>"'\]`]+/.test(`${note.title}\n${note.content}`)
}

export function stripMarkdownSyntax(markdown: string): string {
  return markdown
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s*/gm, '')
    .replace(/<\/?u>/gi, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`{1,3}([^`]+)`{1,3}/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .trim()
}

export function estimateNoteHeight(note: KeepNote): number {
  let height = 74
  if (note.images.length > 0) height += 170
  if (note.title) height += Math.ceil(note.title.length / 18) * 24 + 8
  if (note.isChecklist) {
    const lines = note.content ? note.content.split('\n').length : 1
    height += Math.min(lines, 12) * 24 + 20
  } else {
    const len = note.content.length
    height += Math.min(340, Math.max(24, Math.ceil(len / 22) * 20))
  }
  if (note.labels.length > 0 || note.reminder) height += 34
  height += extractLinks(`${note.title}\n${note.content}`).length * 44
  return height
}

export function formatEditedTime(timestamp: number): string {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  if (sameDay) {
    return `上次修改时间：${date.toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })}`
  }

  return `上次修改时间：${date.toLocaleDateString('zh-CN', {
    month: 'numeric',
    day: 'numeric',
  })}`
}

export function resolveImageSrc(src: string): string {
  if (!src) return src
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) {
    return src
  }
  if (isTauri()) {
    return convertFileSrc(src)
  }
  return src
}
