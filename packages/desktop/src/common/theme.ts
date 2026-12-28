export interface ThemeDescriptor {
  name: string
  label: string
}

// Preserve the two public default IDs used by preferences and menu shortcuts.
export const builtInThemes: readonly ThemeDescriptor[] = [
  { name: 'light', label: 'Notion Light Classic' },
  { name: 'notion-light-enhanced', label: 'Notion Light Enhanced' },
  { name: 'dark', label: 'Notion Dark Classic' },
  { name: 'notion-dark-enhanced', label: 'Notion Dark Enhanced' },
  { name: 'notion-darker-classic', label: 'Notion Darker Classic' },
  { name: 'notion-darker-enhanced', label: 'Notion Darker Enhanced' }
]

export const isImportedTheme = (name: string): boolean =>
  /^imported-(?:light|dark)-[\p{L}\p{N} _()-]{1,80}\.css$/u.test(name)

export const themeLabel = (name: string): string =>
  builtInThemes.find(item => item.name === name)?.label ??
  name.replace(/^imported-(?:light|dark)-/, '').replace(/\.css$/i, '')

export const availableThemes = (imports: string[] = []): ThemeDescriptor[] => [
  ...builtInThemes,
  ...imports.filter(isImportedTheme).map(name => ({ name, label: themeLabel(name) }))
]

export const railscastsThemes: readonly string[] = Object.freeze([
  'dark',
  'notion-dark-enhanced',
  'notion-darker-classic',
  'notion-darker-enhanced',
  'material-dark',
  'dracula',
  'nord',
  'catppuccin-mocha',
  'gruvbox-dark',
  'tokyo-night',
  'tokyo-night-storm',
  'solarized-dark',
  'ayu-dark',
  'ayu-mirage',
  'everforest-dark',
  'rose-pine',
  'rose-pine-moon',
  'monokai-pro',
  'synthwave-84',
  'horizon-dark',
  'palenight',
  'oxocarbon-dark',
  'kanagawa',
  'nightfox',
  'cyberdream'
])

export const oneDarkThemes: readonly string[] = Object.freeze(['one-dark'])

export const isDarkThemeId = (theme: unknown): theme is string => {
  return (
    typeof theme === 'string' &&
    (railscastsThemes.includes(theme) || oneDarkThemes.includes(theme) || theme.startsWith('imported-dark-'))
  )
}

export const resolveMermaidTheme = (
  theme: unknown,
  lightTheme: string,
  darkTheme: string
): string => (isDarkThemeId(theme) ? darkTheme : lightTheme)

// Keep window backgrounds aligned with renderer theme variables to avoid startup flashes.
const themeBackgroundColors: ReadonlyMap<string, string> = new Map([
  ['ayu-dark', '#0a0e14'],
  ['ayu-light', '#fafafa'],
  ['ayu-mirage', '#1f2430'],
  ['catppuccin-latte', '#eff1f5'],
  ['catppuccin-mocha', '#1e1e2e'],
  ['cyberdream', '#16181a'],
  ['dark', '#2f3437'],
  ['notion-dark-enhanced', '#2f3437'],
  ['notion-darker-classic', '#191919'],
  ['notion-darker-enhanced', '#191919'],
  ['dracula', '#282a36'],
  ['everforest-dark', '#2d353b'],
  ['everforest-light', '#fdf6e3'],
  ['graphite', '#f7f7f7'],
  ['gruvbox-dark', '#282828'],
  ['gruvbox-light', '#fbf1c7'],
  ['horizon-dark', '#1c1e26'],
  ['kanagawa', '#1f1f28'],
  ['material-dark', '#34393f'],
  ['monokai-pro', '#2d2a2e'],
  ['nightfox', '#192330'],
  ['nord', '#2e3440'],
  ['one-dark', '#282c34'],
  ['oxocarbon-dark', '#161616'],
  ['palenight', '#292d3e'],
  ['rose-pine', '#191724'],
  ['rose-pine-dawn', '#faf4ed'],
  ['rose-pine-moon', '#232136'],
  ['solarized-dark', '#002b36'],
  ['solarized-light', '#fdf6e3'],
  ['synthwave-84', '#262335'],
  ['tokyo-night', '#1a1b26'],
  ['tokyo-night-light', '#d5d6db'],
  ['tokyo-night-storm', '#24283b'],
  ['ulysses', '#f3f3f3']
])

const DARK_FALLBACK_BACKGROUND = '#282828'
const LIGHT_FALLBACK_BACKGROUND = '#ffffff'

/**
 * Background colour to paint a freshly-created window before the renderer
 * loads, so the window matches the active theme instead of flashing white
 * (#3957). Falls back by dark/light classification for any theme without an
 * explicit colour (e.g. the default light theme or a future/custom theme).
 */
export const getThemeBackgroundColor = (theme: string | undefined): string => {
  const exact = typeof theme === 'string' ? themeBackgroundColors.get(theme) : undefined
  if (exact) return exact
  return isDarkThemeId(theme) ? DARK_FALLBACK_BACKGROUND : LIGHT_FALLBACK_BACKGROUND
}

export const resolveSavedTheme = (name: string, imports: string[]): string => {
  const available = availableThemes(imports).some(item => item.name === name)
  if (available) return name
  return isDarkThemeId(name) ? 'dark' : 'light'
}
