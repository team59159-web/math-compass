import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Mathematics from '@tiptap/extension-mathematics';
import katex from 'katex';
import { createElement } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import QuestionContent from '../resources/js/lib/QuestionContent';
import QuestionEditor from '../resources/js/lib/QuestionEditor';
import AiMathContent from '../resources/js/lib/AiMathContent';
import clipboard from './ExamvedaQuestionClipboard.html?raw';
import {
    questionHtml,
    questionPasteHtml,
} from '../resources/js/lib/question-content';

const results: { name: string; passed: boolean; error?: string }[] = [];
const pendingTests: Promise<void>[] = [];

function test(name: string, run: () => void | Promise<void>): void {
    const previous = pendingTests.at(-1) ?? Promise.resolve();
    pendingTests.push(
        previous.then(run).then(
            () => {
                results.push({ name, passed: true });
            },
            (error: unknown) => {
                results.push({ name, passed: false, error: String(error) });
            },
        ),
    );
}

function assert(condition: unknown, message: string): asserts condition {
    if (!condition) {
        throw new Error(message);
    }
}

function parse(html: string): Document {
    return new DOMParser().parseFromString(html, 'text/html');
}

async function waitForRender(isReady: () => boolean): Promise<void> {
    for (let attempt = 0; attempt < 50; attempt++) {
        if (isReady()) {
            return;
        }
        await new Promise((resolve) => setTimeout(resolve, 20));
    }
    throw new Error('Rendered content did not become ready');
}

test('Examveda clipboard keeps bold prose and one inline fraction without layout breaks', () => {
    const output = parse(questionPasteHtml(clipboard));
    const equations = output.querySelectorAll('[data-latex]');

    assert(
        equations.length === 1,
        `Expected one equation, got ${equations.length}`,
    );
    assert(
        equations[0].getAttribute('data-type') === 'inline-math',
        'Equation should stay inline',
    );
    assert(
        equations[0].getAttribute('data-latex') ===
            'p\\times q=p+q+\\frac{p}{q}\\text{,}',
        'Fraction or operator was lost',
    );
    assert(
        output.querySelector('strong')?.textContent?.trim() === 'If',
        `Opening prose lost bold: ${output.body.innerHTML}`,
    );
    assert(
        Array.from(output.querySelectorAll('strong')).some((node) =>
            node.textContent?.includes('then the value of 8 × 2 is?'),
        ),
        'Ending prose lost bold',
    );
    assert(
        !output.querySelector('div, br, style, script, [style], .MathJax'),
        'Source layout or unsafe styles leaked',
    );
});

test('Examveda clipboard pastes into Tiptap and survives sanitized save and edit', () => {
    const createEditor = (content = ''): Editor =>
        new Editor({
            element: document.createElement('div'),
            extensions: [
                StarterKit,
                Mathematics.configure({
                    katexOptions: { throwOnError: false, trust: false },
                }),
            ],
            content,
            editorProps: { transformPastedHTML: questionPasteHtml },
        });
    const editor = createEditor();
    let reopened: Editor | undefined;
    try {
        editor.view.pasteHTML(clipboard);
        const saved = questionHtml(editor.getHTML());
        const output = parse(saved);
        assert(
            output.querySelectorAll('p').length === 1,
            'Question unexpectedly split into paragraphs',
        );
        assert(
            output.querySelectorAll('[data-latex]').length === 1,
            'Equation was dropped or duplicated',
        );
        assert(
            output.querySelector('strong')?.textContent?.trim() === 'If',
            'Tiptap lost bold',
        );
        reopened = createEditor(saved);
        assert(
            JSON.stringify(reopened.getJSON()) ===
                JSON.stringify(editor.getJSON()),
            'Editing changed saved content',
        );
        const latex =
            output.querySelector('[data-latex]')?.getAttribute('data-latex') ??
            '';
        const rendered = parse(
            katex.renderToString(latex, { throwOnError: false, trust: false }),
        );
        assert(
            rendered.querySelector('mfrac'),
            'Student equation does not render as a fraction',
        );
    } finally {
        editor.destroy();
        reopened?.destroy();
    }
});

test('inline source styles become supported semantic formatting before sanitization', () => {
    const output = parse(
        questionPasteHtml(
            '<span style="font-weight:700;font-style:italic;text-decoration:underline;position:fixed" onclick="alert(1)">Bold</span>',
        ),
    );

    assert(
        ['strong', 'em', 'u'].every(
            (tag) => output.querySelector(tag)?.textContent === 'Bold',
        ),
        `Supported formatting was lost: ${output.body.innerHTML}`,
    );
    assert(
        !output.querySelector('[style], [onclick]'),
        'Unsafe attributes survived',
    );
});

