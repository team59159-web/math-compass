import { Head, router, useHttp, usePage } from '@inertiajs/react';
import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type PointerEvent as ReactPointerEvent,
} from 'react';

import { store as analysePractice } from '@/actions/App/Http/Controllers/PracticeAiAnalysisController';
import { store as submitPracticeAnswer } from '@/actions/App/Http/Controllers/PracticeAnswerController';

import Footer from './Footer';
import Navbar from './Navbar';

type Difficulty = 'easy' | 'medium' | 'hard';
type Tool = 'pen' | 'eraser' | 'scroll';

const workingPaperWidth = 900;
const initialWorkingPaperHeight = 1800;
const workingPaperExtension = 900;
const drawingHistoryByteLimit = 32 * 1024 * 1024;

type QuestionMedia = {
    purpose: 'question' | 'solution' | null;
    id: number;
    kind: 'image' | 'pdf';
    original_name: string;
    url: string;
};

type Question = {
    question_type: 'text' | 'image';
    question_number: string | null;
    id: number;
    question: string;
    category: string;
    difficulty: Difficulty | null;
    year: number | null;
    competition: string;
    solution: string;
    answers: Array<{
        label: 'A' | 'B' | 'C' | 'D' | 'E';
        answer_text: string;
    }>;
    media: QuestionMedia[];
};

type PracticePageProps = {
    practiceCompetitions: Array<{ id: number; name: string }>;
    practiceCategories: Array<{ id: number; name: string }>;
    practiceQuestions: Question[];
    selectedCompetitionId: number | null;
    selectedCategoryId: number | null;
    practiceYearRange: {
        min: number;
        max: number;
    };
};

type AiAnalysisPayload = {
    question_id: number;
};

type AiAnalysisResult = {
    answer_label: string;
    answer_text: string;
    solution: string;
    feedback: string;
    steps: string[];
};

type AiAnalysisResponse = {
    analysis: AiAnalysisResult;
};

type PracticeAnswerPayload = {
    question_id: number;
    selected_option: string;
};

type PracticeAnswerResponse = {
    question_id: number;
    selected_option: string;
    is_correct: boolean;
    correct_option: string;
    score: number;
    answered_count: number;
};

type PracticeAnswerResult = {
    isCorrect: boolean;
    correctOption: string;
};

function getResponseErrorMessage(
    responseData: string | Record<string, unknown>,
    fallbackMessage: string,
): string {
    let response: unknown = responseData;

    if (typeof responseData === 'string') {
        try {
            response = JSON.parse(responseData);
        } catch {
            return fallbackMessage;
        }
    }

    if (
        typeof response === 'object' &&
        response !== null &&
        'message' in response &&
        typeof response.message === 'string'
    ) {
        return response.message;
    }

    return fallbackMessage;
}

