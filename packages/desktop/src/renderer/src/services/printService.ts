// The editor stays mounted during printing. Chromium resolves duplicate ids
// against the hidden editor first, leaving PDF links without a destination.
const isolatePrintAnchors = (container: HTMLElement): void => {
  const targets = new Map<string, string>()
  const ids = new Set(Array.from(container.querySelectorAll('[id]'), element => element.id))
  for (const anchor of container.querySelectorAll('a[id]')) {
    const id = anchor.id
    if (!id || !document.getElementById(id) || targets.has(id)) continue
    let printId = 'mt-print-' + id
    while (ids.has(printId) || document.getElementById(printId)) printId = 'mt-' + printId
    ids.add(printId)
    targets.set(id, printId)
    anchor.id = printId
  }
  if (!targets.size) return
  for (const link of container.querySelectorAll('a[href^="#"]')) {
    const fragment = (link.getAttribute('href') ?? '').slice(1)
    let id = fragment
    try {
      id = decodeURIComponent(fragment)
    } catch {
      // A literal percent sign can be part of an HTML id.
    }
    const target = targets.get(id) ?? targets.get(fragment)
    if (target) link.setAttribute('href', '#' + target)
  }
}

class MarkdownPrint {
  private container: HTMLElement | null = null

  /**
   * Prepare document export and append a hidden print container to the window.
   * Everything outside of this hidden print container will be hidden with display: none.
   *
   * @param html HTML string from `exportStyledHTML`, whose local images the
   *   engine has already resolved to `file://` URLs (GH#678).
   * @param dir Text direction to mirror onto the container. `innerHTML` drops
   *   the exporter's outer `<html dir=…>` shell and the container is a sibling
   *   of `.editor-wrapper`, so RTL documents print LTR unless we set it here
   *   (#4833). LTR is the default and stays implicit.
   */
  async renderMarkdown(html: string, dir?: string): Promise<void> {
    this.clearup()
    const printContainer = document.createElement('article')
    printContainer.classList.add('print-container')
    if (dir === 'rtl' || dir === 'auto') {
      printContainer.setAttribute('dir', dir)
    }
    this.container = printContainer
    printContainer.innerHTML = html
    isolatePrintAnchors(printContainer)

    document.body.appendChild(printContainer)
    // The print container is hidden on screen, so layout does not request its fonts.
    await Promise.all([
      document.fonts.load('16px "Noto Music"', '𝅗𝅥𝅘𝅥𝅯'),
      document.fonts.load('16px "Noto Sans Math"', '⏜⏝')
    ])
    await document.fonts.ready
  }

  clearup(): void {
    if (this.container) {
      this.container.remove()
    }
  }
}

export default MarkdownPrint