test('sanitization still removes executable content and unsafe links from pasted HTML', () => {
    const output = parse(
        questionPasteHtml(
            '<p><script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">Question</a><strong>Safe</strong></p>',
        ),
    );

    assert(
        !output.querySelector('script, img, [onerror], [href]'),
        'Executable markup survived',
    );
    assert(
        output.querySelector('strong')?.textContent === 'Safe',
        'Safe formatting was removed',
    );
});

test('native MathML fractions, roots and exponents convert into editable equations', () => {
    const output = parse(
        questionPasteHtml(
            '<p>Find <math><mfrac><msup><mi>x</mi><mn>2</mn></msup><msqrt><mn>3</mn></msqrt></mfrac></math></p>',
        ),
    );

    assert(
        output.querySelector('[data-latex]')?.getAttribute('data-latex') ===
            '\\frac{{x}^{2}}{\\sqrt{3}}',
        'MathML structure was lost',
    );
});

test('copied KaTeX content converts once without duplicate visible and accessible text', () => {
    const output = parse(
        questionPasteHtml(katex.renderToString('\\frac{1}{2}')),
    );

    assert(
        output.querySelectorAll('[data-latex]').length === 1,
        'KaTeX was duplicated',
    );
    assert(
        output.querySelector('[data-latex]')?.getAttribute('data-latex') ===
            '\\frac{1}{2}',
        'KaTeX source was lost',
    );
    assert(output.body.textContent === '', 'Rendered equation text leaked');
});

test('double-dollar equations inside prose remain inline while standalone equations stay blocks', () => {
    const inline = parse(questionPasteHtml('If $$\\frac{p}{q}$$ then solve.'));
    const block = parse(questionPasteHtml('$$\\frac{p}{q}$$'));

    assert(
        inline.querySelector('[data-type="inline-math"]'),
        'Inline equation became a block',
    );
    assert(
        block.querySelector('[data-type="block-math"]'),
        'Standalone equation lost block display',
    );
});

test('plain text keeps special characters and line breaks', () => {
    const output = parse(questionHtml('x < 5 & y > 2\n½ + ¼'));

    assert(output.querySelectorAll('br').length === 1, 'Line break was lost');
    assert(
        output.body.textContent === 'x < 5 & y > 2½ + ¼',
        'Special characters changed',
    );
});

test('MathJax clipboard without outer MathML metadata still preserves its fraction', () => {
    const copied = parse(clipboard);
    copied
        .querySelectorAll('[data-mathml]')
        .forEach((node) => node.removeAttribute('data-mathml'));

    const output = parse(questionPasteHtml(copied.body.innerHTML));

    assert(
        output.querySelectorAll('[data-latex]').length === 1,
        'Rendered MathJax was lost or duplicated',
    );
    assert(
        output.querySelector('[data-latex]')?.getAttribute('data-latex') ===
            'p\\times q=p+q+\\frac{p}{q}\\text{,}',
        'Metadata-free MathJax fraction was flattened',
    );
    assert(
        !output.querySelector('.mfrac, .MathJax'),
        'Source layout was preserved instead of an editable equation',
    );
});

test('a fraction-only option copied from inside a MathJax equation keeps its numerator and denominator', () => {
    const copied = parse(clipboard);
    const fraction = copied.querySelector('.mfrac');
    assert(fraction, 'Captured MathJax fraction is missing');
    const tokens = fraction.querySelectorAll('.mi');
    tokens[0].textContent = '1';
    tokens[1].textContent = 'x+4';
    const option = `<span class="mrow"><span class="mn">1</span><span class="mo">+</span>${fraction.outerHTML}</span>`;

    const output = parse(questionPasteHtml(option));
    const latex = output
        .querySelector('[data-latex]')
        ?.getAttribute('data-latex');

    assert(latex === '1+\\frac{1}{x+4}', 'Option fraction became linear text');
    assert(
        output.querySelectorAll('[data-latex]').length === 1,
        'Option equation was split',
    );
    assert(
        parse(katex.renderToString(latex)).querySelector('mfrac'),
        'Converted option does not render a fraction',
    );
});

