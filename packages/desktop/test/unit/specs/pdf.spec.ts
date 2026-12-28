import { describe, it, expect, beforeEach, vi } from 'vitest'

// `@/util/pdf` reads `window.path.join` and (for disk themes)
// `window.marktext.paths` / `window.fileUtils` at call time, all normally
// injected by the preload bridge. Stub the surface before the hoisted imports
// run so the module graph can load. Per-test overrides below swap the
// `window.fileUtils` behavior via `vi.resetModules()` + dynamic import.
vi.hoisted(() => {
  const w = globalThis as unknown as {
    window?: {
      path?: { sep: string, join: (...parts: string[]) => string }
      marktext?: { paths: { userDataPath: string } }
      fileUtils?: { isFile: (p: string) => Promise<boolean>, readFile: (p: string) => Promise<unknown> }
    }
  }
  w.window ??= {}
  w.window.path ??= { sep: '/', join: (...parts: string[]) => parts.join('/') }
  w.window.marktext ??= { paths: { userDataPath: '/userData' } }
  w.window.fileUtils ??= { isFile: async() => false, readFile: async() => '' }
})

const loadPdf = async() => {
  return import('@/util/pdf')
}

describe('getCssForOptions', () => {
  beforeEach(() => {
    vi.resetModules()
    const w = globalThis as unknown as {
      window: {
        marktext: { paths: { userDataPath: string } }
        fileUtils: { isFile: (p: string) => Promise<boolean>, readFile: (p: string) => Promise<unknown> }
      }
    }
    w.window.marktext = { paths: { userDataPath: '/userData' } }
    w.window.fileUtils = { isFile: async() => false, readFile: async() => '' }
  })

  it('uses Notion Light Classic for old export presets without disk access', async() => {
    const { getCssForOptions } = await loadPdf()
    const fallback = await getCssForOptions({})
    expect(fallback).toContain('Notion Light Classic')
    for (const theme of ['default', 'academic', 'liber', '../hidden.css', 'C:\\secret.css']) {
      expect(await getCssForOptions({ theme })).toBe(fallback)
    }
  }, 20000)

  it('renders all six built-ins for both print and styled HTML', async() => {
    const { getCssForOptions } = await loadPdf()
    const { builtInThemes } = await import('common/theme')
    expect(builtInThemes).toHaveLength(6)
    for (const { name, label } of builtInThemes) {
      for (const type of ['pdf', 'styledHtml']) {
        const css = await getCssForOptions({ theme: name, type })
        expect(css).toContain(label)
        expect(css).toContain('--nt-bg-color:')
        expect(css).toContain('.markdown-body')
      }
    }
  })

  it('resolves imported CSS from the shared folder and rejects closing style tags', async() => {
    const { getCssForOptions } = await loadPdf()
    const w = globalThis as unknown as { window: { fileUtils: Record<string, unknown> } }
    const readFile = vi.fn(async() => '.markdown-body h1{color:teal}')
    w.window.fileUtils = { isFile: async() => true, readFile }
    const theme = 'imported-light-Ocean.css'
    expect(await getCssForOptions({ theme })).toContain('color:teal')
    expect(readFile).toHaveBeenCalledWith('/userData/themes/imported/' + theme, 'utf8')
    readFile.mockResolvedValue('</STYLE><script>bad()</script>')
    expect(await getCssForOptions({ theme })).not.toContain('bad()')
    readFile.mockClear()
    await getCssForOptions({ theme: '../secret.css' })
    expect(readFile).not.toHaveBeenCalled()
  })

  it('reads a custom theme name from disk via window.fileUtils', async() => {
    const isFile = vi.fn(async() => true)
    const readFile = vi.fn(async() => '.custom{}')
    const w = globalThis as unknown as {
      window: { fileUtils: { isFile: typeof isFile, readFile: typeof readFile } }
    }
    w.window.fileUtils = { isFile, readFile }

    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({ theme: 'mytheme.css' })

    expect(css).toContain('.custom{}')
    expect(isFile).toHaveBeenCalledWith('/userData/themes/export/mytheme.css')
  })

  it('omits the disk theme CSS when the theme file is absent', async() => {
    const w = globalThis as unknown as {
      window: { fileUtils: { isFile: () => Promise<boolean>, readFile: () => Promise<unknown> } }
    }
    w.window.fileUtils = { isFile: async() => false, readFile: async() => '.custom{}' }

    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({ theme: 'mytheme.css' })

    expect(css).not.toContain('.custom{}')
  })

  it('round-trips a disk theme containing CSS child-combinator (>) selectors', async() => {
    // The whole stylesheet is escapeHTML → sanitize → unescapeHTML'd, so a `>`
    // in a theme selector must survive the round-trip unmangled.
    const w = globalThis as unknown as {
      window: { fileUtils: { isFile: () => Promise<boolean>, readFile: () => Promise<string> } }
    }
    w.window.fileUtils = { isFile: async() => true, readFile: async() => '.a > .b{color:red}' }

    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({ theme: 'mytheme.css' })

    expect(css).toContain('.a > .b{color:red}')
  })

  it('emits font-family/size/line-height rules into .markdown-body', async() => {
    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({ fontFamily: 'Foo', fontSize: 14, lineHeight: 1.6 })

    expect(css).toContain('font-family:"Noto Music","Noto Sans Math","Foo"')
    expect(css).toContain('"Noto Music","Noto Sans Math"')
    expect(css).toContain('font-size:14px;')
    expect(css).toContain('line-height:1.6;')
    expect(css).toContain('.hf-container{font-family:"Noto Music","Noto Sans Math","Foo"')
  })

  it('emits the font override AFTER theme CSS so "overwrite theme font" wins', async() => {
    // A selected export theme sets its own `.markdown-body { font-size/line-height/
    // font-family }`. The whole point of the "Overwrite theme font" toggle is that
    // the user's font wins over the theme — so the override rule must be emitted
    // AFTER the theme block (same specificity → later wins), otherwise the theme
    // silently clobbers the user's font size / line height / family.
    const w = globalThis as unknown as {
      window: { fileUtils: { isFile: () => Promise<boolean>, readFile: () => Promise<string> } }
    }
    w.window.fileUtils = {
      isFile: async() => true,
      readFile: async() => '.markdown-body{font-size:99px;line-height:9;font-family:"Theme";}'
    }

    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({
      theme: 'mytheme.css',
      fontFamily: 'Foo',
      fontSize: 14,
      lineHeight: 1.6
    })

    const themeAt = css.indexOf('font-size:99px')
    const overrideAt = css.indexOf('font-size:14px;')
    expect(themeAt).toBeGreaterThanOrEqual(0)
    expect(overrideAt).toBeGreaterThanOrEqual(0)
    // The user's override must come after the theme rule to win the cascade.
    expect(overrideAt).toBeGreaterThan(themeAt)
  })

  it('adds heading auto-numbering CSS when autoNumberingHeadings is set', async() => {
    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({ autoNumberingHeadings: true })

    expect(css).toContain('counter-reset')
    expect(css).toContain('h2:before')
  })

  it('hides front matter when showFrontMatter is false, not when true', async() => {
    const { getCssForOptions } = await loadPdf()
    const hidden = await getCssForOptions({ showFrontMatter: false })
    const shown = await getCssForOptions({ showFrontMatter: true })

    expect(hidden).toContain('pre.front-matter{display:none')
    expect(shown).not.toContain('pre.front-matter{display:none')
  })

  it('emits header/footer font-size rules when headerFooterFontSize is set', async() => {
    const { getCssForOptions } = await loadPdf()
    const css = await getCssForOptions({ headerFooterFontSize: 9 })

    expect(css).toContain('font-size: 9px;')
    expect(css).toContain('.page-header .hf-container')
  })

  it('wraps printable CSS in an @media print @page block by default', async() => {
    const { getCssForOptions } = await loadPdf()
    const printable = await getCssForOptions({})
    const styledHtml = await getCssForOptions({ type: 'styledHtml' })

    expect(printable).toContain('@media print{@page{')
    expect(styledHtml).not.toContain('@media print')
    expect(printable).toContain(':has(> .mu-page-break)')
    expect(styledHtml).not.toContain(':has(> .mu-page-break)')
  })
})

