import { notionCss } from '@/util/themeColor'

export const themePreviewStyle = (name: string, custom = ''): Record<string, string> => {
  const source = notionCss(name) + '\n' + custom
  const style: Record<string, string> = {
    background: 'var(--editorBgColor)',
    color: 'var(--editorColor)',
    '--preview-link': 'var(--themeColor)',
    '--preview-code': 'var(--codeBgColor)',
    '--preview-heading': 'var(--nt-light-trait-100)',
    '--preview-inline': 'var(--nt-code-fence-text-color)'
  }
  // Scope variables to each swatch so previews never recolor adjacent cards.
  for (const block of source.matchAll(/:root\s*\{([^}]+)\}/g)) {
    for (const match of block[1].matchAll(/(--(?:nt-[\w-]+|editorBgColor|editorColor|themeColor|codeBgColor))\s*:\s*([^;]+);/g)) {
      style[match[1]] = match[2].trim()
    }
  }
  return style
}
