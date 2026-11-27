import { invoke, isTauri } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import type { KeepNote, KeepWorkspace, SaveNotePayload } from '../types/note'

const BROWSER_STORAGE_KEY = 'lightmd:browser-keep-workspace-v1'

const SEED_BROWSER_WORKSPACE: KeepWorkspace = {
  vaultPath: '/local/LightMD',
  labels: ['ARTS', 'GoodArticle', 'Life', 'NOTES', 'TODO LIST', 'TOOLS', 'Women', 'Work', '英语'],
  notes: [
    {
      id: 'savideo-summary',
      path: '/local/LightMD/savideo-summary.md',
      fileName: 'savideo-summary.md',
      title: 'Savideo Summary',
      content:
        '- [ ] 面向对象，面向对象的思想写代码\n- [ ] 如何实现进程池：https://github.com/robfig/cron\n- [ ] 从别人的代码中学习\n- [ ] 查找少儿编程软件',
      color: 'sage',
      pinned: true,
      archived: false,
      trashed: false,
      isChecklist: true,
      labels: ['ARTS'],
      reminder: null,
      images: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 5,
      updatedAt: Date.now() - 1000 * 60 * 30,
    },
    {
      id: 'git-mybranch1-notes',
      path: '/local/LightMD/git-mybranch1-notes.md',
      fileName: 'git-mybranch1-notes.md',
      title: '',
      content:
        'https://www.zhihu.com/question/20019419\n\n我要把本地分支 mybranch1 与远程仓库 origin 里的分支 mybranch1 建立关联。\n\n（如果使用下列途径 1 的话，首先，你要切换到 mybranch1 分支上 `git checkout mybranch1`）\n\n两个途径：\n1. `git push -u origin mybranch1`\n2. `git branch --set-upstream-to=origin/mybranch1 mybranch1`\n\n这两种方式都可以达到目的。但是 1 方法更通用，因为你的远程库有可能并没有 mybranch1 分支，这种情况下你用 2 方法就不可行，连目标分支都不存在，怎么进行关联呢？',
      color: 'default',
      pinned: false,
      archived: false,
      trashed: false,
      isChecklist: false,
      labels: ['ARTS', 'NOTES'],
      reminder: null,
      images: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 12,
      updatedAt: Date.now() - 1000 * 60 * 60 * 2,
    },
    {
      id: 'golang-reading-list',
      path: '/local/LightMD/golang-reading-list.md',
      fileName: 'golang-reading-list.md',
      title: '',
      content:
        '- [ ] 整理本地知识库索引方案\n- [x] https://studygolang.com/articles/14666\n- [x] http://shouce.jb51.net/gopl-zh/index.html\n- [x] https://blog.gojekengineering.com/grab-a-slice-on-the-go-c606344186c1',
      color: 'default',
      pinned: false,
      archived: false,
      trashed: false,
      isChecklist: true,
      labels: ['ARTS', 'GoodArticle'],
      reminder: null,
      images: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 24,
      updatedAt: Date.now() - 1000 * 60 * 60 * 4,
    },
    {
      id: 'tcp-three-way-handshake',
      path: '/local/LightMD/tcp-three-way-handshake.md',
      fileName: 'tcp-three-way-handshake.md',
      title: '三次握手：请求->响应->确认 四次挥手：请求->响应->准备完毕->确认',
      content:
        'https://hit-alibaba.github.io/interview/basic/network/TCP.html\n\n所谓三次握手（Three-way Handshake），是指建立一个 TCP 连接时，需要客户端和服务器总共发送 3 个包。',
      color: 'blossom',
      pinned: false,
      archived: false,
      trashed: false,
      isChecklist: false,
      labels: ['ARTS', 'NOTES'],
      reminder: null,
      images: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 36,
      updatedAt: Date.now() - 1000 * 60 * 60 * 6,
    },
    {
      id: 'rpc-notes',
      path: '/local/LightMD/rpc-notes.md',
      fileName: 'rpc-notes.md',
      title: 'RPC 远程过程调用笔记',
      content:
        'RPC 是指远程过程调用，也就是说两台服务器 A、B，一个应用部署在 A 服务器上，想要调用 B 服务器上应用提供的函数/方法，由于不在一个内存空间，不能直接调用，需要通过网络来表达调用的语义和传达调用的数据。\n\n首先，要解决通讯的问题，主要是通过在客户端和服务器之间建立 TCP 连接，远程过程调用的所有交换的数据都在这个连接里传输。',
      color: 'fog',
      pinned: false,
      archived: false,
      trashed: false,
      isChecklist: false,
      labels: ['ARTS'],
      reminder: null,
      images: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 48,
      updatedAt: Date.now() - 1000 * 60 * 60 * 8,
    },
    {
      id: 'lightmd-keep-welcome',
      path: '/local/LightMD/lightmd-keep-welcome.md',
      fileName: 'lightmd-keep-welcome.md',
      title: '本地版 Google Keep 指南',
      content:
        '- [x] 1:1 复刻 Google Keep 界面与交互\n- [x] 每条记事保存为本地纯文本 .md 文件\n- [x] 支持 Milkdown 所见即所得 Markdown 编辑\n- [ ] 试试点击右上角视图切换、调色板与快捷键 ⌘K',
      color: 'sand',
      pinned: true,
      archived: false,
      trashed: false,
      isChecklist: true,
      labels: ['NOTES', 'TODO LIST'],
      reminder: '明天 09:00',
      images: [],
      createdAt: Date.now() - 1000 * 60 * 60 * 60,
      updatedAt: Date.now() - 1000 * 60 * 10,
    },
  ],
}

