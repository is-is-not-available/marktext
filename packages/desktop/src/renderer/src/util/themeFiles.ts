import { builtInThemes, isImportedTheme, themeLabel } from 'common/theme'

export type ThemeMode = 'all' | 'light' | 'dark'
const MAX_CSS_BYTES = 1024 * 1024

export const isCssFilename = (name: string): boolean =>
  /^[^/\\:]+\.css$/i.test(name) && !name.includes('\0')

const themePath = (name: string, folder: 'imported' | 'export'): string => {
  const { userDataPath } = window.marktext?.paths as { userDataPath: string }
  return window.path.join(userDataPath, 'themes/' + folder, name)
}

// Styles are also embedded in exported HTML. A style end tag must never
// be interpreted as markup, including when the file was edited on disk.
const validContent = (css: string): boolean =>
  !css.includes('\0') && !/<\/style|@import\b/i.test(css) && /\{[^{}]*:[^{}]+\}/.test(css)

export const readThemeFile = async(name: string, folder: 'imported' | 'export'): Promise<string> => {
  const valid = folder === 'imported' ? isImportedTheme(name) : isCssFilename(name)
  if (!valid) return ''
  try {
    const path = themePath(name, folder)
    const exists = await window.fileUtils.isFile(path)
    if (!exists) return ''
    const content = await window.fileUtils.readFile(path, 'utf8')
    const css = typeof content === 'string' ? content : new TextDecoder().decode(content)
    return css.includes('\0') || /<\/style/i.test(css) ? '' : css
  } catch {
    return ''
  }
}

// Expand document selectors only when a theme doesn't already provide both
// layouts. Using CSSOM keeps strings, comments and URL fragments untouched.
export const adaptDocumentSelectors = (sheet: CSSStyleSheet, css: string): string => {
  const both = css.includes('.mu-container') && css.includes('.markdown-body')
  if (both || !/(?:#write|\.mu-container|\.markdown-body)\b/.test(css)) return css
  const expand = (rules: CSSRuleList): void => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSStyleRule) {
        rule.selectorText = rule.selectorText.replace(
          /(?:#write|\.mu-container|\.markdown-body)(?![\w-])/g,
          ':is(.mu-container, .markdown-body)'
        )
      }
      if (rule instanceof CSSGroupingRule) expand(rule.cssRules)
    }
  }
  expand(sheet.cssRules)
  return Array.from(sheet.cssRules, rule => rule.cssText).join('\n')
}

export const importThemeFile = async(file: File, mode: ThemeMode): Promise<string> => {
  if (!isCssFilename(file.name) || file.size > MAX_CSS_BYTES) throw new Error('Invalid CSS file')
  const css = await file.text()
  if (!validContent(css)) throw new Error('Invalid stylesheet')
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(css)
  if (!sheet.cssRules.length) throw new Error('Empty stylesheet')

  const adapted = adaptDocumentSelectors(sheet, css)
  const header = css.match(/^\/\*\*+\s*([^*\r\n]+?)\s*\*+\//)?.[1]
  const title = header || file.name.replace(/(?:\.theme)?\.css$/i, '')
  const label = title.replace(/[^\p{L}\p{N} _()-]+/gu, ' ').trim().slice(0, 52).trim() || 'CSS'
  const dark = /dark|night|深色|暗色|夜间/i.test(title) || /color-scheme\s*:\s*dark/i.test(css)
  const scheme = mode === 'all' ? (dark ? 'dark' : 'light') : mode

  // Never overwrite a different theme with the same title.
  for (let index = 1; index <= 999; index++) {
    const suffix = index === 1 ? '' : ' (' + index + ')'
    const name = 'imported-' + scheme + '-' + label + suffix + '.css'
    if (!isImportedTheme(name)) throw new Error('Invalid theme name')
    if (builtInThemes.some(item => item.label === themeLabel(name))) continue
    const path = themePath(name, 'imported')
    const exists = await window.fileUtils.pathExists(path)
    if (exists) {
      const existing = await readThemeFile(name, 'imported')
      if (existing === adapted) return name
      continue
    }
    await window.fileUtils.outputFile(path, adapted)
    return name
  }
  throw new Error('Too many themes with the same title')
}
