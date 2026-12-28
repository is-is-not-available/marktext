import { createHash } from 'node:crypto'
import { isDarkThemeId, resolveSavedTheme } from 'common/theme'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { sync as writeAtomic } from 'write-file-atomic'
import {
  RECOVERY_DEFAULTS,
  type PreferenceSchemaEntry,
  type PreferenceSchemaRule as Rule,
  type PreferenceUpdateResult,
  type UserPreferences
} from '@shared/types/preferences'
import bundled from '../../../static/preference.json'
import schema from '@shared/preferences/schema.json'

const schemaEntries: Record<string, PreferenceSchemaEntry> = schema
const rules: Record<string, Rule> = schemaEntries
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const accepts = (value: unknown, rule: Rule): boolean => {
  if (rule.anyOf) return rule.anyOf.some((item) => accepts(value, item))
  if ('const' in rule) return value === rule.const
  if (rule.enum && !rule.enum.includes(value)) return false
  if (rule.type && (rule.type === 'array' ? !Array.isArray(value) : typeof value !== rule.type))
    return false
  if (
    typeof value === 'number' &&
    (!Number.isFinite(value) ||
      value < (rule.minimum ?? -Infinity) ||
      value > (rule.maximum ?? Infinity))
  )
    return false
  if (typeof value === 'string' && rule.pattern && !new RegExp(rule.pattern).test(value))
    return false
  const itemRule = rule.items
  if (Array.isArray(value) && itemRule && !value.every((item) => accepts(item, itemRule)))
    return false
  return true
}

export const preferenceDefaults = (dark = false): UserPreferences & Record<string, unknown> => {
  const defaults: Record<string, unknown> = {}
  for (const [key, rule] of Object.entries(rules))
    if ('default' in rule) defaults[key] = structuredClone(rule.default)
  Object.assign(defaults, structuredClone(bundled), RECOVERY_DEFAULTS, { language: '' })
  if (dark) defaults.theme = 'dark'
  return defaults as UserPreferences & Record<string, unknown>
}

// Only migrate exact copies of the standalone Notion ports. Even a one-line
// user edit must stay in customCss and continue to override the chosen theme.
const standaloneThemes = new Map([
  ['8069cf65f15601dc0b54c7801bc845cd8f73497821a6dac6217c57412a50a3ac', 'light'],
  ['c034a3561272c4baa4a2778b59bda28d8e32a434cd98b2a64dea7817c27f3788', 'notion-light-enhanced'],
  ['96fcbbacb62694fca0256edb88a882e8dd0790737fc6cf7de6d18e34f4f3b2c9', 'dark'],
  ['7347219157fd6cc9becaa4a7140fa47615d0df3a36c6a8d8290f759e2847f9dc', 'notion-dark-enhanced'],
  ['f96fa56261bb9dccccf06af2e3e42615e37efd21dce35d4a882394239a0843be', 'notion-darker-classic'],
  ['df8e1ab634f578307a4e71bd8ac709872e42451a521fa1e542b05d5010336ba0', 'notion-darker-enhanced']
])

const migrateThemes = (prefs: UserPreferences): void => {
  for (const key of ['theme', 'lightModeTheme', 'darkModeTheme'] as const) {
    prefs[key] = resolveSavedTheme(prefs[key], prefs.importedThemes)
  }
  const css = prefs.customCss.replace(/\r\n/g, '\n').trim()
  if (!css.startsWith('/** Notion ')) return
  const match = standaloneThemes.get(createHash('sha256').update(css).digest('hex'))
  if (match) {
    prefs.theme = match
    if (prefs.followSystemTheme) {
      if (isDarkThemeId(match)) prefs.darkModeTheme = match
      else prefs.lightModeTheme = match
    }
    prefs.customCss = ''
  }
}

/** Invalid files are kept read-only; valid files retain unknown keys without interpreting them. */
export class PreferenceFile {
  readonly exists: boolean
  readonly readOnly: boolean
  private readonly _pathname: string
  private _value: UserPreferences & Record<string, unknown>
  private _raw: Record<string, unknown> = {}
  private readonly _write: (pathname: string, contents: string) => void

  constructor(
    directory: string,
    options: { dark?: boolean; write?: (pathname: string, contents: string) => void } = {}
  ) {
    this._pathname = path.join(directory, 'preferences.json')
    this.exists = existsSync(this._pathname)
    this._value = preferenceDefaults(options.dark)
    this._write =
      options.write ??
      ((pathname, contents) => writeAtomic(pathname, contents, { encoding: 'utf8', mode: 0o600 }))
    let readOnly = false
    try {
      const input: unknown = JSON.parse(readFileSync(this._pathname, 'utf8'))
      if (!object(input)) throw new Error('Invalid preferences')
      this._raw = input
      for (const [key, rule] of Object.entries(rules)) {
        if (accepts(input[key], rule) && input[key] !== undefined)
          this._value[key] = structuredClone(input[key])
      }
    } catch (error) {
      readOnly = (error as NodeJS.ErrnoException).code !== 'ENOENT'
    }
    migrateThemes(this._value)
    this.readOnly = readOnly
  }

  get(): UserPreferences & Record<string, unknown> {
    return structuredClone(this._value)
  }

  update(patch: unknown): PreferenceUpdateResult {
    if (
      !object(patch) ||
      Object.entries(patch).some(
        ([key, value]) => !Object.hasOwn(rules, key) || !accepts(value, rules[key])
      )
    )
      return { status: 'failed', reason: 'invalid-data' }
    if (this.readOnly) return { status: 'failed', reason: 'storage-unavailable' }
    const next = { ...this._value, ...structuredClone(patch) }
    try {
      mkdirSync(path.dirname(this._pathname), { recursive: true })
      this._write(this._pathname, JSON.stringify({ ...this._raw, ...next }, null, 2))
    } catch {
      return { status: 'failed', reason: 'storage-unavailable' }
    }
    this._value = next
    return { status: 'persisted', preferences: this.get() }
  }
}
