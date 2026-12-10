import type { BeforeMount } from '@monaco-editor/react'

export const registerEditorThemes: BeforeMount = (monaco) => {
  const root = document.documentElement
  const original = root.dataset.theme
  for (const mode of ['light', 'dark'] as const) {
    root.dataset.theme = mode
    const style = getComputedStyle(root)
    const token = (name: string) => style.getPropertyValue(name).trim()
    monaco.editor.defineTheme(`hiphoo-${mode}`, {
      base: mode === 'dark' ? 'vs-dark' : 'vs',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: token(mode === 'dark' ? '--amethyst-300' : '--amethyst-700').slice(1), fontStyle: 'bold' },
        { token: 'string', foreground: token(mode === 'dark' ? '--periwinkle-300' : '--amethyst-800').slice(1) },
        { token: 'comment', foreground: token(mode === 'dark' ? '--ink-300' : '--ink-500').slice(1) },
        { token: 'number', foreground: token(mode === 'dark' ? '--hippo-rose' : '--amethyst-800').slice(1) },
        { token: 'type', foreground: token(mode === 'dark' ? '--amethyst-300' : '--amethyst-800').slice(1) },
      ],
      colors: {
        'editor.background': token(mode === 'dark' ? '--amethyst-950' : '--mist-50'),
        'editor.foreground': token('--text'),
        'editorLineNumber.foreground': token('--text-muted'),
        'editorCursor.foreground': token('--brand'),
        'editor.lineHighlightBackground': token('--surface-2'),
        'editor.selectionBackground': `${token(mode === 'dark' ? '--amethyst-700' : '--amethyst-500')}59`,
        'editorIndentGuide.background1': token('--line'),
      },
    })
  }
  root.dataset.theme = original
}
