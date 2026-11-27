import { Crepe } from '@milkdown/crepe'
import '@milkdown/crepe/theme/common/style.css'
import '@milkdown/crepe/theme/frame.css'
import { redoCommand, undoCommand } from '@milkdown/kit/plugin/history'
import {
  toggleEmphasisCommand,
  toggleInlineCodeCommand,
  toggleStrongCommand,
  turnIntoTextCommand,
  wrapInBlockquoteCommand,
  wrapInBulletListCommand,
  wrapInHeadingCommand,
  wrapInOrderedListCommand,
} from '@milkdown/kit/preset/commonmark'
import { toggleStrikethroughCommand } from '@milkdown/kit/preset/gfm'
import { callCommand } from '@milkdown/kit/utils'
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

export type KeepFormatAction =
  | 'h1'
  | 'h2'
  | 'paragraph'
  | 'bold'
  | 'italic'
  | 'strike'
  | 'code'
  | 'bullet'
  | 'ordered'
  | 'quote'

export interface KeepEditorHandle {
  exec: (action: KeepFormatAction) => void
  undo: () => void
  redo: () => void
  focus: () => void
}

interface KeepMilkdownProps {
  initialValue: string
  placeholder?: string
  autoFocus?: boolean
  readOnly?: boolean
  onChange: (markdown: string) => void
}

export const KeepMilkdown = forwardRef<KeepEditorHandle, KeepMilkdownProps>(
  function KeepMilkdown(
    {
      initialValue,
      placeholder = '添加记事...',
      autoFocus = false,
      readOnly = false,
      onChange,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null)
    const crepeRef = useRef<Crepe | null>(null)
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
        features: {
          [Crepe.Feature.BlockEdit]: false,
          [Crepe.Feature.TopBar]: false,
          [Crepe.Feature.Latex]: false,
        },
        featureConfigs: {
          [Crepe.Feature.Placeholder]: {
            text: placeholder,
            mode: 'doc',
          },
        },
      })

      crepe.setReadonly(readOnly)

      crepe.on((listener) => {
        listener.markdownUpdated((_ctx, markdown, prevMarkdown) => {
          if (!disposed && markdown !== prevMarkdown) {
            onChangeRef.current(markdown)
          }
        })
      })

      crepeRef.current = crepe

      void crepe.create().then(() => {
        if (disposed) {
          void crepe.destroy()
          return
        }
        if (autoFocus && !readOnly) {
          const editable = root.querySelector<HTMLElement>('.ProseMirror')
          editable?.focus()
        }
      })

      return () => {
        disposed = true
        crepeRef.current = null
        void crepe.destroy()
      }
    }, [autoFocus, placeholder, readOnly])

    useImperativeHandle(ref, () => ({
      exec(action) {
        const crepe = crepeRef.current
        if (!crepe) return
        try {
          switch (action) {
            case 'h1':
              crepe.editor.action(callCommand(wrapInHeadingCommand.key, 1))
              break
            case 'h2':
              crepe.editor.action(callCommand(wrapInHeadingCommand.key, 2))
              break
            case 'paragraph':
              crepe.editor.action(callCommand(turnIntoTextCommand.key))
              break
            case 'bold':
              crepe.editor.action(callCommand(toggleStrongCommand.key))
              break
            case 'italic':
              crepe.editor.action(callCommand(toggleEmphasisCommand.key))
              break
            case 'strike':
              crepe.editor.action(callCommand(toggleStrikethroughCommand.key))
              break
            case 'code':
              crepe.editor.action(callCommand(toggleInlineCodeCommand.key))
              break
            case 'bullet':
              crepe.editor.action(callCommand(wrapInBulletListCommand.key))
              break
            case 'ordered':
              crepe.editor.action(callCommand(wrapInOrderedListCommand.key))
              break
            case 'quote':
              crepe.editor.action(callCommand(wrapInBlockquoteCommand.key))
              break
          }
        } catch (err) {
          console.error(err)
        }
      },
      undo() {
        const crepe = crepeRef.current
        if (!crepe) return
        try {
          crepe.editor.action(callCommand(undoCommand.key))
        } catch {
          // Ignore when history is empty
        }
      },
      redo() {
        const crepe = crepeRef.current
        if (!crepe) return
        try {
          crepe.editor.action(callCommand(redoCommand.key))
        } catch {
          // Ignore when history is empty
        }
      },
      focus() {
        const editable = containerRef.current?.querySelector<HTMLElement>('.ProseMirror')
        editable?.focus()
      },
    }))

    return <div ref={containerRef} className="keep-milkdown-host" />
  },
)