function readBrowserWorkspace(): KeepWorkspace {
  const raw = localStorage.getItem(BROWSER_STORAGE_KEY)
  if (raw) {
    try {
      return JSON.parse(raw) as KeepWorkspace
    } catch {
      // ignore invalid cache
    }
  }
  localStorage.setItem(BROWSER_STORAGE_KEY, JSON.stringify(SEED_BROWSER_WORKSPACE))
  return structuredClone(SEED_BROWSER_WORKSPACE)
}

function writeBrowserWorkspace(workspace: KeepWorkspace) {
  localStorage.setItem(BROWSER_STORAGE_KEY, JSON.stringify(workspace))
}

export function isDesktopRuntime(): boolean {
  return isTauri()
}

export async function getDefaultVault(): Promise<string> {
  if (!isTauri()) {
    return readBrowserWorkspace().vaultPath
  }
  return invoke<string>('get_default_vault')
}

export async function pickVaultFolder(): Promise<string | null> {
  if (!isTauri()) {
    return readBrowserWorkspace().vaultPath
  }
  const selected = await open({
    directory: true,
    multiple: false,
    title: '选择本地笔记库目录',
  })
  return typeof selected === 'string' ? selected : null
}

export async function loadKeepWorkspace(vaultPath: string): Promise<KeepWorkspace> {
  if (!isTauri()) {
    return readBrowserWorkspace()
  }
  return invoke<KeepWorkspace>('load_keep_workspace', { vaultPath })
}

export async function saveKeepNote(vaultPath: string, payload: SaveNotePayload): Promise<KeepNote> {
  if (!isTauri()) {
    const ws = readBrowserWorkspace()
    const now = Date.now()
    const id = payload.id ?? `note-${now}`
    const path = payload.path ?? `${ws.vaultPath}/${id}.md`
    const fileName = path.split('/').pop() ?? `${id}.md`
    const nextNote: KeepNote = {
      id,
      path,
      fileName,
      title: payload.title,
      content: payload.content,
      color: payload.color || 'default',
      pinned: payload.pinned,
      archived: payload.archived,
      trashed: payload.trashed,
      isChecklist: payload.isChecklist,
      labels: payload.labels,
      reminder: payload.reminder,
      images: payload.images,
      order: payload.order ?? null,
      createdAt: payload.createdAt ?? now,
      updatedAt: now,
    }
    const idx = ws.notes.findIndex((n) => n.path === path || n.id === id)
    if (idx >= 0) {
      ws.notes[idx] = nextNote
    } else {
      ws.notes.unshift(nextNote)
    }
    writeBrowserWorkspace(ws)
    return nextNote
  }
  return invoke<KeepNote>('save_keep_note', { vaultPath, payload })
}

export async function deleteKeepNoteForever(path: string): Promise<void> {
  if (!isTauri()) {
    const ws = readBrowserWorkspace()
    ws.notes = ws.notes.filter((n) => n.path !== path)
    writeBrowserWorkspace(ws)
    return
  }
  await invoke<void>('delete_keep_note_forever', { path })
}

export async function emptyTrash(vaultPath: string): Promise<void> {
  if (!isTauri()) {
    const ws = readBrowserWorkspace()
    ws.notes = ws.notes.filter((n) => !n.trashed)
    writeBrowserWorkspace(ws)
    return
  }
  await invoke<void>('empty_trash', { vaultPath })
}

export async function saveLabels(vaultPath: string, labels: string[]): Promise<string[]> {
  if (!isTauri()) {
    const ws = readBrowserWorkspace()
    ws.labels = Array.from(new Set(labels.map((l) => l.trim()).filter(Boolean)))
    writeBrowserWorkspace(ws)
    return ws.labels
  }
  return invoke<string[]>('save_labels', { vaultPath, labels })
}

export async function renameLabel(
  vaultPath: string,
  oldName: string,
  newName: string,
): Promise<KeepWorkspace> {
  if (!isTauri()) {
    const ws = readBrowserWorkspace()
    const clean = newName.trim()
    ws.labels = Array.from(new Set(ws.labels.map((l) => (l === oldName ? clean : l))))
    ws.notes = ws.notes.map((n) => ({
      ...n,
      labels: Array.from(new Set(n.labels.map((l) => (l === oldName ? clean : l)))),
    }))
    writeBrowserWorkspace(ws)
    return ws
  }
  return invoke<KeepWorkspace>('rename_label', { vaultPath, oldName, newName })
}

export async function deleteLabel(vaultPath: string, name: string): Promise<KeepWorkspace> {
  if (!isTauri()) {
    const ws = readBrowserWorkspace()
    ws.labels = ws.labels.filter((l) => l !== name)
    ws.notes = ws.notes.map((n) => ({
      ...n,
      labels: n.labels.filter((l) => l !== name),
    }))
    writeBrowserWorkspace(ws)
    return ws
  }
  return invoke<KeepWorkspace>('delete_label', { vaultPath, name })
}

export async function saveNoteImage(
  vaultPath: string,
  fileName: string,
  bytes: Uint8Array,
): Promise<string> {
  if (!isTauri()) {
    const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer])
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(new Error('读取图片失败'))
      reader.readAsDataURL(blob)
    })
  }
  return invoke<string>('save_note_image', {
    vaultPath,
    fileName,
    bytes: Array.from(bytes),
  })
}
