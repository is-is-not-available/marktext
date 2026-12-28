import { type MenuItemConstructorOptions } from 'electron'
import * as actions from '../actions/theme'
import { t } from '../../i18n'
import type Preference from '../../preferences'
import { availableThemes, isDarkThemeId, type ThemeDescriptor } from 'common/theme'

export default function(userPreference: Preference): MenuItemConstructorOptions {
  const { theme, followSystemTheme, importedThemes } = userPreference.getAll()
  const themes = availableThemes(importedThemes)
  const isThemeSelectionEnabled = !followSystemTheme

  const themeRadio = ({ label, name: id }: ThemeDescriptor): MenuItemConstructorOptions => ({
    label,
    type: 'radio',
    id,
    enabled: isThemeSelectionEnabled,
    checked: theme === id,
    click() {
      actions.selectTheme(id)
    }
  })

  const submenu: MenuItemConstructorOptions[] = [
    {
      label: t('preferences.theme.followSystemTheme'),
      type: 'checkbox',
      id: 'follow-system-theme',
      checked: !!followSystemTheme,
      click(menuItem) {
        actions.setFollowSystemTheme(menuItem.checked)
      }
    }
  ]

  if (!isThemeSelectionEnabled) {
    submenu.push({
      label: t('menu.theme.followThemDisabled'),
      enabled: false
    })
  }

  submenu.push(
    { type: 'separator' },
    {
      label: t('menu.theme.lightThemes'),
      submenu: themes.filter(item => !isDarkThemeId(item.name)).map(themeRadio)
    },
    {
      label: t('menu.theme.darkThemes'),
      submenu: themes.filter(item => isDarkThemeId(item.name)).map(themeRadio)
    }
  )

  return {
    label: t('menu.theme.theme'),
    id: 'themeMenu',
    submenu
  }
}
