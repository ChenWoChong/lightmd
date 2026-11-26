import {
  Archive,
  FolderOpen,
  LayoutGrid,
  Lightbulb,
  Menu,
  Moon,
  Palette,
  Pin,
  RefreshCw,
  Rows3,
  Search,
  Settings,
  Sun,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { KEEP_COLORS, routeTitle } from '../lib/keep'
import type { KeepRoute, ThemeMode, ViewMode } from '../types/note'
import { ColorPalettePopover, LabelPickerPopover } from './KeepPopovers'

interface KeepHeaderProps {
  route: KeepRoute
  vaultPath: string | null
  searchQuery: string
  onSearchChange: (q: string) => void
  colorFilter: string | null
  onColorFilterChange: (color: string | null) => void
  viewMode: ViewMode
  onToggleViewMode: () => void
  theme: ThemeMode
  onToggleTheme: () => void
  syncing: boolean
  onRefresh: () => void
  onOpenVault: () => void
  onToggleSidebar: () => void
  selectedCount: number
  onClearSelection: () => void
  onBulkPin: () => void
  onBulkColor: (color: string) => void
  onBulkToggleLabel: (label: string) => void
  onBulkCreateLabel: (label: string) => Promise<void>
  onBulkArchive: () => void
  onBulkTrash: () => void
  allLabels: string[]
}

export function KeepHeader({
  route,
  vaultPath,
  searchQuery,
  onSearchChange,
  colorFilter,
  onColorFilterChange,
  viewMode,
  onToggleViewMode,
  theme,
  onToggleTheme,
  syncing,
  onRefresh,
  onOpenVault,
  onToggleSidebar,
  selectedCount,
  onClearSelection,
  onBulkPin,
  onBulkColor,
  onBulkToggleLabel,
  onBulkCreateLabel,
  onBulkArchive,
  onBulkTrash,
  allLabels,
}: KeepHeaderProps) {
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)
  const [bulkPopover, setBulkPopover] = useState<'color' | 'label' | null>(null)

  const settingsRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target as Node)) {
        setSettingsOpen(false)
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setSearchFocused(false)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onDocClick)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const vaultName = vaultPath?.split(/[\\/]/).filter(Boolean).at(-1) ?? 'LightMD'

  if (selectedCount > 0) {
    return (
      <header className="keep-header keep-header--selection" data-tauri-drag-region>
        <div className="keep-header-left">
          <button
            type="button"
            className="keep-icon-btn keep-icon-btn--lg"
            onClick={onClearSelection}
            title="取消选择"
          >
            <X size={20} />
          </button>
          <span className="keep-selection-count">已选择 {selectedCount} 项</span>
        </div>

        <div className="keep-header-right">
          <button
            type="button"
            className="keep-icon-btn keep-icon-btn--lg"
            onClick={onBulkPin}
            title="置顶"
          >
            <Pin size={19} />
          </button>
          <div className="keep-popover-anchor">
            <button
              type="button"
              className="keep-icon-btn keep-icon-btn--lg"
              onClick={() => setBulkPopover((p) => (p === 'color' ? null : 'color'))}
              title="背景选项"
            >
              <Palette size={19} />
            </button>
            {bulkPopover === 'color' ? (
              <ColorPalettePopover
                currentColor="default"
                theme={theme}
                onSelect={(color) => {
                  onBulkColor(color)
                  setBulkPopover(null)
                }}
              />
            ) : null}
          </div>
          <div className="keep-popover-anchor">
            <button
              type="button"
              className="keep-icon-btn keep-icon-btn--lg"
              onClick={() => setBulkPopover((p) => (p === 'label' ? null : 'label'))}
              title="添加标签"
            >
              <Tag size={19} />
            </button>
            {bulkPopover === 'label' ? (
              <LabelPickerPopover
                allLabels={allLabels}
                selectedLabels={[]}
                onToggleLabel={(label) => {
                  onBulkToggleLabel(label)
                  setBulkPopover(null)
                }}
                onCreateAndAddLabel={onBulkCreateLabel}
              />
            ) : null}
          </div>
          <button
            type="button"
            className="keep-icon-btn keep-icon-btn--lg"
            onClick={onBulkArchive}
            title="归档"
          >
            <Archive size={19} />
          </button>
          <button
            type="button"
            className="keep-icon-btn keep-icon-btn--lg"
            onClick={onBulkTrash}
            title="删除"
          >
            <Trash2 size={19} />
          </button>
        </div>
      </header>
    )
  }

  return (
    <header className="keep-header" data-tauri-drag-region>
      <div className="keep-header-left">
        <button
          type="button"
          className="keep-icon-btn keep-icon-btn--lg"
          onClick={onToggleSidebar}
          title="主菜单"
          aria-label="主菜单"
        >
          <Menu size={20} />
        </button>

        {route.kind === 'home' ? (
          <div className="keep-brand" data-tauri-drag-region>
            <span className="keep-logo-mark" aria-hidden="true">
              <Lightbulb size={20} />
            </span>
            <span className="keep-brand-title">Keep</span>
          </div>
        ) : (
          <span className="keep-route-title" data-tauri-drag-region>
            {routeTitle(route)}
          </span>
        )}
      </div>

      <div className="keep-header-center" ref={searchRef}>
        <div className={`keep-search-box ${searchFocused ? 'is-focused' : ''}`}>
          <button
            type="button"
            className="keep-icon-btn"
            onClick={() => searchInputRef.current?.focus()}
            aria-label="搜索"
          >
            <Search size={18} />
          </button>
          <input
            ref={searchInputRef}
            type="text"
            className="keep-search-input"
            placeholder="搜索"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          {colorFilter ? (
            <button
              type="button"
              className="keep-search-color-chip"
              onClick={() => onColorFilterChange(null)}
              title="清除颜色筛选"
            >
              <span
                className="keep-search-color-dot"
                style={{
                  backgroundColor:
                    KEEP_COLORS.find((c) => c.id === colorFilter)?.[
                      theme === 'dark' ? 'darkBg' : 'lightBg'
                    ] ?? '#fff',
                }}
              />
              <X size={12} />
            </button>
          ) : null}
          {searchQuery || colorFilter ? (
            <button
              type="button"
              className="keep-icon-btn"
              onClick={() => {
                onSearchChange('')
                onColorFilterChange(null)
              }}
              aria-label="清除搜索"
            >
              <X size={18} />
            </button>
          ) : null}
        </div>

        {searchFocused ? (
          <div className="keep-search-dropdown">
            <div className="keep-search-dropdown-label">按颜色筛选</div>
            <div className="keep-search-color-row">
              {KEEP_COLORS.map((swatch) => {
                const active = colorFilter === swatch.id
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    className={`keep-color-swatch keep-color-swatch--sm ${active ? 'is-active' : ''}`}
                    style={{
                      backgroundColor: theme === 'dark' ? swatch.darkBg : swatch.lightBg,
                      borderColor: theme === 'dark' ? swatch.darkBorder : swatch.lightBorder,
                    }}
                    title={swatch.label}
                    onClick={() => {
                      onColorFilterChange(active ? null : swatch.id)
                      setSearchFocused(false)
                    }}
                  />
                )
              })}
            </div>
          </div>
        ) : null}
      </div>

      <div className="keep-header-right">
        <button
          type="button"
          className={`keep-icon-btn keep-icon-btn--lg ${syncing ? 'is-spinning' : ''}`}
          onClick={onRefresh}
          title="刷新本地笔记"
          aria-label="刷新"
        >
          <RefreshCw size={19} />
        </button>

        <button
          type="button"
          className="keep-icon-btn keep-icon-btn--lg"
          onClick={onToggleViewMode}
          title={viewMode === 'grid' ? '列表视图' : '网格视图'}
          aria-label={viewMode === 'grid' ? '列表视图' : '网格视图'}
        >
          {viewMode === 'grid' ? <Rows3 size={19} /> : <LayoutGrid size={19} />}
        </button>

        <div className="keep-popover-anchor" ref={settingsRef}>
          <button
            type="button"
            className="keep-icon-btn keep-icon-btn--lg"
            onClick={() => setSettingsOpen((prev) => !prev)}
            title="设置"
            aria-label="设置"
          >
            <Settings size={19} />
          </button>
          {settingsOpen ? (
            <div className="keep-popover keep-settings-menu" role="menu">
              <button
                type="button"
                className="keep-menu-item"
                onClick={() => {
                  onToggleTheme()
                  setSettingsOpen(false)
                }}
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === 'dark' ? '停用深色主题' : '启用深色主题'}</span>
              </button>
              <button
                type="button"
                className="keep-menu-item"
                onClick={() => {
                  onOpenVault()
                  setSettingsOpen(false)
                }}
              >
                <FolderOpen size={15} />
                <span>切换本地笔记库目录…</span>
              </button>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          className="keep-vault-pill"
          onClick={onOpenVault}
          title={`当前本地笔记库：${vaultPath ?? ''}`}
        >
          {vaultName}
        </button>
      </div>
    </header>
  )
}