function Icon({
    children,
    className = 'practice-icon h-5 w-5',
}: {
    children: React.ReactNode;
    className?: string;
}) {
    return (
        <svg
            aria-hidden="true"
            className={className}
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

function drawHorizontalCanvasLines(
    canvas: HTMLCanvasElement,
    context: CanvasRenderingContext2D,
) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.beginPath();
    context.strokeStyle = '#E5DCE6';
    context.lineWidth = 1;

    for (let y = 32; y < canvas.height; y += 32) {
        context.moveTo(0, y);
        context.lineTo(canvas.width, y);
    }

    context.stroke();
}

export default function PracticeSession() {
    const {
        practiceCompetitions,
        practiceCategories,
        practiceQuestions,
        selectedCompetitionId,
        selectedCategoryId,
        practiceYearRange,
    } = usePage<PracticePageProps>().props;
    const [competition, setCompetition] = useState(
        (selectedCompetitionId ?? practiceCompetitions[0]?.id)?.toString() ??
            '',
    );
    const [category, setCategory] = useState(
        (selectedCategoryId ?? practiceCategories[0]?.id)?.toString() ?? '',
    );
    const [difficulty, setDifficulty] = useState<Difficulty>('medium');
    const [yearFrom, setYearFrom] = useState(practiceYearRange.min.toString());
    const [yearTo, setYearTo] = useState(practiceYearRange.max.toString());
    const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [selectedOptions, setSelectedOptions] = useState<
        Record<number, string>
    >({});
    const [answerResults, setAnswerResults] = useState<
        Record<number, PracticeAnswerResult>
    >({});
    const [answerError, setAnswerError] = useState('');
    const [showResults, setShowResults] = useState(false);
    const [tool, setTool] = useState<Tool>('pen');
    const [analysis, setAnalysis] = useState('');
    const [aiAnalysis, setAiAnalysis] = useState<AiAnalysisResult | null>(null);
    const [aiAnalysisError, setAiAnalysisError] = useState('');
    const [selectedImage, setSelectedImage] = useState<QuestionMedia | null>(
        null,
    );
    const [imageLoadError, setImageLoadError] = useState(false);
    const filterSidebarRef = useRef<HTMLElement | null>(null);
    const questionCardRef = useRef<HTMLElement | null>(null);
    const workingCardRef = useRef<HTMLElement | null>(null);
    const workingSpaceRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const canvasViewportRef = useRef<HTMLDivElement>(null);
    const drawingRef = useRef(false);
    const historyRef = useRef<ImageData[]>([]);
    const aiAnalysisRequestVersionRef = useRef(0);
    const {
        setData: setAiAnalysisData,
        post: postAiAnalysis,
        processing: isAiAnalyzing,
        cancel: cancelAiAnalysis,
    } = useHttp<AiAnalysisPayload, AiAnalysisResponse>({
        question_id: 0,
    });
    const {
        setData: setPracticeAnswerData,
        post: postPracticeAnswer,
        processing: isSubmittingAnswer,
    } = useHttp<PracticeAnswerPayload, PracticeAnswerResponse>({
        question_id: 0,
        selected_option: '',
    });
    const cancelActiveAiAnalysis = useCallback(() => {
        aiAnalysisRequestVersionRef.current += 1;
        cancelAiAnalysis();
    }, [cancelAiAnalysis]);

    const currentQuestion = practiceQuestions[currentQuestionIndex];
    const questionCount = practiceQuestions.length;
    const score = practiceQuestions.filter(
        (question) => answerResults[question.id]?.isCorrect === true,
    ).length;
    const incorrectCount = practiceQuestions.filter(
        (question) => answerResults[question.id]?.isCorrect === false,
    ).length;
    const skippedCount = questionCount - score - incorrectCount;
    const progressPercent =
        questionCount === 0
            ? 0
            : ((currentQuestionIndex + 1) / questionCount) * 100;
    const selectedOption =
        currentQuestion && selectedOptions[currentQuestion.id]
            ? selectedOptions[currentQuestion.id]
            : '';
    const isAnswerChecked =
        currentQuestion && answerResults[currentQuestion.id] !== undefined;
    const isCorrect = currentQuestion
        ? (answerResults[currentQuestion.id]?.isCorrect ?? false)
        : false;
    const pdfMedia =
        currentQuestion?.media.filter((media) => media.kind === 'pdf') ?? [];
    const imageMedia =
        currentQuestion?.media.filter(
            (media) => media.kind === 'image' && media.purpose !== 'question',
        ) ?? [];
    const questionImage = currentQuestion?.media.find(
        (media) => media.purpose === 'question',
    );
    const competitionName =
        practiceCompetitions.find((item) => item.id.toString() === competition)
            ?.name ?? '';

    const loadFilteredQuestions = () => {
        if (isLoadingQuestions) {
            return;
        }

        cancelActiveAiAnalysis();
        router.reload({
            data: {
                competition_id: competition,
                category_id: category,
                difficulty,
                year_from: yearFrom,
                year_to: yearTo,
            },
            only: ['practiceQuestions'],
            onStart: () => setIsLoadingQuestions(true),
            onFinish: () => setIsLoadingQuestions(false),
            onSuccess: () => {
                setCurrentQuestionIndex(0);
                setSelectedOptions({});
                setAnswerResults({});
                setAnswerError('');
                setShowResults(false);
                setAnalysis('');
                setAiAnalysis(null);
                setAiAnalysisError('');
                setSelectedImage(null);
                setImageLoadError(false);
            },
        });
    };

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) {
            return;
        }

        const context = canvas.getContext('2d');

        if (!context) {
            return;
        }

        canvas.height = initialWorkingPaperHeight;
        drawHorizontalCanvasLines(canvas, context);
        drawingRef.current = false;
        historyRef.current = [];
        if (canvasViewportRef.current) {
            canvasViewportRef.current.scrollTop = 0;
        }
        cancelActiveAiAnalysis();
        setAiAnalysis(null);
        setAiAnalysisError('');
    }, [cancelActiveAiAnalysis, currentQuestionIndex, currentQuestion?.id]);

    useEffect(() => {
        const questionCard = questionCardRef.current;
        const workingCard = workingCardRef.current;
        const workingSpace = workingSpaceRef.current;

        if (!questionCard || !workingCard || !workingSpace) {
            return;
        }

        const matchQuestionHeight = () => {
            const styles = getComputedStyle(workingCard);
            const verticalSpacing =
                parseFloat(styles.paddingTop) +
                parseFloat(styles.paddingBottom) +
                parseFloat(styles.borderTopWidth) +
                parseFloat(styles.borderBottomWidth);

            workingSpace.style.height = `${Math.max(0, questionCard.getBoundingClientRect().height - verticalSpacing)}px`;
        };
        const observer = new ResizeObserver(matchQuestionHeight);

        matchQuestionHeight();
        observer.observe(questionCard);

        return () => observer.disconnect();
    }, [currentQuestion?.id, showResults]);

    const getCanvasPoint = (event: ReactPointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;

        if (!canvas) {
            return null;
        }

        const bounds = canvas.getBoundingClientRect();

        return {
            x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
            y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
        };
    };

    const startDrawing = (event: ReactPointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        const point = getCanvasPoint(event);

        if (
            tool === 'scroll' ||
            !event.isPrimary ||
            event.button !== 0 ||
            !canvas ||
            !context ||
            !point
        ) {
            return;
        }

        drawingRef.current = true;
        const previousImage = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height,
        );
        let historyBytes = historyRef.current.reduce(
            (total, image) => total + image.data.byteLength,
            previousImage.data.byteLength,
        );

        while (
            historyBytes > drawingHistoryByteLimit &&
            historyRef.current.length > 0
        ) {
            historyBytes -= historyRef.current.shift()!.data.byteLength;
        }

        historyRef.current.push(previousImage);
        context.beginPath();
        context.moveTo(point.x, point.y);
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.lineWidth = tool === 'eraser' ? 24 : 4;
        context.strokeStyle = tool === 'eraser' ? '#ffffff' : '#211B2D';
        canvas.setPointerCapture(event.pointerId);
    };

    const draw = (event: ReactPointerEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        const point = getCanvasPoint(event);

        if (!drawingRef.current || !context || !point) {
            return;
        }

        context.lineTo(point.x, point.y);
        context.stroke();
    };

    const stopDrawing = (event?: ReactPointerEvent<HTMLCanvasElement>) => {
        drawingRef.current = false;

        if (event?.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    };

    const extendWorkingPaper = () => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');

        if (!canvas || !context || drawingRef.current) {
            return;
        }

        const previousImage = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height,
        );

        // Changing the bitmap height clears it; restore the existing paper after extending.
        canvas.height += workingPaperExtension;
        drawHorizontalCanvasLines(canvas, context);
        context.putImageData(previousImage, 0, 0);
    };

    const scrollWorkingPaper = () => {
        drawingRef.current = false;
        const viewport = canvasViewportRef.current;

        if (
            viewport &&
            viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <
                120
        ) {
            extendWorkingPaper();
        }
    };

    const undoDrawing = () => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');
        const previousImage = historyRef.current.pop();

        if (!canvas || !context || !previousImage) {
            return;
        }

        drawHorizontalCanvasLines(canvas, context);
        context.putImageData(previousImage, 0, 0);
    };

    const clearDrawing = () => {
        const canvas = canvasRef.current;
        const context = canvas?.getContext('2d');

        if (!canvas || !context) {
            return;
        }

        drawingRef.current = false;
        canvas.height = initialWorkingPaperHeight;
        drawHorizontalCanvasLines(canvas, context);
        historyRef.current = [];
        if (canvasViewportRef.current) {
            canvasViewportRef.current.scrollTop = 0;
        }
    };

    const analyseWorking = async () => {
        if (!currentQuestion || isAiAnalyzing) {
            return;
        }

        const questionId = currentQuestion.id;
        const requestVersion = ++aiAnalysisRequestVersionRef.current;

        setAiAnalysis(null);
        setAiAnalysisError('');
        setAiAnalysisData({
            question_id: questionId,
        });

        try {
            await postAiAnalysis(analysePractice.url(), {
                onSuccess: (response) => {
                    if (
                        aiAnalysisRequestVersionRef.current === requestVersion
                    ) {
                        setAiAnalysis(response.analysis);
                    }
                },
                onHttpException: (response) => {
                    if (
                        aiAnalysisRequestVersionRef.current === requestVersion
                    ) {
                        setAiAnalysisError(
                            getResponseErrorMessage(
                                response.data,
                                'AI analysis failed. Please try again.',
                            ),
                        );
                    }

                    return true;
                },
                onNetworkError: () => {
                    if (
                        aiAnalysisRequestVersionRef.current === requestVersion
                    ) {
                        setAiAnalysisError(
                            'Could not connect to the AI service. Check your connection and try again.',
                        );
                    }

                    return true;
                },
                onError: (errors) => {
                    const validationMessage = errors.question_id;

                    if (
                        aiAnalysisRequestVersionRef.current === requestVersion
                    ) {
                        setAiAnalysisError(
                            typeof validationMessage === 'string'
                                ? validationMessage
                                : 'Please try again.',
                        );
                    }
                },
            });
        } catch {
            if (aiAnalysisRequestVersionRef.current === requestVersion) {
                setAiAnalysisError(
                    (currentError) =>
                        currentError || 'AI analysis failed. Please try again.',
                );
            }
        }
    };

    const goToQuestion = (nextIndex: number) => {
        cancelActiveAiAnalysis();
        setCurrentQuestionIndex(nextIndex);
        setAnswerError('');
        setAnalysis('');
        setAiAnalysis(null);
        setAiAnalysisError('');
        setSelectedImage(null);
        setImageLoadError(false);
    };

    const skipCurrentQuestion = () => {
        if (!currentQuestion || isAnswerChecked || isSubmittingAnswer) {
            return;
        }

        if (currentQuestionIndex === questionCount - 1) {
            cancelActiveAiAnalysis();
            setAnswerError('');
            setShowResults(true);

            return;
        }

        goToQuestion(currentQuestionIndex + 1);
    };

    const submitCurrentAnswer = async (action: 'check' | 'next' | 'finish') => {
        if (!currentQuestion || isSubmittingAnswer) {
            return;
        }

        if (!selectedOption) {
            setAnswerError('Please select an answer option before continuing.');

            return;
        }

        setAnswerError('');
        setPracticeAnswerData({
            question_id: currentQuestion.id,
            selected_option: selectedOption,
        });

        try {
            await postPracticeAnswer(submitPracticeAnswer.url(), {
                onSuccess: (response) => {
                    setAnswerResults((current) => ({
                        ...current,
                        [response.question_id]: {
                            isCorrect: response.is_correct,
                            correctOption: response.correct_option,
                        },
                    }));

                    if (action === 'finish') {
                        setShowResults(true);

                        return;
                    }

                    if (action === 'next') {
                        goToQuestion(currentQuestionIndex + 1);
                    }
                },
                onHttpException: (response) => {
                    setAnswerError(
                        getResponseErrorMessage(
                            response.data,
                            'Could not save your answer. Please try again.',
                        ),
                    );

                    return true;
                },
                onNetworkError: () => {
                    setAnswerError(
                        'Could not save your answer. Check your connection and try again.',
                    );

                    return true;
                },
                onError: (errors) => {
                    const validationMessage =
                        errors.selected_option ?? errors.question_id;

                    setAnswerError(
                        typeof validationMessage === 'string'
                            ? validationMessage
                            : 'Could not save your answer. Please try again.',
                    );
                },
            });
        } catch {
            setAnswerError(
                (currentError) =>
                    currentError ||
                    'Could not save your answer. Please try again.',
            );
        }
    };

    const resetPractice = () => {
        router.reload({
            only: ['practiceQuestions'],
            onSuccess: () => {
                cancelActiveAiAnalysis();
                setShowResults(false);
                setCurrentQuestionIndex(0);
                setSelectedOptions({});
                setAnswerResults({});
                setAnswerError('');
                setAnalysis('');
                setAiAnalysis(null);
                setAiAnalysisError('');
                setSelectedImage(null);
                setImageLoadError(false);
            },
        });
    };

    return (
        <>
            <Head title="Practice Session" />
            <div className="practice-session-page min-h-screen bg-[#FAF6EF] text-[#211B2D]">
                <Navbar />

                {showResults ? (
                    <main className="practice-results-page px-5 py-14 sm:px-8 lg:py-20">
                        <section className="practice-results-card mx-auto max-w-2xl rounded-3xl border border-[#e1e4ef] bg-white p-8 text-center shadow-[0_20px_60px_rgba(55,63,112,0.10)] sm:p-12">
                            <span className="practice-results-icon mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#e8eaff] text-[#7557e8]">
                                <Icon className="practice-results-icon-svg h-8 w-8">
                                    <path
                                        className="practice-results-icon-check"
                                        d="m7 12 3 3 7-7"
                                    />
                                </Icon>
                            </span>
                            <h1 className="practice-results-title mt-6 text-3xl font-bold text-[#171d4a]">
                                Practice Completed
                            </h1>
                            <p className="practice-results-description mt-2 text-sm text-[#7780a2]">
                                Your practice results are ready.
                            </p>
                            <div className="practice-results-score mt-8 text-5xl font-bold text-[#7557e8]">
                                {score}/{questionCount}
                            </div>
                            <p className="practice-results-accuracy mt-2 text-sm font-semibold text-[#59618d]">
                                {Math.round((score / questionCount) * 100)}%
                                accuracy
                            </p>
                            <div className="practice-results-stats mt-8 grid gap-4 sm:grid-cols-3">
                                <div className="practice-results-stat practice-results-stat-correct rounded-2xl bg-[#eefbf5] p-4">
                                    <p className="practice-results-stat-value text-2xl font-bold text-[#168a55]">
                                        {score}
                                    </p>
                                    <p className="practice-results-stat-label text-xs text-[#59618d]">
                                        Correct
                                    </p>
                                </div>
                                <div className="practice-results-stat practice-results-stat-incorrect rounded-2xl bg-[#fff1f3] p-4">
                                    <p className="practice-results-stat-value text-2xl font-bold text-[#dc4c64]">
                                        {incorrectCount}
                                    </p>
                                    <p className="practice-results-stat-label text-xs text-[#59618d]">
                                        Incorrect
                                    </p>
                                </div>
                                <div className="practice-results-stat practice-results-stat-skipped rounded-2xl bg-[#fff0d8] p-4">
                                    <p className="practice-results-stat-value text-2xl font-bold text-[#a56910]">
                                        {skippedCount}
                                    </p>
                                    <p className="practice-results-stat-label text-xs text-[#59618d]">
                                        Skipped
                                    </p>
                                </div>
                            </div>
                            <div className="practice-results-actions mt-8 flex flex-col gap-3 sm:flex-row">
                                <button
                                    className="practice-review-answers-button min-h-12 w-full rounded-xl border border-[#dce0ef] p-[6px] text-sm font-semibold text-[#59618d] hover:border-[#7557e8] hover:text-[#7557e8] sm:flex-1"
                                    onClick={() => {
                                        cancelActiveAiAnalysis();
                                        setShowResults(false);
                                        setCurrentQuestionIndex(0);
                                        setAnalysis('');
                                        setAiAnalysis(null);
                                        setAiAnalysisError('');
                                    }}
                                    type="button"
                                >
                                    Review Answers
                                </button>
                                <button
                                    className="practice-again-button min-h-12 w-full rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] p-[6px] text-sm font-semibold text-white sm:flex-1"
                                    onClick={resetPractice}
                                    type="button"
                                >
                                    Practice Again
                                </button>
                            </div>
                        </section>
                    </main>
                ) : (
                    <main className="practice-session-content px-5 py-8 sm:px-8 lg:py-10">
                        <div className="practice-session-container mx-auto max-w-7xl">
                            <header className="practice-session-header mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div className="practice-session-heading">
                                    <button
                                        className="practice-change-filters-button text-sm font-medium text-[#7557e8]"
                                        onClick={() =>
                                            filterSidebarRef.current?.scrollIntoView(
                                                {
                                                    behavior: 'smooth',
                                                    block: 'start',
                                                },
                                            )
                                        }
                                        type="button"
                                    >
                                        ← Change Filters
                                    </button>
                                    <h1 className="practice-session-title mt-2 text-2xl font-bold text-[#171d4a]">
                                        {competitionName} Practice
                                    </h1>
                                </div>
                                <div className="practice-header-right flex w-full flex-col items-stretch gap-3 sm:w-auto sm:items-end">
                                    <div className="practice-progress-block w-full sm:w-72">
                                        <div className="practice-progress-label-row mb-2 flex justify-between text-xs font-medium text-[#59618d]">
                                            <span className="practice-progress-label">
                                                Question{' '}
                                                {questionCount === 0
                                                    ? 0
                                                    : currentQuestionIndex +
                                                      1}{' '}
                                                of {questionCount}
                                            </span>
                                            <span className="practice-progress-percent">
                                                {Math.round(progressPercent)}%
                                            </span>
                                        </div>
                                        <div className="practice-progress-track h-2 overflow-hidden rounded-full bg-[#e1e4ef]">
                                            <div
                                                className="practice-progress-fill h-full rounded-full bg-gradient-to-r from-[#6255df] to-[#9053e8]"
                                                style={{
                                                    width: `${progressPercent}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                    {questionCount > 0 && (
                                        <div className="practice-navigation flex gap-2">
                                            <button
                                                className="practice-previous-button h-10 rounded-xl border border-[#dce0ef] px-4 text-sm font-semibold text-[#59618d] disabled:cursor-not-allowed disabled:opacity-40"
                                                disabled={
                                                    currentQuestionIndex ===
                                                        0 || isSubmittingAnswer
                                                }
                                                onClick={() =>
                                                    goToQuestion(
                                                        currentQuestionIndex -
                                                            1,
                                                    )
                                                }
                                                type="button"
                                            >
                                                ← Previous
                                            </button>
                                            {currentQuestionIndex ===
                                            questionCount - 1 ? (
                                                <button
                                                    className="practice-finish-button h-10 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-4 text-sm font-semibold text-white"
                                                    disabled={
                                                        isSubmittingAnswer
                                                    }
                                                    onClick={() =>
                                                        submitCurrentAnswer(
                                                            'finish',
                                                        )
                                                    }
                                                    type="button"
                                                >
                                                    Finish Practice
                                                </button>
                                            ) : (
                                                <button
                                                    className="practice-next-button h-10 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-4 text-sm font-semibold text-white"
                                                    disabled={
                                                        isSubmittingAnswer
                                                    }
                                                    onClick={() =>
                                                        submitCurrentAnswer(
                                                            'next',
                                                        )
                                                    }
                                                    type="button"
                                                >
                                                    Next →
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </header>

                            <div className="practice-session-grid grid gap-6 lg:grid-cols-[280px_1fr] xl:grid-cols-[280px_1fr_1fr]">
                                <aside
                                    className={`practice-filter-sidebar self-start rounded-3xl border border-[#e1e4ef] bg-white p-5 shadow-[0_12px_40px_rgba(55,63,112,0.07)] ${
                                        questionCount > 0
                                            ? 'lg:col-span-2 xl:col-span-1'
                                            : 'lg:col-span-1'
                                    }`}
                                    ref={filterSidebarRef}
                                >
                                    <div className="practice-filter-header flex items-center gap-3">
                                        <span className="practice-filter-icon flex h-10 w-10 items-center justify-center rounded-xl bg-[#f1efff] text-[#7557e8]">
                                            <Icon className="practice-filter-icon-svg">
                                                <path
                                                    className="practice-filter-icon-path"
                                                    d="M4 5h16l-6 7v5l-4 2v-7L4 5Z"
                                                />
                                            </Icon>
                                        </span>
                                        <div className="practice-filter-heading">
                                            <h2 className="practice-filter-title font-bold text-[#171d4a]">
                                                Practice Questions
                                            </h2>
                                            <p className="practice-filter-description text-xs text-[#7780a2]">
                                                Filter questions by choice
                                            </p>
                                        </div>
                                    </div>

                                    <div className="practice-filter-fields mt-6 flex flex-col gap-4">
                                        <label className="practice-filter-field practice-filter-field-competition flex flex-col gap-2 text-xs font-semibold text-[#30365f]">
                                            Competition
                                            <select
                                                className="practice-filter-select practice-filter-select-competition h-11 rounded-xl border border-[#dce0ef] px-3 text-sm font-normal outline-none focus:border-[#7557e8]"
                                                onChange={(event) =>
                                                    setCompetition(
                                                        event.target.value,
                                                    )
                                                }
                                                value={competition}
                                            >
                                                {practiceCompetitions.map(
                                                    (item) => (
                                                        <option
                                                            className="practice-filter-option"
                                                            key={item.id}
                                                            value={item.id}
                                                        >
                                                            {item.name}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </label>
                                        <label className="practice-filter-field practice-filter-field-category flex flex-col gap-2 text-xs font-semibold text-[#30365f]">
                                            Category
                                            <select
                                                className="practice-filter-select practice-filter-select-category h-11 rounded-xl border border-[#dce0ef] px-3 text-sm font-normal outline-none focus:border-[#7557e8]"
                                                onChange={(event) =>
                                                    setCategory(
                                                        event.target.value,
                                                    )
                                                }
                                                value={category}
                                            >
                                                {practiceCategories.map(
                                                    (item) => (
                                                        <option
                                                            className="practice-filter-option"
                                                            key={item.id}
                                                            value={item.id}
                                                        >
                                                            {item.name}
                                                        </option>
                                                    ),
                                                )}
                                            </select>
                                        </label>
                                        <label className="practice-filter-field practice-filter-field-difficulty flex flex-col gap-2 text-xs font-semibold text-[#30365f]">
                                            Difficulty Level
                                            <select
                                                className="practice-filter-select practice-filter-select-difficulty h-11 rounded-xl border border-[#dce0ef] px-3 text-sm font-normal outline-none focus:border-[#7557e8]"
                                                onChange={(event) =>
                                                    setDifficulty(
                                                        event.target
                                                            .value as Difficulty,
                                                    )
                                                }
                                                value={difficulty}
                                            >
                                                <option
                                                    className="practice-filter-option"
                                                    value="easy"
                                                >
                                                    Easy
                                                </option>
                                                <option
                                                    className="practice-filter-option"
                                                    value="medium"
                                                >
                                                    Medium
                                                </option>
                                                <option
                                                    className="practice-filter-option"
                                                    value="hard"
                                                >
                                                    Hard
                                                </option>
                                            </select>
                                        </label>
                                        <div className="practice-filter-field practice-filter-field-year flex flex-col gap-2 text-xs font-semibold text-[#30365f]">
                                            Year Range
                                            <div className="practice-filter-year-range grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                                                <input
                                                    className="practice-filter-year-input practice-filter-year-from h-11 min-w-0 rounded-xl border border-[#dce0ef] px-3 text-sm font-normal outline-none focus:border-[#7557e8]"
                                                    onChange={(event) =>
                                                        setYearFrom(
                                                            event.target.value,
                                                        )
                                                    }
                                                    type="number"
                                                    value={yearFrom}
                                                />
                                                <span className="practice-filter-year-separator text-[#7780a2]">
                                                    to
                                                </span>
                                                <input
                                                    className="practice-filter-year-input practice-filter-year-to h-11 min-w-0 rounded-xl border border-[#dce0ef] px-3 text-sm font-normal outline-none focus:border-[#7557e8]"
                                                    onChange={(event) =>
                                                        setYearTo(
                                                            event.target.value,
                                                        )
                                                    }
                                                    type="number"
                                                    value={yearTo}
                                                />
                                            </div>
                                        </div>
                                        <button
                                            aria-busy={isLoadingQuestions}
                                            className="practice-load-questions-button mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-70"
                                            disabled={isLoadingQuestions}
                                            onClick={loadFilteredQuestions}
                                            type="button"
                                        >
                                            {isLoadingQuestions && (
                                                <span
                                                    aria-hidden="true"
                                                    className="practice-load-questions-spinner h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                                                />
                                            )}
                                            <span
                                                aria-live="polite"
                                                role="status"
                                            >
                                                {isLoadingQuestions
                                                    ? 'Loading Questions...'
                                                    : 'Load Questions'}
                                            </span>
                                        </button>
                                    </div>
                                </aside>
                                {questionCount === 0 || !currentQuestion ? (
                                    <section className="practice-empty-state rounded-3xl border border-[#e1e4ef] bg-white px-6 py-14 text-center shadow-[0_12px_40px_rgba(55,63,112,0.07)] xl:col-span-2">
                                        <h2 className="practice-empty-title text-xl font-bold text-[#171d4a]">
                                            No questions found
                                        </h2>
                                        <p className="practice-empty-description mt-2 text-sm text-[#7780a2]">
                                            Adjust the filters and select Load
                                            Questions to try again.
                                        </p>
                                    </section>
                                ) : (
                                    <>
                                        <section
                                            className="practice-question-card self-start rounded-3xl border border-[#e1e4ef] bg-white p-6 shadow-[0_12px_40px_rgba(55,63,112,0.07)] sm:p-8"
                                            ref={questionCardRef}
                                        >
                                            <div className="practice-question-meta flex flex-wrap gap-2 text-xs font-medium">
                                                <span className="practice-question-category rounded-full bg-[#eef0ff] px-3 py-1 text-[#59618d]">
                                                    {currentQuestion.category}
                                                </span>
                                                <span className="practice-question-difficulty rounded-full bg-[#fff1d8] px-3 py-1 text-[#a56910]">
                                                    {currentQuestion.difficulty
                                                        ? currentQuestion.difficulty
                                                              .charAt(0)
                                                              .toUpperCase() +
                                                          currentQuestion.difficulty.slice(
                                                              1,
                                                          )
                                                        : 'Not set'}
                                                </span>
                                                <span className="practice-question-year rounded-full bg-[#e8f7f0] px-3 py-1 text-[#168a55]">
                                                    Year{' '}
                                                    {currentQuestion.year ??
                                                        'Not set'}
                                                </span>
                                            </div>

                                            {currentQuestion.question_number && (
                                                <p className="practice-question-number mt-3 w-fit max-w-full rounded-md bg-[#EFE7F0] px-2 py-2 text-xs leading-5 font-semibold break-words text-[#713D78]">
                                                    {
                                                        currentQuestion.question_number
                                                    }
                                                </p>
                                            )}

                                            {currentQuestion.question_type ===
                                                'image' && questionImage ? (
                                                <button
                                                    aria-label="Enlarge question image"
                                                    className="mt-6 block w-full rounded-xl border border-[#dce0ef] p-2"
                                                    onClick={() => {
                                                        setSelectedImage(
                                                            questionImage,
                                                        );
                                                        setImageLoadError(
                                                            false,
                                                        );
                                                    }}
                                                    type="button"
                                                >
                                                    <img
                                                        alt="Question with answer options"
                                                        className="h-auto w-full rounded-lg object-contain"
                                                        src={questionImage.url}
                                                    />
                                                </button>
                                            ) : (
                                                <h2 className="practice-question-title custom-one mt-6 text-xl leading-8 font-bold text-[#171d4a] sm:text-2xl">
                                                    {currentQuestion.question}
                                                </h2>
                                            )}

                                            <div className="practice-answer-options mt-7 flex flex-col gap-3">
                                                {currentQuestion.answers.map(
                                                    (answer) => {
                                                        const label =
                                                            answer.label;
                                                        const isSelected =
                                                            selectedOption ===
                                                            label;

                                                        return (
                                                            <button
                                                                className={`practice-answer-option flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                                                                    isSelected
                                                                        ? 'border-[#713d78] text-[#39316e]'
                                                                        : 'border-[#dce0ef] text-[#59618d] hover:border-[#713d78]'
                                                                }`}
                                                                key={label}
                                                                onClick={() => {
                                                                    setSelectedOptions(
                                                                        (
                                                                            current,
                                                                        ) => ({
                                                                            ...current,
                                                                            [currentQuestion.id]:
                                                                                label,
                                                                        }),
                                                                    );
                                                                    setAnswerResults(
                                                                        (
                                                                            current,
                                                                        ) => {
                                                                            const updated =
                                                                                {
                                                                                    ...current,
                                                                                };
                                                                            delete updated[
                                                                                currentQuestion
                                                                                    .id
                                                                            ];

                                                                            return updated;
                                                                        },
                                                                    );
                                                                    setAnswerError(
                                                                        '',
                                                                    );
                                                                }}
                                                                disabled={
                                                                    isSubmittingAnswer
                                                                }
                                                                type="button"
                                                            >
                                                                <span
                                                                    className={`practice-answer-option-label flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                                                                        isSelected
                                                                            ? 'border-[#713d78] bg-[#713d78] text-white'
                                                                            : 'border-[#dce0ef] text-[#59618d]'
                                                                    }`}
                                                                >
                                                                    {label}
                                                                </span>
                                                                {currentQuestion.question_type ===
                                                                'image'
                                                                    ? `Option ${label}`
                                                                    : answer.answer_text}
                                                            </button>
                                                        );
                                                    },
                                                )}
                                                {answerError && (
                                                    <p
                                                        aria-live="assertive"
                                                        className="practice-answer-selection-error rounded-lg bg-[#fff1f3] px-4 py-3 text-sm font-medium text-[#dc4c64]"
                                                        role="alert"
                                                    >
                                                        {answerError}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="practice-answer-actions mt-6 flex flex-col gap-3">
                                                <button
                                                    className="practice-skip-question h-12 w-full rounded-xl border border-[#dce0ef] text-sm font-semibold text-[#59618d] hover:border-[#7557e8] hover:text-[#7557e8] disabled:cursor-not-allowed disabled:opacity-50"
                                                    disabled={
                                                        isAnswerChecked ||
                                                        isSubmittingAnswer
                                                    }
                                                    onClick={
                                                        skipCurrentQuestion
                                                    }
                                                    type="button"
                                                >
                                                    Skip
                                                </button>
                                                <button
                                                    className="practice-check-answer h-12 w-full rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                                                    disabled={
                                                        !selectedOption ||
                                                        isAnswerChecked ||
                                                        isSubmittingAnswer
                                                    }
                                                    onClick={() =>
                                                        submitCurrentAnswer(
                                                            'check',
                                                        )
                                                    }
                                                    type="button"
                                                >
                                                    Check Answer
                                                </button>
                                            </div>

                                            {(pdfMedia.length > 0 ||
                                                imageMedia.length > 0) && (
                                                <div className="practice-question-media mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                                                    {pdfMedia.map((pdf) => (
                                                        <button
                                                            className="practice-question-pdf-button min-h-12 w-full min-w-0 rounded-xl border border-[#7557e8] px-3 py-3 text-center text-sm leading-5 font-semibold break-words text-[#7557e8] hover:bg-[#f3f1ff]"
                                                            key={pdf.id}
                                                            onClick={() =>
                                                                window.open(
                                                                    pdf.url,
                                                                    '_blank',
                                                                    'noopener,noreferrer',
                                                                )
                                                            }
                                                            type="button"
                                                        >
                                                            View PDF
                                                        </button>
                                                    ))}
                                                    {imageMedia.map((image) => (
                                                        <button
                                                            className="practice-question-image-button min-h-12 w-full min-w-0 rounded-xl border border-[#7557e8] px-3 py-3 text-center text-sm leading-5 font-semibold break-words text-[#7557e8] hover:bg-[#f3f1ff]"
                                                            key={image.id}
                                                            onClick={() => {
                                                                setSelectedImage(
                                                                    image,
                                                                );
                                                                setImageLoadError(
                                                                    false,
                                                                );
                                                            }}
                                                            type="button"
                                                        >
                                                            {image.purpose ===
                                                            'solution'
                                                                ? 'View Solution Image'
                                                                : 'View Related Image'}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}

                                            {isAnswerChecked && (
                                                <div
                                                    aria-live="polite"
                                                    className={`practice-answer-feedback mt-5 rounded-2xl px-5 py-4 ${
                                                        isCorrect
                                                            ? 'bg-[#eefbf5] text-[#168a55]'
                                                            : 'bg-[#fff1f3] text-[#dc4c64]'
                                                    }`}
                                                >
                                                    <p className="practice-answer-feedback-title font-bold">
                                                        {isCorrect
                                                            ? '✓ Correct Answer'
                                                            : '✕ Incorrect Answer'}
                                                    </p>
                                                    <p className="practice-answer-feedback-description mt-1 text-sm leading-6">
                                                        {isCorrect
                                                            ? 'Great work. Your selected answer is correct.'
                                                            : `The correct answer is ${answerResults[currentQuestion.id]?.correctOption ?? 'not available'}. Review the detailed solution and try to understand the method.`}
                                                    </p>
                                                </div>
                                            )}
                                        </section>

                                        <section
                                            className="practice-working-card self-start rounded-3xl border border-[#e1e4ef] bg-white p-6 shadow-[0_12px_40px_rgba(55,63,112,0.07)] sm:p-8"
                                            ref={workingCardRef}
                                        >
                                            <div
                                                className="practice-working-space flex min-h-0 flex-col overflow-y-auto"
                                                ref={workingSpaceRef}
                                            >
                                                <div className="practice-working-header flex shrink-0 items-center justify-between">
                                                    <div className="practice-working-heading">
                                                        <h2 className="practice-working-title text-lg font-bold text-[#171d4a]">
                                                            Rough Paper
                                                        </h2>
                                                        <p className="practice-working-description mt-1 text-xs text-[#7780a2]">
                                                            Optional space for
                                                            your rough
                                                            calculations.
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="practice-canvas-tools mt-5 flex shrink-0 flex-wrap gap-2 rounded-xl border border-[#e7e9f2] bg-[#fafbff] p-2">
                                                    <button
                                                        aria-pressed={
                                                            tool === 'pen'
                                                        }
                                                        className={`practice-canvas-tool practice-canvas-tool-pen h-9 rounded-lg px-3 text-xs font-semibold ${
                                                            tool === 'pen'
                                                                ? 'bg-[#713d78] text-white'
                                                                : 'border border-[#dce0ef] text-[#59618d]'
                                                        }`}
                                                        onClick={() =>
                                                            setTool('pen')
                                                        }
                                                        type="button"
                                                    >
                                                        Pen
                                                    </button>
                                                    <button
                                                        aria-pressed={
                                                            tool === 'eraser'
                                                        }
                                                        className={`practice-canvas-tool practice-canvas-tool-eraser h-9 rounded-lg px-3 text-xs font-semibold ${
                                                            tool === 'eraser'
                                                                ? 'bg-[#713d78] text-white'
                                                                : 'border border-[#dce0ef] text-[#59618d]'
                                                        }`}
                                                        onClick={() =>
                                                            setTool('eraser')
                                                        }
                                                        type="button"
                                                    >
                                                        Eraser
                                                    </button>
                                                    <button
                                                        aria-pressed={
                                                            tool === 'scroll'
                                                        }
                                                        className={`practice-canvas-tool practice-canvas-tool-scroll h-9 rounded-lg px-3 text-xs font-semibold ${
                                                            tool === 'scroll'
                                                                ? 'bg-[#713d78] text-white'
                                                                : 'border border-[#dce0ef] text-[#59618d]'
                                                        }`}
                                                        onClick={() =>
                                                            setTool('scroll')
                                                        }
                                                        type="button"
                                                    >
                                                        Scroll
                                                    </button>
                                                    <button
                                                        className="practice-canvas-undo-button h-9 rounded-lg border border-[#dce0ef] px-3 text-xs font-semibold text-[#59618d]"
                                                        onClick={undoDrawing}
                                                        type="button"
                                                    >
                                                        Undo
                                                    </button>
                                                    <button
                                                        className="practice-canvas-clear-button h-9 rounded-lg border border-[#f2dfe5] px-3 text-xs font-semibold text-[#dc4c64]"
                                                        onClick={clearDrawing}
                                                        type="button"
                                                    >
                                                        Clear
                                                    </button>
                                                </div>

                                                <div
                                                    aria-describedby="working-paper-help"
                                                    aria-label="Scrollable rough paper"
                                                    className="practice-canvas-viewport mt-4 min-h-32 flex-1 overflow-y-auto overscroll-y-contain rounded-xl border border-[#dce0ef] bg-white shadow-inner"
                                                    onScroll={
                                                        scrollWorkingPaper
                                                    }
                                                    ref={canvasViewportRef}
                                                    role="region"
                                                    tabIndex={0}
                                                >
                                                    <canvas
                                                        aria-label="Working-out drawing canvas"
                                                        className={`practice-working-canvas block h-auto w-full ${tool === 'scroll' ? 'cursor-grab touch-pan-y' : 'cursor-crosshair touch-none'}`}
                                                        height={
                                                            initialWorkingPaperHeight
                                                        }
                                                        onLostPointerCapture={
                                                            stopDrawing
                                                        }
                                                        onPointerCancel={
                                                            stopDrawing
                                                        }
                                                        onPointerDown={
                                                            startDrawing
                                                        }
                                                        onPointerMove={draw}
                                                        onPointerUp={
                                                            stopDrawing
                                                        }
                                                        ref={canvasRef}
                                                        width={
                                                            workingPaperWidth
                                                        }
                                                    />
                                                </div>

                                                <div className="practice-working-actions shrink-0">
                                                    <button
                                                        className="practice-ai-analyse practice-detailed-solution-button mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                                                        disabled={
                                                            isAiAnalyzing ||
                                                            currentQuestion.question_type ===
                                                                'image'
                                                        }
                                                        title={
                                                            currentQuestion.question_type ===
                                                            'image'
                                                                ? 'AI analysis is available for text-based questions.'
                                                                : undefined
                                                        }
                                                        onClick={analyseWorking}
                                                        type="button"
                                                    >
                                                        <Icon className="practice-ai-sparkle-icon h-5 w-5 shrink-0">
                                                            <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
                                                            <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" />
                                                        </Icon>
                                                        {isAiAnalyzing
                                                            ? 'Solving question...'
                                                            : 'Check Your Answer With AI'}
                                                    </button>
                                                    <button
                                                        className="practice-ai-analyse practice-detailed-solution-button mt-4 h-12 w-full rounded-xl border border-[#7557e8] text-sm font-semibold text-[#7557e8] hover:bg-[#f3f1ff]"
                                                        onClick={() =>
                                                            setAnalysis(
                                                                currentQuestion.solution,
                                                            )
                                                        }
                                                        type="button"
                                                    >
                                                        View Detailed Solution
                                                    </button>
                                                </div>
                                            </div>

                                            {isAiAnalyzing && (
                                                <div
                                                    aria-live="polite"
                                                    className="practice-ai-analysis-loading mt-4 flex items-center gap-3 rounded-2xl bg-[#f3f1ff] px-5 py-4 text-sm font-medium text-[#59618d]"
                                                    role="status"
                                                >
                                                    <span className="practice-ai-analysis-spinner h-5 w-5 animate-spin rounded-full border-2 border-[#d8d1ff] border-t-[#7557e8]" />
                                                    AI is solving the question
                                                    and preparing feedback...
                                                </div>
                                            )}

                                            {aiAnalysisError && (
                                                <div
                                                    aria-live="assertive"
                                                    className="practice-ai-analysis-error mt-4 rounded-2xl bg-[#fff1f3] px-5 py-4 text-sm leading-6 text-[#dc4c64]"
                                                    role="alert"
                                                >
                                                    {aiAnalysisError}
                                                </div>
                                            )}

                                            {aiAnalysis && (
                                                <div
                                                    aria-live="polite"
                                                    className="practice-ai-analysis-result mt-4 rounded-2xl border border-[#e1e4ef] bg-white px-5 py-4"
                                                >
                                                    <h3 className="practice-ai-analysis-title text-base font-bold text-[#168a55]">
                                                        AI Answer
                                                    </h3>
                                                    <p className="practice-ai-correct-answer mt-3 rounded-xl bg-[#eefbf5] px-3 py-2 text-sm leading-6 text-[#168a55]">
                                                        <strong>
                                                            Correct answer:{' '}
                                                            {
                                                                aiAnalysis.answer_label
                                                            }
                                                        </strong>
                                                        {': '}
                                                        {aiAnalysis.answer_text}
                                                    </p>
                                                    <div className="practice-ai-solution-panel mt-3 rounded-xl bg-[#f5f6fa] px-4 py-3">
                                                        <p className="text-sm font-bold text-[#30365f]">
                                                            Solution
                                                        </p>
                                                        <p className="mt-1 text-sm leading-6 text-[#59618d]">
                                                            {
                                                                aiAnalysis.solution
                                                            }
                                                        </p>
                                                        {aiAnalysis.steps
                                                            .length > 0 && (
                                                            <ol className="practice-ai-feedback-steps mt-3 list-inside list-decimal space-y-1 text-sm leading-6 text-[#59618d]">
                                                                {aiAnalysis.steps.map(
                                                                    (
                                                                        step,
                                                                        index,
                                                                    ) => (
                                                                        <li
                                                                            className="practice-ai-feedback-step"
                                                                            key={`${index}-${step}`}
                                                                        >
                                                                            {
                                                                                step
                                                                            }
                                                                        </li>
                                                                    ),
                                                                )}
                                                            </ol>
                                                        )}
                                                    </div>
                                                    <div className="practice-ai-feedback-panel mt-4 rounded-xl bg-[#f3f1ff] px-4 py-3">
                                                        <p className="practice-ai-feedback-title text-sm font-bold text-[#7557e8]">
                                                            AI Feedback
                                                        </p>
                                                        <p className="practice-ai-feedback-description mt-1 text-sm leading-6 text-[#59618d]">
                                                            {
                                                                aiAnalysis.feedback
                                                            }
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {analysis && (
                                                <div
                                                    aria-live="polite"
                                                    className="practice-ai-feedback mt-4 rounded-2xl bg-[#f3f1ff] px-5 py-4"
                                                >
                                                    <p className="practice-ai-feedback-title text-sm font-bold text-[#7557e8]">
                                                        Detailed Solution
                                                    </p>
                                                    <p className="practice-ai-feedback-description mt-1 text-sm leading-6 text-[#59618d]">
                                                        {analysis}
                                                    </p>
                                                </div>
                                            )}
                                        </section>
                                    </>
                                )}
                            </div>
                        </div>
                    </main>
                )}

                <Footer />

                {selectedImage && (
                    <div
                        aria-labelledby="related-image-title"
                        aria-modal="true"
                        className="practice-image-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#171d4a]/70 p-5"
                        onClick={() => setSelectedImage(null)}
                        role="dialog"
                    >
                        <div
                            className="practice-image-modal w-full max-w-4xl rounded-3xl bg-white p-5 shadow-2xl"
                            onClick={(event) => event.stopPropagation()}
                        >
                            <div className="practice-image-modal-header flex items-center justify-between gap-4">
                                <h2
                                    className="practice-image-modal-title truncate text-lg font-bold text-[#171d4a]"
                                    id="related-image-title"
                                >
                                    {selectedImage.purpose === 'question'
                                        ? 'Question Image'
                                        : selectedImage.purpose === 'solution'
                                          ? 'Solution Image'
                                          : 'Related Image'}
                                </h2>
                                <button
                                    aria-label="Close related image"
                                    className="practice-image-modal-close flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#dce0ef] text-lg text-[#59618d] hover:border-[#7557e8] hover:text-[#7557e8]"
                                    onClick={() => setSelectedImage(null)}
                                    type="button"
                                >
                                    ×
                                </button>
                            </div>

                            {imageLoadError ? (
                                <p
                                    aria-live="polite"
                                    className="practice-image-error mt-5 rounded-2xl bg-[#fff1f3] px-5 py-4 text-sm text-[#dc4c64]"
                                >
                                    This image could not be loaded.
                                </p>
                            ) : (
                                <img
                                    alt={
                                        selectedImage.purpose === 'solution'
                                            ? 'Solution explanation'
                                            : 'Question diagram'
                                    }
                                    className="practice-image-modal-image mt-5 max-h-[70vh] w-full rounded-2xl object-contain"
                                    onError={() => setImageLoadError(true)}
                                    src={selectedImage.url}
                                />
                            )}
                        </div>
                    </div>
                )}
            </div>
        </>
    );
}
