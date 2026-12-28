# Export themes

Open **File → Export**, choose PDF or styled HTML, then open **Theme**. The six built-in [Notion themes](THEMES.md) and your imported CSS are available here. The export choice is saved separately from the editor theme.

Use **Import CSS** to add a stylesheet from this dialog. The import also appears in **Preferences → Appearance**. Use `.markdown-body` to style the exported article and `@media print` for print-specific rules. See [writing a theme](THEMES.md#write-a-theme) for an example.

The default export preset is **Notion Light Classic**. Select a light theme for a white paper background, even while editing with a dark theme. Choose **Overwrite theme font** in the style settings to adjust font family, size and line spacing.

Existing CSS files under `themes/export/` in the [application data directory](APPLICATION_DATA_DIRECTORY.md) remain available for export only. MarkText checks the directory when the export dialog opens.
