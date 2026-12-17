import { Head, Link } from '@inertiajs/react';

import { competitions } from '@/routes';
import Footer from './Footer';
import Navbar from './Navbar';

function FeatureIcon({ children }: { children: React.ReactNode }) {
    return (
        <svg
            aria-hidden="true"
            className="h-5 w-5"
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

const processSteps = [
    {
        title: 'Choose Competition & Category',
        description: 'Select a competition and topic you want to practice.',
        icon: <path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z" />,
    },
    {
        title: 'Solve Questions',
        description:
            'Attempt multiple-choice questions with a working-out space.',
        icon: (
            <>
                <path d="m4 20 4-1 11-11-3-3L5 16l-1 4Z" />
                <path d="m13 8 3 3" />
            </>
        ),
    },
    {
        title: 'Get AI Feedback',
        description:
            'Check your answers, see explanations and learn from mistakes.',
        icon: (
            <>
                <path d="m12 2 1.2 3.8L17 7l-3.8 1.2L12 12l-1.2-3.8L7 7l3.8-1.2L12 2Z" />
                <path d="m18.5 13 0.7 2.3 2.3 0.7-2.3 0.7-0.7 2.3-0.7-2.3-2.3-0.7 2.3-0.7 0.7-2.3Z" />
            </>
        ),
    },
    {
        title: 'Track Your Results',
        description: 'View your score and improve with more practice.',
        icon: (
            <>
                <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
            </>
        ),
    },
] as const;

export default function Home() {
    return (
        <>
            <Head title="Home" />
            <div className="student-home-page min-h-screen bg-[#FAF6EF] text-[#211B2D]">
                <Navbar />
                <main id="home">
                    <section className="student-home-hero relative overflow-hidden bg-[#FAF6EF]">
                        <div className="student-home-hero-pattern pointer-events-none absolute inset-0 opacity-50" />
                        <div className="student-home-hero-container relative mx-auto grid max-w-7xl items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:py-14">
                            <div className="student-home-hero-copy relative z-10">
                                <span className="student-home-badge inline-flex rounded-full bg-[#e6e9ff] px-4 py-2 text-xs font-semibold text-[#713d78]">
                                    AI-Powered Maths Learning
                                </span>
                                <h1 className="student-home-title mt-5 text-4xl leading-tight font-bold tracking-tight text-[#171d4a] sm:text-5xl lg:text-[3.35rem]">
                                    Challenging Maths
                                    <br />
                                    For high {' '}
                                    <span className="bg-gradient-to-r from-[#6255df] to-[#9053e8] bg-clip-text text-transparent">
                                    achieving students.
                                    </span>
                                </h1>
                                <p className="student-home-description mt-5 max-w-xl text-base leading-7 text-[#59618d]">
                                    Join our vibrant community of students tackling the most challenging problems in mathematics. Collaborate, compete, and discover the beauty of numbers.
                                </p>
                                <div className="student-home-actions mt-7 flex flex-col gap-3 sm:flex-row">
                                    <Link
                                        className="student-home-primary-action flex h-12 items-center justify-center rounded-xl bg-gradient-to-r from-[#6255df] to-[#9053e8] px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5"
                                        href={competitions.url()}
                                    >
                                        Start Practice →
                                    </Link>
                                </div>
                                <div className="student-home-feature-pills mt-7 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-[#59618d]">
                                    {[
                                        'Competition Ready',
                                        'AI Feedback',
                                        'Working-Out Space',
                                    ].map((label, index) => (
                                        <span
                                            className="flex items-center gap-2"
                                            key={label}
                                        >
                                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e8eaff] text-[#7557e8]">
                                                {index === 0 && (
                                                    <FeatureIcon>
                                                        <circle
                                                            cx="12"
                                                            cy="12"
                                                            r="9"
                                                        />
                                                        <path d="m12 7 1.2 3.8L17 12l-3.8 1.2L12 17l-1.2-3.8L7 12l3.8-1.2L12 7Z" />
                                                    </FeatureIcon>
                                                )}
                                                {index === 1 && (
                                                    <FeatureIcon>
                                                        <rect
                                                            height="14"
                                                            rx="3"
                                                            width="18"
                                                            x="3"
                                                            y="5"
                                                        />
                                                        <path d="M8 10h8M8 14h5" />
                                                    </FeatureIcon>
                                                )}
                                                {index === 2 && (
                                                    <FeatureIcon>
                                                        <path d="m4 20 4-1 11-11-3-3L5 16l-1 4Z" />
                                                    </FeatureIcon>
                                                )}
                                            </span>
                                            {label}
                                        </span>
                                    ))}
                                </div>
                            </div>

                            <div className="student-home-hero-visual relative min-h-[310px] sm:min-h-[390px] lg:min-h-[470px]">
                                <div className="absolute inset-0 rounded-2xl bg-[#EFE7F0]" />
                                <img
                                    alt="Student practising maths with a laptop"
                                    className="absolute inset-0 h-full w-full object-contain object-center"
                                    fetchPriority="high"
                                    height={1024}
                                    sizes="(min-width: 80rem) 639.36px, (min-width: 64rem) calc(54vw - 51.84px), (min-width: 40rem) min(calc(100vw - 64px), 585px), min(calc(100vw - 40px), 465px)"
                                    src="/hero-student-640.webp"
                                    srcSet="/hero-student-480.webp 480w, /hero-student-640.webp 640w, /hero-student-960.webp 960w, /hero-student-1280.webp 1280w, /hero-student.webp 1536w"
                                    width={1536}
                                />
                            </div>
                        </div>
                    </section>

                    <section
                        className="student-home-process bg-[#FAF6EF] px-5 py-14 sm:px-8"
                        id="how-it-works"
                    >
                        <div className="mx-auto max-w-7xl">
                            <div className="student-home-section-heading flex items-center justify-center gap-4">
                                <span className="h-px w-10 bg-[#b9b8d9]" />
                                <h2 className="text-center text-2xl font-bold text-[#171d4a] sm:text-3xl">
                                    How Maths Compass Works
                                </h2>
                                <span className="h-px w-10 bg-[#b9b8d9]" />
                            </div>
                            <div className="student-home-process-grid mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                                {processSteps.map((step, index) => (
                                    <div
                                        className="student-home-process-card relative rounded-2xl border border-[#dce0ef] bg-white p-6 text-center shadow-[0_8px_28px_rgba(55,63,112,0.06)]"
                                        key={step.title}
                                    >
                                        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#e9ebff] text-[#7557e8]">
                                            <FeatureIcon>
                                                {step.icon}
                                            </FeatureIcon>
                                        </span>
                                        <h3 className="mt-4 text-base font-bold text-[#171d4a]">
                                            {step.title}
                                        </h3>
                                        <p className="mt-2 text-sm leading-6 text-[#59618d]">
                                            {step.description}
                                        </p>
                                        {index < processSteps.length - 1 && (
                                            <span
                                                aria-hidden="true"
                                                className="absolute top-1/2 -right-4 hidden -translate-y-1/2 text-2xl text-[#59618d] lg:block"
                                            >
                                                →
                                            </span>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section
                        className="student-home-built bg-[#FAF6EF] px-5 py-14 sm:px-8"
                        id="practice"
                    >
                        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2">
                            <div className="student-home-laptop relative mx-auto w-full max-w-xl">
                                <div className="relative rounded-2xl border-[10px] border-[#171d4a] bg-[#f7f8fc] p-5 shadow-[0_18px_45px_rgba(23,29,74,0.18)]">
                                    <div className="mb-4 flex items-center gap-2">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#ef6b73]" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#f5b85b]" />
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#56c98a]" />
                                    </div>
                                    <div className="rounded-xl bg-white p-5">
                                        <p className="text-xs font-semibold text-[#7557e8]">
                                            Maths Compass
                                        </p>
                                        <p className="mt-5 text-lg font-semibold text-[#171d4a]">
                                            Solve:
                                            <span className="ml-2 text-[#59618d]">
                                                x² - 5x + 6 = 0
                                            </span>
                                        </p>
                                        <p className="mt-4 text-sm text-[#59618d]">
                                            (x - 2)(x - 3) = 0
                                        </p>
                                        <p className="mt-3 text-sm font-semibold text-[#171d4a]">
                                            x = 2 or x = 3
                                        </p>
                                    </div>
                                </div>
                                <div className="mx-auto h-3 w-[92%] rounded-b-xl bg-[#aeb4c9]" />
                            </div>

                            <div className="student-home-built-copy">
                                <h2 className="text-3xl font-bold text-[#171d4a]">
                                    Built for challenging maths
                                </h2>
                                <ul className="mt-6 flex flex-col gap-4">
                                    {[
                                        'Attempt from a plethora of questions',
                                        'Write and analyse your calculations with AI',
                                        'Get instant feedback and detailed solutions',
                                        'Improve your speed, accuracy and understanding',
                                    ].map((item) => (
                                        <li
                                            className="flex items-start gap-3 text-sm font-medium text-[#30365f] sm:text-base"
                                            key={item}
                                        >
                                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#713d78] text-[#7557e8]">
                                                <FeatureIcon>
                                                    <path d="m7 12 3 3 7-7" />
                                                </FeatureIcon>
                                            </span>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </section>
                </main>
                <Footer />
            </div>
        </>
    );
}
