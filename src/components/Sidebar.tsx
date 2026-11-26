import { FolderOpen, Plus, RefreshCw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { FileNode } from '../types/note'
import { FileTree } from './FileTree'

interface SidebarProps {
  vaultPath: string | null
  tree: FileNode[]
  activePath: string | null
  loading: boolean
  onSelectNote: (path: string) => void
  onCreateNote: () => void
  onDeleteNote: (path: string) => void
  onOpenVault: () => void
  onRefresh: () => void
}

function filterTree(nodes: FileNode[], query: string): FileNode[] {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return nodes

  const result: FileNode[] = []
  for (const node of nodes) {
    if (node.isDir) {
      const matchedChildren = filterTree(node.children ?? [], keyword)
      if (matchedChildren.length > 0 || node.name.toLowerCase().includes(keyword)) {
        result.push({ ...node, children: matchedChildren })
      }
    } else if (node.name.toLowerCase().includes(keyword)) {
      result.push(node)
    }
  }
  return result
}

function folderLabel(path: string | null) {
  if (!path) return '未打开目录'
  return path.split(/[\\/]/).filter(Boolean).at(-1) ?? path
}

export function Sidebar({
  vaultPath,
  tree,
  activePath,
  loading,
  onSelectNote,
  onCreateNote,
  onDeleteNote,
  onOpenVault,
  onRefresh,
}: SidebarProps) {
  const [query, setQuery] = useState('')
  const filteredTree = useMemo(() => filterTree(tree, query), [tree, query])

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <button
          type="button"
          className="vault-button"
          onClick={onOpenVault}
          title={vaultPath ?? '选择本地笔记目录'}
        >
          <FolderOpen size={14} />
          <span className="vault-name">{folderLabel(vaultPath)}</span>
        </button>

        <div className="sidebar-actions">
          <button
            type="button"
            className="icon-button"
            onClick={onRefresh}
            title="刷新目录"
            aria-label="刷新目录"
          >
            <RefreshCw size={14} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onCreateNote}
            title="新建笔记 (⌘N)"
            aria-label="新建笔记"
          >
            <Plus size={15} />
          </button>
        </div>
      </div>

      <div className="sidebar-search">
        <Search size={13} className="sidebar-search-icon" />
        <input
          type="search"
          className="sidebar-search-input"
          placeholder="筛选笔记…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      <div className="sidebar-tree">
        {loading ? (
          <div className="sidebar-empty">正在加载笔记库…</div>
        ) : filteredTree.length === 0 ? (
          <div className="sidebar-empty">
            {query ? '没有匹配的笔记' : '目录为空，点击右上角 + 新建'}
          </div>
        ) : (
          <FileTree
            nodes={filteredTree}
            activePath={activePath}
            onSelect={onSelectNote}
            onDelete={onDeleteNote}
          />
        )}
      </div>
    </aside>
  )
}
