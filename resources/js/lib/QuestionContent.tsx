import { useEffect, useRef } from 'react';
import katex from 'katex';
import DOMPurify from 'dompurify';
import { questionHtml } from './question-content';
import 'katex/dist/katex.min.css';

export default function QuestionContent({ content }: { content: string }) {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!container.current) {
            return;
        }
        container.current.innerHTML = questionHtml(content);
        container.current
            .querySelectorAll<HTMLElement>('[data-latex]')
            .forEach((node) => {
                node.innerHTML = DOMPurify.sanitize(
                    katex.renderToString(node.dataset.latex ?? '', {
                        displayMode: node.dataset.type === 'block-math',
                        throwOnError: false,
                        trust: false,
                        maxExpand: 1000,
                    }),
                );
            });
    }, [content]);

    return <div ref={container} className="question-rich-content" />;
}
