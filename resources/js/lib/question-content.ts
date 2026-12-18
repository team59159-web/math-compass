import DOMPurify from 'dompurify';

export function questionHtml(content: string): string {
    if (typeof window === 'undefined') {
        return content
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\r?\n/g, '<br>');
    }
    const html =
        /<\/?(?:p|div|span|strong|em|b|i|u|s|br|h[1-6]|ul|ol|li|blockquote|pre|code|sub|sup|math)\b/i.test(
            content,
        )
            ? content
            : content
                  .replace(/&/g, '&amp;')
                  .replace(/</g, '&lt;')
                  .replace(/>/g, '&gt;')
                  .replace(/\r?\n/g, '<br>');

    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
            'p',
            'div',
            'span',
            'strong',
            'em',
            'b',
            'i',
            'u',
            's',
            'br',
            'h1',
            'h2',
            'h3',
            'h4',
            'h5',
            'h6',
            'ul',
            'ol',
            'li',
            'blockquote',
            'pre',
            'code',
            'sub',
            'sup',
            'a',
            'hr',
        ],
        ALLOWED_ATTR: ['href', 'start', 'data-type', 'data-latex'],
        ALLOW_DATA_ATTR: false,
    });
}

export function questionPlainText(content: string): string {
    if (typeof window === 'undefined') {
        return content;
    }
    const document = new DOMParser().parseFromString(
        questionHtml(content),
        'text/html',
    );
    document.querySelectorAll('[data-latex]').forEach((node) => {
        node.textContent = node.getAttribute('data-latex');
    });
    return document.body.textContent ?? '';
}

function mathMlLatex(element: Element, depth = 0): string | null {
    if (depth > 100) {
        return null;
    }
    const children = Array.from(element.children);
    const parts = children.map((child) => mathMlLatex(child, depth + 1));
    if (parts.includes(null)) {
        return null;
    }
    const joined = parts.join('');
    const text = element.textContent ?? '';
    const escapeText = (value: string): string =>
        value.replace(/[\\{}%&#_$^~]/g, (character) => {
            if (character === '\\') {
                return '\\backslash{}';
            }
            if (character === '^') {
                return '\\textasciicircum{}';
            }
            if (character === '~') {
                return '\\textasciitilde{}';
            }
            return `\\${character}`;
        });

    switch (element.localName) {
        case 'math':
        case 'mrow':
        case 'mstyle':
        case 'mpadded':
        case 'mtd':
            return joined;
        case 'mi':
        case 'mn':
            return escapeText(text);
        case 'mo': {
            const operators: Record<string, string> = {
                '×': '\\times ',
                '÷': '\\div ',
                '−': '-',
                '≤': '\\le ',
                '≥': '\\ge ',
                '≠': '\\ne ',
                '±': '\\pm ',
                '∞': '\\infty ',
                '∑': '\\sum ',
                '∏': '\\prod ',
                '∫': '\\int ',
                '\u2061': '',
                '\u2062': '',
            };
            return operators[text] ?? escapeText(text);
        }
        case 'mtext':
        case 'ms':
            return `\\text{${escapeText(text)}}`;
        case 'mfrac':
            return parts.length === 2
                ? `\\frac{${parts[0]}}{${parts[1]}}`
                : null;
        case 'msup':
            return parts.length === 2 ? `{${parts[0]}}^{${parts[1]}}` : null;
        case 'msub':
            return parts.length === 2 ? `{${parts[0]}}_{${parts[1]}}` : null;
        case 'msubsup':
            return parts.length === 3
                ? `{${parts[0]}}_{${parts[1]}}^{${parts[2]}}`
                : null;
        case 'msqrt':
            return `\\sqrt{${joined}}`;
        case 'mroot':
            return parts.length === 2
                ? `\\sqrt[${parts[1]}]{${parts[0]}}`
                : null;
        case 'mspace':
            return ' ';
        default:
            return null;
    }
}

function pasteEquation(
    document: Document,
    latex: string,
    block = false,
): HTMLElement {
    const node = document.createElement(block ? 'div' : 'span');
    node.setAttribute('data-type', block ? 'block-math' : 'inline-math');
    node.setAttribute('data-latex', latex);
    return node;
}

function mathJaxHtmlLatex(element: Element, depth = 0): string | null {
    if (depth > 100) {
        return null;
    }
    if (element.matches('.MJX_Assistive_MathML, .MJXp-rule')) {
        return '';
    }
    const type = Array.from(element.classList)
        .map((name) => name.replace(/^MJXp-/, ''))
        .find((name) =>
            [
                'mi',
                'mn',
                'mo',
                'mtext',
                'mfrac',
                'msup',
                'msub',
                'msubsup',
            ].includes(name),
        );
    if (type && ['mi', 'mn', 'mo', 'mtext'].includes(type)) {
        const token = element.ownerDocument.createElementNS(
            'http://www.w3.org/1998/Math/MathML',
            type,
        );
        token.textContent = element.textContent;
        return mathMlLatex(token);
    }
    if (type && ['mfrac', 'msup', 'msub', 'msubsup'].includes(type)) {
        let branches = Array.from(element.children).filter((child) =>
            child.textContent?.trim(),
        );
        while (branches.length === 1 && branches[0].children.length > 0) {
            branches = Array.from(branches[0].children).filter((child) =>
                child.textContent?.trim(),
            );
        }
        const parts = branches.map((child) =>
            mathJaxHtmlLatex(child, depth + 1),
        );
        if (parts.includes(null)) {
            return null;
        }
        if (type === 'mfrac' && parts.length === 2) {
            return `\\frac{${parts[0]}}{${parts[1]}}`;
        }
        if (type === 'msup' && parts.length === 2) {
            return `{${parts[0]}}^{${parts[1]}}`;
        }
        if (type === 'msub' && parts.length === 2) {
            return `{${parts[0]}}_{${parts[1]}}`;
        }
        if (type === 'msubsup' && parts.length === 3) {
            return `{${parts[0]}}_{${parts[1]}}^{${parts[2]}}`;
        }
        return null;
    }
    const parts = Array.from(element.children).map((child) =>
        mathJaxHtmlLatex(child, depth + 1),
    );
    if (parts.includes(null)) {
        return null;
    }
    return parts.join('');
}

