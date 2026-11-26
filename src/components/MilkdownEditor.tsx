import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'
import { useEffect, useRef } from 'react'

interface MilkdownEditorProps {
  initialValue: string
  onChange: (markdown: string) => void
}

export function MilkdownEditor({ initialValue, onChange }: MilkdownEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const onChangeRef = useRef(onChange)
  const initialValueRef = useRef(initialValue)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    let disposed = false
    const crepe = new Crepe({
      root,
      defaultValue: initialValueRef.current,
      featureConfigs: {
        [Crepe.Feature.Placeholder]: {
          text: '开始写作，或在空行输入 / 打开命令菜单…',
        },
      },
    })

    crepe.on((listener) => {
      listener.markdownUpdated((_ctx, markdown, prevMarkdown) => {
        if (!disposed && markdown !== prevMarkdown) {
          onChangeRef.current(markdown)
        }
      })
    })

    void crepe.create().then(() => {
      if (disposed) {
        void crepe.destroy()
      }
    })

    return () => {
      disposed = true
      void crepe.destroy()
    }
  }, [])

  return <div ref={containerRef} className="milkdown-host" />
}
