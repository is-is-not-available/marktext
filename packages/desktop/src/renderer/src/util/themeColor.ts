import { isDarkThemeId } from 'common/theme'
import base from '@/assets/themes/notion/base.css?raw'
import light from '@/assets/themes/notion/notion-light-classic.css?raw'
import lightEnhanced from '@/assets/themes/notion/notion-light-enhanced.css?raw'
import dark from '@/assets/themes/notion/notion-dark-classic.css?raw'
import darkEnhanced from '@/assets/themes/notion/notion-dark-enhanced.css?raw'
import darker from '@/assets/themes/notion/notion-darker-classic.css?raw'
import darkerEnhanced from '@/assets/themes/notion/notion-darker-enhanced.css?raw'

const palettes = new Map([
  ['light', light],
  ['notion-light-enhanced', lightEnhanced],
  ['dark', dark],
  ['notion-dark-enhanced', darkEnhanced],
  ['notion-darker-classic', darker],
  ['notion-darker-enhanced', darkerEnhanced]
])

export const notionCss = (name: string): string => {
  const palette = palettes.get(name) ?? (isDarkThemeId(name) ? dark : light)
  return palette + '\n' + base
}
