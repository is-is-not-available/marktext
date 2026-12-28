# Themes

This fork includes six Notion themes adapted from [Notion for Typora v1.2.1](https://github.com/adrian-fuertes/typora-notion-theme/tree/v1.2.1) by adrian-fuertes under the MIT license.

| Background | Classic | Enhanced |
| --- | --- | --- |
| White | Notion Light Classic | Notion Light Enhanced |
| Slate | Notion Dark Classic | Notion Dark Enhanced |
| Charcoal | Notion Darker Classic | Notion Darker Enhanced |

Classic and Enhanced differ in the treatment of inline code, quotes and tables. Light Classic and Dark Classic are the default pair.

## Choose a theme

Open **Preferences → Appearance → Theme**. With **Follow system appearance** on, choose a light and a dark theme separately. Turn it off to choose a fixed theme in Preferences or the **Theme** menu.

## Import CSS

1. Choose **Import CSS** in Appearance or open the theme picker and choose **Import CSS** there.
2. Select one or more trusted, self-contained UTF-8 `.css` files up to 1 MB each. Stylesheets using `@import` are unsupported. The importer copies CSS only, so linked local files will need to be embedded first.
3. The first theme is selected after a successful import. All imported themes are also available for [export](EXPORT_THEMES.md).

The light or dark picker assigns the selected mode. In the unfiltered picker, MarkText looks at the theme name and the CSS `color-scheme` declaration. To choose the mode yourself, use the light or dark filter before importing.

MarkText stores copies in `themes/imported/` under the [application data directory](APPLICATION_DATA_DIRECTORY.md). A different theme with the same name gets a numbered suffix. Changing the source file does not change the installed copy. **Custom CSS** still applies on top of the editor theme.

## Write a theme

Use `.mu-container` for the editor and `.markdown-body` for exported documents. The importer recognizes a single document selector, including Typora’s `#write`, and adapts it for both surfaces. App-specific UI and plugins can require manual changes.

```css
/** Blue notes **/
:root {
  --editorBgColor: #ffffff;
  --editorColor: #24292f;
}
.mu-container h1, .markdown-body h1 {
  color: #166c93;
}
```
