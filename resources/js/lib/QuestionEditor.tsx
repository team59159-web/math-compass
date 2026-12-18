import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Mathematics from '@tiptap/extension-mathematics';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { useEffect } from 'react';
import { questionHtml, questionPasteHtml } from './question-content';
import 'katex/dist/katex.min.css';

export default function QuestionEditor({
    value,
    onChange,
    label = 'Question',
    required = true,
    compact = false,
}: {
    value: string;
    onChange: (value: string) => void;
    label?: string;
    required?: boolean;
    compact?: boolean;
}) {
    const editor = useEditor({
        immediatelyRender: false,
        extensions: [
            StarterKit,
            Subscript,
            Superscript,
            Mathematics.configure({
                katexOptions: {
                    throwOnError: false,
                    trust: false,
                    maxExpand: 1000,
                },
                inlineOptions: {
                    onClick: (node, position) => {
                        const latex = window.prompt(
                            'Edit equation (LaTeX)',
                            node.attrs.latex,
                        );
                        if (latex !== null) {
                            editor
                                ?.chain()
                                .focus()
                                .setNodeSelection(position)
                                .updateInlineMath({ latex })
                                .run();
                        }
                    },
                },
                blockOptions: {
                    onClick: (node, position) => {
                        const latex = window.prompt(
                            'Edit equation (LaTeX)',
                            node.attrs.latex,
                        );
                        if (latex !== null) {
                            editor
                                ?.chain()
                                .focus()
                                .setNodeSelection(position)
                                .updateBlockMath({ latex })
                                .run();
                        }
                    },
                },
            }),
        ],
        content: questionHtml(value),
        onUpdate: ({ editor }) =>
            onChange(editor.isEmpty ? '' : questionHtml(editor.getHTML())),
        editorProps: {
            attributes: {
                role: 'textbox',
                'aria-label': label,
                'aria-required': String(required),
                'aria-multiline': 'true',
                class: `question-rich-content ${compact ? 'min-h-20 font-semibold' : 'min-h-32'} px-4 py-3 outline-none`,
            },
            transformPastedHTML: questionPasteHtml,
            handlePaste: (_view, event) => {
                if (event.clipboardData?.getData('text/html')) {
                    return false;
                }
                const text = event.clipboardData?.getData('text/plain');
                if (!text) {
                    return false;
                }
                const escaped = text
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/\r?\n/g, '<br>');
                editor?.commands.insertContent(questionPasteHtml(escaped), {
                    parseOptions: { preserveWhitespace: 'full' },
                });
                return true;
            },
        },
    });
    useEditorState({ editor, selector: ({ editor }) => editor?.state });

    useEffect(() => {
        if (
            editor &&
            questionHtml(value) !== questionHtml(editor.getHTML()) &&
            !(editor.isEmpty && value === '')
        ) {
            editor.commands.setContent(questionHtml(value), {
                emitUpdate: false,
            });
        }
    }, [editor, value]);

    if (!editor) {
        return null;
    }

    const buttons = [
        {
            label: 'Bold',
            active: editor.isActive('bold'),
            run: () => editor.chain().focus().toggleBold().run(),
        },
        {
            label: 'Italic',
            active: editor.isActive('italic'),
            run: () => editor.chain().focus().toggleItalic().run(),
        },
        {
            label: 'Underline',
            active: editor.isActive('underline'),
            run: () => editor.chain().focus().toggleUnderline().run(),
        },
        {
            label: 'Subscript',
            active: editor.isActive('subscript'),
            run: () => editor.chain().focus().toggleSubscript().run(),
        },
        {
            label: 'Superscript',
            active: editor.isActive('superscript'),
            run: () => editor.chain().focus().toggleSuperscript().run(),
        },
        {
            label: 'Bullet list',
            active: editor.isActive('bulletList'),
            run: () => editor.chain().focus().toggleBulletList().run(),
        },
        {
            label: 'Numbered list',
            active: editor.isActive('orderedList'),
            run: () => editor.chain().focus().toggleOrderedList().run(),
        },
        {
            label: 'Equation',
            active: false,
            run: () => {
                const latex = window.prompt(
                    'Equation (LaTeX), e.g. \\frac{1}{2}',
                );
                if (latex?.trim()) {
                    editor.chain().focus().insertInlineMath({ latex }).run();
                }
            },
        },
        {
            label: 'Undo',
            active: false,
            run: () => editor.chain().focus().undo().run(),
        },
        {
            label: 'Redo',
            active: false,
            run: () => editor.chain().focus().redo().run(),
        },
    ];

    return (
        <div className="rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] text-sm text-[#211B2D] focus-within:border-[#713D78]">
            <div
                role="toolbar"
                aria-label={`${label} formatting`}
                className="flex flex-wrap gap-1 border-b border-[#E3D7E4] p-2"
            >
                {buttons.map((button) => (
                    <button
                        key={button.label}
                        type="button"
                        aria-pressed={button.active}
                        className={`rounded px-2 py-1 ${button.active ? 'bg-[#713D78] text-white' : 'hover:bg-[#E3D7E4]'}`}
                        onClick={button.run}
                    >
                        {button.label}
                    </button>
                ))}
            </div>
            <EditorContent editor={editor} />
        </div>
    );
}
