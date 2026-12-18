import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Mathematics from '@tiptap/extension-mathematics';
import katex from 'katex';
import { createElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import QuestionContent from '../resources/js/lib/QuestionContent';
import clipboard from './ExamvedaQuestionClipboard.html?raw';
import {
    questionHtml,
    questionPasteHtml,
} from '../resources/js/lib/question-content';

const results: { name: string; passed: boolean; error?: string }[] = [];
const pendingTests: Promise<void>[] = [];

function test(name: string, run: () => void | Promise<void>): void {
    pendingTests.push(
        Promise.resolve()
            .then(run)
            .then(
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
