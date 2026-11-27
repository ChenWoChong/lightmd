import { Bell, CheckSquare, Image as ImageIcon, Link2, Tag } from 'lucide-react'
import { KEEP_COLORS } from '../lib/keep'
import type { SearchTypeFilter, ThemeMode } from '../types/note'

interface SearchExploreViewProps {
  theme: ThemeMode
  labels: string[]
  availableColors: string[]
  onSelectType: (type: SearchTypeFilter) => void
  onSelectLabel: (label: string) => void
  onSelectColor: (colorId: string) => void
}

const TYPE_ITEMS: { id: SearchTypeFilter; label: string; icon: typeof Bell }[] = [
  { id: 'reminders', label: '提醒', icon: Bell },
  { id: 'lists', label: '列表', icon: CheckSquare },
  { id: 'images', label: '图片', icon: ImageIcon },
  { id: 'urls', label: '网址', icon: Link2 },
]

export function SearchExploreView({
  theme,
  labels,
  availableColors,
  onSelectType,
  onSelectLabel,
  onSelectColor,
}: SearchExploreViewProps) {
  const swatches = KEEP_COLORS.filter(
    (swatch) => swatch.id === 'default' || availableColors.includes(swatch.id) || KEEP_COLORS.indexOf(swatch) < 8,
  )

  return (
    <div className="keep-search-explore">
      <section className="keep-search-section">
        <div className="keep-search-section-header">类型</div>
        <div className="keep-search-tile-grid">
          {TYPE_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className="keep-search-tile keep-search-tile--type"
              onClick={() => onSelectType(id)}
            >
              <span className="keep-search-tile-icon">
                <Icon size={24} />
              </span>
              <span className="keep-search-tile-label">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {labels.length > 0 ? (
        <section className="keep-search-section">
          <div className="keep-search-section-header">标签</div>
          <div className="keep-search-tile-grid">
            {labels.map((label) => (
              <button
                key={label}
                type="button"
                className="keep-search-tile"
                onClick={() => onSelectLabel(label)}
              >
                <span className="keep-search-tile-icon">
                  <Tag size={22} />
                </span>
                <span className="keep-search-tile-label">{label}</span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      <section className="keep-search-section">
        <div className="keep-search-section-header">颜色</div>
        <div className="keep-search-colors-wrap">
          {swatches.map((swatch) => {
            const bg = theme === 'dark' ? swatch.darkBg : swatch.lightBg
            const border = theme === 'dark' ? swatch.darkBorder : swatch.lightBorder
            return (
              <button
                key={swatch.id}
                type="button"
                className="keep-search-color-circle"
                style={{ backgroundColor: bg, borderColor: border }}
                title={swatch.label}
                aria-label={swatch.label}
                onClick={() => onSelectColor(swatch.id)}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}
