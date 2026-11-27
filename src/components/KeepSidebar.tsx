import { Archive, Bell, Lightbulb, Pencil, Tag, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { KeepRoute } from '../types/note'

interface KeepSidebarProps {
  collapsed: boolean
  route: KeepRoute
  labels: string[]
  vaultPath: string | null
  onNavigate: (route: KeepRoute) => void
  onOpenEditLabels: () => void
}

export function KeepSidebar({
  collapsed,
  route,
  labels,
  vaultPath,
  onNavigate,
  onOpenEditLabels,
}: KeepSidebarProps) {
  const [hoverExpanded, setHoverExpanded] = useState(false)

  const isExpanded = !collapsed || hoverExpanded

  const isRouteActive = (target: KeepRoute) => {
    if (target.kind !== route.kind) return false
    if (target.kind === 'label' && route.kind === 'label') {
      return target.label === route.label
    }
    return true
  }

  return (
    <div
      className={`keep-sidebar-slot ${collapsed ? 'is-collapsed' : ''}`}
      onMouseEnter={() => {
        if (collapsed) setHoverExpanded(true)
      }}
      onMouseLeave={() => setHoverExpanded(false)}
    >
      <aside
        className={`keep-sidebar ${!isExpanded ? 'is-collapsed' : ''} ${collapsed && hoverExpanded ? 'is-hover-overlay' : ''}`}
        aria-label="主导航"
      >
        <nav className="keep-sidebar-nav">
          <button
            type="button"
            className={`keep-nav-item ${isRouteActive({ kind: 'home' }) ? 'is-active' : ''}`}
            onClick={() => onNavigate({ kind: 'home' })}
            title="记事"
          >
            <span className="keep-nav-icon">
              <Lightbulb size={20} />
            </span>
            <span className="keep-nav-label">记事</span>
          </button>

          <button
            type="button"
            className={`keep-nav-item ${isRouteActive({ kind: 'reminders' }) ? 'is-active' : ''}`}
            onClick={() => onNavigate({ kind: 'reminders' })}
            title="提醒"
          >
            <span className="keep-nav-icon">
              <Bell size={20} />
            </span>
            <span className="keep-nav-label">提醒</span>
          </button>

          {labels.map((label) => (
            <button
              key={label}
              type="button"
              className={`keep-nav-item ${isRouteActive({ kind: 'label', label }) ? 'is-active' : ''}`}
              onClick={() => onNavigate({ kind: 'label', label })}
              title={label}
            >
              <span className="keep-nav-icon">
                <Tag size={20} />
              </span>
              <span className="keep-nav-label">{label}</span>
            </button>
          ))}

          <button
            type="button"
            className="keep-nav-item"
            onClick={onOpenEditLabels}
            title="修改标签"
          >
            <span className="keep-nav-icon">
              <Pencil size={20} />
            </span>
            <span className="keep-nav-label">修改标签</span>
          </button>

          <button
            type="button"
            className={`keep-nav-item ${isRouteActive({ kind: 'archive' }) ? 'is-active' : ''}`}
            onClick={() => onNavigate({ kind: 'archive' })}
            title="归档"
          >
            <span className="keep-nav-icon">
              <Archive size={20} />
            </span>
            <span className="keep-nav-label">归档</span>
          </button>

          <button
            type="button"
            className={`keep-nav-item ${isRouteActive({ kind: 'trash' }) ? 'is-active' : ''}`}
            onClick={() => onNavigate({ kind: 'trash' })}
            title="回收站"
          >
            <span className="keep-nav-icon">
              <Trash2 size={20} />
            </span>
            <span className="keep-nav-label">回收站</span>
          </button>
        </nav>

        {isExpanded ? (
          <div className="keep-sidebar-footer" title={vaultPath ?? ''}>
            <span>本地 Markdown 笔记库</span>
          </div>
        ) : null}
      </aside>
    </div>
  )
}
