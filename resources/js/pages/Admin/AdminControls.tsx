import { Head, router, usePage } from '@inertiajs/react';
import axios from 'axios';
import {
    useEffect,
    useState,
    type ChangeEvent,
    type FormEvent,
    type SelectHTMLAttributes,
} from 'react';

import {
    destroy as destroyQuestion,
    store as storeQuestion,
    update as updateQuestion,
} from '@/actions/App/Http/Controllers/QuestionController';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';

type IconProps = {
    className?: string;
};

function Icon({
    children,
    className = 'h-5 w-5',
}: IconProps & { children: React.ReactNode }) {
    return (
        <svg
            aria-hidden="true"
            className={`dashboard-icon ${className}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
        >
            {children}
        </svg>
    );
}

function FieldLabel({
    children,
    required = false,
}: {
    children: React.ReactNode;
    required?: boolean;
}) {
    return (
        <label className="field-label block text-sm font-semibold text-[#211B2D]">
            {children}
            {required && (
                <span className="required-mark ml-1 text-red-500">*</span>
            )}
        </label>
    );
}

function Input({
    placeholder,
    type = 'text',
    value,
    onChange,
    required = false,
    min,
    max,
    pattern,
    maxLength,
}: {
    placeholder: string;
    type?: string;
    value?: string;
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
    required?: boolean;
    min?: number;
    max?: number;
    pattern?: string;
    maxLength?: number;
}) {
    return (
        <input
            className="form-input h-11 w-full rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] px-4 text-sm text-[#211B2D] transition outline-none placeholder:text-[#807383] focus:border-[#713D78] focus:ring-4 focus:ring-[#713D78]/10"
            max={max}
            maxLength={maxLength}
            pattern={pattern}
            min={min}
            onChange={onChange}
            placeholder={placeholder}
            required={required}
            type={type}
            value={value}
        />
    );
}

function Select({
    children,
    ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <select
            className="form-select h-11 w-full rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] px-4 text-sm text-[#211B2D] transition outline-none focus:border-[#713D78] focus:ring-4 focus:ring-[#713D78]/10"
            {...props}
        >
            {children}
        </select>
    );
}

function SelectedImagePreview({
    file,
    onRemove,
    disabled,
}: {
    file: File;
    onRemove: () => void;
    disabled: boolean;
}) {
    const [previewUrl, setPreviewUrl] = useState('');

    useEffect(() => {
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    return (
        <div className="selected-image-preview flex min-w-0 items-center gap-3 rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] p-3">
            {previewUrl && (
                <img
                    alt={file.name}
                    className="h-16 w-16 shrink-0 rounded-lg border border-[#E3D7E4] object-contain"
                    src={previewUrl}
                />
            )}
            <div className="min-w-0 flex-1">
                <p
                    className="truncate text-sm font-medium text-[#211B2D]"
                    title={file.name}
                >
                    {file.name}
                </p>
                <p className="mt-1 text-xs text-[#625964]">
                    {Math.ceil(file.size / 1024)} KB
                </p>
            </div>
            <button
                aria-label={`Remove ${file.name}`}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-700 disabled:opacity-50"
                disabled={disabled}
                onClick={onRemove}
                type="button"
            >
                Remove
            </button>
        </div>
    );
}

type QuestionForm = {
    removed_media_ids: number[];
    question_number: string;
    competition_id: string;
    category_id: string;
    question: string;
    options: {
        A: string;
        B: string;
        C: string;
        D: string;
        E: string;
    };

    correct_answer: string;
    solution: string;
    year: string;
    difficulty: 'easy' | 'medium' | 'hard';
    status: 'draft' | 'published' | 'unpublished';
    images: File[];
    pdfs: File[];
};

type QuestionRow = {
    question_number: string | null;
    id: number;
    category_id: number;
    competition_id: number;
    question: string;
    category: string;
    competition: string;
    status: 'draft' | 'published' | 'unpublished';
    correct_answer: string;
    solution: string | null;
    year: number | null;
    difficulty: 'easy' | 'medium' | 'hard' | null;
    answers: Array<{
        label: 'A' | 'B' | 'C' | 'D' | 'E';
        answer_text: string;
    }>;
    media: Array<{
        id: number;
        kind: 'image' | 'pdf';
        original_name: string;
        url: string;
    }>;
};

type QuestionStatus = 'all' | 'published' | 'draft' | 'unpublished';

const initialQuestionForm: QuestionForm = {
    removed_media_ids: [],
    question_number: '',
    competition_id: '',
    category_id: '',
    question: '',
    options: {
        A: '',
        B: '',
        C: '',
        D: '',
        E: '',
    },
    correct_answer: '',
    solution: '',
    year: '',
    difficulty: 'easy',
    status: 'draft',
    images: [],
    pdfs: [],
};

export default function AdminControls() {
    const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
    const [editingQuestionId, setEditingQuestionId] = useState<number | null>(
        null,
    );
    const [questionForm, setQuestionForm] =
        useState<QuestionForm>(initialQuestionForm);
    const [processing, setProcessing] = useState(false);
    const [submitError, setSubmitError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [deletingQuestionId, setDeletingQuestionId] = useState<number | null>(
        null,
    );
    const [selectedStatus, setSelectedStatus] = useState<QuestionStatus>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const {
        categories,
        competitions,
        questions = [] as QuestionRow[],
        questionCounts = {
            all: 0,
            published: 0,
            draft: 0,
            unpublished: 0,
        },
    } = usePage().props;
    const statusTabs = [
        { label: 'All', value: 'all', count: questionCounts.all },
        {
            label: 'Published',
            value: 'published',
            count: questionCounts.published,
        },
        { label: 'Draft', value: 'draft', count: questionCounts.draft },
        {
            label: 'Unpublished',
            value: 'unpublished',
            count: questionCounts.unpublished,
        },
    ];
    const statusQuestions =
        selectedStatus === 'all'
            ? questions
            : questions.filter(
                  (question) => question.status === selectedStatus,
              );
    const editingQuestion =
        editingQuestionId === null
            ? undefined
            : questions.find((question) => question.id === editingQuestionId);
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const visibleQuestions = normalizedSearch
        ? statusQuestions.filter((question) =>
              [question.question, question.category, question.competition].some(
                  (value) => value.toLowerCase().includes(normalizedSearch),
              ),
          )
        : statusQuestions;
    const emptyMessage = normalizedSearch
        ? 'No questions match your search.'
        : selectedStatus === 'all'
          ? 'No questions found.'
          : `No ${selectedStatus} questions found.`;
    const formatStatus = (status: string) =>
        status.charAt(0).toUpperCase() + status.slice(1);

    const openAddQuestion = () => {
        setSuccessMessage('');
        setEditingQuestionId(null);
        setQuestionForm(initialQuestionForm);
        setSubmitError('');
        setIsQuestionModalOpen(true);
    };

    const openEditQuestion = (question: QuestionRow) => {
        setSuccessMessage('');
        const options = {
            A: '',
            B: '',
            C: '',
            D: '',
            E: '',
        };

        question.answers.forEach((answer) => {
            options[answer.label] = answer.answer_text;
        });

        setEditingQuestionId(question.id);
        setQuestionForm({
            removed_media_ids: [],
            question_number: question.question_number ?? '',
            competition_id: String(question.competition_id),
            category_id: String(question.category_id),
            question: question.question,
            options,
            correct_answer:
                question.answers.find(
                    (answer) => answer.answer_text === question.correct_answer,
                )?.label ?? '',
            solution: question.solution ?? '',
            year: question.year === null ? '' : String(question.year),
            difficulty: question.difficulty ?? 'easy',
            status: question.status,
            images: [],
            pdfs: [],
        });
        setSubmitError('');
        setIsQuestionModalOpen(true);
    };

    const closeQuestionModal = () => {
        setIsQuestionModalOpen(false);
        setEditingQuestionId(null);
        setQuestionForm(initialQuestionForm);
        setSubmitError('');
    };

    const handleQuestionSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProcessing(true);
        setSubmitError('');

        const formData = new FormData();
        formData.append('competition_id', questionForm.competition_id);
        formData.append('category_id', questionForm.category_id);
        formData.append('question', questionForm.question);
        formData.append('question_number', questionForm.question_number);
        formData.append('options[A]', questionForm.options.A);
        formData.append('options[B]', questionForm.options.B);
        formData.append('options[C]', questionForm.options.C);
        formData.append('options[D]', questionForm.options.D);
        formData.append('options[E]', questionForm.options.E);
        formData.append('correct_answer', questionForm.correct_answer);
        formData.append('solution', questionForm.solution);
        formData.append('year', questionForm.year);
        formData.append('difficulty', questionForm.difficulty);
        formData.append('status', questionForm.status);

        if (editingQuestionId !== null) {
            formData.append('_method', 'PUT');
            questionForm.removed_media_ids.forEach((id) =>
                formData.append('removed_media_ids[]', String(id)),
            );
        }

        questionForm.images.forEach((image) =>
            formData.append('images[]', image),
        );
        questionForm.pdfs.forEach((pdf) => formData.append('pdfs[]', pdf));

        try {
            if (editingQuestionId === null) {
                await axios.post(storeQuestion.url(), formData);
            } else {
                await axios.post(
                    updateQuestion.url(editingQuestionId),
                    formData,
                );
            }
            router.reload({ only: ['questions', 'questionCounts'] });
            const uploadedFileCount =
                questionForm.images.length + questionForm.pdfs.length;
            setSuccessMessage(
                uploadedFileCount > 0
                    ? `Question saved successfully. ${uploadedFileCount} file${uploadedFileCount === 1 ? '' : 's'} uploaded successfully.`
                    : 'Question saved successfully.',
            );
            closeQuestionModal();
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === 422) {
                setSubmitError(
                    'Please check the question fields and upload formats.',
                );
            } else {
                setSubmitError(
                    'Unable to save the question. Please try again.',
                );
            }
        } finally {
            setProcessing(false);
        }
    };

    const handleDeleteQuestion = async (question: QuestionRow) => {
        if (!window.confirm(`Delete question "${question.question}"?`)) {
            return;
        }

        setDeletingQuestionId(question.id);

        try {
            await axios.delete(destroyQuestion.url(question.id));
            router.reload({ only: ['questions', 'questionCounts'] });
        } catch {
            setSubmitError('Unable to delete the question. Please try again.');
        } finally {
            setDeletingQuestionId(null);
        }
    };

    return (
        <main className="dashboard-page relative min-h-screen bg-[#FAF6EF] text-[#211B2D]">
            <Head title="Questions" />
            <div className="dashboard-layout flex min-h-screen flex-col lg:flex-row">
                <AdminSidebar activePage="questions" />

                <div className="dashboard-content relative min-w-0 flex-1">
                    <AdminTopbar
                        onSearchChange={(event) =>
                            setSearchQuery(event.target.value)
                        }
                        placeholder="Search questions..."
                        searchQuery={searchQuery}
                    />

                    <div className="page-content ui-page-padding relative">
                        <div className="page-header mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                            <div className="page-title-block">
                                <h1 className="page-title ui-heading text-[#211B2D]">
                                    Questions Management
                                </h1>
                                <p className="page-subtitle ui-subheading mt-1 text-[#625964]">
                                    Add, edit and manage all questions
                                </p>
                            </div>
                            <button
                                className="add-question-button ui-button flex h-11 items-center justify-center gap-2 rounded-xl bg-[#713D78] px-5 text-white shadow-lg shadow-[#713D78]/20 transition hover:-translate-y-0.5"
                                onClick={openAddQuestion}
                                type="button"
                            >
                                <span className="add-question-icon text-xl leading-none">
                                    +
                                </span>
                                Add New Question
                            </button>
                        </div>

                        <div className="status-tabs mb-5 flex flex-wrap gap-3">
                            {statusTabs.map((tab) => (
                                <button
                                    className={`status-tab ui-button rounded-xl px-5 py-2.5 ${
                                        selectedStatus === tab.value
                                            ? 'bg-[#713D78] text-white shadow-lg shadow-[#713D78]/20'
                                            : 'border border-[#E3D7E4] bg-[#FFFCF7] text-[#625964] hover:border-[#713D78]'
                                    }`}
                                    key={tab.label}
                                    onClick={() =>
                                        setSelectedStatus(
                                            tab.value as QuestionStatus,
                                        )
                                    }
                                    type="button"
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            ))}
                            {/* <button
                                className="filter-button ui-button ml-auto flex items-center gap-2 rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] px-4 py-2.5 text-[#625964]"
                                type="button"
                            >
                                Filter
                                <Icon className="filter-icon h-4 w-4">
                                    <path d="m7 10 5 5 5-5" />
                                </Icon>
                            </button> */}
                        </div>

                        {successMessage && (
                            <p
                                aria-live="polite"
                                className="question-save-success mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
                                role="status"
                            >
                                {successMessage}
                            </p>
                        )}

                        <div className="questions-card relative overflow-hidden rounded-2xl border border-[#E3D7E4] bg-[#FFFCF7] shadow-[0_10px_35px_rgba(75,53,79,0.07)]">
                            <div className="table-scroll overflow-x-auto">
                                <table className="questions-table w-full min-w-[780px]">
                                    <thead className="table-head bg-[#F6F0F6] text-left text-xs font-semibold text-[#625964]">
                                        <tr className="table-head-row">
                                            <th className="table-header table-number-header w-16 px-5 py-4">
                                                #
                                            </th>
                                            <th className="table-header table-question-header px-5 py-4">
                                                Question
                                            </th>
                                            <th className="table-header table-category-header px-5 py-4">
                                                Category
                                            </th>
                                            <th className="table-header table-competition-header px-5 py-4">
                                                Competition
                                            </th>
                                            <th className="table-header table-status-header px-5 py-4">
                                                Status
                                            </th>
                                            <th className="table-header table-actions-header px-5 py-4 text-center">
                                                Actions
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="table-body divide-y divide-[#E3D7E4]">
                                        {visibleQuestions.length === 0 && (
                                            <tr>
                                                <td
                                                    className="question-empty-state px-5 py-10 text-center text-sm text-[#625964]"
                                                    colSpan={6}
                                                >
                                                    {emptyMessage}
                                                </td>
                                            </tr>
                                        )}
                                        {visibleQuestions.map((question) => (
                                            <tr
                                                className="question-row text-sm hover:bg-[#F6F0F6]"
                                                key={question.id}
                                            >
                                                <td className="question-number px-5 py-4 text-[#625964]">
                                                    {question.id}
                                                </td>
                                                <td className="question-text px-5 py-4 font-medium text-[#211B2D]">
                                                    {question.question}
                                                </td>
                                                <td className="question-category px-5 py-4 text-[#625964]">
                                                    {question.category}
                                                </td>
                                                <td className="question-competition px-5 py-4 text-[#625964]">
                                                    {question.competition}
                                                </td>
                                                <td className="question-status px-5 py-4">
                                                    <span
                                                        className={`status-badge inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                                            question.status ===
                                                            'published'
                                                                ? 'bg-[#e2f8ed] text-[#168a55]'
                                                                : 'bg-[#fff0d8] text-[#a56910]'
                                                        }`}
                                                    >
                                                        {formatStatus(
                                                            question.status,
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="question-actions px-5 py-4">
                                                    <div className="actions-group flex justify-center gap-2">
                                                        <button
                                                            aria-label="Edit question"
                                                            className="edit-question-button rounded-lg border border-[#E3D7E4] p-2 text-[#625964] hover:border-[#713D78] hover:text-[#713D78]"
                                                            onClick={() =>
                                                                openEditQuestion(
                                                                    question,
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            <Icon className="edit-question-icon h-4 w-4">
                                                                <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5Z" />
                                                            </Icon>
                                                        </button>
                                                        <button
                                                            aria-label="Delete question"
                                                            className="delete-question-button rounded-lg border border-[#f2dfe5] p-2 text-[#dc4c64] hover:bg-red-50"
                                                            disabled={
                                                                deletingQuestionId ===
                                                                question.id
                                                            }
                                                            onClick={() =>
                                                                handleDeleteQuestion(
                                                                    question,
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            <Icon className="delete-question-icon h-4 w-4">
                                                                <path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7" />
                                                            </Icon>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="pagination-footer flex flex-col gap-3 border-t border-[#E3D7E4] px-5 py-4 text-xs text-[#625964] sm:flex-row sm:items-center sm:justify-between">
                                <p className="pagination-summary">
                                    Showing {visibleQuestions.length}{' '}
                                    {visibleQuestions.length === 1
                                        ? 'question'
                                        : 'questions'}
                                </p>
                                <div className="pagination flex items-center gap-2">
                                    <button
                                        className="pagination-button rounded-lg border border-[#E3D7E4] px-3 py-2"
                                        type="button"
                                    >
                                        ‹
                                    </button>
                                    <button
                                        className="pagination-button pagination-active rounded-lg bg-[#713D78] px-3 py-2 text-white"
                                        type="button"
                                    >
                                        1
                                    </button>
                                    <button
                                        className="pagination-button rounded-lg border border-[#E3D7E4] px-3 py-2"
                                        type="button"
                                    >
                                        2
                                    </button>
                                    <button
                                        className="pagination-button rounded-lg border border-[#E3D7E4] px-3 py-2"
                                        type="button"
                                    >
                                        3
                                    </button>
                                    <button
                                        className="pagination-button rounded-lg border border-[#E3D7E4] px-3 py-2"
                                        type="button"
                                    >
                                        ›
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {isQuestionModalOpen && (
                <div
                    aria-modal="true"
                    className="modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-[#4B354F]/55 p-4 backdrop-blur-sm"
                    role="dialog"
                >
                    <div className="question-modal relative max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-[#FFFCF7] shadow-2xl">
                        <div className="modal-header sticky top-0 z-10 flex items-center justify-between border-b border-[#E3D7E4] bg-[#FFFCF7] px-6 py-5">
                            <div className="modal-heading-block">
                                <h2 className="modal-title ui-heading text-[#211B2D]">
                                    {editingQuestionId === null
                                        ? 'Add New Question'
                                        : 'Edit Question'}
                                </h2>
                                <p className="modal-subtitle ui-subheading mt-1 text-[#625964]">
                                    Enter question details below
                                </p>
                            </div>
                            <button
                                aria-label="Close"
                                className="modal-close-button flex h-9 w-9 items-center justify-center rounded-full bg-[#F6F0F6] text-[#625964] hover:bg-[#E3D7E4]"
                                onClick={closeQuestionModal}
                                type="button"
                            >
                                <Icon className="modal-close-icon h-5 w-5">
                                    <path d="M6 6l12 12M18 6 6 18" />
                                </Icon>
                            </button>
                        </div>

                        <form
                            className="modal-body ui-card-padding ui-section-stack"
                            onSubmit={handleQuestionSubmit}
                        >
                            <section className="question-details-section">
                                <div className="section-header mb-5 flex items-center gap-3">
                                    <span className="section-number flex h-8 w-8 items-center justify-center rounded-lg bg-[#713D78] text-sm font-bold text-white">
                                        01
                                    </span>
                                    <h3 className="section-title ui-section-heading text-[#211B2D]">
                                        Question Details
                                    </h3>
                                </div>

                                <div className="question-details-grid ui-content-gap grid sm:grid-cols-2">
                                    <div className="field-group competition-field space-y-2">
                                        <FieldLabel required>
                                            Competition
                                        </FieldLabel>
                                        <Select
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    competition_id:
                                                        event.target.value,
                                                }))
                                            }
                                            required
                                            value={questionForm.competition_id}
                                        >
                                            <option
                                                className="competition-option"
                                                value=""
                                            >
                                                Select competition
                                            </option>
                                            {competitions.map((competition) => (
                                                <option
                                                    className="competition-option"
                                                    key={competition.id}
                                                    value={competition.id}
                                                >
                                                    {competition.name}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                    <div className="field-group category-field space-y-2">
                                        <FieldLabel required>
                                            Category
                                        </FieldLabel>
                                        <Select
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    category_id:
                                                        event.target.value,
                                                }))
                                            }
                                            required
                                            value={questionForm.category_id}
                                        >
                                            <option
                                                className="category-option"
                                                value=""
                                            >
                                                Select category
                                            </option>
                                            {categories.map((category) => (
                                                <option
                                                    className="category-option"
                                                    key={category.id}
                                                    value={category.id}
                                                >
                                                    {category.name}
                                                </option>
                                            ))}
                                        </Select>
                                    </div>
                                    <div className="field-group year-field space-y-2">
                                        <FieldLabel required>Year</FieldLabel>
                                        <Input
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    year: event.target.value,
                                                }))
                                            }
                                            placeholder="Enter year"
                                            required
                                            type="number"
                                            min={1900}
                                            max={2100}
                                            value={questionForm.year}
                                        />
                                    </div>
                                    <div className="field-group difficulty-field space-y-2">
                                        <FieldLabel required>
                                            Difficulty Level
                                        </FieldLabel>
                                        <Select
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    difficulty: event.target
                                                        .value as QuestionForm['difficulty'],
                                                }))
                                            }
                                            required
                                            value={questionForm.difficulty}
                                        >
                                            <option value="easy">Easy</option>
                                            <option value="medium">
                                                Medium
                                            </option>
                                            <option value="hard">Hard</option>
                                        </Select>
                                    </div>
                                    <div className="field-group question-number-field space-y-2 sm:col-span-2">
                                        <FieldLabel>Question No</FieldLabel>
                                        <Input
                                            maxLength={255}
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    question_number:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder="e.g. Q-12(a) or Junior 2026 / 5"
                                            value={questionForm.question_number}
                                        />
                                    </div>
                                    <div className="field-group question-field space-y-2 sm:col-span-2">
                                        <FieldLabel required>
                                            Question
                                        </FieldLabel>
                                        <textarea
                                            className="question-textarea min-h-32 w-full resize-y rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] px-4 py-3 text-sm text-[#211B2D] transition outline-none placeholder:text-[#807383] focus:border-[#713D78] focus:ring-4 focus:ring-[#713D78]/10"
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    question:
                                                        event.target.value,
                                                }))
                                            }
                                            placeholder="Enter the question"
                                            required
                                            value={questionForm.question}
                                        />
                                    </div>
                                    {editingQuestionId !== null && (
                                        <div className="existing-question-media space-y-2 sm:col-span-2">
                                            <FieldLabel>
                                                Uploaded Files
                                            </FieldLabel>
                                            {editingQuestion?.media.length ? (
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    {editingQuestion.media.map(
                                                        (media) => (
                                                            <div
                                                                className="space-y-2"
                                                                key={media.id}
                                                            >
                                                                <a
                                                                    className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E3D7E4] p-3 transition hover:border-[#713D78]"
                                                                    href={
                                                                        media.url
                                                                    }
                                                                    rel="noopener noreferrer"
                                                                    target="_blank"
                                                                >
                                                                    {media.kind ===
                                                                    'image' ? (
                                                                        <img
                                                                            alt={
                                                                                media.original_name
                                                                            }
                                                                            className="h-16 w-16 shrink-0 rounded-lg border border-[#E3D7E4] object-cover"
                                                                            src={
                                                                                media.url
                                                                            }
                                                                        />
                                                                    ) : (
                                                                        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-red-50 text-sm font-bold text-red-600">
                                                                            PDF
                                                                        </span>
                                                                    )}
                                                                    <span className="min-w-0">
                                                                        <span className="block truncate text-sm font-medium text-[#211B2D]">
                                                                            {
                                                                                media.original_name
                                                                            }
                                                                        </span>
                                                                        <span className="mt-1 block text-xs text-[#713D78]">
                                                                            {media.kind ===
                                                                            'image'
                                                                                ? 'View image'
                                                                                : 'Open PDF'}
                                                                        </span>
                                                                    </span>
                                                                </a>
                                                                <button
                                                                    aria-label={`${questionForm.removed_media_ids.includes(media.id) ? 'Keep' : 'Remove'} ${media.original_name}`}
                                                                    className="rounded-lg border border-[#f2dfe5] px-3 py-2 text-xs font-medium text-red-700 disabled:opacity-50"
                                                                    disabled={
                                                                        processing
                                                                    }
                                                                    onClick={() =>
                                                                        setQuestionForm(
                                                                            (
                                                                                current,
                                                                            ) => ({
                                                                                ...current,
                                                                                removed_media_ids:
                                                                                    current.removed_media_ids.includes(
                                                                                        media.id,
                                                                                    )
                                                                                        ? current.removed_media_ids.filter(
                                                                                              (
                                                                                                  id,
                                                                                              ) =>
                                                                                                  id !==
                                                                                                  media.id,
                                                                                          )
                                                                                        : [
                                                                                              ...current.removed_media_ids,
                                                                                              media.id,
                                                                                          ],
                                                                            }),
                                                                        )
                                                                    }
                                                                    type="button"
                                                                >
                                                                    {questionForm.removed_media_ids.includes(
                                                                        media.id,
                                                                    )
                                                                        ? 'Undo Remove'
                                                                        : 'Remove'}
                                                                </button>
                                                                {questionForm.removed_media_ids.includes(
                                                                    media.id,
                                                                ) && (
                                                                    <p
                                                                        className="text-xs text-red-700"
                                                                        role="status"
                                                                    >
                                                                        This
                                                                        file
                                                                        will be
                                                                        removed
                                                                        when you
                                                                        save.
                                                                    </p>
                                                                )}
                                                            </div>
                                                        ),
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-sm text-[#625964]">
                                                    No existing images or PDFs
                                                    attached.
                                                </p>
                                            )}
                                        </div>
                                    )}
                                    <div className="field-group image-upload-field space-y-2 sm:col-span-2">
                                        <FieldLabel>
                                            Question Image / Diagram
                                        </FieldLabel>
                                        <label className="image-upload-area flex min-h-28 cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-[#E3D7E4] bg-[#F6F0F6] px-5 text-center transition hover:border-[#713D78]">
                                            <div className="image-upload-content">
                                                <Icon className="upload-icon mx-auto h-7 w-7 text-[#713D78]">
                                                    <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                                                </Icon>
                                                <p className="upload-text mt-2 text-sm font-medium text-[#625964]">
                                                    {questionForm.images
                                                        .length > 0
                                                        ? `${questionForm.images.length} image${questionForm.images.length === 1 ? '' : 's'} selected`
                                                        : 'Click to select image or diagram'}
                                                </p>
                                                <p className="upload-format mt-1 text-xs text-[#807383]">
                                                    PNG, JPG or SVG
                                                </p>
                                            </div>
                                            <input
                                                accept="image/png,image/jpeg,image/svg+xml"
                                                className="image-upload-input hidden"
                                                disabled={processing}
                                                multiple
                                                onChange={(event) => {
                                                    setQuestionForm(
                                                        (current) => ({
                                                            ...current,
                                                            images: Array.from(
                                                                event.target
                                                                    .files ??
                                                                    [],
                                                            ),
                                                        }),
                                                    );
                                                    event.target.value = '';
                                                }}
                                                type="file"
                                            />
                                        </label>
                                        {questionForm.images.length > 0 && (
                                            <div className="selected-images space-y-3">
                                                <p
                                                    aria-live="polite"
                                                    className="text-xs font-medium text-[#713D78]"
                                                    role="status"
                                                >
                                                    {questionForm.images.length}{' '}
                                                    image
                                                    {questionForm.images
                                                        .length === 1
                                                        ? ''
                                                        : 's'}{' '}
                                                    ready. Click Save to upload.
                                                </p>
                                                <div className="grid gap-3 sm:grid-cols-2">
                                                    {questionForm.images.map(
                                                        (file, index) => (
                                                            <SelectedImagePreview
                                                                disabled={
                                                                    processing
                                                                }
                                                                file={file}
                                                                key={`${file.name}-${file.lastModified}-${index}`}
                                                                onRemove={() =>
                                                                    setQuestionForm(
                                                                        (
                                                                            current,
                                                                        ) => ({
                                                                            ...current,
                                                                            images: current.images.filter(
                                                                                (
                                                                                    image,
                                                                                ) =>
                                                                                    image !==
                                                                                    file,
                                                                            ),
                                                                        }),
                                                                    )
                                                                }
                                                            />
                                                        ),
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="field-group pdf-upload-field space-y-2 sm:col-span-2">
                                        <FieldLabel>Related PDF</FieldLabel>
                                        <input
                                            accept="application/pdf"
                                            className="pdf-upload-input block w-full rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] px-4 py-2 text-sm text-[#625964] file:mr-4 file:rounded-lg file:border-0 file:bg-[#EFE7F0] file:px-4 file:py-2 file:text-sm file:font-medium file:text-[#713D78]"
                                            multiple
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    pdfs: Array.from(
                                                        event.target.files ??
                                                            [],
                                                    ),
                                                }))
                                            }
                                            type="file"
                                        />
                                    </div>
                                </div>
                            </section>

                            <section className="answer-options-section">
                                <div className="section-header mb-5 flex items-center gap-3">
                                    <span className="section-number flex h-8 w-8 items-center justify-center rounded-lg bg-[#713D78] text-sm font-bold text-white">
                                        02
                                    </span>
                                    <h3 className="section-title ui-section-heading text-[#211B2D]">
                                        Answer Options
                                    </h3>
                                </div>
                                <div className="answer-options-grid ui-content-gap grid sm:grid-cols-2">
                                    {(['A', 'B', 'C', 'D', 'E'] as const).map(
                                        (option) => (
                                            <div
                                                className="field-group option-field space-y-2"
                                                key={option}
                                            >
                                                <FieldLabel>
                                                    Option {option}
                                                    {option === 'E'
                                                        ? ' (optional)'
                                                        : ''}
                                                </FieldLabel>
                                                <Input
                                                    onChange={(event) =>
                                                        setQuestionForm(
                                                            (current) => ({
                                                                ...current,
                                                                options: {
                                                                    ...current.options,
                                                                    [option]:
                                                                        event
                                                                            .target
                                                                            .value,
                                                                },
                                                            }),
                                                        )
                                                    }
                                                    placeholder={`Enter option ${option.toLowerCase()}`}
                                                    required={option !== 'E'}
                                                    value={
                                                        questionForm.options[
                                                            option
                                                        ]
                                                    }
                                                />
                                            </div>
                                        ),
                                    )}
                                    <div className="field-group answer-field space-y-2 sm:col-span-2">
                                        <FieldLabel required>
                                            Correct Answer Option
                                        </FieldLabel>
                                        <Input
                                            maxLength={1}
                                            pattern="[A-Ea-e]"
                                            onChange={(event) =>
                                                setQuestionForm((current) => ({
                                                    ...current,
                                                    correct_answer:
                                                        event.target.value.toUpperCase(),
                                                }))
                                            }
                                            placeholder="Enter A, B, C, D or E"
                                            required
                                            value={questionForm.correct_answer}
                                        />
                                        {questionForm.correct_answer && (
                                            <p className="text-sm text-[#625964]">
                                                Selected answer:{' '}
                                                {Object.entries(
                                                    questionForm.options,
                                                ).find(
                                                    ([label]) =>
                                                        label ===
                                                        questionForm.correct_answer,
                                                )?.[1] ||
                                                    'Enter a value for the selected option.'}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </section>

                            <section className="solution-section">
                                <div className="section-header mb-5 flex items-center gap-3">
                                    <span className="section-number flex h-8 w-8 items-center justify-center rounded-lg bg-[#713D78] text-sm font-bold text-white">
                                        03
                                    </span>
                                    <h3 className="section-title ui-section-heading text-[#211B2D]">
                                        Detailed Solution
                                    </h3>
                                </div>
                                <textarea
                                    className="solution-textarea min-h-32 w-full resize-y rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] px-4 py-3 text-sm text-[#211B2D] transition outline-none placeholder:text-[#807383] focus:border-[#713D78] focus:ring-4 focus:ring-[#713D78]/10"
                                    onChange={(event) =>
                                        setQuestionForm((current) => ({
                                            ...current,
                                            solution: event.target.value,
                                        }))
                                    }
                                    placeholder="Write the detailed solution..."
                                    value={questionForm.solution}
                                />
                            </section>

                            <section className="publishing-section">
                                <div className="section-header mb-5 flex items-center gap-3">
                                    <span className="section-number flex h-8 w-8 items-center justify-center rounded-lg bg-[#713D78] text-sm font-bold text-white">
                                        04
                                    </span>
                                    <h3 className="section-title ui-section-heading text-[#211B2D]">
                                        Publishing Status
                                    </h3>
                                </div>
                                <div className="publishing-status-options grid gap-3 sm:grid-cols-3">
                                    {[
                                        {
                                            label: 'Save as Draft',
                                            value: 'draft',
                                        },
                                        {
                                            label: 'Publish Question',
                                            value: 'published',
                                        },
                                        {
                                            label: 'Unpublished',
                                            value: 'unpublished',
                                        },
                                    ].map((status) => (
                                        <label
                                            className="publishing-status-option flex cursor-pointer items-center gap-3 rounded-xl border border-[#E3D7E4] px-4 py-3 text-sm font-medium text-[#4B354F] hover:border-[#713D78]"
                                            key={status.value}
                                        >
                                            <input
                                                className="publishing-status-radio h-4 w-4 accent-[#713D78]"
                                                checked={
                                                    questionForm.status ===
                                                    status.value
                                                }
                                                name="publishing-status"
                                                onChange={() =>
                                                    setQuestionForm(
                                                        (current) => ({
                                                            ...current,
                                                            status: status.value as QuestionForm['status'],
                                                        }),
                                                    )
                                                }
                                                type="radio"
                                                value={status.value}
                                            />
                                            {status.label}
                                        </label>
                                    ))}
                                </div>
                            </section>

                            {submitError && (
                                <p
                                    aria-live="polite"
                                    className="question-submit-error rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {submitError}
                                </p>
                            )}

                            <div className="modal-actions flex flex-col-reverse gap-3 border-t border-[#E3D7E4] pt-6 sm:flex-row sm:justify-end">
                                <button
                                    className="cancel-button ui-button h-11 rounded-xl border border-[#E3D7E4] px-6 text-[#625964] hover:bg-[#F6F0F6]"
                                    onClick={closeQuestionModal}
                                    type="button"
                                >
                                    Cancel
                                </button>
                                <button
                                    className="save-button ui-button h-11 rounded-xl bg-[#713D78] px-7 text-white shadow-lg shadow-[#713D78]/20"
                                    disabled={processing}
                                    type="submit"
                                >
                                    {processing
                                        ? questionForm.images.length +
                                              questionForm.pdfs.length >
                                          0
                                            ? 'Uploading and saving...'
                                            : 'Saving...'
                                        : 'Save'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </main>
    );
}