test('shared question renderer hydrates without literal HTML and updates formatted content safely', async () => {
    const content = questionPasteHtml(clipboard);
    const markup = renderToString(createElement(QuestionContent, { content }));
    assert(
        !markup.includes('If') && !markup.includes('&lt;p'),
        'Server markup should defer rich HTML until client sanitization',
    );
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);
    const hydrationErrors: unknown[] = [];
    let root: Root | undefined;
    try {
        root = hydrateRoot(
            container,
            createElement(QuestionContent, { content }),
            {
                onRecoverableError: (error) => hydrationErrors.push(error),
            },
        );
        await new Promise((resolve) => setTimeout(resolve, 100));
        assert(
            hydrationErrors.length === 0,
            'Question renderer caused a hydration mismatch',
        );
        assert(
            container.querySelector('strong')?.textContent?.trim() === 'If',
            'Hydrated question lost bold text',
        );
        assert(
            container.querySelector('.katex mfrac'),
            'Hydrated question lost the fraction',
        );
        assert(
            !container.textContent?.includes('<strong>'),
            'HTML tags are visible as text',
        );

        root.render(
            createElement(QuestionContent, {
                content:
                    '<p><strong>Updated</strong><br>Next line<img src=x onerror="alert(1)"></p>',
            }),
        );
        await new Promise((resolve) => setTimeout(resolve, 100));
        assert(
            container.querySelector('strong')?.textContent === 'Updated',
            'Updated question did not render',
        );
        assert(
            container.querySelector('br') && !container.querySelector('img'),
            'Updated question was not sanitized or lost line breaks',
        );
    } finally {
        root?.unmount();
        container.remove();
    }
});

test('option editors keep independent formatted values and allow optional E to be cleared', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const values: Record<string, string> = {
        A: '<p><strong>First</strong></p>',
        B: '<p><span data-type="inline-math" data-latex="\\frac{1}{2}"></span></p>',
        C: '3',
        D: '4',
        E: '',
    };
    const renderEditors = (): void =>
        root.render(
            createElement(
                'div',
                {},
                ...Object.entries(values).map(([label, value]) =>
                    createElement(QuestionEditor, {
                        key: label,
                        label: `Option ${label}`,
                        compact: true,
                        required: label !== 'E',
                        value,
                        onChange: (html) => {
                            values[label] = html;
                        },
                    }),
                ),
            ),
        );
    const option = (label: string): HTMLElement & { editor: Editor } => {
        const element = container.querySelector<
            HTMLElement & { editor: Editor }
        >(`[role="textbox"][aria-label="Option ${label}"]`);
        assert(element, `Option ${label} editor is missing`);
        return element;
    };
    try {
        renderEditors();
        await new Promise((resolve) => setTimeout(resolve, 150));
        assert(
            container.querySelectorAll('[role="textbox"]').length === 5,
            'Expected all five option editors',
        );
        assert(
            option('A').getAttribute('aria-required') === 'true',
            'Option A must remain required',
        );
        assert(
            option('E').getAttribute('aria-required') === 'false',
            'Option E must remain optional',
        );
        assert(
            option('A').querySelector('strong')?.textContent === 'First',
            'Existing option bold formatting was lost',
        );
        assert(
            option('B').querySelector('.katex mfrac'),
            'Existing option fraction was lost',
        );

        const copiedOption = parse(clipboard);
        const fraction = copiedOption.querySelector('.mfrac');
        assert(fraction, 'Captured fraction for option paste is missing');
        const tokens = fraction.querySelectorAll('.mi');
        tokens[0].textContent = '1';
        tokens[1].textContent = 'x+4';
        option('A').editor.commands.clearContent();
        const data = new DataTransfer();
        data.setData(
            'text/html',
            `<span class="mrow"><span class="mn">1</span><span class="mo">+</span>${fraction.outerHTML}</span>`,
        );
        data.setData('text/plain', '1+1x+4');
        option('A').dispatchEvent(
            new ClipboardEvent('paste', {
                clipboardData: data,
                bubbles: true,
                cancelable: true,
            }),
        );
        await new Promise((resolve) => setTimeout(resolve, 50));
        assert(
            values.A.includes('data-latex="1+\\frac{1}{x+4}"'),
            'Option paste event flattened the fraction',
        );
        assert(
            option('A').querySelector('.katex mfrac'),
            'Pasted option fraction is not displayed',
        );

        option('E').editor.view.pasteHTML(
            '<p><strong>Fifth</strong> <span data-type="inline-math" data-latex="\\frac{3}{4}"></span></p>',
        );
        await new Promise((resolve) => setTimeout(resolve, 50));
        assert(
            values.E.includes('<strong>Fifth</strong>') &&
                values.E.includes('data-latex'),
            'Formatted option was not sent to form state',
        );
        assert(
            values.A.includes('data-latex="1+\\frac{1}{x+4}"') &&
                values.C === '3',
            'Editing one option changed another',
        );

        option('E').editor.commands.clearContent();
        assert(
            values.E === '',
            'Cleared optional option must submit an empty string',
        );
        values.B =
            '<p><strong>Updated</strong> <span data-type="inline-math" data-latex="\\frac{2}{3}"></span></p>';
        renderEditors();
        await new Promise((resolve) => setTimeout(resolve, 100));
        assert(
            option('B').querySelector('strong')?.textContent === 'Updated',
            'Editing an existing option did not restore the new content',
        );
        assert(
            option('B').editor.getHTML().includes('\\frac{2}{3}'),
            'Updated option equation changed',
        );
    } finally {
        root.unmount();
        container.remove();
    }
});