describe('getHtmlToc', () => {
  it('renders a "Table of Contents" title and excludes the top H1 by default', async() => {
    const { getHtmlToc } = await loadPdf()
    const toc = [
      { lvl: 1, content: 'Top', slug: 'top' },
      { lvl: 2, content: 'Sub', slug: 'sub' }
    ]
    const html = getHtmlToc(toc, {})

    expect(html).toContain('class="toc-title"')
    expect(html).toContain('Table of Contents')
    expect(html).not.toContain('href="#top"')
    expect(html).toContain('href="#sub"')
  })

  it('includes the top heading and honors a custom tocTitle', async() => {
    const { getHtmlToc } = await loadPdf()
    const toc = [
      { lvl: 1, content: 'Top', slug: 'top' },
      { lvl: 2, content: 'Sub', slug: 'sub' }
    ]
    const html = getHtmlToc(toc, { tocTitle: 'Contents', tocIncludeTopHeading: true })

    expect(html).toContain('Contents')
    expect(html).toContain('href="#top"')
    expect(html).toContain('href="#sub"')
  })

  it('clones its input — repeated calls are stable (the helper shifts internally)', async() => {
    const { getHtmlToc } = await loadPdf()
    const toc = [
      { lvl: 1, content: 'Top', slug: 'top' },
      { lvl: 2, content: 'Sub', slug: 'sub' }
    ]
    const first = getHtmlToc(toc, { tocIncludeTopHeading: true })
    const second = getHtmlToc(toc, { tocIncludeTopHeading: true })

    expect(second).toBe(first)
    expect(toc).toHaveLength(2)
    expect(toc[0]).toEqual({ lvl: 1, content: 'Top', slug: 'top' })
  })

  it('uses assigned export IDs even when they differ from the heading text', async() => {
    const { getHtmlToc } = await loadPdf()
    const toc = [
      { lvl: 2, content: 'Installation', slug: 'custom-id' },
      { lvl: 2, content: 'Installation', slug: 'installation-2' }
    ]
    const html = getHtmlToc(toc, { tocIncludeTopHeading: true })

    expect(html).toContain('href="#custom-id"')
    expect(html).toContain('href="#installation-2"')
  })

  it('renders the engine `contentHtml` for entries when present (#3110)', async() => {
    const { getHtmlToc } = await loadPdf()
    const html = getHtmlToc(
      [{ lvl: 2, content: 'Sub', contentHtml: '<strong>Sub</strong>', slug: 'sub' }],
      { tocIncludeTopHeading: true }
    )

    expect(html).toContain('<strong>Sub</strong>')
  })

  it('preserves inline diff styling while stripping unrelated classes and attributes', async() => {
    const { getHtmlToc } = await loadPdf()
    const html = getHtmlToc([{
      lvl: 2,
      slug: 'changes',
      content: 'added removed',
      contentHtml: '<ins class="idiff addition extra" onclick="alert(1)">added</ins> <del class="idiff deletion">removed</del> <span class="page-footer" style="color:red">plain</span>'
    }])
    const doc = new DOMParser().parseFromString(html, 'text/html')

    expect(doc.querySelector('.toc-container ins')?.className).toBe('idiff addition')
    expect(doc.querySelector('.toc-container del')?.className).toBe('idiff deletion')
    expect(doc.querySelector('.toc-container [onclick], .toc-container [style], .page-footer, .extra')).toBeNull()
  })

  it('returns an empty string when the TOC has no qualifying entries', async() => {
    const { getHtmlToc } = await loadPdf()
    expect(getHtmlToc([{ lvl: 1, content: 'Only', slug: 'only' }], {})).toBe('')
    expect(getHtmlToc([], {})).toBe('')
  })
})
