import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'
import { useEffect, useRef } from 'react'

interface KeepMilkdownProps {
  initialValue: string
  placeholder?: string
  autoFocus?: boolean
  onChange: (markdown: string) => void
}

export function KeepMilkdown({
  initialValue,
  placeholder = '添加记事...',
  autoFocus = false,
  onChange,
}: KeepMilkdownProps) {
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
          text: placeholder,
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
        return
      }
      if (autoFocus) {
        const editable = root.querySelector<HTMLElement>('.ProseMirror')
        editable?.focus()
      }
    })

    return () => {
      disposed = true
      void crepe.destroy()
    }
  }, [autoFocus, placeholder])

  return <div ref={containerRef} className="keep-milkdown-host" />
}
