export interface FileNode {
  name: string
  path: string
  isDir: boolean
  children?: FileNode[] | null
}

export interface NoteDocument {
  name: string
  path: string
  content: string
  modifiedAt: number
}

export type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error'
export type ThemeMode = 'light' | 'dark'