test('AI solution renders bold prose, multiline equations and fractions and safely updates legacy responses', async () => {
    const content =
        '**Result**\nInline \\(\\frac{1}{x}\\) and $x^2$.\n\\[\n\\frac{x+1}{x}\\times\\frac{x+4}{x+1}=\\frac{x+4}{x}\n\\]\n$$\\frac{3}{4}$$';
    const markup = renderToString(createElement(AiMathContent, { content }));
    const container = document.createElement('div');
    container.innerHTML = markup;
    document.body.append(container);
    const errors: unknown[] = [];
    const root = hydrateRoot(
        container,
        createElement(AiMathContent, { content }),
        {
            onRecoverableError: (error) => errors.push(error),
        },
    );
    try {
        await waitForRender(() =>
            Boolean(
                container.querySelector('.ai-math-content')?.hasChildNodes(),
            ),
        );
        assert(
            errors.length === 0,
            'AI math renderer caused a hydration mismatch',
        );
        assert(
            container.querySelector('strong')?.textContent === 'Result',
            'AI bold emphasis was not rendered',
        );
        assert(
            container.querySelectorAll('.katex').length === 4,
            'AI math delimiters were not all rendered',
        );
        assert(
            container.querySelectorAll('.katex-display').length === 2,
            'Display equations did not stay on separate lines',
        );
        assert(
            container.querySelectorAll('mfrac').length === 5,
            'AI fractions were not rendered',
        );
        assert(
            container.textContent?.includes('\nInline'),
            'Prose line breaks were lost',
        );

        const legacy = 'Simplify (x+4)/x.\nKeep this explanation readable.';
        root.render(createElement(AiMathContent, { content: legacy }));
        await waitForRender(() => container.textContent === legacy);
        assert(
            container.textContent === legacy,
            'Legacy plain text was changed',
        );
        assert(
            !container.querySelector('.katex, strong'),
            'Previous response markup was left behind',
        );
    } finally {
        root.unmount();
        container.remove();
    }
});

test('AI solution never executes response HTML or trusted LaTeX and keeps invalid maths readable', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    const content =
        '<script>alert(1)</script><img src=x onerror="alert(1)"> **Safe** \\(\\href{javascript:alert(1)}{click}\\) and \\(\\frac{1}\\).';
    try {
        root.render(createElement(AiMathContent, { content }));
        await waitForRender(() =>
            Boolean(
                container.querySelector('.ai-math-content')?.hasChildNodes(),
            ),
        );
        assert(
            !container.querySelector('script, img, a, [onclick], [onerror]'),
            'AI content introduced executable HTML',
        );
        assert(
            container.querySelector('strong')?.textContent === 'Safe',
            `Safe prose disappeared after malformed maths: ${container.innerHTML}`,
        );
        assert(
            container.textContent?.includes('<script>alert(1)</script>'),
            'Response HTML should remain inert text',
        );
        assert(
            container.textContent?.includes('\\frac{1}'),
            'Invalid maths did not stay readable',
        );
    } finally {
        root.unmount();
        container.remove();
    }
});

void Promise.all(pendingTests).then(() => {
    document.body.replaceChildren();
    const report = document.createElement('pre');
    report.id = 'question-paste-results';
    report.textContent = JSON.stringify(
        {
            passed: results.filter((result) => result.passed).length,
            total: results.length,
            results,
        },
        null,
        2,
    );
    document.body.append(report);
});
