import { ChevronDown, ChevronRight, FileText, Folder, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { FileNode } from '../types/note'

interface FileTreeProps {
  nodes: FileNode[]
  activePath: string | null
  depth?: number
  onSelect: (path: string) => void
  onDelete: (path: string) => void
}

function stripExt(name: string) {
  return name.replace(/\.(md|markdown|mdown|mkd|mdx)$/i, '')
}

export function FileTree({
  nodes,
  activePath,
  depth = 0,
  onSelect,
  onDelete,
}: FileTreeProps) {
  return (
    <ul className="tree-list" role={depth === 0 ? 'tree' : 'group'}>
      {nodes.map((node) => (
        <TreeRow
          key={node.path}
          node={node}
          activePath={activePath}
          depth={depth}
          onSelect={onSelect}
          onDelete={onDelete}
        />
      ))}
    </ul>
  )
}

interface TreeRowProps {
  node: FileNode
  activePath: string | null
  depth: number
  onSelect: (path: string) => void
  onDelete: (path: string) => void
}

function TreeRow({ node, activePath, depth, onSelect, onDelete }: TreeRowProps) {
  const [expanded, setExpanded] = useState(true)
  const isActive = !node.isDir && node.path === activePath
  const paddingLeft = 10 + depth * 14

  if (node.isDir) {
    return (
      <li className="tree-item" role="treeitem" aria-expanded={expanded}>
        <button
          type="button"
          className="tree-row tree-row--dir"
          style={{ paddingLeft }}
          onClick={() => setExpanded((prev) => !prev)}
        >
          <span className="tree-chevron">
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </span>
          <Folder size={14} className="tree-icon" />
          <span className="tree-label">{node.name}</span>
        </button>

        {expanded && node.children?.length ? (
          <FileTree
            nodes={node.children}
            activePath={activePath}
            depth={depth + 1}
            onSelect={onSelect}
            onDelete={onDelete}
          />
        ) : null}
      </li>
    )
  }

  return (
    <li className="tree-item" role="treeitem" aria-selected={isActive}>
      <div className={`tree-row tree-row--file ${isActive ? 'is-active' : ''}`} style={{ paddingLeft }}>
        <button
          type="button"
          className="tree-file-trigger"
          onClick={() => onSelect(node.path)}
          title={node.path}
        >
          <FileText size={14} className="tree-icon" />
          <span className="tree-label">{stripExt(node.name)}</span>
        </button>
        <button
          type="button"
          className="tree-delete"
          title="删除笔记"
          aria-label={`删除 ${node.name}`}
          onClick={(event) => {
            event.stopPropagation()
            if (window.confirm(`确定删除笔记 “${node.name}” 吗？`)) {
              onDelete(node.path)
            }
          }}
        >
          <Trash2 size={13} />
        </button>
      </div>
    </li>
  )
}
