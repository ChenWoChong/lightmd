import { invoke, isTauri } from '@tauri-apps/api/core'
import { open } from '@tauri-apps/plugin-dialog'
import type { FileNode, NoteDocument } from '../types/note'

const BROWSER_DEMO_NOTE: NoteDocument = {
  name: 'Welcome.md',
  path: '/demo/Welcome.md',
  modifiedAt: Date.now(),
  content: `# Welcome to lightmd (Browser Preview)

当前运行在浏览器预览模式，使用内存示例数据。运行 \`npm run tauri:dev\` 即可启动完整的 **macOS 原生窗口 + Rust 本地文件系统** 模式。

## Milkdown 快捷体验

- 在空行输入 \`/\` 呼出块级命令菜单
- 选中文本呼出浮动格式工具栏
- 支持 GFM 表格、任务列表、代码块与引用

- [x] Tauri v2 + Rust 后端框架
- [x] Milkdown Crepe 所见即所得编辑器
- [ ] 本地全文检索与双向链接
`,
}

const memoryNotes = new Map<string, NoteDocument>([[BROWSER_DEMO_NOTE.path, BROWSER_DEMO_NOTE]])

export function isDesktopRuntime(): boolean {
  return isTauri()
}

export async function pickVaultFolder(): Promise<string | null> {
  if (!isTauri()) {
    return '/demo'
  }
  const selected = await open({
    directory: true,
    multiple: false,
    title: '选择本地笔记目录',
  })
  return typeof selected === 'string' ? selected : null
}

export async function getDefaultVault(): Promise<string> {
  if (!isTauri()) {
    return '/demo'
  }
  return invoke<string>('get_default_vault')
}

export async function readVaultTree(rootPath: string): Promise<FileNode[]> {
  if (!isTauri()) {
    return Array.from(memoryNotes.values()).map((note) => ({
      name: note.name,
      path: note.path,
      isDir: false,
      children: null,
    }))
  }
  return invoke<FileNode[]>('read_vault_tree', { rootPath })
}

export async function readNote(path: string): Promise<NoteDocument> {
  if (!isTauri()) {
    const found = memoryNotes.get(path)
    if (!found) throw new Error(`笔记不存在: ${path}`)
    return { ...found }
  }
  return invoke<NoteDocument>('read_note', { path })
}

export async function writeNote(path: string, content: string): Promise<NoteDocument> {
  if (!isTauri()) {
    const existing = memoryNotes.get(path)
    const updated: NoteDocument = {
      name: existing?.name ?? path.split('/').pop() ?? 'Untitled.md',
      path,
      content,
      modifiedAt: Date.now(),
    }
    memoryNotes.set(path, updated)
    return updated
  }
  return invoke<NoteDocument>('write_note', { path, content })
}

export async function createNote(dirPath: string, fileName: string): Promise<NoteDocument> {
  if (!isTauri()) {
    const normalized = fileName.endsWith('.md') ? fileName : `${fileName}.md`
    const path = `${dirPath}/${normalized}`
    const doc: NoteDocument = {
      name: normalized,
      path,
      content: `# ${normalized.replace(/\.md$/i, '')}\n\n`,
      modifiedAt: Date.now(),
    }
    memoryNotes.set(path, doc)
    return doc
  }
  return invoke<NoteDocument>('create_note', { dirPath, fileName })
}

export async function renameNote(oldPath: string, newName: string): Promise<NoteDocument> {
  if (!isTauri()) {
    const existing = memoryNotes.get(oldPath)
    if (!existing) throw new Error(`笔记不存在: ${oldPath}`)
    const normalized = newName.endsWith('.md') ? newName : `${newName}.md`
    const nextPath = `/demo/${normalized}`
    const updated: NoteDocument = {
      ...existing,
      name: normalized,
      path: nextPath,
      modifiedAt: Date.now(),
    }
    memoryNotes.delete(oldPath)
    memoryNotes.set(nextPath, updated)
    return updated
  }
  return invoke<NoteDocument>('rename_note', { oldPath, newName })
}

export async function deleteNote(path: string): Promise<void> {
  if (!isTauri()) {
    memoryNotes.delete(path)
    return
  }
  await invoke<void>('delete_note', { path })
}