export function questionPasteHtml(html: string): string {
    const document = new DOMParser().parseFromString(html, 'text/html');
    document.querySelectorAll('[data-mathml]').forEach((equation) => {
        const mathDocument = new DOMParser().parseFromString(
            equation.getAttribute('data-mathml') ?? '',
            'application/xml',
        );
        const latex = mathMlLatex(mathDocument.documentElement);
        if (latex !== null) {
            const wrapper =
                equation.closest<HTMLElement>('.MathJax_Display') ?? equation;
            const block =
                wrapper instanceof HTMLElement &&
                wrapper.classList.contains('MathJax_Display') &&
                wrapper.style.display !== 'inline';
            wrapper.replaceWith(pasteEquation(document, latex, block));
        }
    });
    document.querySelectorAll('script[type^="math/tex"]').forEach((script) => {
        const previous = script.previousElementSibling;
        if (previous?.hasAttribute('data-latex')) {
            script.remove();
        } else {
            const equation = pasteEquation(document, script.textContent ?? '');
            if (previous?.matches('.MathJax_Display, .MathJax')) {
                previous.replaceWith(equation);
                script.remove();
            } else {
                script.replaceWith(equation);
            }
        }
    });
    document
        .querySelectorAll('annotation[encoding="application/x-tex"]')
        .forEach((annotation) => {
            const equation =
                annotation.closest('.katex') ?? annotation.closest('math');
            if (equation) {
                const wrapper = equation.closest('.katex-display') ?? equation;
                wrapper.replaceWith(
                    pasteEquation(
                        document,
                        annotation.textContent ?? '',
                        wrapper.classList.contains('katex-display'),
                    ),
                );
            }
        });
    document.querySelectorAll('math').forEach((equation) => {
        const latex = mathMlLatex(equation);
        if (latex !== null) {
            equation.replaceWith(
                pasteEquation(
                    document,
                    latex,
                    equation.getAttribute('display') === 'block',
                ),
            );
        }
    });
    document
        .querySelectorAll(
            '.MathJax, .math, .MJXp-math, .mrow, .mfrac, .MJXp-mfrac',
        )
        .forEach((equation) => {
            if (
                !document.body.contains(equation) ||
                equation.closest('[data-latex]')
            ) {
                return;
            }
            const latex = mathJaxHtmlLatex(equation);
            if (latex?.trim()) {
                const wrapper =
                    equation.closest<HTMLElement>(
                        '.MathJax_Display, .MathJax_Preview',
                    ) ?? equation;
                const block =
                    wrapper instanceof HTMLElement &&
                    wrapper.classList.contains('MathJax_Display') &&
                    wrapper.style.display !== 'inline';
                wrapper.replaceWith(pasteEquation(document, latex, block));
            }
        });
    document
        .querySelectorAll(
            '.MathJax_Preview, .MJX_Assistive_MathML, script, style',
        )
        .forEach((node) => node.remove());
    document.querySelectorAll<HTMLElement>('[style]').forEach((element) => {
        const marks: string[] = [];
        const weight = element.style.fontWeight;
        if (weight === 'bold' || Number.parseInt(weight, 10) >= 600) {
            marks.push('strong');
        }
        if (element.style.fontStyle === 'italic') {
            marks.push('em');
        }
        const decoration = `${element.style.textDecoration} ${element.style.textDecorationLine}`;
        if (decoration.includes('underline')) {
            marks.push('u');
        }
        if (decoration.includes('line-through')) {
            marks.push('s');
        }
        if (element.style.verticalAlign === 'super') {
            marks.push('sup');
        }
        if (element.style.verticalAlign === 'sub') {
            marks.push('sub');
        }
        for (const tag of marks) {
            const mark = document.createElement(tag);
            mark.append(...element.childNodes);
            element.append(mark);
        }
    });
    const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
    );
    const texts: Text[] = [];
    while (walker.nextNode()) {
        texts.push(walker.currentNode as Text);
    }
    for (const text of texts) {
        if (
            text.parentElement?.closest(
                '[data-latex], pre, code, script, style',
            )
        ) {
            continue;
        }
        const pattern =
            /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g;
        const fragment = document.createDocumentFragment();
        let offset = 0;
        for (const match of text.data.matchAll(pattern)) {
            fragment.append(text.data.slice(offset, match.index));
            const surroundsEquation =
                text.data.slice(0, match.index).trim() !== '' ||
                text.data.slice(match.index + match[0].length).trim() !== '';
            const node = pasteEquation(
                document,
                match[1] ?? match[2] ?? match[3] ?? match[4],
                Boolean(match[1] || match[2]) && !surroundsEquation,
            );
            fragment.append(node);
            offset = match.index + match[0].length;
        }
        if (offset > 0) {
            fragment.append(text.data.slice(offset));
            text.replaceWith(fragment);
        }
    }
    return questionHtml(document.body.innerHTML);
}
