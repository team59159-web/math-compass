import { useEffect, useRef } from 'react';
import DOMPurify from 'dompurify';
import renderMathInElement from 'katex/contrib/auto-render';
import 'katex/dist/katex.min.css';

export default function AiMathContent({ content }: { content: string }) {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!container.current) {
            return;
        }
        const rendered = document.createElement('div');
        rendered.textContent = content;
        renderMathInElement(rendered, {
            delimiters: [
                { left: '\\[', right: '\\]', display: true },
                { left: '$$', right: '$$', display: true },
                { left: '\\(', right: '\\)', display: false },
                { left: '$', right: '$', display: false },
            ],
            throwOnError: false,
            trust: false,
            maxExpand: 1000,
            maxSize: 20,
        });

        const walker = document.createTreeWalker(
            rendered,
            NodeFilter.SHOW_TEXT,
        );
        const texts: Text[] = [];
        while (walker.nextNode()) {
            if (!walker.currentNode.parentElement?.closest('.katex')) {
                texts.push(walker.currentNode as Text);
            }
        }
        for (const text of texts) {
            const fragment = document.createDocumentFragment();
            let offset = 0;
            for (const match of text.data.matchAll(/\*\*([^*\n]+)\*\*/g)) {
                fragment.append(text.data.slice(offset, match.index));
                const strong = document.createElement('strong');
                strong.textContent = match[1];
                fragment.append(strong);
                offset = match.index + match[0].length;
            }
            if (offset > 0) {
                fragment.append(text.data.slice(offset));
                text.replaceWith(fragment);
            }
        }
        container.current.innerHTML = DOMPurify.sanitize(rendered.innerHTML);
    }, [content]);

    return (
        <div
            ref={container}
            className="ai-math-content break-words whitespace-pre-wrap [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden"
        />
    );
}
