// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CLASS_NAMES } from '../../config';
import { Muya } from '../../muya';

const bootedMuyas: Muya[] = [];

beforeEach(() => {
    (window as unknown as { MUYA_VERSION?: string }).MUYA_VERSION = 'test';
});

afterEach(() => {
    while (bootedMuyas.length)
        bootedMuyas.pop()!.destroy();
    document.body.innerHTML = '';
    delete (window as unknown as { MUYA_VERSION?: string }).MUYA_VERSION;
});

function boot(markdown: string): Muya {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const muya = new Muya(host, { markdown } as ConstructorParameters<typeof Muya>[1]);
    muya.init();
    bootedMuyas.push(muya);
    return muya;
}

describe('inline <br> marker', () => {
    it('collapses the literal marker while keeping a real <br> line break', () => {
        const muya = boot('Line 1<br/>Line 2');
        const wrapper = muya.domNode.querySelector<HTMLElement>(
            `span.${CLASS_NAMES.MU_HTML_TAG}`,
        )!;
        const marker = wrapper.querySelector<HTMLElement>(
            `span.${CLASS_NAMES.MU_HIDE}`,
        )!;

        expect(marker.textContent).toBe('<br/>');
        expect(marker.classList.contains(CLASS_NAMES.MU_OUTPUT_REMOVE)).toBe(true);
        expect(marker.querySelector('br')).toBeNull();
        expect(wrapper.querySelector('br')).not.toBeNull();
    });

    it('reveals the marker once the caret sits inside the <br> token', () => {
        const muya = boot('Line 1<br/>Line 2');
        muya.editor.scrollPage!.firstContentInDescendant()!.setCursor(7, 7, true);

        const wrapper = muya.domNode.querySelector<HTMLElement>(
            `span.${CLASS_NAMES.MU_HTML_TAG}`,
        )!;
        const marker = wrapper.querySelector<HTMLElement>(
            `span.${CLASS_NAMES.MU_HTML_TAG}.${CLASS_NAMES.MU_OUTPUT_REMOVE}`,
        )!;

        expect(marker.textContent).toBe('<br/>');
        expect(marker.classList.contains(CLASS_NAMES.MU_HIDE)).toBe(false);
    });
});

describe('document layout in the editor', () => {
    it('hides empty fragment markup and keeps the id and editable source', () => {
        const source = '# <a id="part-2"></a>Part two\n';
        const muya = boot(source);
        const anchor = muya.domNode.querySelector('a#part-2')!;
        expect(anchor.previousElementSibling?.classList.contains('mu-hide')).toBe(true);
        expect(anchor.nextElementSibling?.classList.contains('mu-hide')).toBe(true);
        muya.editor.scrollPage!.firstContentInDescendant()!.setCursor(6, 6, true);
        expect(muya.domNode.querySelector('.mu-html-tag')?.textContent).toContain('id="part-2"');
        expect(muya.getMarkdown()).toBe(source);
    });

    it('clips embedded image definitions without changing the source or ordinary links', () => {
        const definition = '[ref]: data:image/png;base64,AAAA "example"';
        const source = `[site]: https://example.org/\n\n${definition}\n`;
        const muya = boot(source);
        const urls = muya.domNode.querySelectorAll('.mu-embedded-image-url');
        expect(urls).toHaveLength(1);
        expect(urls[0].textContent).toContain('data:image/png;base64,AAAA');
        muya.editor.scrollPage!.lastContentInDescendant()!.setCursor(14, 14, true);
        expect(muya.domNode.querySelector('.mu-embedded-image-url')).toBeNull();
        expect(muya.getMarkdown()).toBe(source);
    });

    it('marks just the standalone page break for preview', () => {
        const muya = boot('first\n\n<!-- pagebreak -->\n\n<!-- other -->\n\nsecond');
        expect(muya.domNode.querySelectorAll('.mu-html-preview.mu-page-break')).toHaveLength(1);
        expect(muya.getMarkdown()).toContain('<!-- pagebreak -->');
    });
});
