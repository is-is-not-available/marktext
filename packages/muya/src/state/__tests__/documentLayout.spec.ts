// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';
import { MarkdownToHtml } from '../markdownToHtml';

const render = (markdown: string) => new MarkdownToHtml(markdown).renderHtml();

describe('manual page breaks and image rows', () => {
    it('preserves a standalone page break and a linked heading through sanitization', async () => {
        const html = await render('[Next](#next)\n\n<!-- pagebreak -->\n\n# <a id="next"></a>Next');
        expect(html).toContain('href="#next"');
        expect(html).toContain('<div class="mu-page-break"></div>');
        expect(html).toContain('<a id="next"></a>Next');
    });

    it('leaves inline comments and fenced examples alone', async () => {
        const html = await render('one <!-- pagebreak --> two\n\n~~~html\n<!-- pagebreak -->\n~~~\n\n<!-- other -->');
        expect(html).not.toContain('mu-page-break');
        expect(html).toContain('one  two');
        expect(html).toContain('pagebreak');
    });

    it('groups adjacent images but keeps captions, line breaks and sized HTML in normal flow', async () => {
        const html = await render([
            '![a][ref] ![b](b.png)',
            'caption ![a][ref] ![b](b.png)',
            '![a][ref]\n![b](b.png)',
            '![a][ref] <img src="b.png" width="60">',
            '[ref]: data:image/png;base64,AAAA',
        ].join('\n\n'));
        expect(html.match(/class="mu-image-row"/g)).toHaveLength(1);
        expect(html).toContain('<p class="mu-image-row"><img');
        expect(html).toContain('width="60"');
        expect(html.match(/<img /g)).toHaveLength(8);
    });
});
