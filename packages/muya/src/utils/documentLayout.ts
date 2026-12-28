// Only interpret a complete HTML block, never a substring in prose or code.
export function isPageBreak(html: string): boolean {
    return /^<!--\s*pagebreak\s*-->$/i.test(html.trim());
}

// Both the editor and marked expose type and raw. A line break, explicit HTML
// sizing or caption is deliberate layout and should keep its normal flow.
export function isImageRow(tokens: readonly { type: string; raw: string }[]): boolean {
    let count = 0;
    for (const token of tokens) {
        if (token.type === 'image' || token.type === 'reference_image')
            count++;
        else if (token.type !== 'text' || !/^[ \t]*$/.test(token.raw))
            return false;
    }
    return count > 1;
}
